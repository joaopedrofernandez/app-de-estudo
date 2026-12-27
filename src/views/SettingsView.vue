<script setup>
import { computed, ref, watch } from 'vue'
import { Check, CloudOff, Download, LogOut, Moon, Palette, RotateCcw, ShieldCheck, Sun, Upload, UserRound, Volume2 } from '@lucide/vue'
import { useRouter } from 'vue-router'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import { useStudyData } from '../composables/useStudyData.js'
import { logout } from '../services/authService.js'
import { createDefaultData, downloadBackup, validateBackup } from '../services/storageService.js'

const data = useStudyData()
const router = useRouter()
const pendingAction = ref('')
const importData = ref(null)
const notice = ref('')
const error = ref('')
const focusMinutes = ref(data.settings.pomodoroFocus)
const breakMinutes = ref(data.settings.pomodoroBreak)
const longBreakMinutes = ref(data.settings.pomodoroLongBreak)
const storageSummary = computed(() => data.tasks.length + data.topics.length + data.sessions.length + data.essays.length + data.questionSets.length + data.simulations.length + data.readings.length + data.links.length)

function setTheme(theme) { data.settings.theme = theme }
async function changeNotifications(event) {
  error.value = ''
  if (!event.target.checked) { data.settings.notifications = false; return }
  if (!('Notification' in window)) { error.value = 'Este navegador não oferece notificações para a aplicação.'; return }
  try {
    const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
    if (permission === 'granted') data.settings.notifications = true
    else error.value = 'Permissão não concedida. Você pode ativar as notificações nas configurações do navegador.'
  } catch {
    error.value = 'O navegador não conseguiu solicitar a permissão de notificações.'
  }
}
async function signOut() {
  error.value = ''
  try {
    await logout()
    router.replace('/login')
  } catch (reason) {
    error.value = reason.message
  }
}
function savePomodoro() {
  focusMinutes.value = Math.min(90, Math.max(1, Number(focusMinutes.value) || 25))
  breakMinutes.value = Math.min(45, Math.max(1, Number(breakMinutes.value) || 5))
  longBreakMinutes.value = Math.min(60, Math.max(1, Number(longBreakMinutes.value) || 15))
  data.settings.pomodoroFocus = focusMinutes.value
  data.settings.pomodoroBreak = breakMinutes.value
  data.settings.pomodoroLongBreak = longBreakMinutes.value
  if (!data.pomodoro.running) {
    const duration = data.pomodoro.mode === 'focus' ? focusMinutes.value : data.pomodoro.mode === 'longBreak' ? longBreakMinutes.value : breakMinutes.value
    data.pomodoro.remainingSeconds = duration * 60
  }
  notice.value = 'Preferências do Pomodoro salvas.'
  setTimeout(() => { notice.value = '' }, 2400)
}
watch(() => [data.settings.pomodoroFocus, data.settings.pomodoroBreak, data.settings.pomodoroLongBreak], ([focus, shortBreak, longBreak]) => {
  focusMinutes.value = focus
  breakMinutes.value = shortBreak
  longBreakMinutes.value = longBreak
})
function exportData() {
  downloadBackup(data)
  notice.value = 'Seu arquivo de backup foi preparado.'
  setTimeout(() => { notice.value = '' }, 2400)
}
async function readImport(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  error.value = ''
  if (!file) return
  if (file.size > 10 * 1024 * 1024) { error.value = 'O arquivo excede o limite de 10 MB.'; return }
  try {
    const validated = validateBackup(await file.text())
    if (!validated) { error.value = 'Este arquivo não parece ser um backup válido do ENEM Study.'; return }
    importData.value = validated
    pendingAction.value = 'import'
  } catch {
    error.value = 'Não foi possível ler o arquivo selecionado.'
  }
}
function executePendingAction() {
  if (pendingAction.value === 'clear') {
    Object.assign(data, createDefaultData())
    notice.value = 'Os dados locais foram apagados.'
  }
  if (pendingAction.value === 'import' && importData.value) {
    Object.assign(data, importData.value)
    notice.value = 'Backup importado com sucesso.'
    importData.value = null
  }
  pendingAction.value = ''
  setTimeout(() => { notice.value = '' }, 3000)
}
</script>

<template>
  <section class="settings-view">
    <div class="page-intro">
      <div><span class="eyebrow">DO JEITO QUE FUNCIONA PARA VOCÊ</span>
        <h2>Configurações</h2>
        <p>Personalize sua experiência e cuide dos seus dados.</p>
      </div><span class="intro-art intro-art-lilac">
        <Palette :size="22" />
      </span>
    </div>
    <div v-if="notice" class="settings-notice" role="status">
      <Check :size="16" />{{ notice }}
    </div>
    <div v-if="error" class="settings-error" role="alert">{{ error }}</div>
    <div class="settings-layout">
      <div class="settings-main-column">
        <article class="surface-card settings-section">
          <div class="settings-section-head"><span class="settings-section-icon">
              <UserRound :size="18" />
            </span>
            <div>
              <h3>Seu perfil</h3>
              <p>Um nome para receber você por aqui.</p>
            </div>
          </div><label class="field-label settings-name-field">Nome de exibição<input
              v-model="data.settings.displayName" class="text-input" maxlength="50"
              placeholder="Como podemos chamar você?" /></label>
          <div class="account-privacy-note">
            <ShieldCheck :size="16" /><span>Sua conta tem acesso individual e os dados de estudo são salvos
              localmente.</span>
          </div>
        </article>
        <article class="surface-card settings-section">
          <div class="settings-section-head"><span class="settings-section-icon settings-icon-palette">
              <Palette :size="18" />
            </span>
            <div>
              <h3>Aparência</h3>
              <p>Escolha como o seu espaço aparece.</p>
            </div>
          </div>
          <div class="theme-choice-row"><button class="theme-choice"
              :class="{ chosen: data.settings.theme === 'light' }" type="button" @click="setTheme('light')"><span
                class="theme-preview theme-preview-light">
                <Sun :size="17" />
              </span><span><b>Claro</b><small>Leve e luminoso</small></span><i v-if="data.settings.theme === 'light'">
                <Check :size="13" />
              </i></button><button class="theme-choice" :class="{ chosen: data.settings.theme === 'dark' }"
              type="button" @click="setTheme('dark')"><span class="theme-preview theme-preview-dark">
                <Moon :size="17" />
              </span><span><b>Escuro</b><small>Confortável à noite</small></span><i
                v-if="data.settings.theme === 'dark'">
                <Check :size="13" />
              </i></button></div>
        </article>
        <article class="surface-card settings-section">
          <div class="settings-section-head"><span class="settings-section-icon settings-icon-timer">
              <RotateCcw :size="18" />
            </span>
            <div>
              <h3>Pomodoro</h3>
              <p>Defina a duração dos seus ciclos de foco.</p>
            </div>
          </div>
          <div class="pomodoro-settings-grid"><label class="field-label">Foco <span>min</span><input
                v-model.number="focusMinutes" class="text-input" type="number" min="1" max="90" /></label><label
              class="field-label">Pausa curta <span>min</span><input v-model.number="breakMinutes" class="text-input"
                type="number" min="1" max="45" /></label><label class="field-label">Pausa longa <span>min</span><input
                v-model.number="longBreakMinutes" class="text-input" type="number" min="1" max="60" /></label><button
              class="button button-soft pomodoro-save" type="button" @click="savePomodoro">
              <Check :size="15" /> Aplicar
            </button></div>
        </article>
        <article class="surface-card settings-section">
          <div class="settings-section-head"><span class="settings-section-icon settings-icon-notification">
              <Volume2 :size="18" />
            </span>
            <div>
              <h3>Notificações</h3>
              <p>Receba um aviso do Pomodoro ao fim de cada etapa.</p>
            </div>
          </div><label class="toggle-setting"><span><b>Avisos de etapa</b><small>O navegador pode solicitar
                permissão.</small></span><input type="checkbox" :checked="data.settings.notifications"
              @change="changeNotifications" /><i></i></label>
        </article>
      </div>
      <aside class="settings-side-column">
        <article class="surface-card data-settings-card">
          <div class="settings-section-head"><span class="settings-section-icon settings-icon-data">
              <CloudOff :size="18" />
            </span>
            <div>
              <h3>Seus dados</h3>
              <p>Controle seus arquivos de estudo.</p>
            </div>
          </div>
          <div class="data-local-callout">
            <CloudOff :size="17" />
            <p><b>Salvos neste dispositivo</b><span>Não há sincronização automática entre aparelhos. Guarde um backup
                para levar seus dados com você.</span></p>
          </div>
          <div class="data-storage-count"><span>Itens de estudo salvos</span><b>{{ storageSummary }}</b></div><button
            class="data-action-button" type="button" @click="exportData"><span class="data-action-icon">
              <Download :size="17" />
            </span><span><b>Exportar dados</b><small>Baixar um backup JSON</small></span><span
              class="data-action-arrow">→</span></button><label class="data-action-button import-action"><span
              class="data-action-icon">
              <Upload :size="17" />
            </span><span><b>Importar backup</b><small>Validar e restaurar um arquivo JSON</small></span><input
              class="visually-hidden" type="file" accept="application/json,.json" @change="readImport" /><span
              class="data-action-arrow">→</span></label>
          <div class="settings-danger-zone"><span>ÁREA DE CUIDADO</span><button class="data-action-button danger-action"
              type="button" @click="pendingAction = 'clear'"><span class="data-action-icon">
                <CloudOff :size="17" />
              </span><span><b>Apagar dados locais</b><small>Remove tudo deste dispositivo</small></span><span
                class="data-action-arrow">→</span></button></div><button class="settings-logout-button" type="button"
            @click="signOut">
            <LogOut :size="16" /> Sair da conta
          </button>
        </article>
        <article class="app-info-card"><span class="brand-mark"><span class="brand-mark-letter">E</span></span>
          <div><b>ENEM Study</b><span>Seu espaço de preparação</span><small>Versão 1.0.0</small></div><span
            class="app-info-dot"></span>
        </article>
        <div class="settings-privacy-note">
          <ShieldCheck :size="15" /> Seu progresso pertence a você.
        </div>
      </aside>
    </div>
    <ConfirmDialog v-model="pendingAction"
      :title="pendingAction === 'import' ? 'Substituir dados atuais?' : 'Apagar os dados locais?'"
      :message="pendingAction === 'import' ? 'O backup foi validado. A importação substituirá os dados atuais neste dispositivo.' : 'Tarefas, sessões, redações e demais registros serão removidos deste dispositivo. Esta ação não pode ser desfeita.'"
      :confirm-label="pendingAction === 'import' ? 'Importar backup' : 'Apagar tudo'" danger
      @confirm="executePendingAction" />
  </section>
</template>
