import { getPublicGuideDetail, getPublicGuides } from '@/api/guides'
import { GUIDE_DATA_SOURCE, getGuideProjectBySlug, getPublicGuideProjects } from '@/config/guideProjects'
import type { GuidePublicDetail, GuidePublicListItem } from '@/types/guide'
import { ApiError } from '@/types/api'

// An empty online list or an unpublished guide is authoritative. Static hosts
// may return their index document, a plain 404 or a connection error for /api.
function canFallBack(error: unknown) {
  if (!(error instanceof ApiError)) return true
  return error.status >= 500 || error.code === 'HTTP_200' || error.code === 'HTTP_404'
}

export async function fetchGuideList(): Promise<GuidePublicListItem[]> {
  if (GUIDE_DATA_SOURCE !== 'STATIC') {
    try {
      const rows = await getPublicGuides()
      return rows.filter(row => row.status === 'PUBLISH' || row.status === 'REDIRECT')
    } catch (error) {
      if (!canFallBack(error)) throw error
    }
  }
  return getPublicGuideProjects()
}

export async function fetchGuideDetail(slug: string): Promise<GuidePublicDetail> {
  const missing = () => new ApiError(404, 'GUIDE_NOT_FOUND', '导航不存在或已下线')
  if (!/^[a-z0-9-]{2,64}$/.test(slug)) throw missing()
  if (GUIDE_DATA_SOURCE !== 'STATIC') {
    try {
      const data = await getPublicGuideDetail(slug)
      if (data.status === 'DRAFT') throw missing()
      return data
    } catch (error) {
      if (!canFallBack(error)) throw error
    }
  }
  const item = getGuideProjectBySlug(slug)
  if (!item) throw missing()
  return item
}
