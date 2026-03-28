import { computed, ref } from 'vue'

type ThemeMode = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'faramita-theme'
const SYSTEM_MEDIA = '(prefers-color-scheme: dark)'

const mode = ref<ThemeMode>('system')
const isDark = ref(false)

let initialized = false
let mediaQuery: MediaQueryList | null = null

function canUseDom() {
  return typeof window !== 'undefined' && typeof document !== 'undefined'
}

function readStoredMode(): ThemeMode {
  if (!canUseDom()) {
    return 'system'
  }

  const saved = window.localStorage.getItem(STORAGE_KEY)
  return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system'
}

function writeStoredMode(value: ThemeMode) {
  if (!canUseDom()) {
    return
  }

  window.localStorage.setItem(STORAGE_KEY, value)
}

function resolveDarkMode(currentMode: ThemeMode) {
  if (currentMode === 'dark') {
    return true
  }

  if (currentMode === 'light') {
    return false
  }

  return mediaQuery?.matches ?? false
}

function applyTheme() {
  if (!canUseDom()) {
    return
  }

  isDark.value = resolveDarkMode(mode.value)
  document.documentElement.classList.toggle('dark', isDark.value)
  document.documentElement.style.colorScheme = isDark.value ? 'dark' : 'light'
}

function handleSystemChange() {
  if (mode.value === 'system') {
    applyTheme()
  }
}

export function initializeTheme() {
  if (!canUseDom()) {
    return
  }

  if (!initialized) {
    mediaQuery = window.matchMedia(SYSTEM_MEDIA)
    mode.value = readStoredMode()

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleSystemChange)
    } else {
      mediaQuery.addListener(handleSystemChange)
    }

    initialized = true
  }

  applyTheme()
}

export function useTheme() {
  initializeTheme()

  function setTheme(nextMode: ThemeMode) {
    mode.value = nextMode
    writeStoredMode(nextMode)
    applyTheme()
  }

  function toggleTheme() {
    setTheme(isDark.value ? 'light' : 'dark')
  }

  return {
    isDark: computed(() => isDark.value),
    themeMode: computed(() => mode.value),
    setTheme,
    toggleTheme,
    initializeTheme,
  }
}
