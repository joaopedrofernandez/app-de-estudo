<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { CalendarDays, CircleCheck, Clock3, Plus } from '@lucide/vue'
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
const questionAccuracy = computed(() => questionCount.value ? Math.round(correctCount.value / questionCount.value * 100) : 0)
const completedEssays = computed(() => data.essays.filter((essay) => essay.status === 'Finalizada').length)
const totalSeconds = computed(() => data.sessions.reduce((total, session) => total + Number(session.duration || 0), 0))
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
        <span class="eyebrow">OLÁ, {{ (data.settings.displayName || 'ESTUDANTE').toLocaleUpperCase('pt-BR') }}</span>
        <h2>Um passo de cada vez.</h2>
        <p>{{ motivational }}</p>
      </div>
      <button class="button button-primary welcome-action" type="button" @click="go('/ferramentas')">
        <Plus :size="17" /> Começar a estudar
      </button>
    </section>

    <section class="home-summary" aria-label="Resumo de estudos">
      <article class="summary-today">
        <span class="summary-label">HOJE</span>
        <strong>{{ formatDuration(todaySeconds) }}</strong>
        <p>{{ todaySessions.length }} {{ todaySessions.length === 1 ? 'sessão de estudo' : 'sessões de estudo' }}</p>
      </article>
      <div class="summary-grid">
        <article class="summary-cell">
          <span class="summary-label">ÚLTIMOS 7 DIAS</span>
          <strong>{{ formatDuration(weekSeconds) }}</strong>
          <small>{{ weekSessions.length }} sessões registradas</small>
        </article>
        <article class="summary-cell">
          <span class="summary-label">QUESTÕES</span>
          <strong>{{ questionCount }}</strong>
          <small>{{ correctCount }} acertos · {{ questionAccuracy }}%</small>
        </article>
        <article class="summary-cell">
          <span class="summary-label">REDAÇÕES</span>
          <strong>{{ data.essays.length }}</strong>
          <small>{{ completedEssays }} finalizadas</small>
        </article>
        <article class="summary-cell">
          <span class="summary-label">SESSÕES TOTAIS</span>
          <strong>{{ data.sessions.length }}</strong>
          <small>{{ formatDuration(totalSeconds) }} registrados</small>
        </article>
      </div>
    </section>

    <section class="dashboard-grid">
      <article class="surface-card today-card">
        <div class="section-heading">
          <div><span class="eyebrow">PLANO DO DIA</span>
            <h3>Hoje <span class="count-pill">{{ completedToday }}/{{ todaysTasks.length }}</span></h3>
          </div>
          <button class="icon-button small-icon" type="button" aria-label="Adicionar tarefa"
            @click="go('/planejamento')">
            <Plus :size="18" />
          </button>
        </div>
        <div v-if="todaysTasks.length" class="task-preview-list">
          <label v-for="task in todaysTasks.slice(0, 4)" :key="task.id" class="task-preview"
            :class="{ 'task-is-done': task.done }">
            <button class="checkbox-button" :aria-label="task.done ? 'Marcar como pendente' : 'Concluir tarefa'"
              type="button" @click="toggleTask(task)">
              <CircleCheck v-if="task.done" :size="19" /><span v-else></span>
            </button>
            <span class="task-preview-copy"><b>{{ task.title }}</b><small>{{ task.subject || 'Estudo livre'
                }}<span v-if="task.duration"> · {{ task.duration }} min</span></small></span>
            <span v-if="task.priority === 'Alta'" class="priority-mark" title="Prioridade alta"></span>
          </label>
          <button v-if="todaysTasks.length > 4" class="text-link all-tasks-link" type="button"
            @click="go('/planejamento')">Ver {{ todaysTasks.length - 4 }} tarefas a mais</button>
        </div>
        <div v-else class="empty-plan">
          <span class="empty-plan-icon"><CalendarDays :size="20" /></span>
          <b>Seu dia está em aberto</b>
          <p>Planeje uma sessão curta para começar.</p>
          <button class="text-link" type="button" @click="go('/planejamento')">Montar meu plano</button>
        </div>
      </article>

      <article class="surface-card weekly-card">
        <div class="section-heading">
          <div><span class="eyebrow">SEU RITMO</span>
            <h3>Últimos 7 dias</h3>
          </div>
          <button class="text-link" type="button" @click="go('/historico')">Ver evolução</button>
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
    </section>
  </div>
</template>
