import { clearSessionCookie, sendJson } from './auth.js'

export default function handler(request, response) {
  if (request.method !== 'POST') return sendJson(response, 405, { error: 'Método não permitido.' })
  response.setHeader('Set-Cookie', clearSessionCookie())
  return sendJson(response, 200, { ok: true })
}
