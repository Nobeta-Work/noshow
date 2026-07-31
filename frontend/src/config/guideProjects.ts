import defaultGuideIcon from '@/assets/icons/pic.png'
import type { GuidePublicDetail } from '@/types/guide'

type GuideProjectDefinition = Pick<GuidePublicDetail, 'slug' | 'title' | 'subtitle' | 'description'>

// 纯前端部署时只需维护这里；其余公共 Guide 字段会自动补齐。
const GUIDE_PROJECT_DEFINITIONS: GuideProjectDefinition[] = [
  { slug: 'guide', title: 'Guide', subtitle: '设计系统', description: 'Nobeta Guide' },
  { slug: 'projects', title: 'Projects', subtitle: '实验记录', description: 'Nobeta Projects' },
  { slug: 'notes', title: 'Notes', subtitle: '随手记', description: 'Nobeta Notes' },
  { slug: 'about', title: 'About', subtitle: '关于 Nobeta', description: 'About Nobeta' },
  { slug: 'archive', title: 'Archive', subtitle: '归档', description: 'Nobeta Archive' },
  { slug: 'links', title: 'Links', subtitle: '外部连接', description: 'Nobeta Links' },
  { slug: 'worlds', title: 'Worlds', subtitle: '世界与故事', description: 'Nobeta Worlds' },
  { slug: 'gallery', title: 'Gallery', subtitle: '图像收藏', description: 'Nobeta Gallery' },
  { slug: 'lab', title: 'Lab', subtitle: '试验场', description: 'Nobeta Lab' },
  { slug: 'bbs', title: 'BBS', subtitle: '交流空间', description: 'Nobeta BBS' },
  { slug: 'tools', title: 'Tools', subtitle: '工具集', description: 'Nobeta Tools' },
  { slug: 'downloads', title: 'Downloads', subtitle: '下载', description: 'Nobeta Downloads' },
  { slug: 'changelog', title: 'Changelog', subtitle: '更新记录', description: 'Nobeta Changelog' },
  { slug: 'reading', title: 'Reading', subtitle: '阅读清单', description: 'Nobeta Reading' },
  { slug: 'sketches', title: 'Sketches', subtitle: '草图', description: 'Nobeta Sketches' },
  { slug: 'friends', title: 'Friends', subtitle: '友邻', description: 'Nobeta Friends' },
  { slug: 'contact', title: 'Contact', subtitle: '联系', description: 'Contact Nobeta' },
  { slug: 'status', title: 'Status', subtitle: '状态', description: 'Nobeta Status' },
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
