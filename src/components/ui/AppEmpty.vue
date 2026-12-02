<script setup>
defineProps({
  title: { type: String, default: '' },
  text: { type: String, default: '' },
})
</script>

<template>
  <div class="rounded-[14px] border border-dashed border-neutral-300 bg-white px-4 py-10 text-center">
    <h2 class="text-base font-semibold">{{ title }}</h2>
    <p v-if="text" class="mx-auto mt-2 max-w-sm text-sm text-neutral-600">{{ text }}</p>
    <div class="mt-4">
      <slot />
    </div>
  </div>
</template>
