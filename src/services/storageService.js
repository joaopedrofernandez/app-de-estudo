export const storageKey = 'enem-study-data'
export const schemaVersion = 1

export const subjectAreas = [
  {
    name: 'Linguagens, Códigos e suas Tecnologias',
    color: 'var(--text)',
    subjects: ['Português', 'Literatura', 'Interpretação de texto', 'Gramática', 'Língua estrangeira', 'Artes', 'Educação Física', 'Tecnologias da Comunicação']
  },
  {
    name: 'Matemática e suas Tecnologias',
    color: 'var(--text-soft)',
    subjects: ['Matemática básica', 'Aritmética', 'Frações', 'Razão e proporção', 'Regra de três', 'Porcentagem', 'Equações', 'Funções', 'Geometria plana', 'Geometria espacial', 'Geometria analítica', 'Estatística', 'Probabilidade', 'Análise combinatória', 'Matemática financeira', 'Progressões']
  },
  {
    name: 'Ciências da Natureza e suas Tecnologias',
    color: 'var(--text-faint)',
    subjects: ['Biologia', 'Química', 'Física']
  },
  {
    name: 'Ciências Humanas e suas Tecnologias',
    color: 'var(--text-soft)',
    subjects: ['História', 'Geografia', 'Filosofia', 'Sociologia']
  }
]

const starterLinks = [
  { id: 'link-inep', name: 'Portal do INEP', url: 'https://www.gov.br/inep/pt-br', category: 'Provas anteriores', description: 'Informações e publicações oficiais do instituto.' },
  { id: 'link-enem', name: 'Provas e gabaritos do ENEM', url: 'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos', category: 'Provas anteriores', description: 'Cadernos e gabaritos oficiais de edições anteriores.' },
  { id: 'link-khan', name: 'Khan Academy', url: 'https://pt.khanacademy.org/', category: 'Matemática', description: 'Aulas e exercícios gratuitos de diferentes áreas.' },
  { id: 'link-todamateria', name: 'Toda Matéria', url: 'https://www.todamateria.com.br/', category: 'Atualidades', description: 'Materiais de consulta para disciplinas do ensino médio.' },
  { id: 'link-brasil-escola', name: 'Brasil Escola', url: 'https://brasilescola.uol.com.br/', category: 'Atualidades', description: 'Conteúdos de apoio organizados por disciplina.' },
  { id: 'link-manual-redacao', name: 'Notícias e materiais do ENEM', url: 'https://www.gov.br/inep/pt-br/assuntos/noticias/enem', category: 'Redação', description: 'Publicações do INEP relacionadas ao exame.' }
]

export function createDefaultData() {
  return {
    schemaVersion,
    settings: {
      displayName: '',
      theme: 'light',
      pomodoroFocus: 25,
      pomodoroBreak: 5,
      pomodoroLongBreak: 15,
      notifications: false
    },
    topics: [],
    tasks: [],
    sessions: [],
    studyTimer: { running: false, startedAt: null, sessionStartedAt: null, elapsedSeconds: 0, subject: '', notes: '' },
    pomodoro: { running: false, mode: 'focus', deadline: null, remainingSeconds: 1500, cycles: 0 },
    readings: [],
    readingTimer: { running: false, startedAt: null, sessionStartedAt: null, elapsedSeconds: 0, material: '', pages: '', notes: '' },
    essays: [],
    links: starterLinks.map((link) => ({ ...link })),
    questionSets: [],
    simulations: []
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function validateData(value) {
  if (!isRecord(value) || !Number.isInteger(value.schemaVersion) || value.schemaVersion > schemaVersion) return false
  const collections = ['topics', 'tasks', 'sessions', 'readings', 'essays', 'links', 'questionSets', 'simulations']
  if (!collections.every((key) => Array.isArray(value[key]) && value[key].every((item) => isRecord(item) && typeof item.id === 'string' && item.id.length > 0) && new Set(value[key].map((item) => item.id)).size === value[key].length)) return false
  if (!isRecord(value.settings) || !isRecord(value.studyTimer) || !isRecord(value.pomodoro) || !isRecord(value.readingTimer)) return false
  if (typeof value.settings.displayName !== 'string' || !['light', 'dark'].includes(value.settings.theme) || typeof value.settings.notifications !== 'boolean') return false
  if (![value.settings.pomodoroFocus, value.settings.pomodoroBreak, value.settings.pomodoroLongBreak].every((item) => Number.isFinite(item) && item > 0)) return false
  if (!validTimer(value.studyTimer, 'subject') || !validTimer(value.readingTimer, 'material')) return false
  if (typeof value.pomodoro.running !== 'boolean' || !['focus', 'break', 'longBreak'].includes(value.pomodoro.mode) || !Number.isFinite(value.pomodoro.remainingSeconds) || value.pomodoro.remainingSeconds < 0 || !Number.isInteger(value.pomodoro.cycles) || value.pomodoro.cycles < 0) return false
  if (value.pomodoro.deadline !== null && !Number.isFinite(value.pomodoro.deadline)) return false
  if (value.pomodoro.running && !Number.isFinite(value.pomodoro.deadline)) return false
  if (!value.topics.every((item) => typeof item.title === 'string' && typeof item.subject === 'string' && ['Não iniciado', 'Em andamento', 'Concluído'].includes(item.status) && typeof item.notes === 'string' && typeof item.difficulty === 'string' && Array.isArray(item.links) && item.links.every((link) => typeof link === 'string'))) return false
  if (!value.tasks.every((item) => typeof item.title === 'string' && typeof item.subject === 'string' && validDateKey(item.date) && ['Baixa', 'Média', 'Alta'].includes(item.priority) && typeof item.done === 'boolean' && Number.isFinite(item.duration) && item.duration >= 0)) return false
  if (!value.sessions.every((item) => validDateKey(item.date) && Number.isFinite(item.duration) && item.duration >= 0 && typeof item.subject === 'string' && typeof item.notes === 'string')) return false
  if (!value.readings.every((item) => typeof item.material === 'string' && typeof item.date === 'string' && Number.isFinite(item.duration) && item.duration >= 0 && Number.isFinite(item.pages))) return false
  if (!value.essays.every((item) => typeof item.theme === 'string' && typeof item.text === 'string' && typeof item.createdAt === 'string' && typeof item.updatedAt === 'string' && ['Rascunho', 'Finalizada'].includes(item.status) && isRecord(item.scores) && isRecord(item.checklist) && ['c1', 'c2', 'c3', 'c4', 'c5'].every((key) => typeof item.checklist[key] === 'boolean' && (item.scores[key] === '' || [0, 40, 80, 120, 160, 200].includes(item.scores[key]))))) return false
  if (!value.links.every((item) => typeof item.name === 'string' && typeof item.description === 'string' && typeof item.url === 'string' && ['Matemática', 'Português', 'Redação', 'Biologia', 'Física', 'Química', 'História', 'Geografia', 'Filosofia', 'Sociologia', 'Atualidades', 'Provas anteriores'].includes(item.category) && safeExternalUrl(item.url))) return false
  if (!value.questionSets.every((item) => typeof item.subject === 'string' && validDateKey(item.date) && Number.isInteger(item.count) && item.count > 0 && Number.isInteger(item.correct) && item.correct >= 0 && item.correct <= item.count)) return false
  if (!value.simulations.every((item) => typeof item.name === 'string' && validDateKey(item.date) && Number.isInteger(item.count) && item.count > 0 && Number.isInteger(item.correct) && item.correct >= 0 && item.correct <= item.count)) return false
  return true
}

function validTimer(timer, detailKey) {
  return typeof timer.running === 'boolean' && (timer.startedAt === null || Number.isFinite(timer.startedAt)) && (timer.sessionStartedAt === null || typeof timer.sessionStartedAt === 'string') && Number.isFinite(timer.elapsedSeconds) && timer.elapsedSeconds >= 0 && typeof timer[detailKey] === 'string' && typeof timer.notes === 'string'
}

function safeExternalUrl(value) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

function validDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day, 12)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

function migrateData(value) {
  if (!isRecord(value) || !Number.isInteger(value.schemaVersion) || value.schemaVersion > schemaVersion) return null
  if (value.schemaVersion === schemaVersion) return validateData(value) ? value : null
  if (value.schemaVersion !== 0) return null
  const fallback = createDefaultData()
  const migrated = {
    ...fallback,
    ...value,
    schemaVersion,
    settings: { ...fallback.settings, ...(isRecord(value.settings) ? value.settings : {}) },
    studyTimer: { ...fallback.studyTimer, ...(isRecord(value.studyTimer) ? value.studyTimer : {}) },
    pomodoro: { ...fallback.pomodoro, ...(isRecord(value.pomodoro) ? value.pomodoro : {}) },
    readingTimer: { ...fallback.readingTimer, ...(isRecord(value.readingTimer) ? value.readingTimer : {}) }
  }
  for (const key of ['topics', 'tasks', 'sessions', 'readings', 'essays', 'links', 'questionSets', 'simulations']) if (!Array.isArray(migrated[key])) migrated[key] = fallback[key]
  return validateData(migrated) ? migrated : null
}

export function loadData() {
  const fallback = createDefaultData()
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return fallback
    const original = JSON.parse(raw)
    const saved = migrateData(original)
    if (!saved) return fallback
    if (saved.schemaVersion !== original.schemaVersion) saveData(saved)
    return { ...fallback, ...saved, settings: { ...fallback.settings, ...saved.settings } }
  } catch {
    return fallback
  }
}

export function saveData(data) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify({ ...data, schemaVersion }))
    return true
  } catch {
    return false
  }
}

export function validateBackup(value) {
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value)
    } catch {
      return null
    }
  }
  const validated = migrateData(value)
  return validated ? { ...createDefaultData(), ...validated, settings: { ...createDefaultData().settings, ...validated.settings } } : null
}

export function downloadBackup(data) {
  const blob = new Blob([JSON.stringify({ ...data, schemaVersion }, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `enem-study-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
