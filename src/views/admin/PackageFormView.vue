<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { parseMoney } from '@/lib/format'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSelect from '@/components/ui/AppSelect.vue'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const editing = computed(() => Boolean(route.params.id))
const services = ref([])
const name = ref('')
const description = ref('')
const price = ref('')
const validity = ref('')
const available = ref(true)
const items = ref([{ serviceId: '', creditQuantity: '1' }])
const loading = ref(false)

onMounted(async () => {
  services.value = await api.services()
  if (!editing.value) return
  const model = await api.packageModel(route.params.id)
  name.value = model.name
  description.value = model.description || ''
  price.value = (model.referencePriceCents / 100).toFixed(2).replace('.', ',')
  validity.value = model.validityDays ? String(model.validityDays) : ''
  available.value = model.available
  items.value = model.items.map((item) => ({
    serviceId: item.serviceId,
    creditQuantity: String(item.creditQuantity),
  }))
})

async function save() {
  const priceCents = parseMoney(price.value)
  if (priceCents === null) {
    toast.push('Informe o preço de referência.', 'danger')
    return
  }
  loading.value = true
  try {
    const body = {
      name: name.value,
      description: description.value,
      priceCents,
      available: available.value,
      validityDays: validity.value ? Number(validity.value) : null,
      items: items.value.map((item) => ({
        serviceId: item.serviceId,
        creditQuantity: Number(item.creditQuantity),
      })),
    }
    if (editing.value) await api.updatePackage(route.params.id, body)
    else await api.createPackage(body)
    toast.push('Pacote salvo.')
    router.push('/admin/pacotes')
  } catch (error) {
    toast.push(error.message, 'danger')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <PageHeader :title="editing ? 'Editar pacote' : 'Novo pacote'" back="true" />
  <form class="mx-auto max-w-xl space-y-4" @submit.prevent="save">
    <AppInput v-model="name" label="Nome" />
    <AppInput v-model="description" label="Descrição" />
    <AppInput v-model="price" label="Preço de referência" placeholder="150,00" />
    <AppInput v-model="validity" label="Validade em dias" type="number" hint="Vazio significa sem validade. A contagem começa no primeiro uso." />
    <div class="space-y-3">
      <div v-for="(item, index) in items" :key="index" class="grid grid-cols-[1fr_96px] gap-2">
        <AppSelect v-model="item.serviceId" label="Serviço">
          <option value="">Selecione</option>
          <option v-for="service in services" :key="service.id" :value="service.id">{{ service.name }}</option>
        </AppSelect>
        <AppInput v-model="item.creditQuantity" label="Créditos" type="number" />
      </div>
      <AppButton variant="outline" @click="items.push({ serviceId: '', creditQuantity: '1' })">Adicionar serviço</AppButton>
    </div>
    <label class="flex items-center gap-2 text-sm">
      <input v-model="available" type="checkbox" />
      Disponível para venda
    </label>
    <AppButton type="submit" size="lg" block :loading="loading">Salvar</AppButton>
  </form>
</template>
