<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/lib/api'
import { durationLabel, money } from '@/lib/format'
import PageHeader from '@/components/PageHeader.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppEmpty from '@/components/ui/AppEmpty.vue'

const items = ref([])
onMounted(async () => {
  items.value = await api.services()
})
</script>

<template>
  <PageHeader title="Serviços">
    <template #action>
      <RouterLink to="/admin/servicos/novo"><AppButton>Novo</AppButton></RouterLink>
    </template>
  </PageHeader>
  <div class="space-y-2">
    <RouterLink v-for="service in items" :key="service.id" :to="`/admin/servicos/${service.id}`" class="block">
      <AppCard>
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-medium">{{ service.name }}</p>
            <p class="text-sm text-neutral-600">{{ money(service.priceCents) }} · {{ durationLabel(service.durationMinutes) }}</p>
          </div>
          <AppBadge :tone="service.available ? 'success' : 'neutral'">{{ service.available ? 'Disponível' : 'Indisponível' }}</AppBadge>
        </div>
      </AppCard>
    </RouterLink>
    <AppEmpty v-if="!items.length" title="Nenhum serviço" text="Cadastre o que a barbearia oferece." />
  </div>
</template>
