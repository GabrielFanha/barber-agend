<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { formatDate, formatTime } from '@/lib/format'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/PageHeader.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppDialog from '@/components/ui/AppDialog.vue'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const client = ref(null)
const confirmHide = ref(false)

onMounted(async () => {
  client.value = await api.client(route.params.id)
})

async function hide() {
  try {
    await api.hideClient(client.value.id)
    toast.push('Cliente ocultado. O histórico foi mantido.')
    router.push('/admin/clientes')
  } catch (error) {
    toast.push(error.message, 'danger')
  }
}
</script>

<template>
  <PageHeader v-if="client" :title="client.name" back="true">
    <template #subtitle>{{ client.phoneDisplay }}</template>
  </PageHeader>
  <div v-if="client" class="mx-auto max-w-xl space-y-3">
    <div class="grid grid-cols-2 gap-2">
      <router-link :to="`/admin/clientes/${client.id}/editar`"><AppButton variant="outline" block>Editar</AppButton></router-link>
      <router-link :to="`/admin/agenda/novo?cliente=${client.id}`"><AppButton block>Agendar</AppButton></router-link>
      <router-link :to="`/admin/clientes/${client.id}/carteira`" class="col-span-2"><AppButton variant="secondary" block>Carteira de pacotes</AppButton></router-link>
    </div>
    <h2 class="pt-2 text-lg font-semibold">Histórico</h2>
    <AppCard v-for="item in client.appointments" :key="item.id">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-sm font-medium">{{ formatDate(item.startsAt) }} · {{ formatTime(item.startsAt) }}</p>
          <p class="mt-1 text-sm text-neutral-600">{{ item.serviceNames.join(' · ') }}</p>
        </div>
        <AppBadge :tone="item.status === 'cancelled' ? 'danger' : 'success'">
          {{ item.status === 'cancelled' ? 'Cancelado' : 'Confirmado' }}
        </AppBadge>
      </div>
    </AppCard>
    <p v-if="!client.appointments.length" class="text-sm text-neutral-600">Nenhum agendamento neste cadastro.</p>
    <AppButton variant="ghost" block @click="confirmHide = true">Ocultar cliente</AppButton>
  </div>
  <AppDialog
    :open="confirmHide"
    title="Ocultar cliente"
    text="O cadastro sai da lista. Agendamentos, pacotes e movimentações permanecem."
    confirm-label="Ocultar"
    danger
    @close="confirmHide = false"
    @confirm="hide"
  />
</template>
