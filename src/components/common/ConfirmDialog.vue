<script setup>
import { AlertTriangle } from '@lucide/vue'

defineProps({ modelValue: { type: [Boolean, String, Object], default: false }, title: { type: String, default: 'Confirmar ação' }, message: { type: String, default: 'Deseja continuar?' }, confirmLabel: { type: String, default: 'Confirmar' }, danger: Boolean })
const emit = defineEmits(['update:modelValue', 'confirm'])

function close() {
  emit('update:modelValue', false)
}
</script>

<template>
  <div v-if="modelValue" class="modal-backdrop" @click.self="close">
    <section class="dialog-card" role="alertdialog" aria-modal="true" :aria-label="title">
      <button class="dialog-close" type="button" aria-label="Fechar" @click="close">×</button>
      <span class="dialog-symbol" :class="{ 'dialog-symbol-danger': danger }"><AlertTriangle :size="21" /></span>
      <h2>{{ title }}</h2><p>{{ message }}</p>
      <div class="dialog-actions"><button class="button button-quiet" type="button" @click="close">Cancelar</button><button class="button" :class="danger ? 'button-danger' : 'button-primary'" type="button" @click="$emit('confirm'); close()">{{ confirmLabel }}</button></div>
    </section>
  </div>
</template>
