import { createHmac, timingSafeEqual } from 'node:crypto'
import { createDb } from './db.mjs'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function send(res, status, data, headers = {}) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    ...headers,
  })
  res.end(JSON.stringify(data))
}

function cookies(header = '') {
  return Object.fromEntries(
    header
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf('=')
        return [
          part.slice(0, index),
          decodeURIComponent(part.slice(index + 1)),
        ]
      }),
  )
}

function sign(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = createHmac('sha256', secret).update(body).digest('base64url')
  return `${body}.${signature}`
}

function readSession(req, secret) {
  const token = cookies(req.headers.cookie).session
  if (!token || !secret) return null
  const [body, signature] = token.split('.')
  if (!body || !signature) return null
  const expected = createHmac('sha256', secret).update(body).digest('base64url')
  const left = Buffer.from(signature)
  const right = Buffer.from(expected)
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null
  const data = JSON.parse(Buffer.from(body, 'base64url').toString())
  if (!data.exp || data.exp < Date.now()) return null
  return data
}

function sessionCookie(email, secret) {
  const token = sign({ email, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }, secret)
  return `session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800`
}

async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  if (!chunks.length) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    const error = new Error('Não foi possível ler os dados enviados.')
    error.status = 400
    throw error
  }
}

function friendly(error) {
  if (error.code === '23505') return 'Já existe um registro com esses dados.'
  if (error.code === '23503') return 'Este registro está ligado ao histórico e não pode ser removido.'
  if (error.code === '23514') return 'Os dados não respeitam uma regra do cadastro.'
  if (error.code === '22P02' || error.code === '22007') return 'Algum campo foi preenchido de forma inválida.'
  return error.message || 'Não foi possível concluir a operação.'
}

function requireUuid(value) {
  if (!UUID.test(value || '')) {
    const error = new Error('Identificador inválido.')
    error.status = 400
    throw error
  }
  return value
}

function requireText(value, message) {
  const text = String(value || '').trim()
  if (!text) {
    const error = new Error(message)
    error.status = 400
    throw error
  }
  return text
}

function requireIds(values) {
  if (!Array.isArray(values) || values.length === 0) {
    const error = new Error('Selecione ao menos um serviço.')
    error.status = 400
    throw error
  }
  values.forEach(requireUuid)
  return values
}

export function createApi(env) {
  const db = createDb(env.DATABASE_URL || 'postgresql://localhost/barber_agenda')
  const secret = env.SESSION_SECRET || ''

  return async function handle(req, res) {
    const url = new URL(req.url, 'http://localhost')
    const path = url.pathname
    const method = req.method || 'GET'
    const admin = readSession(req, secret)

    if (path.startsWith('/api/admin') && !admin) {
      send(res, 401, { error: 'Entre para continuar.' })
      return
    }

    if (method === 'GET' && path === '/api/health') {
      send(res, 200, { ok: true })
      return
    }

    if (method === 'GET' && path === '/api/session') {
      send(res, admin ? 200 : 401, admin ? { email: admin.email } : { error: 'Sem sessão.' })
      return
    }

    if (method === 'POST' && path === '/api/login') {
      const body = await readBody(req)
      const email = String(body.email || '').trim().toLowerCase()
      const password = String(body.password || '')
      const expectedEmail = String(env.ADMIN_EMAIL || '').trim().toLowerCase()
      const expectedPassword = String(env.ADMIN_PASSWORD || '')
      if (!expectedEmail || !expectedPassword || email !== expectedEmail || password !== expectedPassword) {
        send(res, 401, { error: 'E-mail ou senha inválidos.' })
        return
      }
      send(res, 200, { email }, { 'set-cookie': sessionCookie(email, secret) })
      return
    }

    if (method === 'POST' && path === '/api/logout') {
      send(res, 200, { ok: true }, { 'set-cookie': 'session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' })
      return
    }

    if (method === 'GET' && path === '/api/public/bootstrap') {
      send(res, 200, await db.bootstrap())
      return
    }

    if (method === 'GET' && path === '/api/public/services') {
      send(res, 200, await db.publicServices())
      return
    }

    if (method === 'GET' && path === '/api/public/slots') {
      const ids = (url.searchParams.get('services') || '').split(',').filter(Boolean)
      requireIds(ids)
      const day = requireText(url.searchParams.get('day'), 'Escolha uma data.')
      send(res, 200, await db.publicSlots(ids, day))
      return
    }

    if (method === 'POST' && path === '/api/public/bookings') {
      const body = await readBody(req)
      const appointment = await db.createPublicBooking(
        requireIds(body.serviceIds),
        requireText(body.startsAt, 'Escolha um horário.'),
        requireText(body.name, 'Informe o nome do cliente.'),
        requireText(body.phone, 'Informe o telefone.'),
      )
      send(res, 201, appointment)
      return
    }

    if (method === 'GET' && path === '/api/admin/dashboard') {
      const date = requireText(url.searchParams.get('date'), 'Informe a data.')
      send(res, 200, await db.dashboard(date))
      return
    }

    if (method === 'GET' && path === '/api/admin/appointments') {
      const from = requireText(url.searchParams.get('from'), 'Informe o período.')
      const to = requireText(url.searchParams.get('to'), 'Informe o período.')
      send(res, 200, await db.appointments(from, to))
      return
    }

    if (method === 'POST' && path === '/api/admin/appointments') {
      const body = await readBody(req)
      const startsAt = await db.localTimestamp(
        requireText(body.date, 'Escolha a data.'),
        requireText(body.time, 'Escolha o horário.'),
      )
      const appointment = await db.createAdminBooking(
        requireUuid(body.clientId),
        requireIds(body.serviceIds),
        startsAt,
      )
      send(res, 201, appointment)
      return
    }

    const appointmentMatch = path.match(/^\/api\/admin\/appointments\/([^/]+)$/)
    if (appointmentMatch && method === 'GET') {
      requireUuid(appointmentMatch[1])
      const appointment = await db.appointment(appointmentMatch[1])
      if (!appointment) {
        send(res, 404, { error: 'Agendamento não encontrado.' })
        return
      }
      send(res, 200, appointment)
      return
    }

    if (appointmentMatch && method === 'PUT') {
      requireUuid(appointmentMatch[1])
      const body = await readBody(req)
      const startsAt = await db.localTimestamp(
        requireText(body.date, 'Escolha a data.'),
        requireText(body.time, 'Escolha o horário.'),
      )
      send(res, 200, await db.updateAdminBooking(
        appointmentMatch[1],
        requireUuid(body.clientId),
        requireIds(body.serviceIds),
        startsAt,
      ))
      return
    }

    const cancelMatch = path.match(/^\/api\/admin\/appointments\/([^/]+)\/cancel$/)
    if (cancelMatch && method === 'POST') {
      requireUuid(cancelMatch[1])
      send(res, 200, await db.cancelAppointment(cancelMatch[1]))
      return
    }

    const consumeMatch = path.match(/^\/api\/admin\/appointment-services\/([^/]+)\/consume$/)
    if (consumeMatch && method === 'POST') {
      requireUuid(consumeMatch[1])
      await db.consumeCredit(consumeMatch[1])
      send(res, 200, { ok: true })
      return
    }

    if (method === 'GET' && path === '/api/admin/clients') {
      send(res, 200, await db.clients(url.searchParams.get('q') || ''))
      return
    }

    if (method === 'POST' && path === '/api/admin/clients') {
      const body = await readBody(req)
      send(res, 201, await db.saveClient({
        name: requireText(body.name, 'Informe o nome do cliente.'),
        phone: requireText(body.phone, 'Informe o telefone.'),
      }))
      return
    }

    const clientMatch = path.match(/^\/api\/admin\/clients\/([^/]+)$/)
    if (clientMatch && method === 'GET') {
      requireUuid(clientMatch[1])
      const client = await db.client(clientMatch[1])
      if (!client) {
        send(res, 404, { error: 'Cliente não encontrado.' })
        return
      }
      send(res, 200, client)
      return
    }

    if (clientMatch && method === 'PUT') {
      requireUuid(clientMatch[1])
      const body = await readBody(req)
      send(res, 200, await db.saveClient({
        name: requireText(body.name, 'Informe o nome do cliente.'),
        phone: requireText(body.phone, 'Informe o telefone.'),
      }, clientMatch[1]))
      return
    }

    if (clientMatch && method === 'DELETE') {
      requireUuid(clientMatch[1])
      await db.hideClient(clientMatch[1])
      send(res, 200, { ok: true })
      return
    }

    const walletMatch = path.match(/^\/api\/admin\/clients\/([^/]+)\/wallet$/)
    if (walletMatch && method === 'GET') {
      requireUuid(walletMatch[1])
      send(res, 200, await db.wallet(walletMatch[1]))
      return
    }

    const sellMatch = path.match(/^\/api\/admin\/clients\/([^/]+)\/packages$/)
    if (sellMatch && method === 'POST') {
      requireUuid(sellMatch[1])
      const body = await readBody(req)
      requireUuid(body.packageModelId)
      if (!Number.isInteger(body.pricePaidCents) || body.pricePaidCents < 0) {
        send(res, 400, { error: 'Informe o valor pago.' })
        return
      }
      send(res, 201, await db.sellPackage(sellMatch[1], body))
      return
    }

    const grantMatch = path.match(/^\/api\/admin\/clients\/([^/]+)\/credits$/)
    if (grantMatch && method === 'POST') {
      requireUuid(grantMatch[1])
      const body = await readBody(req)
      requireUuid(body.serviceId)
      if (!Number.isInteger(body.quantity) || body.quantity <= 0) {
        send(res, 400, { error: 'Informe a quantidade de créditos.' })
        return
      }
      send(res, 201, await db.grantCredits(grantMatch[1], {
        ...body,
        reason: body.reason ? String(body.reason) : null,
        validityDays: body.validityDays || null,
      }))
      return
    }

    const reverseMatch = path.match(/^\/api\/admin\/ledger\/([^/]+)\/reverse$/)
    if (reverseMatch && method === 'POST') {
      requireUuid(reverseMatch[1])
      const body = await readBody(req)
      await db.reverseMovement(reverseMatch[1], body.reason ? String(body.reason) : null)
      send(res, 200, { ok: true })
      return
    }

    if (method === 'GET' && path === '/api/admin/services') {
      send(res, 200, await db.services())
      return
    }

    if (method === 'POST' && path === '/api/admin/services') {
      const body = await readBody(req)
      send(res, 201, await db.saveService(serviceInput(body)))
      return
    }

    const serviceMatch = path.match(/^\/api\/admin\/services\/([^/]+)$/)
    if (serviceMatch && method === 'GET') {
      requireUuid(serviceMatch[1])
      const service = await db.service(serviceMatch[1])
      if (!service) {
        send(res, 404, { error: 'Serviço não encontrado.' })
        return
      }
      send(res, 200, service)
      return
    }

    if (serviceMatch && method === 'PUT') {
      requireUuid(serviceMatch[1])
      const body = await readBody(req)
      send(res, 200, await db.saveService(serviceInput(body), serviceMatch[1]))
      return
    }

    if (method === 'GET' && path === '/api/admin/packages') {
      send(res, 200, await db.packages())
      return
    }

    if (method === 'POST' && path === '/api/admin/packages') {
      const body = await readBody(req)
      send(res, 201, await db.savePackage(packageInput(body)))
      return
    }

    const packageMatch = path.match(/^\/api\/admin\/packages\/([^/]+)$/)
    if (packageMatch && method === 'GET') {
      requireUuid(packageMatch[1])
      const packageModel = await db.packageModel(packageMatch[1])
      if (!packageModel) {
        send(res, 404, { error: 'Pacote não encontrado.' })
        return
      }
      send(res, 200, packageModel)
      return
    }

    if (packageMatch && method === 'PUT') {
      requireUuid(packageMatch[1])
      const body = await readBody(req)
      send(res, 200, await db.savePackage(packageInput(body), packageMatch[1]))
      return
    }

    if (method === 'GET' && path === '/api/admin/settings') {
      send(res, 200, await db.settings())
      return
    }

    if (method === 'PUT' && path === '/api/admin/settings/barbershop') {
      const body = await readBody(req)
      send(res, 200, await db.saveBarbershop({
        name: requireText(body.name, 'Informe o nome da barbearia.'),
        phone: body.phone ? String(body.phone).trim() : null,
        publicInfo: body.publicInfo ? String(body.publicInfo).trim() : null,
      }))
      return
    }

    if (method === 'PUT' && path === '/api/admin/settings/hours') {
      const body = await readBody(req)
      if (!Array.isArray(body.hours) || body.hours.length !== 7) {
        send(res, 400, { error: 'Informe os sete dias da semana.' })
        return
      }
      send(res, 200, await db.saveHours(body.hours.map((hour) => ({
        weekday: hour.weekday,
        isOpen: Boolean(hour.isOpen),
        opensAt: hour.isOpen ? hour.opensAt : null,
        closesAt: hour.isOpen ? hour.closesAt : null,
      }))))
      return
    }

    if (method === 'PUT' && path === '/api/admin/settings/booking') {
      const body = await readBody(req)
      send(res, 200, await db.saveBooking({
        minAdvanceMinutes: Number(body.minAdvanceMinutes),
        maxAdvanceDays: Number(body.maxAdvanceDays),
        slotStepMinutes: Number(body.slotStepMinutes),
      }))
      return
    }

    if (method === 'POST' && path === '/api/admin/breaks') {
      const body = await readBody(req)
      send(res, 201, await db.createBreak({
        weekday: Number(body.weekday),
        startsAt: requireText(body.startsAt, 'Informe o início da pausa.'),
        endsAt: requireText(body.endsAt, 'Informe o fim da pausa.'),
      }))
      return
    }

    const breakMatch = path.match(/^\/api\/admin\/breaks\/([^/]+)$/)
    if (breakMatch && method === 'DELETE') {
      requireUuid(breakMatch[1])
      await db.deleteBreak(breakMatch[1])
      send(res, 200, { ok: true })
      return
    }

    if (method === 'POST' && path === '/api/admin/blocks') {
      const body = await readBody(req)
      send(res, 201, await db.createBlock({
        startsAt: requireText(body.startsAt, 'Informe o início do bloqueio.'),
        endsAt: requireText(body.endsAt, 'Informe o fim do bloqueio.'),
        reason: requireText(body.reason, 'Informe o motivo do bloqueio.'),
      }))
      return
    }

    const blockMatch = path.match(/^\/api\/admin\/blocks\/([^/]+)$/)
    if (blockMatch && method === 'DELETE') {
      requireUuid(blockMatch[1])
      await db.deleteBlock(blockMatch[1])
      send(res, 200, { ok: true })
      return
    }

    send(res, 404, { error: 'Caminho não encontrado.' })
  }
}

function serviceInput(body) {
  const name = requireText(body.name, 'Informe o nome do serviço.')
  const priceCents = Number(body.priceCents)
  const durationMinutes = Number(body.durationMinutes)
  if (!Number.isInteger(priceCents) || priceCents < 0) {
    const error = new Error('Informe o preço do serviço.')
    error.status = 400
    throw error
  }
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    const error = new Error('Informe a duração em minutos.')
    error.status = 400
    throw error
  }
  return {
    name,
    description: body.description ? String(body.description).trim() : null,
    priceCents,
    durationMinutes,
    available: Boolean(body.available),
  }
}

function packageInput(body) {
  const name = requireText(body.name, 'Informe o nome do pacote.')
  const priceCents = Number(body.priceCents)
  if (!Number.isInteger(priceCents) || priceCents < 0) {
    const error = new Error('Informe o preço de referência.')
    error.status = 400
    throw error
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    const error = new Error('Inclua ao menos um serviço no pacote.')
    error.status = 400
    throw error
  }
  const items = body.items.map((item) => {
    requireUuid(item.serviceId)
    const creditQuantity = Number(item.creditQuantity)
    if (!Number.isInteger(creditQuantity) || creditQuantity <= 0) {
      const error = new Error('Informe a quantidade de créditos de cada serviço.')
      error.status = 400
      throw error
    }
    return { serviceId: item.serviceId, creditQuantity }
  })
  return {
    name,
    description: body.description ? String(body.description).trim() : null,
    priceCents,
    available: Boolean(body.available),
    validityDays: body.validityDays ? Number(body.validityDays) : null,
    items,
  }
}

export function friendlyError(error) {
  return friendly(error)
}
