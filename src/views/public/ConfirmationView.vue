<script setup>
import { onMounted, ref } from 'vue'
import { durationLabel, formatLongDate, formatTime, money } from '@/lib/format'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'

const data = ref(null)

onMounted(() => {
  const saved = sessionStorage.getItem('barber-confirmation')
  data.value = saved ? JSON.parse(saved) : null
})
</script>

<template>
  <main class="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-4 py-8">
    <AppCard v-if="data">
      <p class="text-sm font-medium text-success-500">Agendamento confirmado</p>
      <h1 class="mt-2 text-2xl font-semibold">{{ data.shop.name }}</h1>
      <dl class="mt-5 space-y-3 text-sm">
        <div><dt class="text-neutral-500">Serviços</dt><dd>{{ data.appointment.services.map((service) => service.name).join(', ') }}</dd></div>
        <div><dt class="text-neutral-500">Data</dt><dd>{{ formatLongDate(data.appointment.startsAt) }}</dd></div>
        <div><dt class="text-neutral-500">Horário</dt><dd>{{ formatTime(data.appointment.startsAt) }}</dd></div>
        <div><dt class="text-neutral-500">Duração</dt><dd>{{ durationLabel(data.appointment.services.reduce((sum, service) => sum + service.durationMinutes, 0)) }}</dd></div>
        <div><dt class="text-neutral-500">Total</dt><dd>{{ money(data.appointment.services.reduce((sum, service) => sum + service.priceCents, 0)) }}</dd></div>
      </dl>
      <p v-if="data.shop.phone" class="mt-4 text-sm text-neutral-600">Para cancelar, fale com a barbearia: {{ data.shop.phone }}</p>
      <router-link to="/agendar" class="mt-5 block">
        <AppButton variant="outline" block>Novo agendamento</AppButton>
      </router-link>
    </AppCard>
    <AppCard v-else>
      <p class="text-sm text-neutral-600">Nenhum agendamento recém-confirmado nesta tela.</p>
      <router-link to="/agendar" class="mt-4 block">
        <AppButton block>Agendar horário</AppButton>
      </router-link>
    </AppCard>
  </main>
</template>
