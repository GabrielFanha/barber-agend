<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/lib/api'
import { formatLongDate, todayISODate } from '@/lib/format'
import AppointmentCard from '@/components/AppointmentCard.vue'
import PageHeader from '@/components/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppEmpty from '@/components/ui/AppEmpty.vue'
import AppSkeleton from '@/components/ui/AppSkeleton.vue'

const loading = ref(true)
const data = ref(null)
const today = todayISODate()

onMounted(async () => {
  data.value = await api.dashboard(today)
  loading.value = false
})
</script>

<template>
  <PageHeader title="Hoje">
    <template #subtitle>{{ formatLongDate(today) }}</template>
    <template #action>
      <RouterLink to="/admin/agenda/novo">
        <AppButton>Novo</AppButton>
      </RouterLink>
    </template>
  </PageHeader>
  <AppSkeleton v-if="loading" />
  <template v-else>
    <div class="mb-4 grid grid-cols-2 gap-3">
      <AppCard>
        <p class="text-xs text-neutral-500">Agendamentos</p>
        <p class="mt-1 text-2xl font-semibold">{{ data.appointments.filter((item) => item.status !== 'cancelled').length }}</p>
      </AppCard>
      <AppCard>
        <p class="text-xs text-neutral-500">Clientes</p>
        <p class="mt-1 text-2xl font-semibold">{{ data.clientCount }}</p>
      </AppCard>
    </div>
    <AppCard v-if="data.topServices.length" class="mb-4">
      <h2 class="text-sm font-semibold">Serviços mais usados</h2>
      <ul class="mt-3 space-y-2 text-sm">
        <li v-for="service in data.topServices" :key="service.name" class="flex justify-between">
          <span>{{ service.name }}</span>
          <span class="text-neutral-500">{{ service.timesBooked }}</span>
        </li>
      </ul>
    </AppCard>
    <div class="space-y-3">
      <RouterLink v-for="item in data.appointments" :key="item.id" :to="`/admin/agenda/${item.id}`" class="block">
        <AppointmentCard :appointment="item" />
      </RouterLink>
      <AppEmpty v-if="!data.appointments.length" title="Nenhum agendamento hoje" text="A agenda do dia aparece aqui." />
    </div>
  </template>
</template>
