import pg from 'pg'

const { Pool } = pg

function fail(message, status = 400) {
  const error = new Error(message)
  error.status = status
  throw error
}

function camel(value) {
  if (Array.isArray(value)) return value.map(camel)
  if (!value || typeof value !== 'object' || value instanceof Date) return value
  const result = {}
  for (const [key, item] of Object.entries(value)) {
    const next = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
    result[next] = camel(item)
  }
  return result
}

export function createDb(connectionString) {
  const pool = new Pool({ connectionString })

  async function query(text, params = []) {
    const result = await pool.query(text, params)
    return result.rows.map(camel)
  }

  async function one(text, params = []) {
    const rows = await query(text, params)
    return rows[0] || null
  }

  async function tx(run) {
    const client = await pool.connect()
    try {
      await client.query('begin')
      const result = await run(client)
      await client.query('commit')
      return result
    } catch (error) {
      await client.query('rollback')
      throw error
    } finally {
      client.release()
    }
  }

  function mapClientRows(rows) {
    return rows.map(camel)
  }

  return {
    pool,
    async bootstrap() {
      const barbershop = await one(
        'select name, phone, public_info, timezone from barbershop where id = 1',
      )
      const hours = await query(
        'select weekday, is_open, opens_at, closes_at from business_hours order by weekday',
      )
      const booking = await one(
        'select min_advance_minutes, max_advance_days, slot_step_minutes from booking_settings where id = 1',
      )
      return { barbershop, hours, booking }
    },
    async publicServices() {
      return query('select * from list_public_services()')
    },
    async publicSlots(serviceIds, day) {
      return query('select * from list_public_slots($1::uuid[], $2::date)', [serviceIds, day])
    },
    async createPublicBooking(serviceIds, startsAt, name, phone) {
      const row = await one(
        'select create_public_booking($1::uuid[], $2::timestamptz, $3, $4) as id',
        [serviceIds, startsAt, name, phone],
      )
      return this.appointment(row.id)
    },
    async dashboard(date) {
      const appointments = await this.appointments(date, addDate(date, 1))
      const clients = await one(
        'select count(*)::int as total from clients where deleted_at is null',
      )
      const topServices = await query(
        `select name, times_booked::int as times_booked
         from service_usage
         where times_booked > 0
         order by times_booked desc, name
         limit 5`,
      )
      return {
        date,
        appointments,
        clientCount: clients?.total || 0,
        topServices,
      }
    },
    async appointments(from, to) {
      return query(
        `select
           a.id,
           a.client_id,
           c.name as client_name,
           c.phone_display as client_phone,
           a.starts_at,
           a.ends_at,
           a.status,
           a.source,
           a.is_exception,
           a.cancelled_at,
           coalesce((
             select json_agg(json_build_object(
               'id', s.id,
               'service_id', s.service_id,
               'name', s.name_snapshot,
               'price_cents', s.price_cents_snapshot,
               'duration_minutes', s.duration_minutes_snapshot,
               'position', s.position,
               'consumed', coalesce((
                 select sum(l.quantity) < 0
                 from credit_ledger l
                 where l.appointment_service_id = s.id
               ), false)
             ) order by s.position)
             from appointment_services s
             where s.appointment_id = a.id
           ), '[]'::json) as services
         from appointments a
         join clients c on c.id = a.client_id
         where a.starts_at >= ($1::timestamp at time zone (select timezone from barbershop where id = 1))
           and a.starts_at < ($2::timestamp at time zone (select timezone from barbershop where id = 1))
         order by a.starts_at`,
        [from, to],
      )
    },
    async appointment(id) {
      return one(
        `select
           a.id,
           a.client_id,
           c.name as client_name,
           c.phone_display as client_phone,
           a.starts_at,
           a.ends_at,
           a.status,
           a.source,
           a.is_exception,
           a.cancelled_at,
           coalesce((
             select json_agg(json_build_object(
               'id', s.id,
               'service_id', s.service_id,
               'name', s.name_snapshot,
               'price_cents', s.price_cents_snapshot,
               'duration_minutes', s.duration_minutes_snapshot,
               'position', s.position,
               'consumed', coalesce((
                 select sum(l.quantity) < 0
                 from credit_ledger l
                 where l.appointment_service_id = s.id
               ), false)
             ) order by s.position)
             from appointment_services s
             where s.appointment_id = a.id
           ), '[]'::json) as services
         from appointments a
         join clients c on c.id = a.client_id
         where a.id = $1`,
        [id],
      )
    },
    async createAdminBooking(clientId, serviceIds, startsAt) {
      const row = await one(
        'select create_admin_booking($1::uuid, $2::uuid[], $3::timestamptz, null) as id',
        [clientId, serviceIds, startsAt],
      )
      return this.appointment(row.id)
    },
    async updateAdminBooking(id, clientId, serviceIds, startsAt) {
      await one(
        'select update_admin_booking($1::uuid, $2::uuid, $3::uuid[], $4::timestamptz, null)',
        [id, clientId, serviceIds, startsAt],
      )
      return this.appointment(id)
    },
    async cancelAppointment(id) {
      await one('select cancel_admin_booking($1::uuid)', [id])
      return this.appointment(id)
    },
    async consumeCredit(lineId) {
      await one('select consume_credits($1::uuid, null)', [lineId])
    },
    async clients(search) {
      const term = search?.trim() || ''
      if (!term) {
        return query(
          `select id, name, phone_display, phone_normalized
           from clients
           where deleted_at is null
           order by name
           limit 200`,
        )
      }
      return query(
        `select id, name, phone_display, phone_normalized
         from clients
         where deleted_at is null
           and (
             name ilike '%' || $1 || '%'
             or phone_normalized like '%' || regexp_replace($1, '\\D', '', 'g') || '%'
           )
         order by name
         limit 50`,
        [term],
      )
    },
    async client(id) {
      const client = await one(
        `select id, name, phone_display, phone_normalized, deleted_at
         from clients where id = $1`,
        [id],
      )
      if (!client || client.deletedAt) return null
      const appointments = await query(
        `select
           a.id, a.starts_at, a.ends_at, a.status, a.is_exception,
           coalesce((
             select json_agg(s.name_snapshot order by s.position)
             from appointment_services s
             where s.appointment_id = a.id
           ), '[]'::json) as service_names
         from appointments a
         where a.client_id = $1
         order by a.starts_at desc`,
        [id],
      )
      return { ...client, appointments }
    },
    async saveClient(input, id) {
      if (id) {
        const row = await one(
          `update clients
           set name = $2, phone_display = $3
           where id = $1 and deleted_at is null
           returning id, name, phone_display, phone_normalized`,
          [id, input.name, input.phone],
        )
        if (!row) fail('Cliente não encontrado.', 404)
        return row
      }
      return one(
        `insert into clients (name, phone_display)
         values ($1, $2)
         returning id, name, phone_display, phone_normalized`,
        [input.name, input.phone],
      )
    },
    async hideClient(id) {
      const row = await one(
        `update clients set deleted_at = now()
         where id = $1 and deleted_at is null
         returning id`,
        [id],
      )
      if (!row) fail('Cliente não encontrado.', 404)
    },
    async services() {
      return query(
        `select id, name, description, price_cents, duration_minutes, available
         from services
         order by name`,
      )
    },
    async service(id) {
      return one(
        `select id, name, description, price_cents, duration_minutes, available
         from services where id = $1`,
        [id],
      )
    },
    async saveService(input, id) {
      if (id) {
        const row = await one(
          `update services
           set name = $2, description = $3, price_cents = $4, duration_minutes = $5, available = $6
           where id = $1
           returning id, name, description, price_cents, duration_minutes, available`,
          [id, input.name, input.description, input.priceCents, input.durationMinutes, input.available],
        )
        if (!row) fail('Serviço não encontrado.', 404)
        return row
      }
      return one(
        `insert into services (name, description, price_cents, duration_minutes, available)
         values ($1, $2, $3, $4, $5)
         returning id, name, description, price_cents, duration_minutes, available`,
        [input.name, input.description, input.priceCents, input.durationMinutes, input.available],
      )
    },
    async packages() {
      const rows = await pool.query(
        `select
           m.id, m.name, m.description, m.reference_price_cents, m.available, m.validity_days,
           coalesce((
             select json_agg(json_build_object(
               'service_id', i.service_id,
               'service_name', s.name,
               'credit_quantity', i.credit_quantity
             ) order by s.name)
             from package_model_items i
             join services s on s.id = i.service_id
             where i.package_model_id = m.id
           ), '[]'::json) as items
         from package_models m
         order by m.name`,
      )
      return mapClientRows(rows.rows)
    },
    async packageModel(id) {
      const rows = await this.packages()
      return rows.find((item) => item.id === id) || null
    },
    async savePackage(input, id) {
      const packageId = await tx(async (client) => {
        let currentId = id
        if (id) {
          const updated = await client.query(
            `update package_models
             set name = $2, description = $3, reference_price_cents = $4, available = $5, validity_days = $6
             where id = $1
             returning id`,
            [id, input.name, input.description, input.priceCents, input.available, input.validityDays],
          )
          if (!updated.rowCount) fail('Pacote não encontrado.', 404)
        } else {
          const inserted = await client.query(
            `insert into package_models (name, description, reference_price_cents, available, validity_days)
             values ($1, $2, $3, $4, $5)
             returning id`,
            [input.name, input.description, input.priceCents, input.available, input.validityDays],
          )
          currentId = inserted.rows[0].id
        }
        if (id) {
          await client.query('delete from package_model_items where package_model_id = $1', [id])
        }
        for (const item of input.items) {
          await client.query(
            `insert into package_model_items (package_model_id, service_id, credit_quantity)
             values ($1, $2, $3)`,
            [currentId, item.serviceId, item.creditQuantity],
          )
        }
        return currentId
      })
      return this.packageModel(packageId)
    },
    async wallet(clientId) {
      const purchases = await query(
        `select
           p.id, p.model_name_snapshot, p.price_paid_cents, p.purchased_at,
           p.validity_days, p.validity_started_at, p.validity_ends_at,
           coalesce((
             select json_agg(json_build_object(
               'service_id', b.service_id,
               'service_name', b.service_name_snapshot,
               'balance', b.balance::int
             ))
             from credit_balances b
             where b.purchase_id = p.id
           ), '[]'::json) as balances
         from package_purchases p
         where p.client_id = $1
         order by p.purchased_at desc`,
        [clientId],
      )
      const movements = await query(
        `select
           l.id, l.movement_type, l.quantity, l.reason, l.created_at,
           l.service_name_snapshot, l.reverses_ledger_id, p.model_name_snapshot
         from credit_ledger l
         join package_purchases p on p.id = l.purchase_id
         where p.client_id = $1
         order by l.created_at desc`,
        [clientId],
      )
      return { purchases, movements }
    },
    async sellPackage(clientId, input) {
      await one(
        'select sell_package($1::uuid, $2::uuid, $3, null, $4, $5) as id',
        [clientId, input.packageModelId, input.pricePaidCents, input.validityDays, input.setValidity],
      )
      return this.wallet(clientId)
    },
    async grantCredits(clientId, input) {
      await one(
        'select grant_credits($1::uuid, $2::uuid, $3, $4, $5, null) as id',
        [clientId, input.serviceId, input.quantity, input.validityDays, input.reason],
      )
      return this.wallet(clientId)
    },
    async reverseMovement(id, reason) {
      await one('select reverse_credit_movement($1::uuid, $2, null)', [id, reason])
    },
    async settings() {
      const base = await this.bootstrap()
      const breaks = await query(
        'select id, weekday, starts_at, ends_at from breaks order by weekday, starts_at',
      )
      const blocks = await query(
        'select id, starts_at, ends_at, reason from blocks order by starts_at',
      )
      return { ...base, breaks, blocks }
    },
    async saveBarbershop(input) {
      return one(
        `update barbershop
         set name = $1, phone = $2, public_info = $3
         where id = 1
         returning name, phone, public_info, timezone`,
        [input.name, input.phone, input.publicInfo],
      )
    },
    async saveHours(hours) {
      await tx(async (client) => {
        for (const hour of hours) {
          await client.query(
            `insert into business_hours (weekday, is_open, opens_at, closes_at)
             values ($1, $2, $3, $4)
             on conflict (weekday) do update
             set is_open = excluded.is_open,
                 opens_at = excluded.opens_at,
                 closes_at = excluded.closes_at`,
            [hour.weekday, hour.isOpen, hour.opensAt, hour.closesAt],
          )
        }
      })
      return this.settings()
    },
    async saveBooking(input) {
      return one(
        `update booking_settings
         set min_advance_minutes = $1, max_advance_days = $2, slot_step_minutes = $3
         where id = 1
         returning min_advance_minutes, max_advance_days, slot_step_minutes`,
        [input.minAdvanceMinutes, input.maxAdvanceDays, input.slotStepMinutes],
      )
    },
    async createBreak(input) {
      return one(
        `insert into breaks (weekday, starts_at, ends_at)
         values ($1, $2, $3)
         returning id, weekday, starts_at, ends_at`,
        [input.weekday, input.startsAt, input.endsAt],
      )
    },
    async deleteBreak(id) {
      const row = await one('delete from breaks where id = $1 returning id', [id])
      if (!row) fail('Pausa não encontrada.', 404)
    },
    async createBlock(input) {
      return one(
        `insert into blocks (starts_at, ends_at, reason)
         values (
           $1::timestamp at time zone (select timezone from barbershop where id = 1),
           $2::timestamp at time zone (select timezone from barbershop where id = 1),
           $3
         )
         returning id, starts_at, ends_at, reason`,
        [input.startsAt, input.endsAt, input.reason],
      )
    },
    async deleteBlock(id) {
      const row = await one('delete from blocks where id = $1 returning id', [id])
      if (!row) fail('Bloqueio não encontrado.', 404)
    },
    async localTimestamp(date, time) {
      const row = await one(
        `select ($1::timestamp at time zone (select timezone from barbershop where id = 1)) as value`,
        [`${date} ${time}:00`],
      )
      return row.value
    },
  }
}

function addDate(isoDate, days) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
