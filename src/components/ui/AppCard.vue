<script setup>
defineProps({
  interactive: { type: Boolean, default: false },
  selected: { type: Boolean, default: false },
})
</script>

<template>
  <article
    class="rounded-[14px] border bg-white p-4"
    :class="selected ? 'border-primary-500' : 'border-neutral-200'"
  >
    <slot />
  </article>
</template>
