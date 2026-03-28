import bbsLogo from '@/assets/icons/bbs-logo.png'

export interface NavLink {
  id: number
  title: string
  subtitle: string
  url: string
  iconPath: string
  description: string
}

export const BASE_NAV_LINKS: NavLink[] = [
  {
    id: 1,
    title: '彼岸论坛',
    subtitle: 'Faramita BBS',
    url: 'http://faramita.online/bbs',
    iconPath: bbsLogo,
    description: '一个实质云笔记的BBS论坛',
  },
]

export const NAV_LINKS = BASE_NAV_LINKS
