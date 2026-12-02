<script setup>
defineProps({
  label: { type: String, default: '' },
  modelValue: { type: [String, Number], default: '' },
  error: { type: String, default: '' },
})
defineEmits(['update:modelValue'])
</script>

<template>
  <label class="block">
    <span v-if="label" class="mb-1.5 block text-[13px] font-medium text-neutral-800">{{ label }}</span>
    <select
      :value="modelValue"
      class="h-11 w-full rounded-[10px] border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-primary-500"
      @change="$emit('update:modelValue', $event.target.value)"
    >
      <slot />
    </select>
    <span v-if="error" class="mt-1 block text-xs text-danger-500">{{ error }}</span>
  </label>
</template>
