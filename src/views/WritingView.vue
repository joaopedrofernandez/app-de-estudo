<script setup>
import { computed, ref, watch } from 'vue'
import { BookOpenCheck, Check, CheckCheck, Clock3, FilePenLine, FilePlus2, ListChecks, Save, Trash2 } from '@lucide/vue'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import { createId, useStudyData } from '../composables/useStudyData.js'

const data = useStudyData()
const selectedId = ref('')
const pendingDelete = ref(null)
const autoSaved = ref(false)
let savedTimeout
const competencyInfo = [
  { title: 'Domínio da escrita formal', text: 'Demonstra domínio da modalidade escrita formal da língua portuguesa.' },
  { title: 'Compreensão da proposta', text: 'Compreende a proposta e aplica conhecimentos de diferentes áreas.' },
  { title: 'Organização dos argumentos', text: 'Seleciona, relaciona e organiza informações em defesa de um ponto de vista.' },
  { title: 'Coesão e argumentação', text: 'Usa mecanismos linguísticos para construir a argumentação.' },
  { title: 'Proposta de intervenção', text: 'Elabora proposta de intervenção que respeita os direitos humanos.' }
]
const selectedEssay = computed(() => data.essays.find((essay) => essay.id === selectedId.value))
const wordCount = computed(() => selectedEssay.value?.text.trim() ? selectedEssay.value.text.trim().split(/\s+/u).length : 0)
const characterCount = computed(() => selectedEssay.value?.text.length || 0)
const lineEstimate = computed(() => Math.ceil(characterCount.value / 80))
const score = computed(() => {
  if (!selectedEssay.value) return null
  const values = Object.values(selectedEssay.value.scores || {})
  return values.every((value) => value !== '' && value !== null && value !== undefined) ? values.reduce((sum, value) => sum + Number(value), 0) : null
})
const completion = computed(() => selectedEssay.value ? Object.values(selectedEssay.value.checklist || {}).filter(Boolean).length : 0)

function createEssay() {
  const now = new Date().toISOString()
  const essay = { id: createId(), theme: '', text: '', status: 'Rascunho', createdAt: now, updatedAt: now, scores: Object.fromEntries(competencyInfo.map((_, index) => [`c${index + 1}`, ''])), checklist: Object.fromEntries(competencyInfo.map((_, index) => [`c${index + 1}`, false])) }
  data.essays.unshift(essay)
  selectedId.value = essay.id
}
function markSaved() {
  if (!selectedEssay.value) return
  selectedEssay.value.updatedAt = new Date().toISOString()
  autoSaved.value = true
  clearTimeout(savedTimeout)
  savedTimeout = setTimeout(() => { autoSaved.value = false }, 1800)
}
function deleteEssay() {
  const index = data.essays.findIndex((essay) => essay.id === pendingDelete.value?.id)
  if (index >= 0) data.essays.splice(index, 1)
  if (selectedId.value === pendingDelete.value?.id) selectedId.value = ''
  pendingDelete.value = null
}
function changeStatus(status) {
  selectedEssay.value.status = status
  markSaved()
}
function dateText(value) {
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))
}
watch(selectedId, () => { autoSaved.value = false })
</script>

<template>
  <section class="writing-view">
    <div class="writing-banner"><div class="writing-banner-art"><div class="writing-banner-circle"></div><FilePenLine :size="31" /></div><div><span class="eyebrow">PRÁTICA COM PROPÓSITO</span><h2>Uma ideia bem defendida<br />pode mudar tudo.</h2><p>Escreva, revise e acompanhe sua evolução com calma.</p></div><div class="writing-banner-count"><b>{{ data.essays.length }}</b><span>{{ data.essays.length === 1 ? 'redação salva' : 'redações salvas' }}</span></div></div>
    <div class="writing-layout">
      <aside class="essay-list-panel surface-card"><div class="essay-list-heading"><div><span class="eyebrow">MEU CADERNO</span><h3>Redações</h3></div><button class="icon-button small-icon" type="button" aria-label="Nova redação" @click="createEssay"><FilePlus2 :size="18" /></button></div><button v-for="essay in data.essays" :key="essay.id" class="essay-list-item" :class="{ selected: selectedId === essay.id }" type="button" @click="selectedId = essay.id"><span class="essay-list-icon"><FilePenLine :size="17" /></span><span class="essay-list-copy"><b>{{ essay.theme || 'Tema sem título' }}</b><small>{{ dateText(essay.updatedAt) }} · {{ essay.status }}</small></span><span class="essay-list-words">{{ essay.text.trim() ? essay.text.trim().split(/\s+/u).length : 0 }} palavras</span></button><div v-if="!data.essays.length" class="essay-list-empty"><FilePenLine :size="21" /><p>Seu caderno está pronto para a primeira ideia.</p><button class="text-link" type="button" @click="createEssay">Criar redação <span>＋</span></button></div><button v-if="data.essays.length" class="button button-soft button-wide new-essay-button" type="button" @click="createEssay"><FilePlus2 :size="16" /> Nova redação</button></aside>
      <div v-if="selectedEssay" class="essay-editor-column">
        <article class="surface-card essay-editor-card"><div class="editor-toolbar"><div class="editor-status"><span class="status-indicator" :class="selectedEssay.status === 'Finalizada' ? 'status-indicator-done' : ''"></span>{{ selectedEssay.status }}<span class="editor-divider"></span><span class="autosave-label"><Check v-if="autoSaved" :size="13" />{{ autoSaved ? 'Salvo' : 'Salvamento automático' }}</span></div><button class="icon-button small-icon destructive-icon" type="button" aria-label="Excluir redação" @click="pendingDelete = selectedEssay"><Trash2 :size="16" /></button></div><label class="field-label essay-theme-label">Tema da redação<input v-model="selectedEssay.theme" class="essay-theme-input" maxlength="180" placeholder="Escreva o tema aqui..." @input="markSaved" /></label><div class="essay-editor-body"><div class="essay-editor-label"><span>SEU TEXTO</span><span class="editor-tip"><BookOpenCheck :size="14" /> Dissertativo-argumentativo</span></div><textarea v-model="selectedEssay.text" class="essay-textarea" rows="18" placeholder="Comece pela sua introdução. Apresente o tema e a tese que você vai defender..." @input="markSaved"></textarea><div class="essay-counts"><span><b>{{ wordCount }}</b> palavras</span><span><b>{{ characterCount }}</b> caracteres</span><span><b>{{ lineEstimate }}</b> linhas estimadas</span><span class="essay-auto-hint">{{ autoSaved ? 'Alterações salvas' : 'Salvo automaticamente neste dispositivo' }}</span></div></div><div class="essay-footer"><span>Criada em {{ dateText(selectedEssay.createdAt) }} · Editada em {{ dateText(selectedEssay.updatedAt) }}</span><button class="button button-primary button-compact" type="button" @click="changeStatus(selectedEssay.status === 'Finalizada' ? 'Rascunho' : 'Finalizada')"><CheckCheck :size="16" /> {{ selectedEssay.status === 'Finalizada' ? 'Voltar ao rascunho' : 'Marcar finalizada' }}</button></div></article>
        <article class="surface-card competency-card"><div class="section-heading"><div><span class="eyebrow">REVISÃO ENEM</span><h3>As 5 competências</h3></div><span class="competency-progress">{{ completion }}/5 revisadas</span></div><p class="competency-intro">Use esta lista para revisar seu texto. A pontuação é um registro pessoal, não uma correção oficial.</p><div class="competency-list"><div v-for="(item, index) in competencyInfo" :key="item.title" class="competency-item"><label class="competency-check-label"><input v-model="selectedEssay.checklist[`c${index + 1}`]" type="checkbox" @change="markSaved" /><span class="custom-check"><Check :size="13" /></span><span class="competency-copy"><b>Competência {{ index + 1 }} <small>{{ item.title }}</small></b><span>{{ item.text }}</span></span></label><label class="score-field"><span>Nota</span><select v-model="selectedEssay.scores[`c${index + 1}`]" class="score-select" :aria-label="`Nota da competência ${index + 1}`" @change="markSaved"><option value="">—</option><option v-for="value in [0, 40, 80, 120, 160, 200]" :key="value" :value="value">{{ value }}</option></select></label></div></div><div class="score-summary"><div><span>SOMA DAS COMPETÊNCIAS</span><b>{{ score === null ? '—' : score }}<small>/ 1000</small></b></div><span v-if="score === null">Preencha as cinco notas para calcular o total.</span><span v-else>Registro manual de pontuação</span></div></article>
      </div>
      <div v-else class="surface-card writing-empty-editor"><span class="writing-empty-icon"><FilePenLine :size="25" /></span><h3>Seu próximo texto começa aqui.</h3><p>Escolha uma redação do caderno ou crie uma nova para começar a escrever.</p><button class="button button-primary" type="button" @click="createEssay"><FilePlus2 :size="17" /> Criar redação</button></div>
    </div>
    <section class="structure-guide"><div class="structure-heading"><div><span class="eyebrow">UM MAPA PARA SUAS IDEIAS</span><h3>Estrutura da redação</h3></div><p>Use a sequência como guia, mantendo a autoria do seu texto.</p></div><div class="structure-steps"><article v-for="(step, index) in [{ title: 'Introdução', text: 'Contextualize o tema e apresente sua tese.' }, { title: 'Desenvolvimento 1', text: 'Construa seu primeiro argumento com repertório.' }, { title: 'Desenvolvimento 2', text: 'Amplie a discussão com outro ponto de vista.' }, { title: 'Conclusão', text: 'Retome a tese e proponha uma intervenção.' }]" :key="step.title" class="structure-step"><span class="structure-step-number">0{{ index + 1 }}</span><b>{{ step.title }}</b><p>{{ step.text }}</p></article></div></section>
    <ConfirmDialog v-model="pendingDelete" title="Excluir redação?" :message="`A redação “${pendingDelete?.theme || 'Tema sem título'}” será removida permanentemente deste dispositivo.`" confirm-label="Excluir redação" danger @confirm="deleteEssay" />
  </section>
</template>
