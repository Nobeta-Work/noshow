<script setup lang="ts">
import { ref } from 'vue'
import { useTheme } from '@/composables/useTheme'
import { Sun, Moon, Github, Mail, Check, X, Share2 } from 'lucide-vue-next'
import { useUiStore } from '@/stores/ui'

const { isDark, toggleTheme } = useTheme()
const uiStore = useUiStore()
const isMenuOpen = ref(false)
const showTarotWarning = ref(false)

const handleThemeToggle = () => {
    if (uiStore.isTarotMode) {
        showTarotWarning.value = true
        setTimeout(() => showTarotWarning.value = false, 2000)
        return
    }
    toggleTheme()
}

const btnClass = 'surface-button-icon relative group'

const emailCopied = ref(false)
function copyEmail() {
  navigator.clipboard.writeText('qw1450975458@163.com').then(() => {
    emailCopied.value = true
    setTimeout(() => { emailCopied.value = false }, 2000)
    isMenuOpen.value = false // Close menu after action
  })
}
</script>

<template>
  <header 
    class="fixed top-0 left-0 right-0 z-50 px-4 md:px-6 py-4 transition-all duration-500 border-b border-transparent dark:border-white/5 backdrop-blur-sm bg-white/80 dark:bg-[#080b10]/88"
  >
    <div class="max-w-7xl mx-auto flex items-center justify-between">
      <!-- Logo -->
      <RouterLink to="/" class="group cursor-pointer block">
        <h1 class="text-2xl md:text-3xl font-heading font-medium tracking-wide flex items-center gap-2 md:gap-4">
          <span class="text-gray-900 dark:text-white smooth-transition">Faramita</span>
          <span class="text-gray-300 dark:text-white/40 text-xl md:text-2xl font-light pb-1 smooth-transition">|</span>
          <span class="text-gray-500 dark:text-gray-300 text-lg md:text-xl smooth-transition font-sans font-light tracking-widest">彼岸</span>
        </h1>
      </RouterLink>

      <div class="flex items-center gap-2 md:gap-3">
        <!-- Desktop Actions -->
        <div class="hidden md:flex items-center gap-3">
          <a
            href="https://github.com/Nobeta-Work"
            target="_blank"
            rel="noopener noreferrer"
            title="Github"
            :class="btnClass"
          >
            <Github class="w-5 h-5 text-gray-800 dark:text-gray-200" />
          </a>

          <button @click="copyEmail" :title="emailCopied ? '已复制邮箱' : '复制邮箱'" :class="btnClass">
            <div class="relative w-5 h-5">
              <Mail class="absolute inset-0 w-full h-full text-gray-800 dark:text-gray-200 transition-all duration-300" :class="emailCopied ? 'opacity-0 scale-50' : 'opacity-100 scale-100'" />
              <Check class="absolute inset-0 w-full h-full text-emerald-500 transition-all duration-300" :class="emailCopied ? 'opacity-100 scale-100' : 'opacity-0 scale-50'" />
            </div>
          </button>
        </div>

        <!-- Mobile Menu Toggle -->
        <div class="md:hidden relative">
          <button @click="isMenuOpen = !isMenuOpen" :class="[btnClass, 'z-50']">
            <Transition
              enter-active-class="transition duration-200 ease-out"
              enter-from-class="opacity-0 rotate-90 scale-50"
              enter-to-class="opacity-100 rotate-0 scale-100"
              leave-active-class="transition duration-200 ease-in"
              leave-from-class="opacity-100 rotate-0 scale-100"
              leave-to-class="opacity-0 -rotate-90 scale-50"
              mode="out-in"
            >
              <component :is="isMenuOpen ? X : Share2" class="w-5 h-5 text-gray-800 dark:text-gray-200" />
            </Transition>
          </button>
          
          <!-- Mobile Dropdown -->
          <Transition
            enter-active-class="transition duration-200 ease-out origin-top-right"
            enter-from-class="opacity-0 scale-95 translate-y-2"
            enter-to-class="opacity-100 scale-100 translate-y-0"
            leave-active-class="transition duration-150 ease-in origin-top-right"
            leave-from-class="opacity-100 scale-100 translate-y-0"
            leave-to-class="opacity-0 scale-95 translate-y-2"
          >
            <div v-if="isMenuOpen" class="absolute right-0 top-full mt-2 w-48 py-2 rounded-xl bg-white dark:bg-[#121820]/95 shadow-xl border border-gray-100 dark:border-white/10 backdrop-blur-xl z-40">
               <a href="https://github.com/Nobeta-Work" target="_blank" class="surface-menu-item">
                 <Github class="w-4 h-4" />
                 <span>Github</span>
               </a>
               <button @click="copyEmail" class="surface-menu-item w-full">
                 <Mail class="w-4 h-4" />
                 <span>{{ emailCopied ? '已复制' : '联系邮箱' }}</span>
                 <Check v-if="emailCopied" class="w-4 h-4 text-emerald-500 ml-auto" />
               </button>
            </div>
          </Transition>
        </div>

        <!-- Theme Toggle (Always Visible) -->
        <button 
            @click="handleThemeToggle" 
            :class="btnClass" 
            aria-label="Toggle Theme"
        >
          <div class="relative w-5 h-5">
            <Sun class="absolute inset-0 w-full h-full text-gray-800 dark:text-gray-200 transition-all duration-500 ease-out" :class="isDark ? 'opacity-0 rotate-90 scale-50' : 'opacity-100 rotate-0 scale-100'" />
            <Moon class="absolute inset-0 w-full h-full text-gray-800 dark:text-gray-200 transition-all duration-500 ease-out" :class="isDark ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-50'" />
          </div>
        </button>
      </div>
    </div>
  </header>

  <!-- Dropping Animation Removed -->

  <Transition
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="-translate-y-2 opacity-0"
    enter-to-class="translate-y-0 opacity-100"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="translate-y-0 opacity-100"
    leave-to-class="-translate-y-2 opacity-0"
  >
    <div v-if="showTarotWarning" class="fixed top-24 left-1/2 -translate-x-1/2 z-[70] px-4 py-2 rounded-full bg-amber-500/90 text-white text-sm backdrop-blur-md shadow-lg shadow-amber-500/20 flex items-center gap-2 pointer-events-none">
      <Sun class="w-4 h-4" />
      当前模式无法切换主题
    </div>
  </Transition>

  <!-- Notification Toast -->
  <Transition
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="-translate-y-2 opacity-0"
    enter-to-class="translate-y-0 opacity-100"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="translate-y-0 opacity-100"
    leave-to-class="-translate-y-2 opacity-0"
  >
    <div v-if="emailCopied" class="fixed top-24 left-1/2 -translate-x-1/2 z-[70] px-4 py-2 rounded-full bg-emerald-500/90 text-white text-sm backdrop-blur-md shadow-lg shadow-emerald-500/20 flex items-center gap-2 pointer-events-none">
      <Check class="w-4 h-4" />
      已复制邮箱地址
    </div>
  </Transition>
</template>
