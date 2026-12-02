import { createApi, friendlyError } from './api.mjs'

export function apiPlugin(env) {
  const handle = createApi(env)
  const attach = (server) => {
    server.middlewares.use(async (req, res, next) => {
      if (!req.url?.startsWith('/api')) {
        next()
        return
      }
      try {
        await handle(req, res)
      } catch (error) {
        if (res.headersSent) return
        console.error(error)
        const status = error.status || (error.code ? 400 : 500)
        res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({ error: friendlyError(error) }))
      }
    })
  }
  return {
    name: 'barber-local-api',
    configureServer: attach,
    configurePreviewServer: attach,
  }
}
