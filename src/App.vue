<script setup>
import { useToastStore } from '@/stores/toast'
import { storeToRefs } from 'pinia'

const toast = useToastStore()
const { message, tone } = storeToRefs(toast)
</script>

<template>
  <router-view />
  <div
    v-if="message"
    class="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-[10px] px-4 py-3 text-sm shadow-lg md:bottom-6"
    :class="tone === 'danger' ? 'bg-danger-500 text-white' : 'bg-neutral-950 text-white'"
  >
    {{ message }}
  </div>
</template>
