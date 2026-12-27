<script setup>
import { computed, ref } from 'vue'
import { ArrowDownRight, ArrowUpRight, BarChart3, BookOpen, CalendarDays, Clock3, FilePenLine, Target, Trophy } from '@lucide/vue'
import { formatDuration, localDateKey, useStudyData } from '../composables/useStudyData.js'
import { subjectAreas } from '../services/storageService.js'

const data = useStudyData()
const selectedPeriod = ref('7 dias')
const selectedSubject = ref('Todas')
const periods = ['7 dias', '30 dias', 'Tudo']
const allSubjects = subjectAreas.flatMap((area) => area.subjects)
const todayKey = localDateKey()

const periodStartKey = computed(() => {
  if (selectedPeriod.value === 'Tudo') return '0000-00-00'
  const start = new Date(`${todayKey}T12:00:00`)
  start.setDate(start.getDate() - (selectedPeriod.value === '7 dias' ? 6 : 29))
  return localDateKey(start)
})

const filteredSessions = computed(() => {
  return data.sessions.filter((session) => session.date >= periodStartKey.value && session.date <= todayKey && (selectedSubject.value === 'Todas' || session.subject === selectedSubject.value)).slice().sort((a, b) => b.date.localeCompare(a.date))
})
const totalTime = computed(() => filteredSessions.value.reduce((sum, session) => sum + Number(session.duration || 0), 0))
const subjectTime = computed(() => {
  const totals = new Map()
  for (const session of filteredSessions.value) totals.set(session.subject || 'Estudo livre', (totals.get(session.subject || 'Estudo livre') || 0) + Number(session.duration || 0))
  return [...totals.entries()].map(([subject, seconds]) => ({ subject, seconds })).sort((a, b) => b.seconds - a.seconds)
})
const chartBars = computed(() => {
  if (selectedPeriod.value === '7 dias') return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${todayKey}T12:00:00`)
    date.setDate(date.getDate() - (6 - index))
    const key = localDateKey(date)
    const seconds = filteredSessions.value.filter((session) => session.date === key).reduce((sum, session) => sum + Number(session.duration || 0), 0)
    return { key, date, seconds }
  })
  if (selectedPeriod.value === '30 dias') {
    const start = new Date(`${todayKey}T12:00:00`)
    start.setDate(start.getDate() - 29)
    return Array.from({ length: 10 }, (_, index) => {
      const date = new Date(start)
      date.setDate(date.getDate() + index * 3)
      const end = new Date(date)
      end.setDate(end.getDate() + 2)
      const startKey = localDateKey(date)
      const endKey = localDateKey(end) > todayKey ? todayKey : localDateKey(end)
      const seconds = filteredSessions.value.filter((session) => session.date >= startKey && session.date <= endKey).reduce((sum, session) => sum + Number(session.duration || 0), 0)
      return { key: startKey, date, seconds }
    })
  }
  const start = new Date()
  start.setDate(1)
  start.setHours(12, 0, 0, 0)
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth() - 11 + index, 1, 12)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const seconds = filteredSessions.value.filter((session) => session.date.startsWith(key)).reduce((sum, session) => sum + Number(session.duration || 0), 0)
    return { key, date, seconds }
  })
})
const maxSeconds = computed(() => Math.max(1, ...chartBars.value.map((bar) => bar.seconds)))
const questionTotals = computed(() => data.questionSets.filter((item) => item.date >= periodStartKey.value && item.date <= todayKey && (selectedSubject.value === 'Todas' || item.subject === selectedSubject.value)).reduce((result, item) => ({ count: result.count + Number(item.count || 0), correct: result.correct + Number(item.correct || 0) }), { count: 0, correct: 0 }))
const filteredEssays = computed(() => data.essays.filter((essay) => {
  const date = new Date(essay.createdAt)
  if (Number.isNaN(date.getTime())) return false
  const key = localDateKey(date)
  return key >= periodStartKey.value && key <= todayKey
}))
const finishedEssays = computed(() => filteredEssays.value.filter((essay) => essay.status === 'Finalizada').length)
const weeklyAverage = computed(() => {
  let days = selectedPeriod.value === '7 dias' ? 7 : selectedPeriod.value === '30 dias' ? 30 : 1
  if (selectedPeriod.value === 'Tudo' && filteredSessions.value.length) {
    const earliest = filteredSessions.value.reduce((minimum, session) => session.date < minimum ? session.date : minimum, todayKey)
    days = Math.max(1, Math.floor((new Date(`${todayKey}T12:00:00`) - new Date(`${earliest}T12:00:00`)) / 86400000) + 1)
  }
  return Math.round(totalTime.value / 60 / days)
})

function chartLabel(bar) {
  return selectedPeriod.value === 'Tudo' ? new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(bar.date).replace('.', '') : selectedPeriod.value === '7 dias' ? new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(bar.date).replace('.', '') : `${bar.date.getDate()}–${Math.min(bar.date.getDate() + 2, new Date(bar.date.getFullYear(), bar.date.getMonth() + 1, 0).getDate())}`
}

function chartDuration(seconds) {
  if (!seconds) return ''
  if (seconds < 60) return `${Math.round(seconds)}s`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours}h${String(rest).padStart(2, '0')}` : `${hours}h`
}
</script>

<template>
  <section class="history-view">
    <div class="page-intro">
      <div><span class="eyebrow">OLHE O QUANTO VOCÊ JÁ CAMINHOU</span>
        <h2>Sua evolução, com clareza</h2>
        <p>Números reais das sessões e questões que você registrou.</p>
      </div><span class="intro-art intro-art-lilac">
        <Trophy :size="22" />
      </span>
    </div>
    <div class="history-controls">
      <div class="filter-pills history-period-pills"><button v-for="period in periods" :key="period" class="filter-pill"
          :class="{ active: selectedPeriod === period }" type="button" @click="selectedPeriod = period">{{ period
          }}</button></div><label class="history-subject-filter"><span>Matéria</span><select v-model="selectedSubject"
          class="text-input">
          <option>Todas</option>
          <option v-for="subject in allSubjects" :key="subject">{{ subject }}</option>
        </select></label>
    </div>
    <section class="history-metric-grid">
      <article class="surface-card history-metric"><span class="history-metric-icon">
          <Clock3 :size="18" />
        </span><span class="eyebrow">TEMPO DE ESTUDO</span><b>{{ formatDuration(totalTime) }}</b><small>{{
          filteredSessions.length }} sessões no período</small></article>
      <article class="surface-card history-metric"><span class="history-metric-icon history-icon-mint">
          <BarChart3 :size="18" />
        </span><span class="eyebrow">MÉDIA DIÁRIA</span><b>{{ weeklyAverage }}<small
            class="history-unit">min</small></b><small>considerando o período escolhido</small></article>
      <article class="surface-card history-metric"><span class="history-metric-icon history-icon-orange">
          <Target :size="18" />
        </span><span class="eyebrow">QUESTÕES</span><b>{{ questionTotals.count }}</b><small>{{ questionTotals.count ?
          Math.round(questionTotals.correct / questionTotals.count * 100) : 0 }}% de acertos registrados</small>
      </article>
      <article class="surface-card history-metric"><span class="history-metric-icon history-icon-rose">
          <FilePenLine :size="18" />
        </span><span class="eyebrow">REDAÇÕES</span><b>{{ filteredEssays.length }}</b><small>{{ finishedEssays }} marcadas como finalizadas</small></article>
    </section>
    <div class="history-charts-layout">
      <article class="surface-card time-chart-card">
        <div class="section-heading">
          <div><span class="eyebrow">TEMPO REGISTRADO</span>
            <h3>{{ selectedPeriod === 'Tudo' ? 'Evolução mensal' : 'Sua rotina de estudos' }}</h3>
          </div><span class="chart-legend"><i></i> Tempo de estudo</span>
        </div>
        <div v-if="filteredSessions.length" class="history-chart" role="img"
          :aria-label="`Tempo registrado ${selectedPeriod.toLowerCase()}, total ${formatDuration(totalTime)}.`">
          <div v-for="bar in chartBars" :key="bar.key" class="history-chart-column"><span class="history-chart-value"
              :title="bar.seconds ? formatDuration(bar.seconds) : undefined">{{ chartDuration(bar.seconds) }}</span>
            <div class="history-chart-track"><i
                :style="{ height: `${Math.max(bar.seconds ? 7 : 2, bar.seconds / maxSeconds * 100)}%` }"></i></div>
            <span>{{ chartLabel(bar) }}</span>
          </div>
        </div>
        <div v-else class="empty-state chart-empty-state"><span class="empty-state-icon">
            <BarChart3 :size="20" />
          </span><b>A primeira sessão abre caminho</b>
          <p>Quando você registrar estudos, o gráfico mostra seu ritmo aqui.</p>
        </div>
      </article>
      <article class="surface-card subject-time-card">
        <div class="section-heading">
          <div><span class="eyebrow">DISTRIBUIÇÃO</span>
            <h3>Tempo por matéria</h3>
          </div>
          <BookOpen :size="17" />
        </div>
        <div v-if="subjectTime.length" class="subject-time-list">
          <div v-for="(item, index) in subjectTime.slice(0, 7)" :key="item.subject" class="subject-time-row"><span
              class="subject-time-rank">0{{ index + 1 }}</span><span class="subject-time-copy"><b>{{ item.subject
                }}</b><span class="subject-time-track"><i
                  :style="{ width: `${item.seconds / subjectTime[0].seconds * 100}%` }"></i></span></span><strong>{{
                    formatDuration(item.seconds) }}</strong></div>
        </div>
        <div v-else class="empty-state compact-empty"><span class="empty-state-icon">
            <BookOpen :size="20" />
          </span><b>Suas matérias aparecem aqui</b>
          <p>Salve uma sessão com a matéria estudada para acompanhar sua distribuição.</p>
        </div>
      </article>
    </div>
    <article class="surface-card history-sessions-card">
      <div class="section-heading">
        <div><span class="eyebrow">ATIVIDADE RECENTE</span>
          <h3>Sessões de estudo</h3>
        </div><span class="session-count-label">{{ filteredSessions.length }} registros</span>
      </div>
      <div v-if="filteredSessions.length" class="history-session-list">
        <article v-for="session in filteredSessions.slice(0, 12)" :key="session.id" class="history-session-row"><span
            class="history-session-icon">
            <Clock3 :size="16" />
          </span><span class="history-session-main"><b>{{ session.subject || 'Estudo livre' }}</b><small>{{ new
            Date(`${session.date}T12:00:00`).toLocaleDateString('pt-BR', {
              weekday: 'long', day: 'numeric', month:
              'long' }) }}<span v-if="session.notes"> · {{ session.notes }}</span></small></span><strong>{{
                formatDuration(session.duration) }}</strong></article>
      </div>
      <div v-else class="inline-empty">Nenhuma sessão encontrada para este período e matéria.</div>
    </article>
  </section>
</template>
