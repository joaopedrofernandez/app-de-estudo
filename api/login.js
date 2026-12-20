import { createSessionCookie, hasAuthConfig, readBody, sendJson, verifyPassword } from './auth.js'

export default async function handler(request, response) {
  if (request.method !== 'POST') return sendJson(response, 405, { error: 'Método não permitido.' })
  if (!hasAuthConfig()) return sendJson(response, 503, { error: 'Configure APP_EMAIL, APP_PASSWORD_HASH e SESSION_SECRET no ambiente.' })
  try {
    const { email, password } = await readBody(request)
    const validEmail = typeof email === 'string' && email.toLowerCase() === process.env.APP_EMAIL.toLowerCase()
    const validPassword = typeof password === 'string' && password.length <= 1024 && await verifyPassword(password, process.env.APP_PASSWORD_HASH)
    if (!validEmail || !validPassword) return sendJson(response, 401, { error: 'E-mail ou senha incorretos.' })
    response.setHeader('Set-Cookie', createSessionCookie())
    return sendJson(response, 200, { email: process.env.APP_EMAIL })
  } catch {
    return sendJson(response, 400, { error: 'Não foi possível processar o login.' })
  }
}
