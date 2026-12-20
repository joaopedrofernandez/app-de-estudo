export async function checkSession() {
  try {
    const response = await fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' })
    if (!response.ok) return null
    return await response.json()
  } catch {
    return null
  }
}

export async function login(email, password) {
  const response = await fetch('/api/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Não foi possível entrar.')
  return result
}

export async function logout() {
  const response = await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' })
  if (!response.ok) throw new Error('Não foi possível encerrar a sessão. Tente novamente.')
}
