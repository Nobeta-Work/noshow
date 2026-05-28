export interface NavLink {
  id: number
  title: string
  subtitle: string
  url: string
  iconPath: string
  description: string
}

export const BASE_NAV_LINKS: NavLink[] = []

export const NAV_LINKS = BASE_NAV_LINKS
