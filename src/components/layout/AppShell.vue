<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  AlarmClock, BookOpen, Brain, CalendarDays, ChartNoAxesCombined, Check, ChevronDown, CircleHelp,
  ClipboardList, Compass, Download, FilePenLine, GraduationCap, Home, Library, LogOut, Menu,
  MoreHorizontal, Plus, Settings, Sparkles, X
} from '@lucide/vue'
import { useStudyData } from '../../composables/useStudyData.js'
import { logout } from '../../services/authService.js'
import { useInstallPrompt } from '../../composables/useInstallPrompt.js'

const route = useRoute()
const router = useRouter()
const data = useStudyData()
const moreOpen = ref(false)
const showIosGuide = ref(false)
const toast = ref('')
let toastTimeout

const mainItems = [
  { label: 'Início', path: '/', icon: Home },
  { label: 'Estudos', path: '/estudos', icon: BookOpen },
  { label: 'Redação', path: '/redacao', icon: FilePenLine },
  { label: 'Ferramentas', path: '/ferramentas', icon: AlarmClock }
]
const moreItems = [
  { label: 'Planejamento', path: '/planejamento', icon: CalendarDays },
  { label: 'Questões', path: '/questoes', icon: CircleHelp },
  { label: 'Evolução', path: '/historico', icon: ChartNoAxesCombined },
  { label: 'Biblioteca', path: '/biblioteca', icon: Library },
  { label: 'Configurações', path: '/configuracoes', icon: Settings }
]

const pageTitle = computed(() => ({
  home: 'Seu espaço de estudos', studies: 'Matérias', planning: 'Planejamento', writing: 'Redação',
  tools: 'Ferramentas', questions: 'Questões e simulados', history: 'Sua evolução',
  library: 'Biblioteca de estudos', settings: 'Configurações'
}[route.name] || 'ENEM Study'))

const today = computed(() => new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()))
const activeTimer = computed(() => data.studyTimer.running || data.readingTimer.running || data.pomodoro.running)
const { promptEvent, canInstall } = useInstallPrompt()

function navigate(path) {
  moreOpen.value = false
  router.push(path)
}

async function signOut() {
  try {
    await logout()
    router.replace('/login')
  } catch (error) {
    announce(error.message)
  }
}

function announce(message) {
  toast.value = message
  clearTimeout(toastTimeout)
  toastTimeout = setTimeout(() => { toast.value = '' }, 3200)
}

function onStorageStatus(event) {
  if (event.detail === 'error') announce('Não foi possível salvar. O armazenamento do dispositivo pode estar cheio.')
}

async function installApp() {
  if (promptEvent.value) {
    promptEvent.value.prompt()
    await promptEvent.value.userChoice
    promptEvent.value = null
  } else {
    showIosGuide.value = true
  }
}

onMounted(() => {
  document.documentElement.dataset.theme = data.settings.theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', data.settings.theme === 'dark' ? '#151821' : '#f7f8fa')
  window.addEventListener('study-storage-status', onStorageStatus)
})
onUnmounted(() => {
  clearTimeout(toastTimeout)
  window.removeEventListener('study-storage-status', onStorageStatus)
})
watch(() => data.settings.theme, (theme) => {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#151821' : '#f7f8fa')
})
</script>

<template>
  <div class="app-frame">
    <aside class="sidebar">
      <button class="brand" type="button" @click="navigate('/')" aria-label="ENEM Study, início">
        <span class="brand-mark">
          <GraduationCap :size="23" />
        </span>
        <span class="brand-name">ENEM <b>Study</b></span>
      </button>
      <div class="side-caption">MENU PRINCIPAL</div>
      <nav class="side-nav" aria-label="Navegação principal">
        <button v-for="item in mainItems" :key="item.path" class="nav-item"
          :class="{ selected: route.path === item.path }" type="button" @click="navigate(item.path)">
          <component :is="item.icon" :size="19" :stroke-width="1.8" /><span>{{ item.label }}</span>
          <span v-if="item.path === '/ferramentas' && activeTimer" class="live-dot"></span>
        </button>
      </nav>
      <div class="side-caption side-caption-lower">ORGANIZAÇÃO</div>
      <nav class="side-nav" aria-label="Mais áreas">
        <button v-for="item in moreItems" :key="item.path" class="nav-item"
          :class="{ selected: route.path === item.path }" type="button" @click="navigate(item.path)">
          <component :is="item.icon" :size="19" :stroke-width="1.8" /><span>{{ item.label }}</span>
        </button>
      </nav>
      <div class="sidebar-bottom">
        <div class="local-note"><span class="local-note-icon">
            <Sparkles :size="16" />
          </span>
          <p>Seu ritmo, suas conquistas.<small>Dados salvos neste dispositivo.</small></p>
        </div>
        <button class="profile-button" type="button" @click="navigate('/configuracoes')">
          <span class="avatar">{{ (data.settings.displayName || 'E').slice(0, 1).toUpperCase() }}</span>
          <span class="profile-copy"><b>{{ data.settings.displayName || 'Meu perfil' }}</b><small>Conta
              pessoal</small></span>
          <Settings :size="17" />
        </button>
      </div>
    </aside>

    <div class="app-content">
      <header class="topbar">
        <div class="topbar-title"><span class="eyebrow">{{ today }}</span>
          <h1>{{ pageTitle }}</h1>
        </div>
        <div class="topbar-actions">
          <button v-if="canInstall"
            class="icon-button install-button" type="button" @click="installApp">
            <Download :size="17" /><span>Instalar</span>
          </button>
          <button class="icon-button" type="button" aria-label="Configurações" @click="navigate('/configuracoes')">
            <Settings :size="19" />
          </button>
          <button class="icon-button logout-button" type="button" aria-label="Sair" @click="signOut">
            <LogOut :size="18" />
          </button>
        </div>
      </header>
      <main class="page-content">
        <RouterView />
      </main>
    </div>

    <nav class="mobile-nav" aria-label="Navegação mobile">
      <button v-for="item in mainItems" :key="item.path" class="mobile-nav-item"
        :class="{ selected: route.path === item.path }" type="button" @click="navigate(item.path)">
        <component :is="item.icon" :size="20" :stroke-width="1.8" /><span>{{ item.label }}</span>
      </button>
      <div class="mobile-more-wrap">
        <button class="mobile-nav-item"
          :class="{ selected: moreItems.some((item) => item.path === route.path) || moreOpen }" type="button"
          :aria-expanded="moreOpen" @click="moreOpen = !moreOpen">
          <MoreHorizontal :size="21" /><span>Mais</span>
        </button>
        <div v-if="moreOpen" class="mobile-more-menu">
          <button v-for="item in moreItems" :key="item.path" type="button" @click="navigate(item.path)">
            <component :is="item.icon" :size="18" />{{ item.label }}
          </button>
        </div>
      </div>
    </nav>

    <Transition name="toast">
      <div v-if="toast" class="toast-message" role="status">
        <Check :size="17" />{{ toast }}
      </div>
    </Transition>
    <div v-if="showIosGuide" class="modal-backdrop" @click.self="showIosGuide = false">
      <section class="dialog-card" role="dialog" aria-modal="true" aria-labelledby="ios-title">
        <button class="dialog-close" type="button" aria-label="Fechar" @click="showIosGuide = false">
          <X :size="19" />
        </button>
        <span class="dialog-symbol">
          <Download :size="22" />
        </span>
        <h2 id="ios-title">Adicione à Tela de Início</h2>
        <p>No Safari, toque em <b>Compartilhar</b> e escolha <b>Adicionar à Tela de Início</b> para acessar seus estudos
          como um aplicativo.</p>
        <button class="button button-primary button-wide" type="button" @click="showIosGuide = false">Entendi</button>
      </section>
    </div>
  </div>
</template>
