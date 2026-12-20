<script setup>
import { computed, ref } from 'vue'
import { ArrowLeft, ArrowUpRight, BookOpen, Check, Circle, Clock3, FileText, Plus, Search, Trash2 } from '@lucide/vue'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import { createId, formatDuration, useStudyData } from '../composables/useStudyData.js'
import { subjectAreas } from '../services/storageService.js'

const data = useStudyData()
const selectedSubject = ref('')
const search = ref('')
const showForm = ref(false)
const topicTitle = ref('')
const topicParent = ref('')
const pendingDelete = ref(null)
const statusFilter = ref('Todos')
const topicStatuses = ['Não iniciado', 'Em andamento', 'Concluído']

const allSubjects = computed(() => subjectAreas.flatMap((area) => area.subjects.map((name) => ({ name, area: area.name, color: area.color }))))
const filteredSubjects = computed(() => allSubjects.value.filter((item) => item.name.toLocaleLowerCase('pt-BR').includes(search.value.toLocaleLowerCase('pt-BR'))))
const activeSubject = computed(() => allSubjects.value.find((item) => item.name === selectedSubject.value))
const subjectTopics = computed(() => data.topics.filter((topic) => topic.subject === selectedSubject.value && !topic.parentId))
const subjectAllTopics = computed(() => data.topics.filter((topic) => topic.subject === selectedSubject.value))
const displayedTopics = computed(() => subjectTopics.value.filter((topic) => statusFilter.value === 'Todos' || topic.status === statusFilter.value || subtasks(topic).some((item) => item.status === statusFilter.value)))
const doneCount = computed(() => subjectAllTopics.value.filter((topic) => topic.status === 'Concluído').length)
const progress = computed(() => subjectAllTopics.value.length ? Math.round(doneCount.value / subjectAllTopics.value.length * 100) : 0)
const subjectSeconds = computed(() => data.sessions.filter((session) => session.subject === selectedSubject.value).reduce((sum, session) => sum + Number(session.duration || 0), 0))
const subjectSessions = computed(() => data.sessions.filter((session) => session.subject === selectedSubject.value).slice().reverse().slice(0, 5))

function createTopic() {
  const title = topicTitle.value.trim()
  if (!title || !selectedSubject.value) return
  data.topics.push({ id: createId(), subject: selectedSubject.value, parentId: topicParent.value || null, title, status: 'Não iniciado', notes: '', difficulty: '', links: [], createdAt: new Date().toISOString() })
  topicTitle.value = ''
  topicParent.value = ''
  showForm.value = false
}

function removeTopic() {
  if (!pendingDelete.value) return
  const removeIds = new Set([pendingDelete.value.id, ...data.topics.filter((topic) => topic.parentId === pendingDelete.value.id).map((topic) => topic.id)])
  data.topics.splice(0, data.topics.length, ...data.topics.filter((topic) => !removeIds.has(topic.id)))
  pendingDelete.value = null
}

function subtasks(topic) { return data.topics.filter((item) => item.parentId === topic.id) }
</script>

<template>
  <section class="studies-view">
    <template v-if="!selectedSubject">
      <div class="page-intro"><div><span class="eyebrow">SEU CONTEÚDO, BEM ORGANIZADO</span><h2>Escolha uma matéria</h2><p>Acompanhe tópicos, dificuldades e seu tempo de estudo.</p></div><span class="intro-art"><BookOpen :size="23" /></span></div>
      <label class="search-box"><Search :size="18" /><input v-model="search" type="search" placeholder="Buscar matéria..." /></label>
      <section v-for="area in subjectAreas" :key="area.name" class="subject-area-block">
        <div class="area-heading"><span class="area-dot" :style="{ background: area.color }"></span><div><h3>{{ area.name }}</h3><span>{{ area.subjects.length }} matérias</span></div><span class="area-line"></span></div>
        <div class="subject-grid"><button v-for="subject in area.subjects.filter((name) => filteredSubjects.some((item) => item.name === name))" :key="subject" class="subject-card" type="button" @click="selectedSubject = subject"><span class="subject-card-icon" :style="{ '--subject-accent': area.color }"><BookOpen :size="18" /></span><span class="subject-card-copy"><b>{{ subject }}</b><small>{{ data.topics.filter((topic) => topic.subject === subject).length }} tópicos · {{ formatDuration(data.sessions.filter((session) => session.subject === subject).reduce((sum, session) => sum + Number(session.duration || 0), 0)) }}</small></span><ArrowUpRight :size="17" /></button></div>
      </section>
    </template>

    <template v-else>
      <button class="back-link" type="button" @click="selectedSubject = ''"><ArrowLeft :size="16" /> Todas as matérias</button>
      <section class="subject-hero"><div><span class="eyebrow">{{ activeSubject?.area }}</span><h2>{{ selectedSubject }}</h2><p>Seu caminho de aprendizagem, no seu ritmo.</p></div><div class="subject-progress-ring" :style="{ '--progress': `${progress * 3.6}deg` }"><div><b>{{ progress }}%</b><small>concluído</small></div></div></section>
      <section class="subject-summary-grid"><article class="surface-card mini-stat"><span class="mini-stat-icon"><BookOpen :size="17" /></span><div><b>{{ subjectAllTopics.length }}</b><small>Tópicos organizados</small></div></article><article class="surface-card mini-stat"><span class="mini-stat-icon mini-stat-green"><Check :size="17" /></span><div><b>{{ doneCount }}</b><small>Conteúdos concluídos</small></div></article><article class="surface-card mini-stat"><span class="mini-stat-icon mini-stat-orange"><Clock3 :size="17" /></span><div><b>{{ formatDuration(subjectSeconds) }}</b><small>Tempo dedicado</small></div></article></section>
      <section class="surface-card topics-panel"><div class="section-heading"><div><span class="eyebrow">SEU CONTEÚDO</span><h3>Tópicos de estudo</h3></div><button class="button button-primary button-compact" type="button" @click="showForm = !showForm"><Plus :size="16" /> Adicionar tópico</button></div>
        <form v-if="showForm" class="inline-create-form" @submit.prevent="createTopic"><label class="field-label">Nome do tópico<input v-model="topicTitle" class="text-input" maxlength="100" placeholder="Ex.: Conjuntos numéricos" required /></label><label class="field-label">Subtópico de (opcional)<select v-model="topicParent" class="text-input"><option value="">Tópico principal</option><option v-for="topic in subjectTopics" :key="topic.id" :value="topic.id">{{ topic.title }}</option></select></label><button class="button button-primary" type="submit">Salvar tópico</button></form>
        <div class="topic-toolbar"><div class="filter-pills"><button v-for="status in ['Todos', ...topicStatuses]" :key="status" class="filter-pill" :class="{ active: statusFilter === status }" type="button" @click="statusFilter = status">{{ status }}</button></div><span class="topic-count">{{ displayedTopics.length }} itens</span></div>
        <div v-if="displayedTopics.length" class="topic-list"><article v-for="topic in displayedTopics" :key="topic.id" class="topic-item"><div class="topic-main-row"><span class="topic-status-icon" :class="`status-${topic.status.replaceAll(' ', '-').toLowerCase()}`"><Check v-if="topic.status === 'Concluído'" :size="15" /><Circle v-else :size="15" /></span><div class="topic-title-wrap"><input v-model="topic.title" class="topic-title-input" aria-label="Nome do tópico" /><span class="subtopic-label">Tópico principal</span></div><select v-model="topic.status" class="status-select" :aria-label="`Status de ${topic.title}`"><option v-for="status in topicStatuses" :key="status">{{ status }}</option></select><button class="icon-button destructive-icon" type="button" :aria-label="`Excluir ${topic.title}`" @click="pendingDelete = topic"><Trash2 :size="16" /></button></div><div class="topic-meta-form"><label class="field-label">Observações<textarea v-model="topic.notes" class="text-input textarea-small" rows="2" placeholder="Anote o que é importante lembrar..."></textarea></label><label class="field-label">Dificuldade<input v-model="topic.difficulty" class="text-input" placeholder="Ex.: revisar exercícios" /></label><label class="field-label">Link de apoio<input v-model="topic.links[0]" class="text-input" type="url" placeholder="https://..." /></label></div><a v-if="topic.links[0]?.startsWith('https://') || topic.links[0]?.startsWith('http://')" class="topic-external-link" :href="topic.links[0]" target="_blank" rel="noopener noreferrer">Abrir link de apoio <ArrowUpRight :size="13" /></a><div v-if="subtasks(topic).length" class="subtopic-list"><div v-for="subtopic in subtasks(topic)" :key="subtopic.id" class="subtopic-row"><span class="subtopic-row-mark"><Circle :size="12" /></span><input v-model="subtopic.title" class="topic-title-input" :aria-label="`Nome do subtópico de ${topic.title}`" /><select v-model="subtopic.status" class="status-select" :aria-label="`Status de ${subtopic.title}`"><option v-for="status in topicStatuses" :key="status">{{ status }}</option></select><button class="icon-button small-icon destructive-icon" type="button" :aria-label="`Excluir ${subtopic.title}`" @click="pendingDelete = subtopic"><Trash2 :size="14" /></button></div></div></article></div>
        <div v-else class="empty-state"><span class="empty-state-icon"><FileText :size="21" /></span><b>{{ statusFilter === 'Todos' ? 'Comece pelo primeiro tópico' : 'Nenhum tópico neste status' }}</b><p>{{ statusFilter === 'Todos' ? 'Separe o conteúdo em partes menores e marque seu progresso.' : 'Experimente outro filtro ou atualize o status de um tópico.' }}</p><button v-if="statusFilter === 'Todos'" class="text-link" type="button" @click="showForm = true">Adicionar primeiro tópico <Plus :size="15" /></button></div>
      </section>
      <section class="surface-card subject-history"><div class="section-heading"><div><span class="eyebrow">ATIVIDADE RECENTE</span><h3>Histórico nesta matéria</h3></div></div><div v-if="subjectSessions.length" class="recent-session-list"><div v-for="session in subjectSessions" :key="session.id" class="recent-session-row"><span class="recent-session-dot"></span><span>{{ new Date(`${session.date}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }) }}</span><b>{{ formatDuration(session.duration) }}</b><small>{{ session.notes || 'Sessão de estudo' }}</small></div></div><div v-else class="inline-empty">As sessões que você salvar aparecerão aqui.</div></section>
    </template>
    <ConfirmDialog v-model="pendingDelete" title="Excluir tópico?" :message="`O tópico “${pendingDelete?.title || ''}” e seus subtópicos serão removidos.`" confirm-label="Excluir tópico" danger @confirm="removeTopic" />
  </section>
</template>
