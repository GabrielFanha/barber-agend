<script setup>
import AppModal from './AppModal.vue'
import AppButton from './AppButton.vue'

defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  text: { type: String, default: '' },
  confirmLabel: { type: String, default: 'Confirmar' },
  danger: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
})
defineEmits(['close', 'confirm'])
</script>

<template>
  <AppModal :open="open" :title="title" @close="$emit('close')">
    <p class="text-sm text-neutral-600">{{ text }}</p>
    <div class="mt-5 flex gap-2">
      <AppButton variant="outline" class="flex-1" @click="$emit('close')">Voltar</AppButton>
      <AppButton class="flex-1" :variant="danger ? 'destructive' : 'primary'" :loading="loading" @click="$emit('confirm')">
        {{ confirmLabel }}
      </AppButton>
    </div>
  </AppModal>
</template>
