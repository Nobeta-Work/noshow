<!--
  Footer 组件
  极简风格，底部居中
-->
<script setup lang="ts">
// 无需逻辑
</script>

<template>
  <footer class="py-8 mt-auto smooth-transition">
    <div class="max-w-7xl mx-auto px-6 text-center">
      <div class="inline-flex flex-col items-center gap-2">
        <div class="w-8 h-px bg-gray-200 dark:bg-white/15 mb-2 smooth-transition"></div>
        <a 
          href="https://beian.miit.gov.cn/#/Integrated/index" 
          target="_blank" 
          rel="noopener noreferrer"
          class="text-[10px] tracking-[0.2em] uppercase text-theme-subtle font-sans smooth-transition hover:text-gray-600 dark:hover:text-white cursor-pointer no-underline"
        >
          闽ICP备2025117098号
        </a>
      </div>
    </div>
  </footer>
</template>
