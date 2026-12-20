<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { AlarmClock, ArrowRight, BookOpen, Calculator, Check, CirclePause, CirclePlay, Clock3, Coffee, RotateCcw, Square, Timer, Volume2, VolumeX } from '@lucide/vue'
import { createId, formatDuration, localDateKey, useStudyData } from '../composables/useStudyData.js'
import { subjectAreas } from '../services/storageService.js'

const data = useStudyData()
const activeTool = ref('Foco')
const now = ref(Date.now())
const subjects = subjectAreas.flatMap((area) => area.subjects)
let ticker

const studyElapsed = computed(() => data.studyTimer.elapsedSeconds + (data.studyTimer.running && data.studyTimer.startedAt ? Math.floor((now.value - data.studyTimer.startedAt) / 1000) : 0))
const readerElapsed = computed(() => data.readingTimer.elapsedSeconds + (data.readingTimer.running && data.readingTimer.startedAt ? Math.floor((now.value - data.readingTimer.startedAt) / 1000) : 0))
const pomodoroRemaining = computed(() => data.pomodoro.running && data.pomodoro.deadline ? Math.max(0, Math.ceil((data.pomodoro.deadline - now.value) / 1000)) : data.pomodoro.remainingSeconds)
const pomodoroDuration = computed(() => (data.pomodoro.mode === 'focus' ? data.settings.pomodoroFocus : data.pomodoro.mode === 'longBreak' ? data.settings.pomodoroLongBreak : data.settings.pomodoroBreak) * 60)
const pomodoroProgress = computed(() => pomodoroDuration.value ? Math.max(0, Math.min(100, (1 - pomodoroRemaining.value / pomodoroDuration.value) * 100)) : 0)
const pomodoroLabel = computed(() => ({ focus: 'Concentração', break: 'Pausa curta', longBreak: 'Pausa longa' }[data.pomodoro.mode]))
const pomodoroClock = computed(() => `${String(Math.floor(pomodoroRemaining.value / 60)).padStart(2, '0')}:${String(pomodoroRemaining.value % 60).padStart(2, '0')}`)
const readerHistory = computed(() => data.readings.slice().reverse().slice(0, 4))

function startStudy() {
  if (!data.studyTimer.subject) return
  if (!data.studyTimer.sessionStartedAt) data.studyTimer.sessionStartedAt = new Date().toISOString()
  data.studyTimer.running = true
  data.studyTimer.startedAt = Date.now()
}
function pauseStudy() {
  if (!data.studyTimer.running) return
  data.studyTimer.elapsedSeconds = studyElapsed.value
  data.studyTimer.running = false
  data.studyTimer.startedAt = null
}
function resetStudy() {
  data.studyTimer.running = false
  data.studyTimer.startedAt = null
  data.studyTimer.sessionStartedAt = null
  data.studyTimer.elapsedSeconds = 0
  data.studyTimer.notes = ''
}
function saveStudy() {
  pauseStudy()
  if (studyElapsed.value < 1 || !data.studyTimer.sessionStartedAt) return
  const startAt = data.studyTimer.sessionStartedAt
  data.sessions.push({ id: createId(), date: localDateKey(new Date(startAt)), startAt, endAt: new Date().toISOString(), duration: studyElapsed.value, subject: data.studyTimer.subject, notes: data.studyTimer.notes.trim() })
  resetStudy()
}
function toggleStudy() { data.studyTimer.running ? pauseStudy() : startStudy() }

function durationFor(mode) {
  return (mode === 'focus' ? data.settings.pomodoroFocus : mode === 'longBreak' ? data.settings.pomodoroLongBreak : data.settings.pomodoroBreak) * 60
}
function advancePomodoro() {
  if (data.pomodoro.mode === 'focus') {
    data.pomodoro.cycles += 1
    data.pomodoro.mode = data.pomodoro.cycles % 4 === 0 ? 'longBreak' : 'break'
  } else {
    data.pomodoro.mode = 'focus'
  }
  data.pomodoro.running = false
  data.pomodoro.deadline = null
  data.pomodoro.remainingSeconds = durationFor(data.pomodoro.mode)
  if (data.settings.notifications && 'Notification' in window && Notification.permission === 'granted') new Notification('ENEM Study', { body: data.pomodoro.mode === 'focus' ? 'Sua pausa terminou. Hora de voltar ao foco.' : 'Bloco de foco concluído. Faça uma pausa.' })
}
function startPomodoro() {
  if (pomodoroRemaining.value <= 0) data.pomodoro.remainingSeconds = durationFor(data.pomodoro.mode)
  data.pomodoro.running = true
  data.pomodoro.deadline = Date.now() + data.pomodoro.remainingSeconds * 1000
}
function pausePomodoro() {
  if (!data.pomodoro.running) return
  data.pomodoro.remainingSeconds = pomodoroRemaining.value
  data.pomodoro.running = false
  data.pomodoro.deadline = null
}
function resetPomodoro() {
  data.pomodoro.running = false
  data.pomodoro.deadline = null
  data.pomodoro.remainingSeconds = durationFor(data.pomodoro.mode)
}
function nextPomodoro() {
  pausePomodoro()
  advancePomodoro()
}

function startReading() {
  if (!data.readingTimer.material.trim()) return
  if (!data.readingTimer.sessionStartedAt) data.readingTimer.sessionStartedAt = new Date().toISOString()
  data.readingTimer.running = true
  data.readingTimer.startedAt = Date.now()
}
function pauseReading() {
  if (!data.readingTimer.running) return
  data.readingTimer.elapsedSeconds = readerElapsed.value
  data.readingTimer.running = false
  data.readingTimer.startedAt = null
}
function saveReading() {
  pauseReading()
  if (!data.readingTimer.sessionStartedAt || readerElapsed.value < 1) return
  data.readings.push({ id: createId(), date: new Date(data.readingTimer.sessionStartedAt).toISOString(), endAt: new Date().toISOString(), duration: readerElapsed.value, material: data.readingTimer.material.trim(), pages: Number(data.readingTimer.pages) || 0, notes: data.readingTimer.notes.trim() })
  data.readingTimer.running = false
  data.readingTimer.startedAt = null
  data.readingTimer.sessionStartedAt = null
  data.readingTimer.elapsedSeconds = 0
  data.readingTimer.pages = ''
  data.readingTimer.notes = ''
}

const calculatorDisplay = ref('0')
const calculatorPrevious = ref(null)
const calculatorOperator = ref(null)
const calculatorFresh = ref(true)
const calculatorError = ref(false)
function calculatorDigit(value) {
  calculatorError.value = false
  if (calculatorFresh.value) calculatorDisplay.value = value === '.' ? '0.' : value
  else if (value === '.' && calculatorDisplay.value.includes('.')) return
  else calculatorDisplay.value = calculatorDisplay.value === '0' && value !== '.' ? value : calculatorDisplay.value + value
  calculatorFresh.value = false
}
function calculate(left, operator, right) {
  if (operator === '+') return left + right
  if (operator === '−') return left - right
  if (operator === '×') return left * right
  if (operator === '÷') return right === 0 ? null : left / right
  return right
}
function calculatorOperation(operator) {
  const value = Number(calculatorDisplay.value)
  if (calculatorOperator.value && !calculatorFresh.value) {
    const result = calculate(calculatorPrevious.value, calculatorOperator.value, value)
    if (result === null || !Number.isFinite(result)) return calculatorDisplay.value = 'Não é possível', calculatorError.value = true, calculatorFresh.value = true, void 0
    calculatorDisplay.value = String(Number(result.toPrecision(11)))
  } else calculatorPrevious.value = value
  calculatorPrevious.value = Number(calculatorDisplay.value)
  calculatorOperator.value = operator
  calculatorFresh.value = true
}
function calculatorEquals() {
  if (!calculatorOperator.value || calculatorFresh.value) return
  const result = calculate(calculatorPrevious.value, calculatorOperator.value, Number(calculatorDisplay.value))
  if (result === null || !Number.isFinite(result)) {
    calculatorDisplay.value = 'Não é possível'
    calculatorError.value = true
  } else calculatorDisplay.value = String(Number(result.toPrecision(11)))
  calculatorPrevious.value = null
  calculatorOperator.value = null
  calculatorFresh.value = true
}
function calculatorClear() {
  calculatorDisplay.value = '0'
  calculatorPrevious.value = null
  calculatorOperator.value = null
  calculatorFresh.value = true
  calculatorError.value = false
}

onMounted(() => {
  ticker = setInterval(() => {
    now.value = Date.now()
    if (data.pomodoro.running && data.pomodoro.deadline && now.value >= data.pomodoro.deadline) advancePomodoro()
  }, 250)
})
onUnmounted(() => clearInterval(ticker))
watch(() => [data.settings.pomodoroFocus, data.settings.pomodoroBreak, data.settings.pomodoroLongBreak], () => {
  if (!data.pomodoro.running) data.pomodoro.remainingSeconds = durationFor(data.pomodoro.mode)
})
</script>

<template>
  <section class="tools-view">
    <div class="page-intro"><div><span class="eyebrow">FOCO, RITMO E PAUSAS</span><h2>Ferramentas para estudar</h2><p>Escolha um jeito de começar. Seu tempo continua contando ao trocar de tela.</p></div><span class="intro-art intro-art-green"><AlarmClock :size="23" /></span></div>
    <div class="tool-tabs" role="tablist" aria-label="Ferramentas de estudo"><button v-for="tool in [{ name: 'Foco', icon: Timer }, { name: 'Pomodoro', icon: Coffee }, { name: 'Leitura', icon: BookOpen }, { name: 'Calculadora', icon: Calculator }]" :key="tool.name" class="tool-tab" :class="{ active: activeTool === tool.name }" type="button" role="tab" :aria-selected="activeTool === tool.name" @click="activeTool = tool.name"><component :is="tool.icon" :size="17" />{{ tool.name }}</button></div>

    <div v-if="activeTool === 'Foco'" class="focus-tool-layout"><article class="surface-card focus-timer-card"><span class="eyebrow">CRONÔMETRO DE ESTUDO</span><div class="focus-timer-face" :class="{ 'timer-running': data.studyTimer.running }"><span>{{ String(Math.floor(studyElapsed / 3600)).padStart(2, '0') }}</span><i>:</i><span>{{ String(Math.floor(studyElapsed / 60) % 60).padStart(2, '0') }}</span><i>:</i><span>{{ String(studyElapsed % 60).padStart(2, '0') }}</span></div><p class="timer-context">{{ data.studyTimer.running ? 'Sua sessão está em andamento' : studyElapsed ? 'Sessão pausada. Retome quando quiser.' : 'Reserve este tempo para aprender.' }}</p><div class="timer-subject-row"><label class="field-label">Matéria desta sessão<select v-model="data.studyTimer.subject" class="text-input" :disabled="data.studyTimer.running"><option value="">Escolha uma matéria</option><option v-for="subject in subjects" :key="subject">{{ subject }}</option></select></label></div><label class="field-label timer-note-field">Observações<textarea v-model="data.studyTimer.notes" class="text-input textarea-small" rows="2" placeholder="O que você está estudando hoje?"></textarea></label><div class="timer-buttons"><button class="button button-primary timer-main-button" type="button" :disabled="!data.studyTimer.subject" @click="toggleStudy"><CirclePause v-if="data.studyTimer.running" :size="19" /><CirclePlay v-else :size="19" />{{ data.studyTimer.running ? 'Pausar sessão' : studyElapsed ? 'Continuar estudando' : 'Iniciar sessão' }}</button><button v-if="studyElapsed && !data.studyTimer.running" class="button button-soft" type="button" @click="saveStudy"><Check :size="17" /> Finalizar e salvar</button><button v-if="studyElapsed" class="icon-button" type="button" aria-label="Reiniciar cronômetro" @click="resetStudy"><RotateCcw :size="17" /></button></div></article><aside class="tool-side-column"><article class="tool-tip-card"><span class="tool-tip-icon"><Clock3 :size="18" /></span><span class="eyebrow">UM LEMBRETE</span><h3>Comece pequeno.</h3><p>Até 20 minutos de atenção total já contam. Você pode ajustar seu plano conforme avança.</p></article><article class="surface-card recent-tool-sessions"><div class="section-heading"><div><span class="eyebrow">SESSÕES RECENTES</span><h3>Seu histórico</h3></div></div><div v-if="data.sessions.length" class="compact-history"><div v-for="session in data.sessions.slice().reverse().slice(0, 3)" :key="session.id"><span class="recent-session-dot"></span><span><b>{{ session.subject }}</b><small>{{ new Date(session.date).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }) }}</small></span><strong>{{ formatDuration(session.duration) }}</strong></div></div><p v-else class="inline-empty">Quando salvar uma sessão, ela aparece aqui.</p></article></aside></div>

    <div v-else-if="activeTool === 'Pomodoro'" class="pomodoro-layout"><article class="surface-card pomodoro-card"><span class="eyebrow">TÉCNICA POMODORO</span><div class="pomodoro-cycle-label"><span class="pomodoro-status-dot" :class="{ 'pomodoro-status-active': data.pomodoro.running }"></span>{{ pomodoroLabel }} <span class="pomodoro-cycle-count">Ciclo {{ data.pomodoro.cycles + 1 }}</span></div><div class="pomodoro-clock-wrap"><svg class="pomodoro-ring" viewBox="0 0 260 260" aria-hidden="true"><circle class="pomodoro-ring-track" cx="130" cy="130" r="116" /><circle class="pomodoro-ring-progress" cx="130" cy="130" r="116" :style="{ strokeDashoffset: `${728.85 * (1 - pomodoroProgress / 100)}` }" /></svg><div class="pomodoro-clock"><b>{{ pomodoroClock }}</b><span>{{ data.pomodoro.running ? 'MANTENHA O FOCO' : 'PRONTO QUANDO VOCÊ ESTIVER' }}</span></div></div><div class="pomodoro-actions"><button class="button button-primary" type="button" @click="data.pomodoro.running ? pausePomodoro() : startPomodoro()"><CirclePause v-if="data.pomodoro.running" :size="18" /><CirclePlay v-else :size="18" />{{ data.pomodoro.running ? 'Pausar' : 'Iniciar foco' }}</button><button class="button button-soft" type="button" @click="resetPomodoro"><RotateCcw :size="16" /> Reiniciar</button><button class="button button-quiet" type="button" @click="nextPomodoro"><ArrowRight :size="16" /> Próxima etapa</button></div><p class="pomodoro-presets"><span><i class="preset-focus"></i>{{ data.settings.pomodoroFocus }} min foco</span><span><i class="preset-break"></i>{{ data.settings.pomodoroBreak }} min pausa</span><span><i class="preset-long"></i>{{ data.settings.pomodoroLongBreak }} min longa</span><RouterLink to="/configuracoes">Personalizar</RouterLink></p></article><aside class="pomodoro-side"><div class="pomodoro-quote"><span class="eyebrow">IDEIA DO MÉTODO</span><h3>Uma coisa de cada vez.</h3><p>Concentre-se em uma tarefa e permita-se descansar entre os ciclos.</p><div class="pomodoro-stage"><span>01</span><b>Concentre-se</b><i></i><span>02</span><b>Descanse</b><i></i><span>03</span><b>Repita</b></div></div><div v-if="data.settings.notifications" class="notification-status"><Volume2 :size="15" /> Notificações ativadas quando permitidas no navegador.</div></aside></div>

    <div v-else-if="activeTool === 'Leitura'" class="reading-layout"><article class="surface-card reading-timer-card"><span class="eyebrow">TEMPO DE LEITURA</span><div class="reading-timer-display">{{ String(Math.floor(readerElapsed / 3600)).padStart(2, '0') }}<i>:</i>{{ String(Math.floor(readerElapsed / 60) % 60).padStart(2, '0') }}<i>:</i>{{ String(readerElapsed % 60).padStart(2, '0') }}</div><label class="field-label">Livro ou material<input v-model="data.readingTimer.material" class="text-input" :disabled="data.readingTimer.running" placeholder="Ex.: Quarto de despejo" /></label><div class="form-row reading-detail-row"><label class="field-label">Páginas lidas<input v-model="data.readingTimer.pages" class="text-input" type="number" min="0" placeholder="0" /></label><label class="field-label">Anotações<input v-model="data.readingTimer.notes" class="text-input" placeholder="Pontos para retomar" /></label></div><div class="timer-buttons"><button class="button button-primary" type="button" :disabled="!data.readingTimer.material.trim()" @click="data.readingTimer.running ? pauseReading() : startReading()"><CirclePause v-if="data.readingTimer.running" :size="18" /><CirclePlay v-else :size="18" />{{ data.readingTimer.running ? 'Pausar leitura' : readerElapsed ? 'Continuar leitura' : 'Começar a ler' }}</button><button v-if="readerElapsed && !data.readingTimer.running" class="button button-soft" type="button" @click="saveReading"><Check :size="17" /> Salvar leitura</button></div><div v-if="readerElapsed" class="reading-save-hint"><Clock3 :size="14" /> {{ formatDuration(readerElapsed) }} acumulados nesta leitura</div></article><aside class="surface-card reading-history-card"><div class="section-heading"><div><span class="eyebrow">SEU HÁBITO</span><h3>Leituras recentes</h3></div><BookOpen :size="17" /></div><div v-if="readerHistory.length" class="reading-history-list"><article v-for="reading in readerHistory" :key="reading.id"><span class="reading-history-icon"><BookOpen :size="17" /></span><div><b>{{ reading.material }}</b><small>{{ new Date(reading.date).toLocaleDateString('pt-BR') }}<span v-if="reading.pages"> · {{ reading.pages }} páginas</span></small></div><strong>{{ formatDuration(reading.duration) }}</strong></article></div><div v-else class="empty-state compact-empty"><span class="empty-state-icon"><BookOpen :size="20" /></span><b>Uma página de cada vez</b><p>Suas leituras vão ficar reunidas aqui.</p></div></aside></div>

    <div v-else class="calculator-layout"><article class="surface-card calculator-card"><div class="calculator-title"><span class="calculator-icon"><Calculator :size="18" /></span><div><span class="eyebrow">CALCULADORA</span><h3>Contas do dia a dia</h3></div></div><div class="calculator-display" :class="{ 'calculator-display-error': calculatorError }"><span>{{ calculatorOperator && !calculatorFresh ? `${calculatorPrevious} ${calculatorOperator}` : '' }}</span><b>{{ calculatorDisplay }}</b></div><div class="calculator-keypad"><button class="calc-key calc-key-muted" type="button" @click="calculatorClear">AC</button><button class="calc-key calc-key-muted" type="button" @click="calculatorDisplay = String(Number(calculatorDisplay) / 100); calculatorFresh = true">%</button><button class="calc-key calc-key-muted" type="button" @click="calculatorDisplay = String(Number(calculatorDisplay) * -1)">+/−</button><button class="calc-key calc-key-operator" type="button" @click="calculatorOperation('÷')">÷</button><button v-for="key in ['7', '8', '9']" :key="key" class="calc-key" type="button" @click="calculatorDigit(key)">{{ key }}</button><button class="calc-key calc-key-operator" type="button" @click="calculatorOperation('×')">×</button><button v-for="key in ['4', '5', '6']" :key="key" class="calc-key" type="button" @click="calculatorDigit(key)">{{ key }}</button><button class="calc-key calc-key-operator" type="button" @click="calculatorOperation('−')">−</button><button v-for="key in ['1', '2', '3']" :key="key" class="calc-key" type="button" @click="calculatorDigit(key)">{{ key }}</button><button class="calc-key calc-key-operator" type="button" @click="calculatorOperation('+')">+</button><button class="calc-key calc-key-zero" type="button" @click="calculatorDigit('0')">0</button><button class="calc-key" type="button" @click="calculatorDigit('.')">,</button><button class="calc-key calc-key-equals" type="button" @click="calculatorEquals">=</button></div><p class="calculator-footnote">Para cálculos simples, sem precisar sair dos estudos.</p></article></div>
  </section>
</template>
