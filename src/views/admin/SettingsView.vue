<script setup>
import { onMounted, ref } from 'vue'
import { api } from '@/lib/api'
import { formatDate, formatTime, WEEKDAYS } from '@/lib/format'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSelect from '@/components/ui/AppSelect.vue'

const toast = useToastStore()
const shop = ref({ name: '', phone: '', publicInfo: '' })
const hours = ref([])
const breaks = ref([])
const blocks = ref([])
const booking = ref({ minAdvanceMinutes: 60, maxAdvanceDays: 30, slotStepMinutes: 30 })
const pause = ref({ weekday: '1', startsAt: '12:00', endsAt: '13:00' })
const block = ref({ date: '', startsAt: '12:00', endsAt: '13:00', reason: '' })

function clock(value) {
  return value ? String(value).slice(0, 5) : ''
}

async function load() {
  const data = await api.settings()
  shop.value = {
    name: data.barbershop.name,
    phone: data.barbershop.phone || '',
    publicInfo: data.barbershop.publicInfo || '',
  }
  hours.value = data.hours.map((hour) => ({
    ...hour,
    opensAt: clock(hour.opensAt),
    closesAt: clock(hour.closesAt),
  }))
  breaks.value = data.breaks
  blocks.value = data.blocks
  booking.value = data.booking
}

onMounted(load)

async function saveShop() {
  try {
    await api.saveBarbershop(shop.value)
    toast.push('Dados da barbearia salvos.')
  } catch (error) {
    toast.push(error.message, 'danger')
  }
}

async function saveHours() {
  try {
    const data = await api.saveHours(hours.value.map((hour) => ({
      weekday: hour.weekday,
      isOpen: hour.isOpen,
      opensAt: hour.isOpen ? hour.opensAt : null,
      closesAt: hour.isOpen ? hour.closesAt : null,
    })))
    hours.value = data.hours.map((hour) => ({ ...hour, opensAt: clock(hour.opensAt), closesAt: clock(hour.closesAt) }))
    toast.push('Funcionamento salvo.')
  } catch (error) {
    toast.push(error.message, 'danger')
  }
}

async function saveBooking() {
  try {
    booking.value = await api.saveBooking({
      minAdvanceMinutes: Number(booking.value.minAdvanceMinutes),
      maxAdvanceDays: Number(booking.value.maxAdvanceDays),
      slotStepMinutes: Number(booking.value.slotStepMinutes),
    })
    toast.push('Limites salvos.')
  } catch (error) {
    toast.push(error.message, 'danger')
  }
}

async function addBreak() {
  try {
    await api.createBreak(pause.value)
    await load()
    toast.push('Pausa salva.')
  } catch (error) {
    toast.push(error.message, 'danger')
  }
}

async function removeBreak(id) {
  await api.deleteBreak(id)
  await load()
}

async function addBlock() {
  try {
    await api.createBlock({
      startsAt: `${block.value.date} ${block.value.startsAt}`,
      endsAt: `${block.value.date} ${block.value.endsAt}`,
      reason: block.value.reason,
    })
    await load()
    toast.push('Bloqueio salvo.')
  } catch (error) {
    toast.push(error.message, 'danger')
  }
}

async function removeBlock(id) {
  await api.deleteBlock(id)
  await load()
}
</script>

<template>
  <PageHeader title="Configurações" />
  <div class="mx-auto max-w-xl space-y-6">
    <form class="space-y-4" @submit.prevent="saveShop">
      <h2 class="text-lg font-semibold">Dados da barbearia</h2>
      <AppInput v-model="shop.name" label="Nome" />
      <AppInput v-model="shop.phone" label="Telefone" />
      <AppInput v-model="shop.publicInfo" label="Informações para o cliente" />
      <AppButton type="submit">Salvar dados</AppButton>
    </form>

    <form class="space-y-3" @submit.prevent="saveHours">
      <h2 class="text-lg font-semibold">Funcionamento semanal</h2>
      <AppCard v-for="hour in hours" :key="hour.weekday">
        <label class="flex items-center gap-2 text-sm font-medium">
          <input v-model="hour.isOpen" type="checkbox" />
          {{ WEEKDAYS[hour.weekday] }}
        </label>
        <div v-if="hour.isOpen" class="mt-3 grid grid-cols-2 gap-2">
          <AppInput v-model="hour.opensAt" label="Abre" type="time" />
          <AppInput v-model="hour.closesAt" label="Fecha" type="time" />
        </div>
      </AppCard>
      <AppButton type="submit">Salvar horários</AppButton>
    </form>

    <section class="space-y-3">
      <h2 class="text-lg font-semibold">Pausas</h2>
      <AppCard v-for="item in breaks" :key="item.id">
        <div class="flex items-center justify-between gap-3">
          <p class="text-sm">{{ WEEKDAYS[item.weekday] }} · {{ String(item.startsAt).slice(0, 5) }}–{{ String(item.endsAt).slice(0, 5) }}</p>
          <AppButton size="sm" variant="ghost" @click="removeBreak(item.id)">Remover</AppButton>
        </div>
      </AppCard>
      <AppSelect v-model="pause.weekday" label="Dia">
        <option v-for="(label, index) in WEEKDAYS" :key="label" :value="String(index)">{{ label }}</option>
      </AppSelect>
      <div class="grid grid-cols-2 gap-2">
        <AppInput v-model="pause.startsAt" label="Início" type="time" />
        <AppInput v-model="pause.endsAt" label="Fim" type="time" />
      </div>
      <AppButton variant="outline" @click="addBreak">Salvar pausa</AppButton>
    </section>

    <section class="space-y-3">
      <h2 class="text-lg font-semibold">Bloqueios</h2>
      <AppCard v-for="item in blocks" :key="item.id">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-sm font-medium">{{ item.reason }}</p>
            <p class="text-sm text-neutral-600">{{ formatDate(item.startsAt) }} · {{ formatTime(item.startsAt) }}–{{ formatTime(item.endsAt) }}</p>
          </div>
          <AppButton size="sm" variant="ghost" @click="removeBlock(item.id)">Remover</AppButton>
        </div>
      </AppCard>
      <AppInput v-model="block.date" label="Data" type="date" />
      <div class="grid grid-cols-2 gap-2">
        <AppInput v-model="block.startsAt" label="Início" type="time" />
        <AppInput v-model="block.endsAt" label="Fim" type="time" />
      </div>
      <AppInput v-model="block.reason" label="Motivo" />
      <AppButton variant="outline" @click="addBlock">Salvar bloqueio</AppButton>
    </section>

    <form class="space-y-4" @submit.prevent="saveBooking">
      <h2 class="text-lg font-semibold">Limites do agendamento online</h2>
      <AppInput v-model="booking.minAdvanceMinutes" label="Antecedência mínima em minutos" type="number" />
      <AppInput v-model="booking.maxAdvanceDays" label="Antecedência máxima em dias" type="number" />
      <AppInput v-model="booking.slotStepMinutes" label="Intervalo da grade em minutos" type="number" />
      <AppButton type="submit">Salvar limites</AppButton>
    </form>
  </div>
</template>
