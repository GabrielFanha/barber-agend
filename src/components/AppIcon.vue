<script setup>
defineProps({
  name: { type: String, required: true },
})
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <template v-if="name === 'home'">
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />
    </template>
    <template v-else-if="name === 'calendar'">
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M8 3.5v3M16 3.5v3M4 10h16" />
    </template>
    <template v-else-if="name === 'users'">
      <path d="M16 19v-1.2A3.2 3.2 0 0 0 12.8 14.6H7.2A3.2 3.2 0 0 0 4 17.8V19" />
      <circle cx="10" cy="8" r="3" />
      <path d="M20 19v-1.1A2.9 2.9 0 0 0 17.4 15M16 5.2a2.6 2.6 0 0 1 0 5" />
    </template>
    <template v-else-if="name === 'scissors'">
      <circle cx="6" cy="7" r="2.2" />
      <circle cx="6" cy="17" r="2.2" />
      <path d="M8 8.4 20 18M8 15.6 20 6" />
    </template>
    <template v-else-if="name === 'package'">
      <path d="M4 8.5 12 4l8 4.5V20l-8-4.2L4 20z" />
      <path d="M12 11.5V20M4.5 8.8 12 13l7.5-4.2" />
    </template>
    <template v-else-if="name === 'settings'">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" />
    </template>
    <template v-else-if="name === 'plus'">
      <path d="M12 5v14M5 12h14" />
    </template>
    <template v-else-if="name === 'search'">
      <circle cx="11" cy="11" r="6" />
      <path d="m16 16 4 4" />
    </template>
    <template v-else-if="name === 'back'">
      <path d="M15 5 8 12l7 7" />
    </template>
    <template v-else-if="name === 'close'">
      <path d="m6 6 12 12M18 6 6 18" />
    </template>
  </svg>
</template>
