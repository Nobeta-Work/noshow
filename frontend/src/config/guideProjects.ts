import worldsLogo from '@/assets/icons/worlds-logo.png'
import bbsLogo from '@/assets/icons/bbs-logo.png'
import worldsIntroMarkdown from '@/content/WORLDS.md?raw'

export interface GuideProject {
  id: number
  slug: string
  title: string
  subtitle: string
  iconPath: string
  description: string
  mainExternalUrl: string
  mainLinkLabel: string
  secondaryExternalUrl: string | null
  secondaryLinkLabel: string | null
  downloadUrl: string | null
  downloadLabel: string | null
  webVersionUrl: string | null
  webVersionLabel: string | null
  markdownContent: string
}

export const GUIDE_PROJECTS: GuideProject[] = [
  {
    id: 1,
    slug: 'worlds',
    title: '彼岸世界',
    subtitle: 'Faramita Worlds',
    iconPath: worldsLogo,
    description: '沉浸式 AI 驱动的世界叙事系统',
    mainExternalUrl: 'https://github.com/Nobeta-Work/faramita-worlds/releases/latest',
    mainLinkLabel: 'Github⭐',
    secondaryExternalUrl: 'https://github.com/Nobeta-Work/faramita-worlds',
    secondaryLinkLabel: 'Github⭐',
    downloadUrl: '/downloads/Faramita%20Worlds%20Setup.exe',
    downloadLabel: '下载 Faramita Worlds 安装包',
    webVersionUrl: 'https://github.com/Nobeta-Work/faramita-worlds',
    webVersionLabel: 'Github⭐',
    markdownContent: worldsIntroMarkdown,
  },
  {
    id: 2,
    slug: 'bbs',
    title: '彼岸论坛',
    subtitle: 'Faramita BBS',
    iconPath: bbsLogo,
    description: '云笔记 / 论坛项目',
    mainExternalUrl: 'http://faramita.online/bbs',
    mainLinkLabel: '论坛链接',
    secondaryExternalUrl: 'https://github.com/Nobeta-Work/faramita-bbs',
    secondaryLinkLabel: 'Github⭐',
    downloadUrl: 'http://faramita.online/bbs',
    downloadLabel: '论坛链接',
    webVersionUrl: 'https://github.com/Nobeta-Work/faramita-bbs',
    webVersionLabel: 'Github⭐',
    markdownContent: '# Faramita BBS\n线上云笔记 / 论坛项目\n当前版本 v0.2.0',
  },
  {
    id: 3,
    slug: 'gallery',
    title: '彼岸画廊',
    subtitle: 'Faramita Gallery',
    iconPath: '/gallery/files/2026/04/07/683a751fbeea4fdfa9cea466bd99b83.webp',
    description: '一站式图床个人图床平台',
    mainExternalUrl: '/gallery',
    mainLinkLabel: '前往彼岸画廊',
    secondaryExternalUrl: null,
    secondaryLinkLabel: null,
    downloadUrl: '/gallery',
    downloadLabel: '前往彼岸画廊',
    webVersionUrl: null,
    webVersionLabel: null,
    markdownContent: '# Faramita Gallery\n为个人提供便携、权限校验的自用图床服务。',
  },
]

export const getGuideProjectBySlug = (slug: string) => {
  return GUIDE_PROJECTS.find((project) => project.slug === slug)
}
