<!--
  DefaultLayout 组件
  默认布局，包含 Header 和 Footer
  为页面内容提供统一的布局结构
-->
<script setup lang="ts">
import Header from '@/components/Header.vue'
import Footer from '@/components/Footer.vue'
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <!-- Header 固定在顶部 -->
    <Header />

    <!-- 主内容区域，使用 flex-1 填充剩余空间 -->
    <main class="flex-1 pt-24 pb-20">
      <slot />
    </main>

    <!-- Footer 固定在底部 -->
    <Footer />
  </div>
</template>
