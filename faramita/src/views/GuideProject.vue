<script setup lang="ts">
import MarkdownIt from 'markdown-it'
import { computed, ref, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { getPublicGuideDetail } from '@/api/guides'
import { ApiError } from '@/types/api'
import type { GuidePublicDetail } from '@/types/guide'

interface Props {
  slug?: string
}

const props = defineProps<Props>()
const route = useRoute()

const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
})

const currentSlug = computed(() => props.slug ?? (typeof route.params.slug === 'string' ? route.params.slug : ''))

const project = ref<GuidePublicDetail | null>(null)
const loading = ref(true)
const errorMessage = ref('')
const notFound = ref(false)

const renderedMarkdown = computed(() => (project.value ? md.render(project.value.markdownContent) : ''))

async function loadProject() {
  loading.value = true
  errorMessage.value = ''
  notFound.value = false

  try {
    project.value = await getPublicGuideDetail(currentSlug.value)
  } catch (error) {
    project.value = null

    if (error instanceof ApiError && error.status === 404) {
      notFound.value = true
    } else {
      errorMessage.value = error instanceof ApiError ? error.message : '项目加载失败，请稍后重试'
    }
  } finally {
    loading.value = false
  }
}

watch(currentSlug, () => {
  if (currentSlug.value) {
    loadProject()
  } else {
    project.value = null
    loading.value = false
    notFound.value = true
  }
}, { immediate: true })
</script>

<template>
  <section class="container mx-auto px-6 py-12 max-w-4xl">
    <template v-if="loading">
      <article class="surface-panel rounded-3xl p-6 md:p-8 text-sm text-theme-muted">
        正在加载 GUIDE 内容...
      </article>
    </template>

    <template v-else-if="errorMessage">
      <article class="rounded-3xl border border-rose-500/20 bg-rose-500/5 p-6 md:p-8">
        <h2 class="font-serif text-2xl text-gray-900 dark:text-gray-100 mb-3">加载失败</h2>
        <p class="text-sm md:text-base text-theme-muted mb-6">{{ errorMessage }}</p>
        <div class="flex flex-wrap gap-4">
          <button
            type="button"
            class="inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-medium transition-all duration-300 bg-gray-900 text-white hover:bg-black dark:bg-[#1a212a] dark:text-white dark:hover:bg-[#242d38] dark:border dark:border-white/10"
            @click="loadProject"
          >
            重试
          </button>
          <RouterLink
            to="/"
            class="inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-medium transition-all duration-300 border border-gray-300 text-gray-700 hover:border-gray-400 hover:text-gray-900 dark:border-white/20 dark:bg-[#121820]/80 dark:text-gray-200 dark:hover:border-white/40 dark:hover:bg-[#1a212a] dark:hover:text-white"
          >
            返回首页
          </RouterLink>
        </div>
      </article>
    </template>

    <template v-else-if="project">
      <div class="relative mb-14">
        <div class="md:pr-56">
          <header class="mb-10">
            <p class="text-xs font-sans font-medium tracking-widest uppercase text-theme-subtle mb-3">
              {{ project.subtitle }}
            </p>
            <h2 class="font-serif text-3xl md:text-4xl text-gray-900 dark:text-gray-100 mb-4">
              {{ project.title }}
            </h2>
            <p class="text-sm md:text-base text-theme-muted leading-relaxed">
              {{ project.description }}
            </p>
          </header>

          <div class="flex flex-col sm:flex-row gap-4">
            <a
              v-if="project.downloadUrl"
              :href="project.downloadUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-medium transition-all duration-300 bg-gray-900 text-white hover:bg-black dark:bg-[#1a212a] dark:text-white dark:hover:bg-[#242d38] dark:border dark:border-white/10"
            >
              {{ project.downloadLabel || '下载项目资源' }}
            </a>

            <a
              v-if="project.webVersionUrl"
              :href="project.webVersionUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-medium transition-all duration-300 border border-gray-300 text-gray-700 hover:border-gray-400 hover:text-gray-900 dark:border-white/20 dark:bg-[#121820]/80 dark:text-gray-200 dark:hover:border-white/40 dark:hover:bg-[#1a212a] dark:hover:text-white"
            >
              {{ project.webVersionLabel || '前往项目页' }}
            </a>
          </div>
        </div>

        <div v-if="project.logoUrl" class="absolute top-0 right-0 hidden md:flex items-center h-full">
          <img
            :src="project.logoUrl"
            :alt="`${project.title} Logo`"
            class="w-44 h-44 lg:w-52 lg:h-52 rounded-3xl object-cover border border-gray-200 dark:border-white/10 shadow-2xl transition-transform duration-500 hover:scale-105"
          />
        </div>
      </div>

      <article class="border-t border-gray-100 dark:border-white/5 pt-12">
        <h3 class="font-serif text-2xl text-gray-900 dark:text-gray-100 mb-6">项目介绍</h3>
        <div class="markdown-content text-sm md:text-base leading-relaxed text-gray-600 dark:text-gray-300" v-html="renderedMarkdown"></div>
      </article>
    </template>

    <template v-else-if="notFound">
      <article class="surface-panel rounded-2xl p-6 md:p-8">
        <h2 class="font-serif text-2xl text-gray-900 dark:text-gray-100 mb-3">项目不存在</h2>
        <p class="text-sm md:text-base text-theme-muted mb-6">未找到对应的项目引导页。</p>
        <RouterLink
          to="/"
          class="inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-medium transition-all duration-300 border border-gray-300 text-gray-700 hover:border-gray-400 hover:text-gray-900 dark:border-white/20 dark:bg-[#121820]/80 dark:text-gray-200 dark:hover:border-white/40 dark:hover:bg-[#1a212a] dark:hover:text-white"
        >
          返回首页
        </RouterLink>
      </article>
    </template>
  </section>
</template>

<style scoped>
.container {
  max-width: 1280px;
}

.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3),
.markdown-content :deep(h4) {
  font-family: var(--font-serif);
  color: var(--text-primary);
  margin-top: 1.4rem;
  margin-bottom: 0.8rem;
  line-height: 1.35;
}

.markdown-content :deep(p),
.markdown-content :deep(li) {
  color: var(--text-secondary);
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  padding-left: 1.4rem;
  margin: 0.8rem 0;
}

.markdown-content :deep(code) {
  padding: 0.1rem 0.3rem;
  border-radius: 0.35rem;
  background: rgba(0, 0, 0, 0.05);
}

.dark .markdown-content :deep(code) {
  background: rgba(255, 255, 255, 0.1);
}

.markdown-content :deep(pre) {
  padding: 0.9rem;
  border-radius: 0.75rem;
  overflow-x: auto;
  background: rgba(0, 0, 0, 0.04);
}

.dark .markdown-content :deep(pre) {
  background: rgba(255, 255, 255, 0.06);
}

.markdown-content :deep(a) {
  text-decoration: underline;
}
</style>
