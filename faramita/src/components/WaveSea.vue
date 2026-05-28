<script setup lang="ts">
defineProps<{
  visible?: boolean
}>()
</script>

<template>
  <div v-if="visible" class="wave-sea">
    <svg
      class="wave-sea__svg"
      viewBox="0 0 2400 180"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <!-- 基础波浪路径 -->
      <defs>
        <path id="wp" d="M0,90 C80,50 160,130 240,90 S400,50 480,90 S640,130 720,90 S880,50 960,90 S1120,130 1200,90 S1360,50 1440,90 S1600,130 1680,90 S1840,50 1920,90 S2080,130 2160,90 S2320,50 2400,90 L2400,180 L0,180 Z" />
        <path id="wp2" d="M0,110 C70,75 140,145 210,110 S350,75 420,110 S560,145 630,110 S770,75 840,110 S980,145 1050,110 S1190,75 1260,110 S1400,145 1470,110 S1610,75 1680,110 S1820,145 1890,110 S2030,75 2100,110 S2240,145 2310,110 L2400,100 L2400,180 L0,180 Z" />
      </defs>

      <!-- 第4层（最远/最淡）-->
      <use href="#wp2" class="wl" style="--d:16s; --del:0s; --op:0.12; --y:10" />
      <!-- 第3层 -->
      <use href="#wp" class="wl" style="--d:13s; --del:-3s; --op:0.18; --y:30" />
      <!-- 第2层 -->
      <use href="#wp2" class="wl" style="--d:11s; --del:-6s; --op:0.24; --y:55" />
      <!-- 第1层（最近/最深）-->
      <use href="#wp" class="wl" style="--d:9s; --del:-1s; --op:0.32; --y:78" />
    </svg>
  </div>
</template>

<style scoped>
.wave-sea {
  width: 100%;
  height: 150px;
  overflow: hidden;
  position: relative;
}

.wave-sea__svg {
  width: 200%;
  height: 100%;
  position: absolute;
  left: 0;
  top: 0;
}

/* 每层波浪：粗填充 + 呼吸闪烁 + 流动 */
.wl {
  fill: var(--text-primary);
  opacity: var(--op);
  transform: translateY(calc(var(--y) * 1px));
  animation:
    waveSlide var(--d) linear infinite,
    waveBreathe 3s ease-in-out infinite alternate;
  animation-delay: var(--del), var(--del);
}

@keyframes waveSlide {
  from { transform: translateY(calc(var(--y) * 1px)) translateX(0); }
  to   { transform: translateY(calc(var(--y) * 1px)) translateX(-50%); }
}

@keyframes waveBreathe {
  0%   { opacity: calc(var(--op) * 0.5); }
  100% { opacity: calc(var(--op) * 1.1); }
}
</style>
