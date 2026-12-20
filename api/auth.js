import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback)
const cookieName = 'enem_study_session'
const sessionDuration = 60 * 60 * 24 * 7

function encode(value) {
  return Buffer.from(value).toString('base64url')
}

function sign(value) {
  return createHmac('sha256', process.env.SESSION_SECRET).update(value).digest('base64url')
}

function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map((part) => {
    const separator = part.indexOf('=')
    if (separator < 0) return ['', '']
    const name = part.slice(0, separator).trim()
    const value = part.slice(separator + 1).trim()
    try {
      return [name, decodeURIComponent(value)]
    } catch {
      return [name, '']
    }
  }))
}

export function sendJson(response, status, payload) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.end(JSON.stringify(payload))
}

export function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = ''
    request.on('data', (chunk) => {
      body += chunk
      if (body.length > 10_000) reject(new Error('Payload excede o limite.'))
    })
    request.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'))
      } catch {
        reject(new Error('JSON inválido.'))
      }
    })
    request.on('error', reject)
  })
}

export function hasAuthConfig() {
  return Boolean(process.env.APP_EMAIL && process.env.APP_PASSWORD_HASH && process.env.SESSION_SECRET && Buffer.byteLength(process.env.SESSION_SECRET) >= 32)
}

export async function verifyPassword(password, encodedHash) {
  const delimiter = encodedHash.includes(':') ? ':' : '$'
  let parts = encodedHash.split(delimiter)
  if (delimiter === '$' && parts.length === 5 && parts[0] === 'scrypt') parts = [parts[0], '16384', ...parts.slice(1)]
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false
  const [, cost, blockSize, parallelization, salt, expected] = parts
  const parameters = [Number(cost), Number(blockSize), Number(parallelization)]
  if (parameters.some((value) => !Number.isInteger(value) || value < 1) || !salt || !expected) return false
  try {
    const saltBuffer = Buffer.from(salt, 'base64url')
    const expectedBuffer = Buffer.from(expected, 'base64url')
    const actual = await scrypt(password, saltBuffer, expectedBuffer.length, {
      N: parameters[0], r: parameters[1], p: parameters[2], maxmem: 64 * 1024 * 1024
    })
    return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer)
  } catch {
    return false
  }
}

export async function createPasswordHash(password) {
  const salt = randomBytes(16)
  const key = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
  return `scrypt:16384:8:1:${salt.toString('base64url')}:${key.toString('base64url')}`
}

export function createSessionCookie() {
  const expiresAt = Math.floor(Date.now() / 1000) + sessionDuration
  const payload = encode(JSON.stringify({ email: process.env.APP_EMAIL, expiresAt }))
  const token = `${payload}.${sign(payload)}`
  const secure = process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production' ? ' Secure;' : ''
  return `${cookieName}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${sessionDuration};${secure}`
}

export function clearSessionCookie() {
  const secure = process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production' ? ' Secure;' : ''
  return `${cookieName}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0;${secure}`
}

export function getSession(request) {
  if (!process.env.SESSION_SECRET) return null
  const token = parseCookies(request.headers.cookie)[cookieName]
  if (!token) return null
  const [payload, signature, extra] = token.split('.')
  if (!payload || !signature || extra) return null
  const expectedSignature = Buffer.from(sign(payload))
  const providedSignature = Buffer.from(signature)
  if (expectedSignature.length !== providedSignature.length || !timingSafeEqual(expectedSignature, providedSignature)) return null
  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString())
    if (session.expiresAt < Math.floor(Date.now() / 1000) || session.email !== process.env.APP_EMAIL) return null
    return session
  } catch {
    return null
  }
}
