<script setup>
defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
})
defineEmits(['close'])
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-40 flex items-end justify-center bg-neutral-950/40 p-4 sm:items-center">
    <div class="w-full max-w-lg rounded-[18px] bg-white p-4 shadow-lg" role="dialog">
      <div class="mb-4 flex items-center justify-between gap-3">
        <h2 class="text-lg font-semibold">{{ title }}</h2>
        <button type="button" class="grid h-10 w-10 place-items-center rounded-[10px] hover:bg-neutral-100" @click="$emit('close')">
          <span class="sr-only">Fechar</span>
          ×
        </button>
      </div>
      <slot />
    </div>
  </div>
</template>
