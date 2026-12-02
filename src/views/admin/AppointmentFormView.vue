<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { dateKey, durationLabel, money, timeKey, todayISODate } from '@/lib/format'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppInput from '@/components/ui/AppInput.vue'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const editing = computed(() => Boolean(route.params.id))
const loading = ref(true)
const saving = ref(false)
const services = ref([])
const clients = ref([])
const search = ref('')
const clientId = ref('')
const lines = ref([])
const date = ref(todayISODate())
const time = ref('09:00')

const selectedServices = computed(() => lines.value.map((line) => services.value.find((service) => service.id === line.serviceId) || line))
const total = computed(() => lines.value.reduce((sum, line) => sum + (line.priceCents || 0), 0))
const duration = computed(() => lines.value.reduce((sum, line) => sum + (line.durationMinutes || 0), 0))

onMounted(async () => {
  services.value = await api.services()
  if (route.query.cliente) clientId.value = String(route.query.cliente)
  if (editing.value) {
    const appointment = await api.appointment(route.params.id)
    clientId.value = appointment.clientId
    date.value = dateKey(appointment.startsAt)
    time.value = timeKey(appointment.startsAt)
    lines.value = appointment.services.map((service) => ({
      lineId: service.id,
      serviceId: service.serviceId,
      name: service.name,
      priceCents: service.priceCents,
      durationMinutes: service.durationMinutes,
      locked: service.consumed,
    }))
  }
  clients.value = await api.clients()
  loading.value = false
})

async function findClients() {
  clients.value = await api.clients(search.value)
}

function addService(service) {
  lines.value.push({
    serviceId: service.id,
    name: service.name,
    priceCents: service.priceCents,
    durationMinutes: service.durationMinutes,
    locked: false,
  })
}

function removeLine(index) {
  if (lines.value[index].locked) return
  lines.value.splice(index, 1)
}

async function save() {
  saving.value = true
  try {
    const body = {
      clientId: clientId.value,
      serviceIds: lines.value.map((line) => line.serviceId),
      date: date.value,
      time: time.value,
    }
    const appointment = editing.value
      ? await api.updateAppointment(route.params.id, body)
      : await api.createAppointment(body)
    toast.push('Agendamento salvo.')
    router.push(`/admin/agenda/${appointment.id}`)
  } catch (error) {
    toast.push(error.message, 'danger')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <PageHeader :title="editing ? 'Editar agendamento' : 'Novo agendamento'" back="true" />
  <form v-if="!loading" class="mx-auto max-w-xl space-y-4" @submit.prevent="save">
    <AppInput v-model="search" label="Buscar cliente" placeholder="Nome ou telefone" @input="findClients" />
    <label class="block">
      <span class="mb-1.5 block text-[13px] font-medium">Cliente</span>
      <select v-model="clientId" class="h-11 w-full rounded-[10px] border border-neutral-200 bg-white px-3 text-sm" required>
        <option value="" disabled>Selecione</option>
        <option v-for="client in clients" :key="client.id" :value="client.id">{{ client.name }} · {{ client.phoneDisplay }}</option>
      </select>
    </label>
    <router-link to="/admin/clientes/novo" class="inline-block text-sm text-primary-600">Cadastrar cliente</router-link>
    <div>
      <p class="mb-2 text-[13px] font-medium">Serviços</p>
      <div class="flex flex-wrap gap-2">
        <AppButton v-for="service in services.filter((item) => item.available || editing)" :key="service.id" variant="outline" size="sm" @click="addService(service)">
          {{ service.name }}
        </AppButton>
      </div>
      <div class="mt-3 space-y-2">
        <AppCard v-for="(line, index) in lines" :key="`${line.serviceId}-${index}`">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="font-medium">{{ line.name }}</p>
              <p class="text-sm text-neutral-600">{{ money(line.priceCents) }} · {{ durationLabel(line.durationMinutes) }}</p>
              <p v-if="line.locked" class="text-xs text-warning-500">Crédito já consumido</p>
            </div>
            <AppButton v-if="!line.locked" variant="ghost" size="sm" @click="removeLine(index)">Remover</AppButton>
          </div>
        </AppCard>
      </div>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <AppInput v-model="date" label="Data" type="date" />
      <AppInput v-model="time" label="Horário" type="time" />
    </div>
    <AppCard>
      <p class="text-sm">{{ money(total) }} · {{ durationLabel(duration) }}</p>
      <p class="mt-1 text-xs text-neutral-500">O administrador pode marcar fora do expediente. O horário não pode cruzar outro agendamento.</p>
    </AppCard>
    <AppButton type="submit" size="lg" block :loading="saving" :disabled="!clientId || !lines.length">Salvar agendamento</AppButton>
  </form>
</template>
