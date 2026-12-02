<script setup>
import { formatDate, formatTime, money } from '@/lib/format'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppCard from '@/components/ui/AppCard.vue'

defineProps({
  appointment: { type: Object, required: true },
  showDate: { type: Boolean, default: false },
})
</script>

<template>
  <AppCard>
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="text-sm font-medium">{{ formatTime(appointment.startsAt) }}–{{ formatTime(appointment.endsAt) }}</p>
        <p v-if="showDate" class="text-xs text-neutral-500">{{ formatDate(appointment.startsAt) }}</p>
      </div>
      <div class="flex gap-1">
        <AppBadge v-if="appointment.status === 'cancelled'" tone="danger">Cancelado</AppBadge>
        <AppBadge v-if="appointment.isException" tone="warning">Exceção</AppBadge>
        <AppBadge v-if="appointment.source === 'public'" tone="info">Online</AppBadge>
      </div>
    </div>
    <p class="mt-3 font-semibold" :class="appointment.status === 'cancelled' ? 'text-neutral-500 line-through' : ''">
      {{ appointment.clientName }}
    </p>
    <p class="mt-1 text-sm text-neutral-600">
      {{ appointment.services.map((service) => service.name).join(' · ') }}
    </p>
    <p class="mt-2 text-sm">
      {{ money(appointment.services.reduce((sum, service) => sum + service.priceCents, 0)) }}
    </p>
  </AppCard>
</template>
