import worldsLogo from '@/assets/icons/worlds-logo.png'
import worldsIntroMarkdown from '@/content/WORLDS.md?raw'

export interface GuideProject {
  id: number
  slug: string
  title: string
  subtitle: string
  iconPath: string
  description: string
  downloadHref: string
  downloadLabel: string
  webVersionUrl: string
  webVersionLabel: string
  markdownContent: string
}

/**
 * 项目引导页配置中心。
 * 后续新增项目时，仅需：
 * 1) 新增对应图标与 .md 内容文件
 * 2) 在此处追加一项配置
 * 3) 首页导航将自动出现，路由自动支持 /guide/:slug
 */
export const GUIDE_PROJECTS: GuideProject[] = [
  {
    id: 1,
    slug: 'worlds',
    title: '彼岸世界',
    subtitle: 'Faramita Worlds',
    iconPath: worldsLogo,
    description: '沉浸式AI驱动庞大叙事系统',
    downloadHref: '/downloads/Faramita%20Worlds%20Setup.txt',
    downloadLabel: '下载 Faramita Worlds 安装包',
    webVersionUrl: 'https://github.com/Nobeta-Work/faramita-worlds',
    webVersionLabel: '前往github查看',
    markdownContent: worldsIntroMarkdown,
  },
]

export const getGuideProjectBySlug = (slug: string) => {
  return GUIDE_PROJECTS.find((project) => project.slug === slug)
}
