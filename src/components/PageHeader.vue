<script setup>
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'

defineProps({
  title: { type: String, required: true },
  back: { type: String, default: '' },
})

const router = useRouter()
const route = useRoute()

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push(route.path.startsWith('/admin') ? '/admin/dashboard' : '/agendar')
}
</script>

<template>
  <header class="mb-4 flex items-center gap-2">
    <button v-if="back" type="button" class="grid h-10 w-10 place-items-center rounded-[10px] hover:bg-neutral-100" @click="goBack">
      <AppIcon name="back" class="h-5 w-5" />
      <span class="sr-only">Voltar</span>
    </button>
    <div class="min-w-0 flex-1">
      <h1 class="truncate text-2xl font-semibold leading-8">{{ title }}</h1>
      <p v-if="$slots.subtitle" class="text-sm text-neutral-600"><slot name="subtitle" /></p>
    </div>
    <slot name="action" />
  </header>
</template>
