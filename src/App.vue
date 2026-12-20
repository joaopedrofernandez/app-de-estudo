<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppShell from './components/layout/AppShell.vue'
import { GraduationCap } from '@lucide/vue'
import router from './router/index.js'

const route = useRoute()
const isPublic = computed(() => route.meta.public)
const ready = ref(false)
router.isReady().then(() => { ready.value = true })
</script>

<template>
  <div v-if="!ready" class="app-boot-loading" role="status"><span class="brand-mark"><GraduationCap :size="22" /></span><span>Preparando seu espaço…</span></div>
  <RouterView v-else-if="isPublic" />
  <AppShell v-else />
</template>
