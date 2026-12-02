<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/lib/api'
import { durationLabel, formatLongDate, formatTime, money } from '@/lib/format'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/PageHeader.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppDialog from '@/components/ui/AppDialog.vue'

const route = useRoute()
const toast = useToastStore()
const item = ref(null)
const confirmCancel = ref(false)
const loading = ref(false)

async function load() {
  item.value = await api.appointment(route.params.id)
}

onMounted(load)

async function cancel() {
  loading.value = true
  try {
    item.value = await api.cancelAppointment(item.value.id)
    confirmCancel.value = false
    toast.push('Agendamento cancelado.')
  } catch (error) {
    toast.push(error.message, 'danger')
  } finally {
    loading.value = false
  }
}

async function consume(lineId) {
  try {
    await api.consume(lineId)
    await load()
    toast.push('Consumo registrado.')
  } catch (error) {
    toast.push(error.message, 'danger')
  }
}
</script>

<template>
  <PageHeader title="Agendamento" back="true">
    <template #action>
      <router-link v-if="item && item.status !== 'cancelled'" :to="`/admin/agenda/${item.id}/editar`">
        <AppButton variant="outline">Editar</AppButton>
      </router-link>
    </template>
  </PageHeader>
  <AppCard v-if="item" class="mx-auto max-w-xl">
    <div class="flex gap-2">
      <AppBadge v-if="item.status === 'cancelled'" tone="danger">Cancelado</AppBadge>
      <AppBadge v-if="item.isException" tone="warning">Exceção</AppBadge>
      <AppBadge :tone="item.source === 'public' ? 'info' : 'neutral'">{{ item.source === 'public' ? 'Online' : 'Manual' }}</AppBadge>
    </div>
    <h2 class="mt-4 text-xl font-semibold">{{ item.clientName }}</h2>
    <p class="text-sm text-neutral-600">{{ item.clientPhone }}</p>
    <p class="mt-3 text-sm">{{ formatLongDate(item.startsAt) }} · {{ formatTime(item.startsAt) }}–{{ formatTime(item.endsAt) }}</p>
    <div class="mt-4 space-y-3">
      <div v-for="service in item.services" :key="service.id" class="rounded-[10px] border border-neutral-200 p-3">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-medium">{{ service.name }}</p>
            <p class="text-sm text-neutral-600">{{ money(service.priceCents) }} · {{ durationLabel(service.durationMinutes) }}</p>
          </div>
          <AppBadge v-if="service.consumed" tone="success">Crédito usado</AppBadge>
        </div>
        <AppButton v-if="!service.consumed && item.status !== 'cancelled'" class="mt-3" size="sm" variant="secondary" @click="consume(service.id)">
          Registrar consumo
        </AppButton>
      </div>
    </div>
    <AppButton v-if="item.status !== 'cancelled'" class="mt-5" variant="destructive" block @click="confirmCancel = true">
      Cancelar agendamento
    </AppButton>
    <router-link :to="`/admin/clientes/${item.clientId}/carteira`" class="mt-3 block text-center text-sm text-primary-600">
      Abrir carteira do cliente
    </router-link>
  </AppCard>
  <AppDialog
    :open="confirmCancel"
    title="Cancelar agendamento"
    text="O horário será liberado e o histórico permanece. Crédito já consumido não volta sozinho."
    confirm-label="Cancelar agendamento"
    danger
    :loading="loading"
    @close="confirmCancel = false"
    @confirm="cancel"
  />
</template>
