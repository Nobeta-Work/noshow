<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import type { NavLink } from '@/config/navConfig'

interface Props {
  item: NavLink
  index: number
  total: number
  crownArea: { cx: number; cy: number; rx: number; ry: number }
  isDark: boolean
  containerWidth: number
  containerHeight: number
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'select', index: number): void
}>()

const isVisible = ref(false)
const isHovered = ref(false)

onMounted(() => {
  // Staggered entrance
  const delay = 1200 + props.index * 80 // after tree growth animation (2.5s → start at 1.2s for overlap)
  setTimeout(() => {
    isVisible.value = true
  }, delay)
})

function hashToFloat(seed: number): number {
  let h = Math.imul(seed, 0xcc9e2d51)
  h = Math.imul(h ^ (h >>> 15), 0x1b873593)
  h = h ^ (h >>> 13)
  h = Math.imul(h ^ (h >>> 15), 0xcc9e2d51)
  h = h ^ (h >>> 15)
  return (h >>> 0) / 4294967296
}

const stickerPosition = computed(() => {
  const { cx, cy, rx, ry } = props.crownArea
  if (!rx || !ry) return { x: 0, y: 0, rotation: 0 }

  // Golden angle spiral distribution for even spacing
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))
  const angle = props.index * goldenAngle + Math.PI * 0.3 // offset so first item is at top
  const radius = Math.sqrt((props.index + 0.5) / props.total) * 0.75

  const x = cx + Math.cos(angle) * rx * radius
  const y = cy + Math.sin(angle) * ry * radius

  // Slight random rotation for sticker feel
  const rotation = (hashToFloat(props.index * 97 + 13) - 0.5) * 14

  return { x, y, rotation }
})

const isMobile = computed(() => props.containerWidth < 640)
const stickerSize = computed(() => isMobile.value ? 56 : 80)

function handleClick() {
  emit('select', props.index)
}

function handleMouseEnter() {
  isHovered.value = true
}

function handleMouseLeave() {
  isHovered.value = false
}
</script>

<template>
  <div
    class="tree-sticker"
    :class="{
      'is-dark': isDark,
      'is-visible': isVisible,
      'is-hovered': isHovered,
      'is-mobile': isMobile,
    }"
    :style="{
      left: stickerPosition.x + 'px',
      top: stickerPosition.y + 'px',
      width: stickerSize + 'px',
      height: stickerSize + 'px',
      '--sticker-rotate': stickerPosition.rotation + 'deg',
      '--sticker-delay': (index * 80) + 'ms',
    }"
    @click="handleClick"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
    role="button"
    :aria-label="item.title"
    tabindex="0"
    @keydown.enter="handleClick"
    @keydown.space.prevent="handleClick"
  >
    <div class="tree-sticker__inner">
      <img
        v-if="item.iconPath"
        :src="item.iconPath"
        class="tree-sticker__icon"
        alt=""
        loading="lazy"
      />
      <span v-else class="tree-sticker__fallback">{{ item.title?.slice(0, 1) }}</span>
    </div>
    <span class="tree-sticker__label">{{ item.title }}</span>
  </div>
</template>

<style scoped>
.tree-sticker {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  z-index: 20;
  cursor: pointer;
  transform: rotate(var(--sticker-rotate, 0deg)) scale(0);
  opacity: 0;
  pointer-events: none;
  transition:
    transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1),
    opacity 0.4s ease,
    box-shadow 0.3s ease;
  will-change: transform, opacity;
}

.tree-sticker.is-visible {
  transform: rotate(var(--sticker-rotate, 0deg)) scale(1);
  opacity: 1;
  pointer-events: auto;
}

.tree-sticker.is-hovered {
  transform: rotate(var(--sticker-rotate, 0deg)) scale(1.18);
}

.tree-sticker__inner {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 14px;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.92);
  border: 2px solid rgba(0, 0, 0, 0.06);
  box-shadow:
    2px 3px 8px rgba(0, 0, 0, 0.12),
    0 1px 3px rgba(0, 0, 0, 0.08);
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.tree-sticker.is-hovered .tree-sticker__inner {
  box-shadow:
    4px 6px 16px rgba(0, 0, 0, 0.18),
    0 2px 6px rgba(0, 0, 0, 0.1);
  border-color: rgba(0, 0, 0, 0.12);
}

/* Dark mode */
.tree-sticker.is-dark .tree-sticker__inner {
  background: rgba(20, 25, 45, 0.88);
  border-color: rgba(120, 150, 220, 0.2);
  box-shadow:
    2px 3px 8px rgba(0, 0, 0, 0.3),
    0 0 12px rgba(120, 150, 220, 0.08);
}

.tree-sticker.is-dark.is-hovered .tree-sticker__inner {
  border-color: rgba(120, 150, 220, 0.4);
  box-shadow:
    4px 6px 16px rgba(0, 0, 0, 0.4),
    0 0 20px rgba(120, 150, 220, 0.15);
}

.tree-sticker__icon {
  width: 60%;
  height: 60%;
  object-fit: contain;
  border-radius: 4px;
}

.tree-sticker__fallback {
  font-size: 1.6rem;
  font-weight: 700;
  color: rgba(0, 0, 0, 0.5);
  user-select: none;
}

.tree-sticker.is-dark .tree-sticker__fallback {
  color: rgba(180, 200, 255, 0.7);
}

.tree-sticker__label {
  font-size: 0.7rem;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.7);
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  line-height: 1.2;
}

.tree-sticker.is-dark .tree-sticker__label {
  color: rgba(180, 200, 255, 0.75);
}

/* Mobile */
.tree-sticker.is-mobile .tree-sticker__inner {
  border-radius: 10px;
}

.tree-sticker.is-mobile .tree-sticker__fallback {
  font-size: 1.2rem;
}

.tree-sticker.is-mobile .tree-sticker__label {
  font-size: 0.6rem;
}

/* Focus visible for keyboard nav */
.tree-sticker:focus-visible .tree-sticker__inner {
  outline: 2px solid rgba(100, 140, 220, 0.8);
  outline-offset: 2px;
}

.tree-sticker.is-dark:focus-visible .tree-sticker__inner {
  outline-color: rgba(140, 180, 255, 0.8);
}

@media (prefers-reduced-motion: reduce) {
  .tree-sticker {
    transition: none !important;
    transform: rotate(var(--sticker-rotate, 0deg)) scale(1) !important;
    opacity: 1 !important;
    pointer-events: auto !important;
  }
}
</style>
