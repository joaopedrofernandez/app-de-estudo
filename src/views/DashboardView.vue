<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { AlarmClock, ArrowRight, BookOpen, CalendarDays, CircleCheck, Clock3, FilePenLine, Plus, Sparkles, Target, Zap } from '@lucide/vue'
import { formatDuration, localDateKey, useStudyData } from '../composables/useStudyData.js'

const data = useStudyData()
const router = useRouter()
const todayKey = localDateKey()
const weekStart = new Date()
weekStart.setDate(weekStart.getDate() - 6)
weekStart.setHours(0, 0, 0, 0)

const todaySessions = computed(() => data.sessions.filter((session) => session.date === todayKey))
const todaySeconds = computed(() => todaySessions.value.reduce((total, session) => total + Number(session.duration || 0), 0))
const weekStartKey = localDateKey(weekStart)
const weekSessions = computed(() => data.sessions.filter((session) => session.date >= weekStartKey && session.date <= todayKey))
const weekSeconds = computed(() => weekSessions.value.reduce((total, session) => total + Number(session.duration || 0), 0))
const todaysTasks = computed(() => data.tasks.filter((task) => task.date === todayKey).sort((a, b) => Number(a.done) - Number(b.done)))
const completedToday = computed(() => todaysTasks.value.filter((task) => task.done).length)
const questionCount = computed(() => data.questionSets.reduce((total, item) => total + Number(item.count || 0), 0))
const correctCount = computed(() => data.questionSets.reduce((total, item) => total + Number(item.correct || 0), 0))
const pendingCount = computed(() => data.tasks.filter((task) => !task.done).length)
const subjectBreakdown = computed(() => {
  const totals = new Map()
  for (const session of data.sessions) totals.set(session.subject || 'Estudo livre', (totals.get(session.subject || 'Estudo livre') || 0) + Number(session.duration || 0))
  return [...totals.entries()].map(([subject, seconds]) => ({ subject, seconds })).sort((a, b) => b.seconds - a.seconds).slice(0, 4)
})
const questionBreakdown = computed(() => {
  const totals = new Map()
  for (const result of data.questionSets) {
    const current = totals.get(result.subject) || { subject: result.subject, count: 0, correct: 0 }
    current.count += Number(result.count || 0)
    current.correct += Number(result.correct || 0)
    totals.set(result.subject, current)
  }
  return [...totals.values()].sort((a, b) => b.count - a.count).slice(0, 4)
})
const longestSubject = computed(() => subjectBreakdown.value[0]?.seconds || 1)
const weeklyBars = computed(() => Array.from({ length: 7 }, (_, index) => {
  const day = new Date()
  day.setDate(day.getDate() - (6 - index))
  const key = localDateKey(day)
  const seconds = data.sessions.filter((session) => session.date === key).reduce((sum, session) => sum + Number(session.duration || 0), 0)
  return { key, label: new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(day).replace('.', ''), hours: seconds / 3600 }
}))
const maxHours = computed(() => Math.max(1, ...weeklyBars.value.map((bar) => bar.hours)))
const motivational = computed(() => data.sessions.length ? 'Constância transforma pequenos passos em grandes resultados.' : 'Todo grande caminho começa com uma primeira sessão.')

function go(path) { router.push(path) }
function toggleTask(task) { task.done = !task.done }
</script>

<template>
  <div class="dashboard-page">
    <section class="welcome-row">
      <div>
        <div class="welcome-line"><span class="eyebrow">OLÁ, {{ (data.settings.displayName ||
          'ESTUDANTE').toLocaleUpperCase('pt-BR') }}</span><span class="welcome-spark">
            <Sparkles :size="14" />
          </span></div>
        <h2>Um passo de cada vez.</h2>
        <p>{{ motivational }}</p>
      </div>
      <button class="button button-primary welcome-action" type="button" @click="go('/ferramentas')">
        <Plus :size="17" /> Começar a estudar
      </button>
    </section>

    <section class="metric-grid" aria-label="Resumo de estudos">
      <article class="metric-card metric-card-primary">
        <div class="metric-top"><span class="metric-icon">
            <Clock3 :size="18" />
          </span><span class="metric-label">HOJE</span></div><strong>{{ formatDuration(todaySeconds) }}</strong>
        <p>Tempo de estudo</p><span class="metric-decoration">{{ todaySessions.length }} {{ todaySessions.length === 1 ?
          'sessão' : 'sessões' }}</span>
      </article>
      <article class="metric-card">
        <div class="metric-top"><span class="metric-icon metric-icon-mint">
            <Zap :size="18" />
          </span><span class="metric-label">ÚLTIMOS 7 DIAS</span></div><strong>{{ formatDuration(weekSeconds)
          }}</strong>
        <p>Tempo de estudo</p><span class="metric-decoration">{{ weekSessions.length }} sessões registradas</span>
      </article>
      <article class="metric-card">
        <div class="metric-top"><span class="metric-icon metric-icon-mint">
            <CircleCheck :size="18" />
          </span><span class="metric-label">NO TOTAL</span></div><strong>{{ data.sessions.length }}</strong>
        <p>Sessões concluídas</p><span class="metric-decoration">{{ formatDuration(data.sessions.reduce((sum, session) => sum + Number(session.duration || 0), 0)) }} registrados</span>
      </article>
      <article class="metric-card">
        <div class="metric-top"><span class="metric-icon metric-icon-peach">
            <Target :size="18" />
          </span><span class="metric-label">QUESTÕES</span></div><strong>{{ questionCount }}</strong>
        <p>{{ correctCount }} acertos registrados</p><span class="metric-decoration">{{ questionCount ?
          Math.round(correctCount / questionCount * 100) : 0 }}% de aproveitamento</span>
      </article>
      <article class="metric-card">
        <div class="metric-top"><span class="metric-icon metric-icon-lilac">
            <FilePenLine :size="18" />
          </span><span class="metric-label">REDAÇÕES</span></div><strong>{{ data.essays.length }}</strong>
        <p>Textos no seu histórico</p><span class="metric-decoration">{{data.essays.filter((essay) => essay.status ===
          'Finalizada').length }} finalizadas</span>
      </article>
    </section>

    <section class="dashboard-grid">
      <article class="surface-card weekly-card">
        <div class="section-heading">
          <div><span class="eyebrow">SEU RITMO</span>
            <h3>Últimos 7 dias</h3>
          </div><button class="text-link" type="button" @click="go('/historico')">Ver evolução
            <ArrowRight :size="15" />
          </button>
        </div>
        <div class="weekly-chart" role="img"
          :aria-label="`Gráfico de tempo estudado nos últimos sete dias. Total de ${formatDuration(weekSeconds)}.`">
          <div v-for="bar in weeklyBars" :key="bar.key" class="chart-column"><span class="chart-value">{{ bar.hours > 0
            ? `${Math.round(bar.hours * 10) / 10}h` : '' }}</span>
            <div class="bar-track">
              <div class="bar-fill" :class="{ 'bar-today': bar.key === todayKey }"
                :style="{ height: `${Math.max(bar.hours ? 8 : 2, bar.hours / maxHours * 100)}%` }"></div>
            </div><span class="chart-day">{{ bar.label }}</span>
          </div>
        </div>
        <div v-if="!data.sessions.length" class="chart-empty">
          <Clock3 :size="15" /> Suas sessões aparecerão aqui conforme você estuda.
        </div>
      </article>

      <article class="surface-card today-card">
        <div class="section-heading">
          <div><span class="eyebrow">PLANO DO DIA</span>
            <h3>Hoje <span class="count-pill">{{ completedToday }}/{{ todaysTasks.length }}</span></h3>
          </div><button class="icon-button small-icon" type="button" aria-label="Adicionar tarefa"
            @click="go('/planejamento')">
            <Plus :size="18" />
          </button>
        </div>
        <div v-if="todaysTasks.length" class="task-preview-list"><label v-for="task in todaysTasks.slice(0, 4)"
            :key="task.id" class="task-preview" :class="{ 'task-is-done': task.done }"><button class="checkbox-button"
              :aria-label="task.done ? 'Marcar como pendente' : 'Concluir tarefa'" type="button"
              @click="toggleTask(task)">
              <CircleCheck v-if="task.done" :size="19" /><span v-else></span>
            </button><span class="task-preview-copy"><b>{{ task.title }}</b><small>{{ task.subject || 'Estudo livre'
                }}<span v-if="task.duration"> · {{ task.duration }} min</span></small></span><span
              v-if="task.priority === 'Alta'" class="priority-mark" title="Prioridade alta"></span></label><button
            v-if="todaysTasks.length > 4" class="text-link all-tasks-link" type="button"
            @click="go('/planejamento')">Ver {{ todaysTasks.length - 4 }} tarefas a mais
            <ArrowRight :size="14" />
          </button></div>
        <div v-else class="empty-plan"><span class="empty-plan-icon">
            <CalendarDays :size="20" />
          </span><b>Seu dia está em aberto</b>
          <p>Planeje uma sessão curta para começar.</p><button class="text-link" type="button"
            @click="go('/planejamento')">Montar meu plano
            <ArrowRight :size="14" />
          </button>
        </div>
      </article>
    </section>

    <section class="dashboard-breakdown-grid">
      <article class="surface-card breakdown-card">
        <div class="section-heading"><div><span class="eyebrow">DISTRIBUIÇÃO</span><h3>Matérias estudadas</h3></div><button class="text-link" type="button" @click="go('/historico')">Detalhes <ArrowRight :size="14" /></button></div>
        <div v-if="subjectBreakdown.length" class="dashboard-subject-bars"><div v-for="item in subjectBreakdown" :key="item.subject" class="dashboard-subject-row"><span>{{ item.subject }}</span><i><b :style="{ width: `${item.seconds / longestSubject * 100}%` }"></b></i><strong>{{ formatDuration(item.seconds) }}</strong></div></div>
        <div v-else class="breakdown-empty"><BookOpen :size="16" /> Salve uma sessão para ver seu tempo por matéria.</div>
      </article>
      <article class="surface-card breakdown-card">
        <div class="section-heading"><div><span class="eyebrow">DESEMPENHO</span><h3>Acertos por matéria</h3></div><button class="text-link" type="button" @click="go('/questoes')">Ver questões <ArrowRight :size="14" /></button></div>
        <div v-if="questionBreakdown.length" class="dashboard-question-bars"><div v-for="item in questionBreakdown" :key="item.subject" class="dashboard-question-row"><span>{{ item.subject }}</span><i><b :style="{ width: `${item.count ? item.correct / item.count * 100 : 0}%` }"></b></i><strong>{{ item.count ? Math.round(item.correct / item.count * 100) : 0 }}%</strong></div></div>
        <div v-else class="breakdown-empty"><Target :size="16" /> Registre questões para acompanhar seu aproveitamento.</div>
      </article>
    </section>

    <section class="bottom-grid">
      <article class="surface-card quick-card">
        <div class="section-heading">
          <div><span class="eyebrow">PRÓXIMO PASSO</span>
            <h3>O que vamos fazer?</h3>
          </div>
        </div>
        <div class="quick-actions"><button class="quick-action" type="button" @click="go('/ferramentas')"><span
              class="quick-icon quick-violet">
              <AlarmClock :size="19" />
            </span><span><b>Iniciar cronômetro</b><small>Uma sessão com foco</small></span>
            <ArrowRight :size="16" />
          </button><button class="quick-action" type="button" @click="go('/questoes')"><span
              class="quick-icon quick-orange">
              <BookOpen :size="19" />
            </span><span><b>Resolver questões</b><small>Registre seu desempenho</small></span>
            <ArrowRight :size="16" />
          </button><button class="quick-action" type="button" @click="go('/redacao')"><span
              class="quick-icon quick-green">
              <FilePenLine :size="19" />
            </span><span><b>Escrever redação</b><small>Pratique sua argumentação</small></span>
            <ArrowRight :size="16" />
          </button></div>
      </article>
      <article class="focus-card">
        <div class="focus-card-shape focus-shape-one"></div>
        <div class="focus-card-shape focus-shape-two"></div><span class="focus-label">
          <Sparkles :size="14" /> PEQUENOS PASSOS, TODO DIA
        </span>
        <h3>Seu progresso é<br />feito de presença.</h3>
        <p>{{ pendingCount ? `Você tem ${pendingCount} ${pendingCount === 1 ? 'tarefa pendente' : 'tarefas pendentes'}
          no planejamento.` : 'A consistência vale mais que a pressa.' }}</p><button class="focus-link" type="button"
          @click="go('/planejamento')">{{ pendingCount ? 'Ver planejamento' : 'Planejar semana' }}
          <ArrowRight :size="15" />
        </button><span class="focus-decoration">ENEM<br />STUDY</span>
      </article>
    </section>
  </div>
</template>
