<script setup lang="ts">
import { useRoute } from 'vue-router'
import PortalHeader from '@/components/PortalHeader.vue'
import Footer from '@/components/Footer.vue'
import { usePresence } from '@/composables/usePresence'

const route = useRoute()
usePresence()
</script>

<template>
  <div class="public-site" :class="{ 'on-shore': route.name === 'home' }">
    <PortalHeader />
    <main><slot /></main>
    <Footer />
  </div>
</template>

<style scoped>
.public-site { min-height: 100svh; background: var(--paper); color: #f5f7ff }
.public-site:not(.on-shore) { padding-bottom: calc(42px + env(safe-area-inset-bottom)) }
</style>
