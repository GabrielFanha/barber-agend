<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/lib/api'
import { addDays, dateKey, formatLongDate, startOfWeek, todayISODate, WEEKDAYS } from '@/lib/format'
import AppointmentCard from '@/components/AppointmentCard.vue'
import PageHeader from '@/components/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppEmpty from '@/components/ui/AppEmpty.vue'
import AppSkeleton from '@/components/ui/AppSkeleton.vue'

const mode = ref('dia')
const anchor = ref(todayISODate())
const showCancelled = ref(false)
const loading = ref(true)
const items = ref([])

const range = computed(() => {
  if (mode.value === 'semana') {
    const start = startOfWeek(anchor.value)
    return { from: start, to: addDays(start, 7), days: Array.from({ length: 7 }, (_, index) => addDays(start, index)) }
  }
  return { from: anchor.value, to: addDays(anchor.value, 1), days: [anchor.value] }
})

const visible = computed(() => items.value.filter((item) => showCancelled.value || item.status !== 'cancelled'))

async function load() {
  loading.value = true
  items.value = await api.appointments(range.value.from, range.value.to)
  loading.value = false
}

onMounted(load)
watch([mode, anchor], load)

function shift(direction) {
  anchor.value = addDays(anchor.value, mode.value === 'semana' ? direction * 7 : direction)
}
</script>

<template>
  <PageHeader title="Agenda">
    <template #action>
      <RouterLink to="/admin/agenda/novo"><AppButton>Novo</AppButton></RouterLink>
    </template>
  </PageHeader>
  <div class="mb-4 flex gap-2">
    <AppButton v-for="item in ['dia', 'semana', 'lista']" :key="item" :variant="mode === item ? 'primary' : 'outline'" size="sm" @click="mode = item">
      {{ item === 'dia' ? 'Diária' : item === 'semana' ? 'Semanal' : 'Lista' }}
    </AppButton>
  </div>
  <div class="mb-4 flex items-center justify-between gap-2">
    <AppButton variant="outline" size="sm" @click="shift(-1)">Anterior</AppButton>
    <button type="button" class="text-sm font-medium" @click="anchor = todayISODate()">
      {{ mode === 'semana' ? 'Esta semana' : formatLongDate(anchor) }}
    </button>
    <AppButton variant="outline" size="sm" @click="shift(1)">Próxima</AppButton>
  </div>
  <label class="mb-4 flex items-center gap-2 text-sm text-neutral-600">
    <input v-model="showCancelled" type="checkbox" class="h-4 w-4" />
    Mostrar cancelados
  </label>
  <AppSkeleton v-if="loading" />
  <div v-else-if="mode === 'semana'" class="grid gap-3 md:grid-cols-7">
    <section v-for="day in range.days" :key="day">
      <h2 class="mb-2 text-sm font-semibold">{{ WEEKDAYS[new Date(`${day}T12:00:00Z`).getUTCDay()] }} {{ day.slice(8) }}</h2>
      <div class="space-y-2">
        <RouterLink v-for="item in visible.filter((entry) => dateKey(entry.startsAt) === day)" :key="item.id" :to="`/admin/agenda/${item.id}`" class="block">
          <AppointmentCard :appointment="item" />
        </RouterLink>
      </div>
    </section>
  </div>
  <div v-else class="space-y-3">
    <RouterLink v-for="item in visible" :key="item.id" :to="`/admin/agenda/${item.id}`" class="block">
      <AppointmentCard :appointment="item" :show-date="mode === 'lista'" />
    </RouterLink>
    <AppEmpty v-if="!visible.length" title="Nenhum horário neste período" text="Crie um agendamento ou mude a data." />
  </div>
</template>
