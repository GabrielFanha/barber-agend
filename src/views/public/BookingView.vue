<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { addDays, durationLabel, formatLongDate, formatTime, money, todayISODate, weekdayIndex } from '@/lib/format'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSkeleton from '@/components/ui/AppSkeleton.vue'

const router = useRouter()
const step = ref(0)
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const shop = ref(null)
const hours = ref([])
const booking = ref(null)
const services = ref([])
const selected = ref([])
const day = ref('')
const slots = ref([])
const slotsLoading = ref(false)
const slot = ref('')
const name = ref('')
const phone = ref('')

const steps = ['Serviços', 'Data', 'Horário', 'Seus dados', 'Revisão']
const chosen = computed(() => services.value.filter((service) => selected.value.includes(service.id)))
const totalPrice = computed(() => chosen.value.reduce((sum, service) => sum + service.priceCents, 0))
const totalDuration = computed(() => chosen.value.reduce((sum, service) => sum + service.durationMinutes, 0))
const dates = computed(() => {
  if (!booking.value) return []
  const start = todayISODate()
  return Array.from({ length: booking.value.maxAdvanceDays + 1 }, (_, index) => {
    const value = addDays(start, index + (index === 0 ? 0 : 0))
    const date = addDays(start, index)
    const open = hours.value.find((item) => item.weekday === weekdayIndex(date))?.isOpen
    return { value: date, open }
  }).filter((item) => item.value >= start)
})

onMounted(async () => {
  const [bootstrap, list] = await Promise.all([api.bootstrap(), api.publicServices()])
  shop.value = bootstrap.barbershop
  hours.value = bootstrap.hours
  booking.value = bootstrap.booking
  services.value = list
  loading.value = false
})

function toggle(id) {
  selected.value = selected.value.includes(id)
    ? selected.value.filter((item) => item !== id)
    : [...selected.value, id]
}

async function chooseDay(value) {
  day.value = value
  slot.value = ''
  slotsLoading.value = true
  error.value = ''
  try {
    slots.value = await api.slots(selected.value, value)
  } catch (err) {
    error.value = err.message
    slots.value = []
  } finally {
    slotsLoading.value = false
  }
}

async function confirm() {
  saving.value = true
  error.value = ''
  try {
    const appointment = await api.book({
      serviceIds: selected.value,
      startsAt: slot.value,
      name: name.value,
      phone: phone.value,
    })
    sessionStorage.setItem('barber-confirmation', JSON.stringify({
      appointment,
      shop: shop.value,
    }))
    router.push('/agendar/confirmacao')
  } catch (err) {
    error.value = err.message
    step.value = 2
    if (day.value) await chooseDay(day.value)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <main class="mx-auto min-h-screen w-full max-w-lg px-4 py-6">
    <AppSkeleton v-if="loading" />
    <template v-else>
      <header class="mb-6">
        <p class="text-sm text-neutral-500">Agendamento</p>
        <h1 class="text-2xl font-semibold">{{ shop?.name }}</h1>
        <p v-if="shop?.publicInfo" class="mt-2 text-sm text-neutral-600">{{ shop.publicInfo }}</p>
      </header>

      <section v-if="step === 0" class="space-y-4">
        <AppCard>
          <p class="text-sm text-neutral-600">Escolha o serviço, o dia e o horário. Não é preciso criar conta.</p>
          <p v-if="shop?.phone" class="mt-3 text-sm">Telefone da barbearia: {{ shop.phone }}</p>
        </AppCard>
        <AppButton size="lg" block @click="step = 1">Agendar horário</AppButton>
        <router-link to="/login" class="block text-center text-sm text-neutral-500">Área da barbearia</router-link>
      </section>

      <section v-else>
        <p class="mb-3 text-xs font-medium text-neutral-500">Passo {{ step }} de 5 · {{ steps[step - 1] }}</p>
        <p v-if="error" class="mb-3 rounded-[10px] bg-danger-50 px-3 py-2 text-sm text-danger-500">{{ error }}</p>

        <div v-if="step === 1" class="space-y-3">
          <AppCard
            v-for="service in services"
            :key="service.id"
            :selected="selected.includes(service.id)"
            @click="toggle(service.id)"
          >
            <div class="flex items-start justify-between gap-3">
              <div>
                <h2 class="font-semibold">{{ service.name }}</h2>
                <p v-if="service.description" class="mt-1 text-sm text-neutral-600">{{ service.description }}</p>
                <p class="mt-2 text-sm text-neutral-600">{{ durationLabel(service.durationMinutes) }}</p>
              </div>
              <p class="text-sm font-medium">{{ money(service.priceCents) }}</p>
            </div>
          </AppCard>
          <p v-if="!services.length" class="text-sm text-neutral-600">Nenhum serviço disponível para agendamento.</p>
          <AppCard v-if="chosen.length">
            <p class="text-sm">{{ chosen.map((service) => service.name).join(' · ') }}</p>
            <p class="mt-1 text-sm font-medium">{{ money(totalPrice) }} · {{ durationLabel(totalDuration) }}</p>
          </AppCard>
        </div>

        <div v-else-if="step === 2" class="grid grid-cols-2 gap-2">
          <button
            v-for="date in dates"
            :key="date.value"
            type="button"
            class="rounded-[10px] border px-3 py-3 text-left text-sm disabled:opacity-40"
            :class="day === date.value ? 'border-primary-500 bg-primary-50' : 'border-neutral-200 bg-white'"
            :disabled="!date.open"
            @click="chooseDay(date.value)"
          >
            {{ formatLongDate(date.value) }}
          </button>
        </div>

        <div v-else-if="step === 3" class="grid grid-cols-3 gap-2">
          <AppSkeleton v-if="slotsLoading" />
          <button
            v-for="item in slots"
            :key="item.startsAt"
            type="button"
            class="h-11 rounded-[10px] border text-sm"
            :class="slot === item.startsAt ? 'border-primary-500 bg-primary-500 text-white' : 'border-neutral-200 bg-white'"
            @click="slot = item.startsAt"
          >
            {{ formatTime(item.startsAt) }}
          </button>
          <p v-if="!slotsLoading && !slots.length" class="col-span-3 text-sm text-neutral-600">Nenhum horário disponível neste dia.</p>
        </div>

        <form v-else-if="step === 4" class="space-y-4" @submit.prevent="step = 5">
          <AppInput v-model="name" label="Nome" />
          <AppInput v-model="phone" label="Telefone" placeholder="(11) 98888-7777" />
        </form>

        <AppCard v-else>
          <h2 class="font-semibold">Revise o agendamento</h2>
          <dl class="mt-4 space-y-3 text-sm">
            <div><dt class="text-neutral-500">Serviços</dt><dd>{{ chosen.map((service) => service.name).join(', ') }}</dd></div>
            <div><dt class="text-neutral-500">Data</dt><dd>{{ formatLongDate(day) }}</dd></div>
            <div><dt class="text-neutral-500">Horário</dt><dd>{{ formatTime(slot) }}</dd></div>
            <div><dt class="text-neutral-500">Duração</dt><dd>{{ durationLabel(totalDuration) }}</dd></div>
            <div><dt class="text-neutral-500">Total</dt><dd>{{ money(totalPrice) }}</dd></div>
            <div><dt class="text-neutral-500">Nome</dt><dd>{{ name }}</dd></div>
            <div><dt class="text-neutral-500">Telefone</dt><dd>{{ phone }}</dd></div>
          </dl>
        </AppCard>

        <div class="mt-6 flex gap-2">
          <AppButton variant="outline" class="flex-1" @click="step -= 1">Voltar</AppButton>
          <AppButton
            v-if="step < 5"
            class="flex-1"
            :disabled="(step === 1 && !selected.length) || (step === 2 && !day) || (step === 3 && !slot) || (step === 4 && (!name.trim() || phone.replace(/\D/g, '').length < 10))"
            @click="step += 1"
          >
            Continuar
          </AppButton>
          <AppButton v-else class="flex-1" :loading="saving" @click="confirm">Confirmar agendamento</AppButton>
        </div>
      </section>
    </template>
  </main>
</template>
