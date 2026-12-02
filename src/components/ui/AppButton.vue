<script setup>
defineProps({
  variant: { type: String, default: 'primary' },
  size: { type: String, default: 'md' },
  block: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  type: { type: String, default: 'button' },
})

const variants = {
  primary: 'bg-primary-500 text-white hover:bg-primary-600',
  secondary: 'bg-neutral-100 text-neutral-950 hover:bg-neutral-200',
  outline: 'border border-neutral-200 bg-white text-neutral-950 hover:bg-neutral-50',
  ghost: 'bg-transparent text-neutral-800 hover:bg-neutral-100',
  destructive: 'bg-danger-500 text-white hover:bg-red-700',
}

const sizes = {
  sm: 'h-8 px-3 text-[13px]',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-4 text-sm',
}
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    class="inline-flex items-center justify-center gap-2 rounded-[10px] font-medium transition disabled:cursor-not-allowed disabled:opacity-60"
    :class="[variants[variant], sizes[size], block ? 'w-full' : '']"
  >
    <span v-if="loading">Aguarde</span>
    <slot v-else />
  </button>
</template>
