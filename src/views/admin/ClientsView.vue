<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/lib/api'
import PageHeader from '@/components/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppEmpty from '@/components/ui/AppEmpty.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppIcon from '@/components/AppIcon.vue'

const query = ref('')
const items = ref([])

async function load() {
  items.value = await api.clients(query.value)
}

onMounted(load)
</script>

<template>
  <PageHeader title="Clientes">
    <template #action>
      <RouterLink to="/admin/clientes/novo"><AppButton>Novo</AppButton></RouterLink>
    </template>
  </PageHeader>
  <div class="relative mb-4">
    <AppIcon name="search" class="pointer-events-none absolute left-3 top-3 h-5 w-5 text-neutral-500" />
    <input v-model="query" class="h-11 w-full rounded-[10px] border border-neutral-200 bg-white pl-10 pr-3 text-sm" placeholder="Nome ou telefone" @input="load" />
  </div>
  <div class="space-y-2">
    <RouterLink v-for="client in items" :key="client.id" :to="`/admin/clientes/${client.id}`" class="block">
      <AppCard>
        <p class="font-medium">{{ client.name }}</p>
        <p class="text-sm text-neutral-600">{{ client.phoneDisplay }}</p>
      </AppCard>
    </RouterLink>
    <AppEmpty v-if="!items.length" title="Nenhum cliente" text="Cadastre um cliente ou aguarde um agendamento online." />
  </div>
</template>
