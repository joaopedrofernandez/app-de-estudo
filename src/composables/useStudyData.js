import { reactive, watch } from 'vue'
import { loadData, saveData } from '../services/storageService.js'

const data = reactive(loadData())
let listenerInstalled = false

if (typeof window !== 'undefined' && !listenerInstalled) {
  listenerInstalled = true
  watch(data, (value) => {
    const saved = saveData(value)
    window.dispatchEvent(new CustomEvent('study-storage-status', { detail: saved ? 'saved' : 'error' }))
  }, { deep: true })
}

export function useStudyData() {
  return data
}

export function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function formatDuration(seconds = 0) {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(safeSeconds / 3600)
  const minutes = Math.floor((safeSeconds % 3600) / 60)
  const remainder = safeSeconds % 60
  return hours ? `${hours}h ${String(minutes).padStart(2, '0')}min` : `${minutes}min ${String(remainder).padStart(2, '0')}s`
}

export function localDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
