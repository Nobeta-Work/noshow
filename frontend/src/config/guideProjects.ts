import defaultGuideIcon from '@/assets/icons/pic.png'
import type { GuidePublicDetail } from '@/types/guide'

type GuideProjectDefinition = Pick<GuidePublicDetail, 'slug' | 'title' | 'subtitle' | 'description'>

// 纯前端部署时只需维护这里；其余公共 Guide 字段会自动补齐。
const GUIDE_PROJECT_DEFINITIONS: GuideProjectDefinition[] = [
  { slug: 'guide', title: 'Guide', subtitle: '设计系统', description: '界面规范与组件参考' },
  { slug: 'projects', title: 'Projects', subtitle: '实验记录', description: '正在构建的实验与作品' },
  { slug: 'notes', title: 'Notes', subtitle: '随手记', description: '零散想法与开发笔记' },
  { slug: 'about', title: 'About', subtitle: '关于 Nobeta', description: '个人简介与本站说明' },
  { slug: 'archive', title: 'Archive', subtitle: '归档', description: '按时间整理过往内容' },
  { slug: 'links', title: 'Links', subtitle: '外部链接', description: '常用站点与外部入口' },
  { slug: 'worlds', title: 'Worlds', subtitle: '世界与故事', description: '世界观、角色与故事设定' },
  { slug: 'gallery', title: 'Gallery', subtitle: '图像收藏', description: '插画、照片与视觉收藏' },
  { slug: 'lab', title: 'Lab', subtitle: '试验场', description: '尚未定型的交互试验' },
  { slug: 'bbs', title: 'BBS', subtitle: '交流空间', description: '讨论、留言与社区入口' },
  { slug: 'tools', title: 'Tools', subtitle: '工具集', description: '常用工具与效率组件' },
  { slug: 'downloads', title: 'Downloads', subtitle: '下载', description: '公开文件与资源下载' },
  { slug: 'changelog', title: 'Changelog', subtitle: '更新记录', description: '网站与项目更新记录' },
  { slug: 'reading', title: 'Reading', subtitle: '阅读清单', description: '书籍、文章与阅读摘记' },
  { slug: 'sketches', title: 'Sketches', subtitle: '草图', description: '未完成的草稿与灵感' },
  { slug: 'friends', title: 'Friends', subtitle: '友邻', description: '朋友们的个人站点' },
  { slug: 'contact', title: 'Contact', subtitle: '联系', description: '邮箱与社交联系方式' },
  { slug: 'status', title: 'Status', subtitle: '状态', description: '服务状态与近期动态' },
]

export const GUIDE_PROJECTS: GuidePublicDetail[] = GUIDE_PROJECT_DEFINITIONS.map(
  (guide, index) => ({
    ...guide,
    logoUrl: defaultGuideIcon,
    mainActionType: null,
    mainExternalUrl: null,
    mainFileId: null,
    mainLinkLabel: null,
    secondaryActionType: null,
    secondaryExternalUrl: null,
    secondaryFileId: null,
    secondaryLinkLabel: null,
    downloadUrl: null,
    downloadLabel: null,
    webVersionUrl: null,
    webVersionLabel: null,
    sortOrder: index,
    markdownContent: `# ${guide.title}\n\n${guide.description}`,
  }),
)

export const getGuideProjectBySlug = (slug: string) => {
  return GUIDE_PROJECTS.find((project) => project.slug === slug)
}
