import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useToastStore = defineStore('toast', () => {
  const message = ref('')
  const tone = ref('info')
  let timer

  function push(text, nextTone = 'info') {
    message.value = text
    tone.value = nextTone
    clearTimeout(timer)
    timer = setTimeout(() => {
      message.value = ''
    }, 3400)
  }

  return { message, tone, push }
})
