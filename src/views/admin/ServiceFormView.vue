<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { parseMoney } from '@/lib/format'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const editing = computed(() => Boolean(route.params.id))
const name = ref('')
const description = ref('')
const price = ref('')
const duration = ref('30')
const available = ref(true)
const loading = ref(false)

onMounted(async () => {
  if (!editing.value) return
  const service = await api.service(route.params.id)
  name.value = service.name
  description.value = service.description || ''
  price.value = (service.priceCents / 100).toFixed(2).replace('.', ',')
  duration.value = String(service.durationMinutes)
  available.value = service.available
})

async function save() {
  const priceCents = parseMoney(price.value)
  if (priceCents === null) {
    toast.push('Informe o preço.', 'danger')
    return
  }
  loading.value = true
  try {
    const body = {
      name: name.value,
      description: description.value,
      priceCents,
      durationMinutes: Number(duration.value),
      available: available.value,
    }
    const service = editing.value
      ? await api.updateService(route.params.id, body)
      : await api.createService(body)
    toast.push('Serviço salvo.')
    router.push('/admin/servicos')
    return service
  } catch (error) {
    toast.push(error.message, 'danger')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <PageHeader :title="editing ? 'Editar serviço' : 'Novo serviço'" back="true" />
  <form class="mx-auto max-w-xl space-y-4" @submit.prevent="save">
    <AppInput v-model="name" label="Nome" />
    <AppInput v-model="description" label="Descrição" />
    <AppInput v-model="price" label="Preço" placeholder="45,00" />
    <AppInput v-model="duration" label="Duração em minutos" type="number" />
    <label class="flex items-center gap-2 text-sm">
      <input v-model="available" type="checkbox" />
      Disponível para agendamento online
    </label>
    <AppButton type="submit" size="lg" block :loading="loading">Salvar</AppButton>
  </form>
</template>
