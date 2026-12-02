<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSessionStore } from '@/stores/session'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  loading.value = true
  try {
    await session.login({ email: email.value, password: password.value })
    router.push(route.query.redirect || '/admin/dashboard')
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
    <p class="text-sm text-neutral-500">Área da barbearia</p>
    <h1 class="mt-1 text-2xl font-semibold">Entrar</h1>
    <form class="mt-6 space-y-4" @submit.prevent="submit">
      <AppInput v-model="email" label="E-mail" type="email" autocomplete="username" />
      <AppInput v-model="password" label="Senha" type="password" autocomplete="current-password" :error="error" />
      <AppButton type="submit" size="lg" block :loading="loading">Entrar</AppButton>
    </form>
    <router-link to="/agendar" class="mt-6 text-center text-sm text-primary-600">Ir para o agendamento</router-link>
  </main>
</template>
