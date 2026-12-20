<script setup>
import { computed, reactive, ref } from 'vue'
import { ArrowDownRight, ArrowUpRight, Award, BarChart3, Check, CircleHelp, ClipboardCheck, Plus, Target, Trash2 } from '@lucide/vue'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import { createId, localDateKey, useStudyData } from '../composables/useStudyData.js'
import { subjectAreas } from '../services/storageService.js'

const data = useStudyData()
const activeTab = ref('Questões')
const pendingDelete = ref(null)
const subjects = subjectAreas.flatMap((area) => area.subjects)
const questionDraft = reactive({ subject: '', topic: '', count: '', correct: '', date: localDateKey(), notes: '' })
const simulationDraft = reactive({ name: '', date: localDateKey(), count: '', correct: '', notes: '' })
const questionError = ref('')
const simulationError = ref('')
const totalQuestions = computed(() => data.questionSets.reduce((sum, item) => sum + Number(item.count || 0), 0))
const totalCorrect = computed(() => data.questionSets.reduce((sum, item) => sum + Number(item.correct || 0), 0))
const percentage = computed(() => totalQuestions.value ? Math.round(totalCorrect.value / totalQuestions.value * 100) : 0)
const subjectResults = computed(() => subjects.map((subject) => {
  const entries = data.questionSets.filter((item) => item.subject === subject)
  const count = entries.reduce((sum, item) => sum + Number(item.count || 0), 0)
  const correct = entries.reduce((sum, item) => sum + Number(item.correct || 0), 0)
  return { subject, count, correct, percent: count ? Math.round(correct / count * 100) : 0 }
}).filter((item) => item.count).sort((a, b) => b.count - a.count))

function saveQuestionSet() {
  const count = Number(questionDraft.count)
  const correct = Number(questionDraft.correct)
  questionError.value = ''
  if (!questionDraft.subject || !Number.isInteger(count) || count < 1 || !Number.isInteger(correct) || correct < 0 || correct > count) {
    questionError.value = 'Escolha a matéria e informe uma quantidade válida de questões e acertos.'
    return
  }
  data.questionSets.push({ id: createId(), ...questionDraft, count, correct, errors: count - correct, date: questionDraft.date || localDateKey(), notes: questionDraft.notes.trim() })
  Object.assign(questionDraft, { subject: '', topic: '', count: '', correct: '', date: localDateKey(), notes: '' })
}
function saveSimulation() {
  const count = Number(simulationDraft.count)
  const correct = Number(simulationDraft.correct)
  simulationError.value = ''
  if (!simulationDraft.name.trim() || !Number.isInteger(count) || count < 1 || !Number.isInteger(correct) || correct < 0 || correct > count) {
    simulationError.value = 'Informe o nome, a quantidade e os acertos do simulado.'
    return
  }
  data.simulations.push({ id: createId(), name: simulationDraft.name.trim(), date: simulationDraft.date || localDateKey(), count, correct, errors: count - correct, notes: simulationDraft.notes.trim() })
  Object.assign(simulationDraft, { name: '', date: localDateKey(), count: '', correct: '', notes: '' })
}
function removeRecord() {
  const collection = pendingDelete.value?.type === 'simulation' ? data.simulations : data.questionSets
  const index = collection.findIndex((item) => item.id === pendingDelete.value?.item.id)
  if (index >= 0) collection.splice(index, 1)
  pendingDelete.value = null
}
</script>

<template>
  <section class="questions-view">
    <div class="page-intro"><div><span class="eyebrow">PRÁTICA QUE VIRA APRENDIZADO</span><h2>Treine e acompanhe seus acertos</h2><p>Registre exercícios e simulados para entender onde focar.</p></div><span class="intro-art intro-art-peach"><Target :size="23" /></span></div>
    <section class="question-metrics"><article class="surface-card question-metric"><span class="question-metric-icon"><CircleHelp :size="18" /></span><div><span class="eyebrow">QUESTÕES RESOLVIDAS</span><b>{{ totalQuestions }}</b><small>{{ data.questionSets.length }} registros</small></div></article><article class="surface-card question-metric"><span class="question-metric-icon question-icon-green"><Check :size="18" /></span><div><span class="eyebrow">ACERTOS</span><b>{{ totalCorrect }}</b><small>{{ Math.max(0, totalQuestions - totalCorrect) }} erros</small></div></article><article class="surface-card question-metric"><span class="question-metric-icon question-icon-orange"><BarChart3 :size="18" /></span><div><span class="eyebrow">APROVEITAMENTO</span><b>{{ percentage }}<small class="percent-unit">%</small></b><small>{{ totalQuestions ? 'sobre o total respondido' : 'aguardando registros' }}</small></div></article></section>
    <div class="question-tabs"><button v-for="tab in ['Questões', 'Simulados']" :key="tab" class="planning-tab" :class="{ active: activeTab === tab }" type="button" @click="activeTab = tab">{{ tab }}<span class="tab-count">{{ tab === 'Questões' ? data.questionSets.length : data.simulations.length }}</span></button></div>
    <div v-if="activeTab === 'Questões'" class="question-content-grid"><article class="surface-card question-form-card"><div class="section-heading"><div><span class="eyebrow">PRÁTICA DO DIA</span><h3>Registrar questões</h3></div><span class="question-form-icon"><ClipboardCheck :size="18" /></span></div><form class="data-form" @submit.prevent="saveQuestionSet"><label class="field-label">Matéria<select v-model="questionDraft.subject" class="text-input" required><option value="">Escolha uma matéria</option><option v-for="subject in subjects" :key="subject">{{ subject }}</option></select></label><label class="field-label">Assunto<input v-model="questionDraft.topic" class="text-input" placeholder="Ex.: Ecologia" maxlength="100" /></label><div class="form-row"><label class="field-label">Quantidade<input v-model="questionDraft.count" class="text-input" type="number" min="1" max="9999" required /></label><label class="field-label">Acertos<input v-model="questionDraft.correct" class="text-input" type="number" min="0" :max="questionDraft.count || 9999" required /></label></div><label class="field-label">Data<input v-model="questionDraft.date" class="text-input" type="date" required /></label><label class="field-label">Observações<textarea v-model="questionDraft.notes" class="text-input textarea-small" rows="2" placeholder="O que vale revisar depois?"></textarea></label><p v-if="questionError" class="form-error" role="alert">{{ questionError }}</p><button class="button button-primary button-wide" type="submit"><Plus :size="16" /> Salvar registro</button></form></article><article class="surface-card subject-performance-card"><div class="section-heading"><div><span class="eyebrow">POR MATÉRIA</span><h3>Seu desempenho</h3></div><BarChart3 :size="17" /></div><div v-if="subjectResults.length" class="performance-list"><div v-for="result in subjectResults.slice(0, 8)" :key="result.subject" class="performance-item"><div class="performance-label"><b>{{ result.subject }}</b><span>{{ result.correct }}/{{ result.count }} <strong>{{ result.percent }}%</strong></span></div><div class="performance-track"><span :style="{ width: `${result.percent}%` }"></span></div></div></div><div v-else class="empty-state compact-empty"><span class="empty-state-icon"><BarChart3 :size="20" /></span><b>Seu retrato começa com uma questão</b><p>Depois dos primeiros registros, veja o aproveitamento de cada matéria aqui.</p></div></article></div>
    <div v-else class="simulation-content-grid"><article class="surface-card question-form-card"><div class="section-heading"><div><span class="eyebrow">SIMULADO PESSOAL</span><h3>Registrar resultado</h3></div><span class="question-form-icon question-icon-lilac"><Award :size="18" /></span></div><form class="data-form" @submit.prevent="saveSimulation"><label class="field-label">Nome do simulado<input v-model="simulationDraft.name" class="text-input" maxlength="120" placeholder="Ex.: Simulado de agosto" required /></label><label class="field-label">Data<input v-model="simulationDraft.date" class="text-input" type="date" required /></label><div class="form-row"><label class="field-label">Questões<input v-model="simulationDraft.count" class="text-input" type="number" min="1" max="9999" required /></label><label class="field-label">Acertos<input v-model="simulationDraft.correct" class="text-input" type="number" min="0" :max="simulationDraft.count || 9999" required /></label></div><label class="field-label">Observações<textarea v-model="simulationDraft.notes" class="text-input textarea-small" rows="2" placeholder="Pontos para revisar"></textarea></label><p v-if="simulationError" class="form-error" role="alert">{{ simulationError }}</p><button class="button button-primary button-wide" type="submit"><Plus :size="16" /> Salvar simulado</button></form></article><article class="surface-card simulation-history-card"><div class="section-heading"><div><span class="eyebrow">RESULTADOS</span><h3>Seus simulados</h3></div></div><div v-if="data.simulations.length" class="simulation-list"><article v-for="item in data.simulations.slice().reverse()" :key="item.id" class="simulation-item"><div class="simulation-score" :class="item.count ? item.correct / item.count >= 0.7 ? 'score-good' : 'score-normal' : ''"><b>{{ item.count ? Math.round(item.correct / item.count * 100) : 0 }}%</b></div><div class="simulation-copy"><b>{{ item.name }}</b><small>{{ new Date(`${item.date}T12:00:00`).toLocaleDateString('pt-BR') }} · {{ item.count }} questões · {{ item.correct }} acertos</small><p v-if="item.notes">{{ item.notes }}</p></div><button class="icon-button small-icon destructive-icon" type="button" :aria-label="`Excluir ${item.name}`" @click="pendingDelete = { type: 'simulation', item }"><Trash2 :size="15" /></button></article></div><div v-else class="empty-state compact-empty"><span class="empty-state-icon"><Award :size="20" /></span><b>Simulados feitos por você</b><p>Adicione seus resultados para acompanhar cada tentativa.</p></div></article></div>
    <article v-if="activeTab === 'Questões'" class="surface-card question-history-card"><div class="section-heading"><div><span class="eyebrow">HISTÓRICO</span><h3>Registros de questões</h3></div></div><div v-if="data.questionSets.length" class="question-history-table"><div class="question-table-header"><span>Matéria e assunto</span><span>Data</span><span>Resultado</span><span>Aproveitamento</span><span></span></div><article v-for="item in data.questionSets.slice().reverse()" :key="item.id" class="question-table-row"><span class="question-subject-cell"><b>{{ item.subject }}</b><small>{{ item.topic || 'Assunto não informado' }}<span v-if="item.notes"> · {{ item.notes }}</span></small></span><span>{{ new Date(`${item.date}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }) }}</span><span>{{ item.correct }}/{{ item.count }} acertos</span><span class="question-result"><span class="result-bar"><i :style="{ width: `${item.count ? item.correct / item.count * 100 : 0}%` }"></i></span><b>{{ item.count ? Math.round(item.correct / item.count * 100) : 0 }}%</b></span><button class="icon-button small-icon destructive-icon" type="button" :aria-label="`Excluir registro de ${item.subject}`" @click="pendingDelete = { type: 'questions', item }"><Trash2 :size="15" /></button></article></div><div v-else class="empty-state table-empty"><span class="empty-state-icon"><CircleHelp :size="21" /></span><b>Todo treino começa com uma questão</b><p>Salve seu primeiro resultado para criar um histórico real de desempenho.</p></div></article>
    <ConfirmDialog v-model="pendingDelete" :title="pendingDelete?.type === 'simulation' ? 'Excluir simulado?' : 'Excluir registro?'" :message="`“${pendingDelete?.item?.name || pendingDelete?.item?.subject || ''}” será removido do seu histórico.`" confirm-label="Excluir" danger @confirm="removeRecord" />
  </section>
</template>
