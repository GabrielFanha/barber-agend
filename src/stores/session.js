import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '@/lib/api'

export const useSessionStore = defineStore('session', () => {
  const email = ref('')
  const ready = ref(false)

  async function refresh() {
    try {
      const data = await api.session()
      email.value = data.email
    } catch {
      email.value = ''
    } finally {
      ready.value = true
    }
  }

  async function login(payload) {
    const data = await api.login(payload)
    email.value = data.email
  }

  async function logout() {
    await api.logout()
    email.value = ''
  }

  return { email, ready, refresh, login, logout }
})
