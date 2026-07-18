<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, X } from 'lucide-vue-next'
import type { GalleryImageListItem } from '@/types/media'

const props = defineProps<{
  images: GalleryImageListItem[]
  initialIndex: number
}>()

const emit = defineEmits<{ close: [] }>()

const currentIndex = ref(props.initialIndex)

function goTo(index: number) {
  if (index >= 0 && index < props.images.length) {
    currentIndex.value = index
  }
}

function next() {
  goTo(currentIndex.value + 1)
}

function prev() {
  goTo(currentIndex.value - 1)
}

function handleKeydown(e: KeyboardEvent) {
  switch (e.key) {
    case 'Escape':
      emit('close')
      break
    case 'ArrowLeft':
      prev()
      break
    case 'ArrowRight':
      next()
      break
  }
}

watch(() => props.initialIndex, (val) => {
  currentIndex.value = val
})

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
  document.body.style.overflow = 'hidden'
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
  document.body.style.overflow = ''
})

const image = computed(() => props.images[currentIndex.value])
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/92 backdrop-blur-md" @click.self="emit('close')">
      <button class="absolute top-4 right-4 z-10 rounded-full bg-white/10 p-3 text-white/80 hover:bg-white/20 transition-colors" @click="emit('close')">
        <X class="w-6 h-6" />
      </button>

      <button
        v-if="currentIndex > 0"
        class="absolute left-4 z-10 rounded-full bg-white/10 p-3 text-white/80 hover:bg-white/20 transition-colors"
        @click.stop="prev"
      >
        <ChevronLeft class="w-6 h-6" />
      </button>

      <button
        v-if="currentIndex < images.length - 1"
        class="absolute right-4 z-10 rounded-full bg-white/10 p-3 text-white/80 hover:bg-white/20 transition-colors"
        @click.stop="next"
      >
        <ChevronRight class="w-6 h-6" />
      </button>

      <div class="max-w-[90vw] max-h-[85vh] flex flex-col items-center gap-4">
        <template v-if="image">
        <img
          :src="image.downloadUrl"
          :alt="image.displayName"
          class="max-w-full max-h-[75vh] object-contain rounded-2xl select-none"
          draggable="false"
        />
        <div class="text-center text-white/70 text-sm">
          <p class="font-medium text-white">{{ image.displayName }}</p>
          <p class="text-white/50">
            {{ image.width ?? '-' }} × {{ image.height ?? '-' }}
            · {{ Math.round(image.fileSize / 1024) }} KB
          </p>
        </div>
        </template>
      </div>

      <div class="absolute bottom-6 left-0 right-0 text-center text-white/30 text-xs">
        {{ currentIndex + 1 }} / {{ images.length }}
      </div>
    </div>
  </Teleport>
</template>