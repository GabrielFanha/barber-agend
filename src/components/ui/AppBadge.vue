<script setup>
defineProps({
  tone: { type: String, default: 'neutral' },
})

const tones = {
  neutral: 'bg-neutral-100 text-neutral-800',
  primary: 'bg-primary-100 text-primary-600',
  success: 'bg-success-50 text-success-500',
  warning: 'bg-warning-50 text-warning-500',
  danger: 'bg-danger-50 text-danger-500',
  info: 'bg-info-50 text-info-500',
}
</script>

<template>
  <span class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium" :class="tones[tone]">
    <slot />
  </span>
</template>
