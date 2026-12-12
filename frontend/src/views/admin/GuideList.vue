<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Plus, SquarePen } from 'lucide-vue-next'
import { getAdminGuides } from '@/api/guides'
import { ApiError } from '@/types/api'
import type { GuideAdminListItem, GuideStatus } from '@/types/guide'
import AdminSearch from '@/components/admin/AdminSearch.vue'
import GuideForm from '@/components/admin/GuideForm.vue'

const router = useRouter()
const route = useRoute()
const labels = { ALL: '全部', PUBLISH: '已发布', REDIRECT: '直达', DRAFT: '草稿' }
const statuses = Object.keys(labels) as (keyof typeof labels)[]
const query = ref('')
const filter = ref<GuideStatus | 'ALL'>('ALL')
const guides = ref<GuideAdminListItem[]>([])
const loading = ref(false)
const error = ref('')
const success = ref('')
const editorOpen = computed(() => route.name === 'admin-guide-create' || route.name === 'admin-guide-edit')
const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' })
const filtered = computed(() => {
  const text = query.value.trim().toLowerCase()
  return guides.value.filter(item => (filter.value === 'ALL' || item.status === filter.value)
    && (item.title + ' /guide/' + item.slug).toLowerCase().includes(text))
})

let generation = 0
async function load() {
  const current = ++generation
  loading.value = true
  error.value = ''
  try {
    const data = await getAdminGuides()
    if (current === generation) guides.value = data
  } catch (e) {
    if (current === generation) error.value = e instanceof ApiError ? e.message : '导航列表加载失败'
  } finally {
    if (current === generation) loading.value = false
  }
}

function close() {
  return router.replace({ name: 'admin-guides' })
}

function saved(title: string) {
  success.value = '已保存「' + title + '」'
  void close()
  void load()
}

onMounted(load)
</script>

<template>
  <section>
    <div class="adm-heading">
      <h1>导航管理</h1>
      <RouterLink class="adm-primary" to="/admin/guides/new"><Plus :size="17" />新建项目</RouterLink>
    </div>

    <div class="adm-tools">
      <div class="adm-filters" role="group" aria-label="按发布状态筛选">
        <button v-for="status in statuses" :key="status" :aria-pressed="filter === status" @click="filter = status">
          {{ labels[status] }}<small>{{ status === 'ALL' ? guides.length : guides.filter(g => g.status === status).length }}</small>
        </button>
      </div>
      <AdminSearch v-model="query" placeholder="搜索标题或路径" />
    </div>
    <p v-if="success" role="status" class="adm-ok">{{ success }}</p>
    <p v-if="loading" class="adm-empty" role="status">正在读取项目…</p>
    <div v-else-if="error" class="adm-empty">
      <p role="alert">{{ error }}</p>
      <button class="adm-button" @click="load">重新加载</button>
    </div>
    <div v-else-if="!filtered.length" class="adm-empty">
      {{ guides.length ? '没有符合条件的项目' : '还没有导航项目' }}
      <button v-if="guides.length" class="adm-button" @click="query = ''; filter = 'ALL'">清除筛选</button>
    </div>
    <template v-else>
      <div class="guide-row heading" aria-hidden="true">
        <span>项目 / 路径</span><span>状态</span><span>排序值</span><span>更新时间</span><span>操作</span>
      </div>
      <article v-for="item in filtered" :key="item.id" class="guide-row">
        <RouterLink class="project-link" :to="{ name: 'admin-guide-edit', params: { id: item.id } }" :title="item.title">
          <strong class="truncate">{{ item.title }}</strong><small class="truncate">/guide/{{ item.slug }}</small>
        </RouterLink>
        <span class="status" :data-status="item.status">{{ labels[item.status] }}</span>
        <span class="order"><span class="sm:hidden">排序 </span>{{ item.sortOrder }}</span>
        <time :datetime="item.updatedAt">{{ item.updatedAt ? dateFormat.format(new Date(item.updatedAt)) : '—' }}</time>
        <div class="row-actions">
          <RouterLink :to="{ name: 'admin-guide-edit', params: { id: item.id } }" :aria-label="'编辑' + item.title">
            <SquarePen :size="14" />编辑
          </RouterLink>
          <RouterLink
            v-if="item.status !== 'DRAFT'" :to="{ name: 'admin-guide-edit', params: { id: item.id }, query: { withdraw: '1' } }"
            :aria-label="'撤下' + item.title"
          >撤下</RouterLink>
        </div>
      </article>
    </template>

    <GuideForm
      v-if="editorOpen" :key="route.fullPath" :id="route.params.id ? Number(route.params.id) : undefined"
      :withdraw="route.query.withdraw === '1'" @dismiss="close" @saved="saved"
    />
  </section>
</template>

<style scoped>
.guide-row {
  display: grid; align-items: center; gap: 18px; padding: 15px 12px;
  grid-template-columns: minmax(0,1fr) 95px 76px 150px 110px;
  border-bottom: 1px solid var(--line); font-size: 14px;
}
.guide-row:not(.heading):hover { background: #819ffd0a; }
.heading, .guide-row small, time { font-size: 13px; color: var(--adm-muted); }
.heading { padding-top: 0; }
.project-link { display: grid; min-width: 0; gap: 3px; }
strong { font-weight: 500; font-size: 16px; }
.status { display: flex; align-items: center; gap: 7px; font-size: 13px; color: #9cd9bc; }
.status::before { content: ''; display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.status[data-status=DRAFT] { color: var(--gold); }
.status[data-status=REDIRECT] { color: var(--adm-blue); }
.order { color: #ccdaf4; font-variant-numeric: tabular-nums; }
.row-actions, .row-actions a { display: flex; align-items: center; }
.row-actions { gap: 18px; color: var(--adm-blue); }
.row-actions a { gap: 6px; min-height: 38px; }
.guide-row a:hover { color: white; text-decoration: underline; text-underline-offset: 5px; }
@media (max-width: 810px) {
  .guide-row { grid-template-columns: minmax(0,1fr) 72px 68px 106px; gap: 10px; }
  time, .heading span:nth-child(4) { display: none; }
}
@media (max-width: 640px) {
  .heading { display: none; }
  .guide-row { grid-template-columns: minmax(0,1fr) auto; padding: 14px 0; }
  .status { justify-self: end; }
  .row-actions { justify-self: end; }
}
</style>
