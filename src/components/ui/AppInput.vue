<script setup>
defineProps({
  label: { type: String, default: '' },
  modelValue: { type: [String, Number], default: '' },
  type: { type: String, default: 'text' },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
  placeholder: { type: String, default: '' },
})
defineEmits(['update:modelValue'])
</script>

<template>
  <label class="block">
    <span v-if="label" class="mb-1.5 block text-[13px] font-medium text-neutral-800">{{ label }}</span>
    <input
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      class="h-11 w-full rounded-[10px] border bg-white px-3 text-sm outline-none transition placeholder:text-neutral-500"
      :class="error ? 'border-danger-500' : 'border-neutral-200 focus:border-primary-500'"
      @input="$emit('update:modelValue', $event.target.value)"
    />
    <span v-if="error" class="mt-1 block text-xs text-danger-500">{{ error }}</span>
    <span v-else-if="hint" class="mt-1 block text-xs text-neutral-500">{{ hint }}</span>
  </label>
</template>
