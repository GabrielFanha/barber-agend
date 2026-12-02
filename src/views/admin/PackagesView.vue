<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/lib/api'
import { money } from '@/lib/format'
import PageHeader from '@/components/PageHeader.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppEmpty from '@/components/ui/AppEmpty.vue'

const items = ref([])
onMounted(async () => {
  items.value = await api.packages()
})
</script>

<template>
  <PageHeader title="Pacotes">
    <template #action>
      <RouterLink to="/admin/pacotes/novo"><AppButton>Novo</AppButton></RouterLink>
    </template>
  </PageHeader>
  <div class="space-y-2">
    <RouterLink v-for="item in items" :key="item.id" :to="`/admin/pacotes/${item.id}`" class="block">
      <AppCard>
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-medium">{{ item.name }}</p>
            <p class="text-sm text-neutral-600">{{ item.items.map((service) => `${service.creditQuantity}× ${service.serviceName}`).join(' · ') }}</p>
            <p class="mt-1 text-sm">{{ money(item.referencePriceCents) }}</p>
          </div>
          <AppBadge :tone="item.available ? 'success' : 'neutral'">{{ item.available ? 'À venda' : 'Indisponível' }}</AppBadge>
        </div>
      </AppCard>
    </RouterLink>
    <AppEmpty v-if="!items.length" title="Nenhum pacote" text="Monte um pacote com serviços e quantidades." />
  </div>
</template>
