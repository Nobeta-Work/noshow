import { computed, ref } from 'vue'

type ThemePreference = 'light' | 'dark' | null
type ForcedTheme = 'light' | 'dark' | null

const STORAGE_KEY = 'faramita-theme'
const SYSTEM_QUERY = '(prefers-color-scheme: dark)'

const preferredTheme = ref<ThemePreference>(null)
const forcedTheme = ref<ForcedTheme>(null)
const isDark = ref(false)

let initialized = false
let mediaQuery: MediaQueryList | null = null

function isBrowser() {
  return typeof window !== 'undefined' && typeof document !== 'undefined'
}

function readStoredPreference(): ThemePreference {
  if (!isBrowser()) {
    return null
  }

  const saved = window.localStorage.getItem(STORAGE_KEY)
  return saved === 'light' || saved === 'dark' ? saved : null
}

function writeStoredPreference() {
  if (!isBrowser()) {
    return
  }

  if (preferredTheme.value) {
    window.localStorage.setItem(STORAGE_KEY, preferredTheme.value)
  } else {
    window.localStorage.removeItem(STORAGE_KEY)
  }
}

function resolveDarkMode() {
  if (forcedTheme.value) {
    return forcedTheme.value === 'dark'
  }

  if (preferredTheme.value) {
    return preferredTheme.value === 'dark'
  }

  return mediaQuery?.matches ?? false
}

function applyTheme() {
  if (!isBrowser()) {
    return
  }

  isDark.value = resolveDarkMode()

  const root = document.documentElement
  root.classList.toggle('dark', isDark.value)
  root.style.colorScheme = isDark.value ? 'dark' : 'light'
}

function handleSystemThemeChange() {
  if (!preferredTheme.value && !forcedTheme.value) {
    applyTheme()
  }
}

export function initializeTheme() {
  if (!isBrowser() || initialized) {
    if (isBrowser()) {
      applyTheme()
    }
    return
  }

  preferredTheme.value = readStoredPreference()
  mediaQuery = window.matchMedia(SYSTEM_QUERY)

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', handleSystemThemeChange)
  } else {
    mediaQuery.addListener(handleSystemThemeChange)
  }

  initialized = true
  applyTheme()
}

export function useTheme() {
  initializeTheme()

  function setTheme(theme: Exclude<ThemePreference, null>) {
    preferredTheme.value = theme
    writeStoredPreference()
    applyTheme()
  }

  function toggleTheme() {
    setTheme(isDark.value ? 'light' : 'dark')
  }

  function clearThemePreference() {
    preferredTheme.value = null
    writeStoredPreference()
    applyTheme()
  }

  function setForcedTheme(theme: ForcedTheme) {
    forcedTheme.value = theme
    applyTheme()
  }

  return {
    isDark,
    themePreference: computed(() => preferredTheme.value ?? 'system'),
    forcedTheme: computed(() => forcedTheme.value),
    toggleTheme,
    setTheme,
    clearThemePreference,
    setForcedTheme,
    initializeTheme,
  }
}
