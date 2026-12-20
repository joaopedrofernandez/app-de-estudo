<script setup>
import { computed, reactive, ref } from 'vue'
import { ArrowUpRight, BookMarked, ExternalLink, Library, Plus, Search, Trash2 } from '@lucide/vue'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import { createId, useStudyData } from '../composables/useStudyData.js'

const data = useStudyData()
const categories = ['Todas', 'Matemática', 'Português', 'Redação', 'Biologia', 'Física', 'Química', 'História', 'Geografia', 'Filosofia', 'Sociologia', 'Atualidades', 'Provas anteriores']
const activeCategory = ref('Todas')
const query = ref('')
const showForm = ref(false)
const editingId = ref(null)
const pendingDelete = ref(null)
const error = ref('')
const emptyLink = () => ({ name: '', url: '', category: 'Atualidades', description: '' })
const draft = reactive(emptyLink())
const visibleLinks = computed(() => data.links.filter((link) => (activeCategory.value === 'Todas' || link.category === activeCategory.value) && `${link.name} ${link.description}`.toLocaleLowerCase('pt-BR').includes(query.value.toLocaleLowerCase('pt-BR'))))
const groupedLinks = computed(() => {
  const groups = new Map()
  for (const link of visibleLinks.value) groups.set(link.category, [...(groups.get(link.category) || []), link])
  return [...groups.entries()]
})

function openCreate() {
  Object.assign(draft, emptyLink())
  editingId.value = null
  error.value = ''
  showForm.value = true
}
function editLink(link) {
  Object.assign(draft, link)
  editingId.value = link.id
  error.value = ''
  showForm.value = true
}
function saveLink() {
  let url
  try { url = new URL(draft.url) } catch { error.value = 'Informe um endereço válido, começando por https://.'; return }
  if (!['http:', 'https:'].includes(url.protocol)) { error.value = 'Use um endereço HTTP ou HTTPS.'; return }
  const value = { name: draft.name.trim(), url: url.href, category: draft.category, description: draft.description.trim() }
  if (!value.name) { error.value = 'Informe um nome para o link.'; return }
  if (editingId.value) Object.assign(data.links.find((link) => link.id === editingId.value), value)
  else data.links.push({ id: createId(), ...value, custom: true })
  showForm.value = false
}
function removeLink() {
  const index = data.links.findIndex((link) => link.id === pendingDelete.value?.id)
  if (index >= 0) data.links.splice(index, 1)
  pendingDelete.value = null
}
</script>

<template>
  <section class="library-view">
    <div class="page-intro"><div><span class="eyebrow">FONTES PARA APRENDER MELHOR</span><h2>Um lugar para seus bons achados</h2><p>Reúna referências oficiais e links que ajudam sua rotina.</p></div><button class="button button-primary" type="button" @click="openCreate"><Plus :size="17" /> Adicionar link</button></div>
    <div class="library-search-row"><label class="search-box"><Search :size="18" /><input v-model="query" type="search" placeholder="Buscar na biblioteca..." /></label><span class="library-count"><BookMarked :size="16" /> {{ visibleLinks.length }} {{ visibleLinks.length === 1 ? 'fonte' : 'fontes' }}</span></div>
    <div class="library-category-list"><button v-for="category in categories" :key="category" class="filter-pill" :class="{ active: activeCategory === category }" type="button" @click="activeCategory = category">{{ category }}</button></div>
    <section v-for="([category, links]) in groupedLinks" :key="category" class="library-category-section"><div class="library-category-heading"><span class="library-category-symbol"><Library :size="16" /></span><h3>{{ category }}</h3><span>{{ links.length }}</span><i></i></div><div class="library-link-grid"><article v-for="link in links" :key="link.id" class="surface-card library-link-card"><div class="library-link-top"><span class="library-link-icon"><ExternalLink :size="17" /></span><span v-if="link.custom" class="custom-link-label">SEU LINK</span><span v-else class="official-link-label">FONTE INICIAL</span><div class="library-link-actions"><button class="icon-button small-icon" type="button" :aria-label="`Editar ${link.name}`" @click="editLink(link)"><span class="pencil-glyph">✎</span></button><button class="icon-button small-icon destructive-icon" type="button" :aria-label="`Excluir ${link.name}`" @click="pendingDelete = link"><Trash2 :size="15" /></button></div></div><h4>{{ link.name }}</h4><p>{{ link.description }}</p><a class="library-open-link" :href="link.url" target="_blank" rel="noopener noreferrer">Abrir fonte <ArrowUpRight :size="15" /><span class="visually-hidden"> em nova aba</span></a></article></div></section>
    <div v-if="!groupedLinks.length" class="surface-card library-empty"><span class="empty-state-icon"><Search :size="21" /></span><b>Nenhum link encontrado</b><p>Busque outro termo ou escolha uma categoria diferente.</p><button v-if="!data.links.length" class="text-link" type="button" @click="openCreate">Adicionar uma fonte <Plus :size="15" /></button></div>
    <div v-if="showForm" class="modal-backdrop" @click.self="showForm = false"><section class="dialog-card library-dialog" role="dialog" aria-modal="true" aria-labelledby="library-dialog-title"><button class="dialog-close" type="button" aria-label="Fechar" @click="showForm = false">×</button><span class="eyebrow">SUA BIBLIOTECA</span><h2 id="library-dialog-title">{{ editingId ? 'Editar fonte' : 'Adicionar fonte' }}</h2><form class="data-form" @submit.prevent="saveLink"><label class="field-label">Nome<input v-model="draft.name" class="text-input" maxlength="100" placeholder="Ex.: Portal de estudos" required /></label><label class="field-label">Endereço<input v-model="draft.url" class="text-input" type="url" placeholder="https://..." required /></label><label class="field-label">Categoria<select v-model="draft.category" class="text-input"><option v-for="category in categories.slice(1)" :key="category">{{ category }}</option></select></label><label class="field-label">Descrição<input v-model="draft.description" class="text-input" maxlength="180" placeholder="O que você encontra neste site?" /></label><p v-if="error" class="form-error" role="alert">{{ error }}</p><button class="button button-primary button-wide" type="submit">{{ editingId ? 'Salvar alterações' : 'Adicionar link' }}</button></form></section></div>
    <ConfirmDialog v-model="pendingDelete" title="Remover link?" :message="`“${pendingDelete?.name || ''}” será removido da sua biblioteca.`" confirm-label="Remover link" danger @confirm="removeLink" />
  </section>
</template>
