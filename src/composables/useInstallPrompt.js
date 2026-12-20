import { computed, ref } from 'vue'

const promptEvent = ref(null)
const installed = ref(false)
const isIosDevice = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1

if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) installed.value = true

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  promptEvent.value = event
})

window.addEventListener('appinstalled', () => {
  installed.value = true
  promptEvent.value = null
})

export function useInstallPrompt() {
  return { promptEvent, isIosDevice, canInstall: computed(() => !installed.value && (Boolean(promptEvent.value) || isIosDevice)) }
}
