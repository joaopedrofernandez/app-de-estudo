<script setup>
import { computed, reactive, ref } from 'vue'
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Pencil, Plus, Trash2 } from '@lucide/vue'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import { createId, localDateKey, useStudyData } from '../composables/useStudyData.js'
import { subjectAreas } from '../services/storageService.js'

const data = useStudyData()
const today = localDateKey()
const activeView = ref('Hoje')
const selectedDate = ref(today)
const monthCursor = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
const editingId = ref(null)
const formOpen = ref(false)
const pendingDelete = ref(null)
const subjects = subjectAreas.flatMap((area) => area.subjects)
const emptyDraft = () => ({ title: '', subject: '', date: today, priority: 'Média', duration: 45, done: false })
const draft = reactive(emptyDraft())

const monthTitle = computed(() => new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(monthCursor.value))
const calendarCells = computed(() => {
  const year = monthCursor.value.getFullYear()
  const month = monthCursor.value.getMonth()
  const days = new Date(year, month + 1, 0).getDate()
  const offset = new Date(year, month, 1).getDay()
  return [...Array(offset).fill(null), ...Array.from({ length: days }, (_, index) => {
    const date = new Date(year, month, index + 1)
    return { day: index + 1, key: localDateKey(date) }
  })]
})
const scopedTasks = computed(() => {
  const now = new Date(`${today}T00:00:00`)
  const weekEnd = new Date(now)
  weekEnd.setDate(weekEnd.getDate() + (6 - now.getDay()))
  return data.tasks.filter((task) => {
    if (activeView.value === 'Hoje') return task.date === today
    if (activeView.value === 'Próximos dias') return task.date > today && task.date <= localDateKey(weekEnd)
    if (activeView.value === 'Semana') return task.date >= localDateKey(new Date(now.getTime() - now.getDay() * 86400000)) && task.date <= localDateKey(weekEnd)
    if (activeView.value === 'Calendário') return task.date === selectedDate.value
    return true
  }).slice().sort((a, b) => a.date.localeCompare(b.date) || Number(a.done) - Number(b.done))
})
const completedTasks = computed(() => scopedTasks.value.filter((task) => task.done).length)

function countOn(date) { return data.tasks.filter((task) => task.date === date).length }
function previousMonth() { monthCursor.value = new Date(monthCursor.value.getFullYear(), monthCursor.value.getMonth() - 1, 1) }
function nextMonth() { monthCursor.value = new Date(monthCursor.value.getFullYear(), monthCursor.value.getMonth() + 1, 1) }
function openCreate(date = today) {
  Object.assign(draft, emptyDraft(), { date })
  editingId.value = null
  formOpen.value = true
}
function editTask(task) {
  Object.assign(draft, task)
  editingId.value = task.id
  formOpen.value = true
}
function saveTask() {
  if (!draft.title.trim()) return
  const value = { ...draft, title: draft.title.trim(), duration: Math.max(0, Number(draft.duration) || 0) }
  if (editingId.value) Object.assign(data.tasks.find((task) => task.id === editingId.value), value)
  else data.tasks.push({ ...value, id: createId(), createdAt: new Date().toISOString() })
  formOpen.value = false
}
function removeTask() {
  const index = data.tasks.findIndex((task) => task.id === pendingDelete.value?.id)
  if (index >= 0) data.tasks.splice(index, 1)
  pendingDelete.value = null
}
function formatDate(date) {
  if (date === today) return 'Hoje'
  const target = new Date(`${date}T12:00:00`)
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).format(target).replace('.', '')
}
</script>

<template>
  <section class="planning-view">
    <div class="page-intro planning-intro"><div><span class="eyebrow">UM PLANO QUE CABE NA SUA ROTINA</span><h2>Organize sua semana</h2><p>Um pouco de intenção ajuda cada sessão a render melhor.</p></div><button class="button button-primary" type="button" @click="openCreate()"><Plus :size="17" /> Nova tarefa</button></div>
    <div class="planning-layout">
      <div class="planning-main">
        <div class="planning-tabs" role="tablist" aria-label="Filtro de tarefas"><button v-for="view in ['Hoje', 'Próximos dias', 'Semana', 'Todas']" :key="view" class="planning-tab" :class="{ active: activeView === view }" type="button" role="tab" :aria-selected="activeView === view" @click="activeView = view">{{ view }}<span v-if="view === 'Hoje' && data.tasks.filter((task) => task.date === today && !task.done).length" class="tab-count">{{ data.tasks.filter((task) => task.date === today && !task.done).length }}</span></button></div>
        <div class="task-list-heading"><div><h3>{{ activeView === 'Calendário' ? formatDate(selectedDate) : activeView }}</h3><p>{{ completedTasks }} de {{ scopedTasks.length }} {{ scopedTasks.length === 1 ? 'concluída' : 'concluídas' }}</p></div><span v-if="scopedTasks.length" class="progress-mini"><span :style="{ width: `${completedTasks / scopedTasks.length * 100}%` }"></span></span></div>
        <div v-if="scopedTasks.length" class="planning-task-list"><article v-for="task in scopedTasks" :key="task.id" class="planning-task" :class="{ 'planning-task-done': task.done }"><button class="task-check" :aria-label="task.done ? 'Reabrir tarefa' : 'Concluir tarefa'" type="button" @click="task.done = !task.done"><Check v-if="task.done" :size="14" /></button><div class="planning-task-copy"><div class="planning-task-top"><h4>{{ task.title }}</h4><span class="priority-chip" :class="`priority-${task.priority.toLowerCase()}`">{{ task.priority }}</span></div><div class="planning-task-meta"><span v-if="task.subject">{{ task.subject }}</span><span><CalendarDays :size="13" /> {{ formatDate(task.date) }}</span><span v-if="task.duration"><Clock3 :size="13" /> {{ task.duration }} min</span></div></div><div class="task-actions"><button class="icon-button small-icon" type="button" :aria-label="`Editar ${task.title}`" @click="editTask(task)"><Pencil :size="15" /></button><button class="icon-button small-icon destructive-icon" type="button" :aria-label="`Excluir ${task.title}`" @click="pendingDelete = task"><Trash2 :size="15" /></button></div></article></div>
        <div v-else class="empty-state planning-empty"><span class="empty-state-icon"><CalendarDays :size="22" /></span><b>{{ activeView === 'Hoje' ? 'Nada planejado para hoje' : 'Nenhuma tarefa por aqui' }}</b><p>Crie uma tarefa pequena e específica para dar o primeiro passo.</p><button class="button button-soft" type="button" @click="openCreate(activeView === 'Calendário' ? selectedDate : today)"><Plus :size="16" /> Adicionar tarefa</button></div>
      </div>
      <aside class="calendar-side surface-card"><div class="calendar-head"><div><span class="eyebrow">VISÃO DO MÊS</span><h3>{{ monthTitle }}</h3></div><div class="calendar-arrows"><button class="icon-button small-icon" type="button" aria-label="Mês anterior" @click="previousMonth"><ChevronLeft :size="17" /></button><button class="icon-button small-icon" type="button" aria-label="Próximo mês" @click="nextMonth"><ChevronRight :size="17" /></button></div></div><div class="calendar-grid"><span v-for="(day, index) in ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']" :key="index" class="calendar-weekday">{{ day }}</span><button v-for="(cell, index) in calendarCells" :key="index" class="calendar-day" :class="{ 'calendar-day-empty': !cell, 'calendar-day-today': cell?.key === today, 'calendar-day-selected': cell?.key === selectedDate, 'calendar-day-booked': cell && countOn(cell.key) }" type="button" :disabled="!cell" @click="cell && (selectedDate = cell.key, activeView = 'Calendário')"><span v-if="cell">{{ cell.day }}</span><i v-if="cell && countOn(cell.key)"></i></button></div><div class="calendar-legend"><span><i class="legend-today"></i>Hoje</span><span><i class="legend-event"></i>Com tarefa</span></div><button class="calendar-add-button" type="button" @click="openCreate(selectedDate)"><Plus :size="15" /> Planejar neste dia</button></aside>
    </div>
    <div v-if="formOpen" class="modal-backdrop" @click.self="formOpen = false"><section class="dialog-card task-dialog" role="dialog" aria-modal="true" aria-labelledby="task-dialog-title"><button class="dialog-close" type="button" aria-label="Fechar" @click="formOpen = false">×</button><span class="eyebrow">PLANEJAMENTO</span><h2 id="task-dialog-title">{{ editingId ? 'Editar tarefa' : 'Nova tarefa' }}</h2><form class="task-form" @submit.prevent="saveTask"><label class="field-label">O que você vai estudar?<input v-model="draft.title" class="text-input" maxlength="140" placeholder="Ex.: Revisar funções do 1º grau" required /></label><div class="form-row"><label class="field-label">Matéria<select v-model="draft.subject" class="text-input"><option value="">Sem matéria</option><option v-for="subject in subjects" :key="subject">{{ subject }}</option></select></label><label class="field-label">Data<input v-model="draft.date" class="text-input" type="date" required /></label></div><div class="form-row"><label class="field-label">Prioridade<select v-model="draft.priority" class="text-input"><option>Baixa</option><option>Média</option><option>Alta</option></select></label><label class="field-label">Duração estimada (min)<input v-model.number="draft.duration" class="text-input" type="number" min="0" max="1440" /></label></div><button class="button button-primary button-wide" type="submit">{{ editingId ? 'Salvar alterações' : 'Criar tarefa' }}</button></form></section></div>
    <ConfirmDialog v-model="pendingDelete" title="Excluir tarefa?" :message="`A tarefa “${pendingDelete?.title || ''}” será removida do seu planejamento.`" confirm-label="Excluir tarefa" danger @confirm="removeTask" />
  </section>
</template>
