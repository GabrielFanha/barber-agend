<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSessionStore } from '@/stores/session'
import AppIcon from '@/components/AppIcon.vue'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()
const moreOpen = ref(false)

const primary = [
  { to: '/admin/dashboard', label: 'Início', icon: 'home' },
  { to: '/admin/agenda', label: 'Agenda', icon: 'calendar' },
  { to: '/admin/clientes', label: 'Clientes', icon: 'users' },
  { to: '/admin/servicos', label: 'Serviços', icon: 'scissors' },
]

const extra = [
  { to: '/admin/pacotes', label: 'Pacotes', icon: 'package' },
  { to: '/admin/configuracoes', label: 'Configurações', icon: 'settings' },
]

const all = [...primary, ...extra]
const moreActive = computed(() => extra.some((item) => route.path.startsWith(item.to)))

function active(path) {
  return route.path === path || route.path.startsWith(`${path}/`)
}

async function logout() {
  await session.logout()
  router.push('/login')
}
</script>

<template>
  <div class="min-h-screen md:grid md:grid-cols-[240px_1fr]">
    <aside class="hidden border-r border-neutral-200 bg-white md:flex md:min-h-screen md:flex-col md:p-4">
      <p class="px-3 py-4 text-base font-semibold">Barber Agenda</p>
      <nav class="flex flex-1 flex-col gap-1">
        <router-link
          v-for="item in all"
          :key="item.to"
          :to="item.to"
          class="flex h-10 items-center gap-2 rounded-[10px] px-3 text-sm"
          :class="active(item.to) ? 'bg-primary-50 font-medium text-primary-600' : 'text-neutral-600 hover:bg-neutral-50'"
        >
          <AppIcon :name="item.icon" class="h-5 w-5" />
          {{ item.label }}
        </router-link>
      </nav>
      <button type="button" class="h-10 rounded-[10px] px-3 text-left text-sm text-neutral-600 hover:bg-neutral-50" @click="logout">
        Sair
      </button>
    </aside>

    <div class="pb-24 md:pb-0">
      <header class="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 md:hidden">
        <p class="font-semibold">Barber Agenda</p>
        <button type="button" class="text-sm text-neutral-600" @click="logout">Sair</button>
      </header>
      <main class="mx-auto w-full max-w-[1280px] px-4 py-4 md:px-8 md:py-6">
        <router-view />
      </main>
    </div>

    <nav class="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-neutral-200 bg-white md:hidden">
      <router-link
        v-for="item in primary"
        :key="item.to"
        :to="item.to"
        class="flex h-16 flex-col items-center justify-center gap-1 text-[11px]"
        :class="active(item.to) ? 'text-primary-600' : 'text-neutral-500'"
      >
        <AppIcon :name="item.icon" class="h-5 w-5" />
        {{ item.label }}
      </router-link>
      <button
        type="button"
        class="flex h-16 flex-col items-center justify-center gap-1 text-[11px]"
        :class="moreActive ? 'text-primary-600' : 'text-neutral-500'"
        @click="moreOpen = !moreOpen"
      >
        <AppIcon name="package" class="h-5 w-5" />
        Mais
      </button>
    </nav>

    <div v-if="moreOpen" class="fixed inset-0 z-30 bg-neutral-950/30 md:hidden" @click="moreOpen = false">
      <div class="absolute inset-x-4 bottom-20 rounded-[14px] border border-neutral-200 bg-white p-2 shadow-md" @click.stop>
        <router-link
          v-for="item in extra"
          :key="item.to"
          :to="item.to"
          class="flex h-12 items-center gap-2 rounded-[10px] px-3 text-sm"
          @click="moreOpen = false"
        >
          <AppIcon :name="item.icon" class="h-5 w-5" />
          {{ item.label }}
        </router-link>
      </div>
    </div>
  </div>
</template>
