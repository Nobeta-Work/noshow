<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AdminLayout from '@/layouts/AdminLayout.vue'
import PublicLayout from '@/layouts/PublicLayout.vue'

const route = useRoute()

const currentLayout = computed(() => (route.meta.layout === 'admin' ? AdminLayout : PublicLayout))
</script>

<template>
  <div class="nobeta-app min-h-svh">
    <component :is="currentLayout">
      <RouterView />
    </component>
  </div>
</template>
