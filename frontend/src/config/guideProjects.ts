import defaultGuideIcon from '@/assets/icons/pic.png'
import type { GuidePublicDetail, GuideStatus } from '@/types/guide'

export type GuideDataSource = 'AUTO' | 'STATIC'

export interface GuideProjectConfig {
  slug: string
  title: string
  subtitle?: string | null
  description: string
  logoUrl?: string | null
  mainUrl?: string | null
  mainLabel?: string | null
  subUrl?: string | null
  subLabel?: string | null
  markdownContent?: string | null
  status: GuideStatus
  sortOrder: number
}

// AUTO: 优先使用后端，连接失败时降级到本文件。
// STATIC: 完全跳过后端，适合直接构建并部署 frontend/dist。
export const GUIDE_DATA_SOURCE: GuideDataSource = 'AUTO'

// 纯前端部署只需维护此数组。
// 未填写 logoUrl 时使用默认图标；显式填写 null 可隐藏图标。
// REDIRECT 只使用 mainUrl；DRAFT 不会出现在首页，也不能通过 slug 访问。
export const GUIDE_PROJECT_CONFIG = [
  {
    slug: 'guide',
    title: 'Guide',
    subtitle: '设计系统',
    description: '界面规范与组件参考',
    mainUrl: '/',
    mainLabel: '返回首页',
    subUrl: '/gallery',
    subLabel: '查看画廊',
    markdownContent: '# Guide\n\n这里可以使用 Markdown 编写完整项目介绍。',
    status: 'PUBLISH',
    sortOrder: 0,
  },
  { slug: 'projects', title: 'Projects', subtitle: '实验记录', description: '正在构建的实验与作品', status: 'PUBLISH', sortOrder: 10 },
  { slug: 'notes', title: 'Notes', subtitle: '随手记', description: '零散想法与开发笔记', status: 'PUBLISH', sortOrder: 20 },
  { slug: 'about', title: 'About', subtitle: '关于 Nobeta', description: '个人简介与本站说明', status: 'PUBLISH', sortOrder: 30 },
  { slug: 'archive', title: 'Archive', subtitle: '归档', description: '按时间整理过往内容', status: 'PUBLISH', sortOrder: 40 },
  { slug: 'links', title: 'Links', subtitle: '外部链接', description: '常用站点与外部入口', status: 'PUBLISH', sortOrder: 50 },
  { slug: 'worlds', title: 'Worlds', subtitle: '世界与故事', description: '世界观、角色与故事设定', status: 'PUBLISH', sortOrder: 60 },
  {
    slug: 'gallery',
    title: 'Gallery',
    subtitle: '图像收藏',
    description: '插画、照片与视觉收藏',
    mainUrl: '/gallery',
    status: 'REDIRECT',
    sortOrder: 70,
  },
  { slug: 'lab', title: 'Lab', subtitle: '试验场', description: '尚未定型的交互试验', status: 'PUBLISH', sortOrder: 80 },
  { slug: 'bbs', title: 'BBS', subtitle: '交流空间', description: '讨论、留言与社区入口', status: 'PUBLISH', sortOrder: 90 },
  { slug: 'tools', title: 'Tools', subtitle: '工具集', description: '常用工具与效率组件', status: 'PUBLISH', sortOrder: 100 },
  { slug: 'downloads', title: 'Downloads', subtitle: '下载', description: '公开文件与资源下载', status: 'PUBLISH', sortOrder: 110 },
  { slug: 'changelog', title: 'Changelog', subtitle: '更新记录', description: '网站与项目更新记录', status: 'PUBLISH', sortOrder: 120 },
  { slug: 'reading', title: 'Reading', subtitle: '阅读清单', description: '书籍、文章与阅读摘记', status: 'PUBLISH', sortOrder: 130 },
  { slug: 'sketches', title: 'Sketches', subtitle: '草图', description: '未完成的草稿与灵感', status: 'PUBLISH', sortOrder: 140 },
  { slug: 'friends', title: 'Friends', subtitle: '友邻', description: '朋友们的个人站点', status: 'PUBLISH', sortOrder: 150 },
  { slug: 'contact', title: 'Contact', subtitle: '联系', description: '邮箱与社交联系方式', status: 'PUBLISH', sortOrder: 160 },
  { slug: 'status', title: 'Status', subtitle: '状态', description: '服务状态与近期动态', status: 'PUBLISH', sortOrder: 170 },
  {
    slug: 'future',
    title: 'Future',
    subtitle: '未公开内容',
    description: '用于演示草稿状态，不会出现在公开页面',
    markdownContent: '# Future\n\n草稿内容可以提前保存在配置中。',
    status: 'DRAFT',
    sortOrder: 180,
  },
] satisfies GuideProjectConfig[]

function normalizeGuideProject(config: GuideProjectConfig): GuidePublicDetail {
  const redirect = config.status === 'REDIRECT'

  return {
    slug: config.slug,
    title: config.title,
    subtitle: config.subtitle ?? null,
    description: config.description,
    logoUrl: config.logoUrl === undefined ? defaultGuideIcon : config.logoUrl,
    mainUrl: config.mainUrl ?? null,
    mainLabel: redirect ? null : (config.mainLabel ?? null),
    subUrl: redirect ? null : (config.subUrl ?? null),
    subLabel: redirect ? null : (config.subLabel ?? null),
    markdownContent: redirect
      ? null
      : (config.markdownContent ?? `# ${config.title}\n\n${config.description}`),
    status: config.status,
    sortOrder: config.sortOrder,
  }
}

function validateGuideProjects(projects: GuidePublicDetail[]) {
  const slugs = new Set<string>()
  const validUrl = /^(https?:\/\/.+|\/\S+)$/

  for (const project of projects) {
    if (!/^[a-z0-9-]{2,64}$/.test(project.slug)) {
      throw new Error(`[guideProjects] slug 格式无效: ${project.slug}`)
    }
    if (slugs.has(project.slug)) {
      throw new Error(`[guideProjects] slug 重复: ${project.slug}`)
    }
    if (!project.title.trim() || !project.description.trim()) {
      throw new Error(`[guideProjects] title 和 description 不能为空: ${project.slug}`)
    }
    if (!Number.isInteger(project.sortOrder) || project.sortOrder < 0 || project.sortOrder > 999999) {
      throw new Error(`[guideProjects] sortOrder 必须是 0 到 999999 之间的整数: ${project.slug}`)
    }
    if (project.status === 'REDIRECT' && !project.mainUrl) {
      throw new Error(`[guideProjects] REDIRECT 必须设置 mainUrl: ${project.slug}`)
    }
    for (const [field, value] of Object.entries({
      logoUrl: project.logoUrl,
      mainUrl: project.mainUrl,
      subUrl: project.subUrl,
    })) {
      if (value && !validUrl.test(value)) {
        throw new Error(`[guideProjects] ${field} 必须是 HTTP(S) 地址或站内绝对路径: ${project.slug}`)
      }
    }
    slugs.add(project.slug)
  }
}

export const GUIDE_PROJECTS: GuidePublicDetail[] = GUIDE_PROJECT_CONFIG
  .map(normalizeGuideProject)
  .sort((left, right) => left.sortOrder - right.sortOrder)

validateGuideProjects(GUIDE_PROJECTS)

export const getPublicGuideProjects = () => {
  return GUIDE_PROJECTS.filter(project => project.status !== 'DRAFT')
}

export const getGuideProjectBySlug = (slug: string) => {
  return getPublicGuideProjects().find(project => project.slug === slug)
}
