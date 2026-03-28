import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', () => {
  const isTarotMode = ref(false)

  function setTarotMode(value: boolean) {
    isTarotMode.value = value
  }

  function resetTarotMode() {
    isTarotMode.value = false
  }

  return {
    isTarotMode,
    setTarotMode,
    resetTarotMode,
  }
})
