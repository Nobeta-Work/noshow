<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  currentPage: number
  totalPages: number
}>()

const progress = computed(() => {
  if (props.totalPages <= 1) return 0
  return (props.currentPage - 1) / (props.totalPages - 1)
})

const isLastPage = computed(() => props.currentPage >= props.totalPages)
</script>

<template>
  <div class="scroll-indicator" v-if="totalPages > 1">
    <!-- 顶部三角形标记 -->
    <div class="scroll-indicator__cap scroll-indicator__cap--top">
      <svg width="10" height="6" viewBox="0 0 10 6"><path d="M5,6 L0,0 L10,0 Z" fill="currentColor"/></svg>
    </div>
    <!-- 轨道 -->
    <div class="scroll-indicator__track">
      <div
        class="scroll-indicator__dot"
        :class="{ 'is-last': isLastPage }"
        :style="{ top: `${progress * 100}%` }"
      />
      <!-- 页码标记点 -->
      <div
        v-for="n in totalPages"
        :key="n"
        class="scroll-indicator__tick"
        :class="{ 'is-active': n <= currentPage }"
        :style="{ top: `${((n - 1) / (totalPages - 1)) * 100}%` }"
      />
    </div>
    <!-- 底部三角形标记 -->
    <div class="scroll-indicator__cap scroll-indicator__cap--bottom">
      <svg width="10" height="6" viewBox="0 0 10 6"><path d="M5,0 L10,6 L0,6 Z" fill="currentColor"/></svg>
    </div>
  </div>
</template>

<style scoped>
.scroll-indicator {
  position: fixed;
  right: 20px;
  top: 18%;
  bottom: 12%;
  z-index: 40;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0;
}

/* 三角形端点 */
.scroll-indicator__cap {
  color: var(--text-tertiary);
  opacity: 0.5;
  flex-shrink: 0;
  transition: color 0.4s ease;
}
.scroll-indicator__cap--top {
  margin-bottom: 4px;
}
.scroll-indicator__cap--bottom {
  margin-top: 4px;
}

/* 轨道 */
.scroll-indicator__track {
  position: relative;
  width: 3px;
  flex: 1;
  background: var(--border-subtle);
  border-radius: 2px;
  min-height: 60px;
}

/* 滑动圆点 */
.scroll-indicator__dot {
  position: absolute;
  left: 50%;
  width: 10px;
  height: 10px;
  margin-left: -5px;
  margin-top: -5px;
  border-radius: 50%;
  background: var(--text-primary);
  transition: top 0.6s cubic-bezier(0.19, 1, 0.22, 1),
              background 0.4s ease,
              box-shadow 0.4s ease;
  box-shadow:
    0 0 8px rgba(0, 0, 0, 0.15),
    0 2px 4px rgba(0, 0, 0, 0.1);
}

.dark .scroll-indicator__dot {
  box-shadow:
    0 0 8px rgba(255, 255, 255, 0.08),
    0 2px 4px rgba(0, 0, 0, 0.3);
}

.scroll-indicator__dot.is-last {
  background: var(--text-primary);
  box-shadow:
    0 0 12px rgba(0, 0, 0, 0.2),
    0 0 24px rgba(0, 0, 0, 0.1);
}

/* 页码刻度标记 */
.scroll-indicator__tick {
  position: absolute;
  left: 50%;
  width: 4px;
  height: 4px;
  margin-left: -2px;
  margin-top: -2px;
  border-radius: 50%;
  background: var(--border-strong);
  opacity: 0.35;
  transition: opacity 0.3s ease, background 0.3s ease;
  pointer-events: none;
}
.scroll-indicator__tick.is-active {
  background: var(--text-tertiary);
  opacity: 0.7;
}
.scroll-indicator__tick.is-active.is-last-tick {
  opacity: 1;
}

@media (max-width: 767px) {
  .scroll-indicator {
    display: none;
  }
}
</style>
