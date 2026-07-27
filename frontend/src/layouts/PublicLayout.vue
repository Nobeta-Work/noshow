<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PortalHeader from '@/components/PortalHeader.vue'
import Footer from '@/components/Footer.vue'

const route = useRoute()
const isFullBleed = computed(() => route.meta.fullBleed === true)
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <PortalHeader />

    <main :class="['flex-1', isFullBleed ? '' : 'pt-24 pb-20']">
      <slot />
    </main>

    <Footer v-if="!isFullBleed" />
  </div>
</template>
