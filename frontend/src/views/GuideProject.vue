<script setup lang="ts">
import MarkdownIt from 'markdown-it'
import { computed, ref, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { getPublicGuideDetail } from '@/api/guides'
import { GUIDE_DATA_SOURCE, getGuideProjectBySlug } from '@/config/guideProjects'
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

const renderedMarkdown = computed(() => project.value?.markdownContent ? md.render(project.value.markdownContent) : '')
const primaryLinkHref = computed(() => project.value?.mainUrl ?? '')
const primaryLinkLabel = computed(() => project.value?.mainLabel ?? '前往链接')
const subLinkHref = computed(() => project.value?.subUrl ?? '')
const subLinkLabel = computed(() => project.value?.subLabel ?? '更多链接')

async function loadProject() {
  loading.value = true
  errorMessage.value = ''
  notFound.value = false

  const fallbackProject = getGuideProjectBySlug(currentSlug.value)
  if (GUIDE_DATA_SOURCE === 'STATIC') {
    project.value = fallbackProject ?? null
    notFound.value = !fallbackProject
    loading.value = false
    return
  }

  try {
    project.value = await getPublicGuideDetail(currentSlug.value)
  } catch (error) {
    project.value = fallbackProject ?? null

    if (fallbackProject) {
      return
    }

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
      <article class="surface-panel rounded-3xl p-6 md:p-8 text-sm text-muted">
        正在加载 GUIDE 内容...
      </article>
    </template>

    <template v-else-if="errorMessage">
      <article class="rounded-3xl border border-rose-500/20 bg-rose-500/5 p-6 md:p-8">
        <h2 class="font-serif text-2xl text-gray-900 dark:text-gray-100 mb-3">加载失败</h2>
        <p class="text-sm md:text-base text-muted mb-6">{{ errorMessage }}</p>
        <div class="flex flex-wrap gap-4">
          <button
            type="button"
            class="surface-button-primary rounded-xl px-6 py-3 text-sm font-medium"
            @click="loadProject"
          >
            重试
          </button>
          <RouterLink
            to="/"
            class="surface-button-secondary rounded-xl"
          >
            返回首页
          </RouterLink>
        </div>
      </article>
    </template>

    <template v-else-if="project">
      <div class="md:flex md:gap-16">
          <div class="flex-1">
          <header class="mb-10">
            <h2 class="font-serif text-3xl md:text-4xl text-gray-900 dark:text-gray-100 mb-2">
              {{ project.title }}
            </h2>
            <p class="text-sm text-muted mb-4">{{ project.subtitle }}</p>
            <p class="text-sm md:text-base text-muted leading-relaxed">
              {{ project.description }}
            </p>
          </header>

          <div class="flex flex-col sm:flex-row gap-4">
            <a
              v-if="primaryLinkHref"
              :href="primaryLinkHref"
              target="_blank"
              rel="noopener noreferrer"
              class="surface-button-primary rounded-xl px-6 py-3 text-sm font-medium"
            >
              {{ primaryLinkLabel }}
            </a>

            <a
              v-if="subLinkHref"
              :href="subLinkHref"
              target="_blank"
              rel="noopener noreferrer"
              class="surface-button-secondary rounded-xl"
            >
              {{ subLinkLabel }}
            </a>
          </div>
          </div>

          <div v-if="project.logoUrl" class="shrink-0 mt-8 md:mt-0">
            <img
              :src="project.logoUrl"
              :alt="`${project.title} Logo`"
              class="w-44 h-44 lg:w-52 lg:h-52 rounded-3xl object-cover border border-gray-200 dark:border-white/10 shadow-2xl transition-transform duration-500 hover:scale-105"
            />
          </div>
        </div>

      <article v-if="renderedMarkdown" class="border-t border-gray-100 dark:border-white/5 pt-12">
        <h3 class="font-serif text-2xl text-gray-900 dark:text-gray-100 mb-6">项目介绍</h3>
        <div class="markdown-content text-sm md:text-base leading-relaxed text-gray-600 dark:text-gray-300" v-html="renderedMarkdown"></div>
      </article>
    </template>

    <template v-else-if="notFound">
      <article class="surface-panel rounded-2xl p-6 md:p-8">
        <h2 class="font-serif text-2xl text-gray-900 dark:text-gray-100 mb-3">项目不存在</h2>
        <p class="text-sm md:text-base text-muted mb-6">未找到对应的项目引导页。</p>
        <RouterLink
          to="/"
          class="surface-button-secondary rounded-xl"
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
