<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/lib/api'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()
const editing = computed(() => Boolean(route.params.id))
const name = ref('')
const phone = ref('')
const loading = ref(false)

onMounted(async () => {
  if (!editing.value) return
  const client = await api.client(route.params.id)
  name.value = client.name
  phone.value = client.phoneDisplay
})

async function save() {
  loading.value = true
  try {
    const client = editing.value
      ? await api.updateClient(route.params.id, { name: name.value, phone: phone.value })
      : await api.createClient({ name: name.value, phone: phone.value })
    toast.push('Cliente salvo.')
    router.push(`/admin/clientes/${client.id}`)
  } catch (error) {
    toast.push(error.message, 'danger')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <PageHeader :title="editing ? 'Editar cliente' : 'Novo cliente'" back="true" />
  <form class="mx-auto max-w-xl space-y-4" @submit.prevent="save">
    <AppInput v-model="name" label="Nome" />
    <AppInput v-model="phone" label="Telefone" placeholder="(11) 98888-7777" />
    <AppButton type="submit" size="lg" block :loading="loading">Salvar</AppButton>
  </form>
</template>
