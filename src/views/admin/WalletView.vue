<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/lib/api'
import { formatDate, money, parseMoney } from '@/lib/format'
import { useToastStore } from '@/stores/toast'
import PageHeader from '@/components/PageHeader.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'

const route = useRoute()
const toast = useToastStore()
const client = ref(null)
const wallet = ref({ purchases: [], movements: [] })
const packages = ref([])
const services = ref([])
const sellOpen = ref(false)
const grantOpen = ref(false)
const packageId = ref('')
const paid = ref('')
const validity = ref('')
const setValidity = ref(false)
const serviceId = ref('')
const quantity = ref('1')
const grantValidity = ref('')
const reason = ref('')

const selectedPackage = computed(() => packages.value.find((item) => item.id === packageId.value))

async function load() {
  client.value = await api.client(route.params.id)
  wallet.value = await api.wallet(route.params.id)
  packages.value = (await api.packages()).filter((item) => item.available)
  services.value = await api.services()
}

onMounted(load)

async function sell() {
  try {
    const cents = parseMoney(paid.value)
    if (cents === null) throw new Error('Informe o valor pago.')
    wallet.value = await api.sellPackage(route.params.id, {
      packageModelId: packageId.value,
      pricePaidCents: cents,
      validityDays: setValidity.value && validity.value ? Number(validity.value) : null,
      setValidity: setValidity.value,
    })
    sellOpen.value = false
    toast.push('Pacote vendido.')
  } catch (error) {
    toast.push(error.message, 'danger')
  }
}

async function grant() {
  try {
    wallet.value = await api.grantCredits(route.params.id, {
      serviceId: serviceId.value,
      quantity: Number(quantity.value),
      validityDays: grantValidity.value ? Number(grantValidity.value) : null,
      reason: reason.value,
    })
    grantOpen.value = false
    toast.push('Créditos concedidos.')
  } catch (error) {
    toast.push(error.message, 'danger')
  }
}

async function reverse(id) {
  const motive = window.prompt('Motivo do estorno')
  if (motive === null) return
  try {
    await api.reverseMovement(id, motive)
    wallet.value = await api.wallet(route.params.id)
    toast.push('Estorno registrado.')
  } catch (error) {
    toast.push(error.message, 'danger')
  }
}

function movementLabel(type) {
  return { grant: 'Concessão', consume: 'Consumo', reversal: 'Estorno' }[type]
}
</script>

<template>
  <PageHeader v-if="client" :title="`Carteira de ${client.name}`" back="true" />
  <div class="mx-auto max-w-xl space-y-3">
    <div class="grid grid-cols-2 gap-2">
      <AppButton variant="outline" @click="sellOpen = true">Vender pacote</AppButton>
      <AppButton variant="secondary" @click="grantOpen = true">Conceder créditos</AppButton>
    </div>
    <AppCard v-for="purchase in wallet.purchases" :key="purchase.id">
      <p class="font-semibold">{{ purchase.modelNameSnapshot || 'Concessão manual' }}</p>
      <p class="text-sm text-neutral-600">{{ formatDate(purchase.purchasedAt) }} · {{ money(purchase.pricePaidCents) }}</p>
      <p class="mt-1 text-xs text-neutral-500">
        {{ purchase.validityDays ? `Validade de ${purchase.validityDays} dias após o primeiro uso` : 'Sem validade' }}
      </p>
      <ul class="mt-3 space-y-1 text-sm">
        <li v-for="balance in purchase.balances" :key="balance.serviceId">
          {{ balance.serviceName }} · {{ balance.balance }} crédito(s)
        </li>
      </ul>
    </AppCard>
    <h2 class="pt-2 text-lg font-semibold">Movimentações</h2>
    <AppCard v-for="movement in wallet.movements" :key="movement.id">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="font-medium">{{ movementLabel(movement.movementType) }} · {{ movement.serviceNameSnapshot }}</p>
          <p class="text-sm text-neutral-600">{{ movement.quantity > 0 ? '+' : '' }}{{ movement.quantity }} · {{ formatDate(movement.createdAt) }}</p>
          <p v-if="movement.reason" class="text-xs text-neutral-500">{{ movement.reason }}</p>
        </div>
        <AppButton v-if="movement.movementType === 'consume'" size="sm" variant="outline" @click="reverse(movement.id)">Estornar</AppButton>
      </div>
    </AppCard>
  </div>

  <AppModal :open="sellOpen" title="Vender pacote" @close="sellOpen = false">
    <div class="space-y-4">
      <AppSelect v-model="packageId" label="Pacote">
        <option value="">Selecione</option>
        <option v-for="item in packages" :key="item.id" :value="item.id">{{ item.name }}</option>
      </AppSelect>
      <div v-if="selectedPackage" class="text-sm text-neutral-600">
        <p v-for="item in selectedPackage.items" :key="item.serviceId">{{ item.creditQuantity }}× {{ item.serviceName }}</p>
        <p class="mt-1">Referência: {{ money(selectedPackage.referencePriceCents) }}</p>
      </div>
      <AppInput v-model="paid" label="Valor pago" placeholder="150,00" />
      <label class="flex items-center gap-2 text-sm">
        <input v-model="setValidity" type="checkbox" />
        Definir validade nesta venda
      </label>
      <AppInput v-if="setValidity" v-model="validity" label="Validade em dias" type="number" hint="Vazio significa sem validade." />
      <AppButton block :disabled="!packageId || !paid" @click="sell">Confirmar venda</AppButton>
    </div>
  </AppModal>

  <AppModal :open="grantOpen" title="Conceder créditos" @close="grantOpen = false">
    <div class="space-y-4">
      <AppSelect v-model="serviceId" label="Serviço">
        <option value="">Selecione</option>
        <option v-for="service in services" :key="service.id" :value="service.id">{{ service.name }}</option>
      </AppSelect>
      <AppInput v-model="quantity" label="Quantidade" type="number" />
      <AppInput v-model="grantValidity" label="Validade em dias" type="number" hint="Vazio significa sem validade." />
      <AppInput v-model="reason" label="Motivo" />
      <AppButton block :disabled="!serviceId" @click="grant">Confirmar concessão</AppButton>
    </div>
  </AppModal>
</template>
