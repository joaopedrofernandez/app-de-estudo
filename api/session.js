import { getSession, hasAuthConfig, sendJson } from './auth.js'

export default function handler(request, response) {
  if (request.method !== 'GET') return sendJson(response, 405, { error: 'Método não permitido.' })
  if (!hasAuthConfig()) return sendJson(response, 503, { authenticated: false, error: 'Autenticação não configurada.' })
  const session = getSession(request)
  if (!session) return sendJson(response, 401, { authenticated: false })
  return sendJson(response, 200, { authenticated: true, email: session.email })
}
