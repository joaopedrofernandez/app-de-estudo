import { randomBytes, scrypt } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(scrypt)

async function readPassword() {
  if (!process.stdin.isTTY || !process.stdin.setRawMode) throw new Error('Execute este comando em um terminal interativo para ocultar a senha.')
  process.stdout.write('Senha para gerar o hash: ')
  process.stdin.setRawMode(true)
  process.stdin.setEncoding('utf8')
  process.stdin.resume()
  return new Promise((resolve, reject) => {
    let password = ''
    const finish = (value) => {
      process.stdin.setRawMode(false)
      process.stdin.pause()
      process.stdin.removeListener('data', onData)
      process.stdout.write('\n')
      resolve(value)
    }
    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === '\u0003') {
          process.stdin.setRawMode(false)
          process.stdin.pause()
          process.stdin.removeListener('data', onData)
          reject(new Error('Geração cancelada.'))
          return
        }
        if (character === '\r' || character === '\n') {
          finish(password)
          return
        }
        if (character === '\u007f' || character === '\b') password = password.slice(0, -1)
        else password += character
      }
    }
    process.stdin.on('data', onData)
  })
}

try {
  const password = await readPassword()
  if (password.length < 12) throw new Error('Use uma senha com pelo menos 12 caracteres.')
  const salt = randomBytes(16)
  const key = await derive(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
  process.stdout.write(`APP_PASSWORD_HASH=scrypt:16384:8:1:${salt.toString('base64url')}:${key.toString('base64url')}\n`)
} catch (error) {
  process.stderr.write(`${error.message}\n`)
  process.exitCode = 1
}
