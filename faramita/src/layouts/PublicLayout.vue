<script setup lang="ts">
import Header from '@/components/Header.vue'
import Footer from '@/components/Footer.vue'
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <Header />

    <main class="flex-1 pt-24 pb-20">
      <slot />
    </main>

    <Footer />
  </div>
</template>
