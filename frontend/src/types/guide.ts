export type GuideStatus = 'DRAFT' | 'PUBLISH' | 'REDIRECT'

export interface GuidePublicListItem {
  slug: string
  title: string
  subtitle: string | null
  description: string
  logoUrl: string | null
  status: GuideStatus
  mainUrl: string | null
  sortOrder: number
}

export interface GuidePublicDetail extends GuidePublicListItem {
  mainLabel: string | null
  subUrl: string | null
  subLabel: string | null
  markdownContent: string | null
}

export interface GuideAdminListItem {
  id: number
  slug: string
  title: string
  status: GuideStatus
  sortOrder: number
  updatedAt: string
}

export interface GuideAdminDetail {
  id: number
  slug: string
  title: string
  subtitle: string | null
  description: string
  logoUrl: string | null
  mainUrl: string | null
  mainLabel: string | null
  subUrl: string | null
  subLabel: string | null
  markdownContent: string | null
  status: GuideStatus
  sortOrder: number
  createdBy: number
  updatedBy: number
  createdAt: string
  updatedAt: string
}

export interface GuideFormModel {
  slug: string
  title: string
  subtitle: string
  description: string
  logoUrl: string
  mainUrl: string
  mainLabel: string
  subUrl: string
  subLabel: string
  markdownContent: string
  status: GuideStatus
  sortOrder: number
}

export interface GuideUpsertRequest {
  slug: string
  title: string
  subtitle: string | null
  description: string
  logoUrl: string | null
  mainUrl: string | null
  mainLabel: string | null
  subUrl: string | null
  subLabel: string | null
  markdownContent: string | null
  status: GuideStatus
  sortOrder: number
}

export function createEmptyGuideForm(): GuideFormModel {
  return {
    slug: '',
    title: '',
    subtitle: '',
    description: '',
    logoUrl: '',
    mainUrl: '',
    mainLabel: '',
    subUrl: '',
    subLabel: '',
    markdownContent: '',
    status: 'DRAFT',
    sortOrder: 0,
  }
}

export function toGuideFormModel(detail: GuideAdminDetail): GuideFormModel {
  return {
    slug: detail.slug,
    title: detail.title,
    subtitle: detail.subtitle ?? '',
    description: detail.description,
    logoUrl: detail.logoUrl ?? '',
    mainUrl: detail.mainUrl ?? '',
    mainLabel: detail.mainLabel ?? '',
    subUrl: detail.subUrl ?? '',
    subLabel: detail.subLabel ?? '',
    markdownContent: detail.markdownContent ?? '',
    status: detail.status,
    sortOrder: detail.sortOrder ?? 0,
  }
}

export function toGuideUpsertRequest(form: GuideFormModel): GuideUpsertRequest {
  const redirect = form.status === 'REDIRECT'

  return {
    slug: form.slug.trim(),
    title: form.title.trim(),
    subtitle: normalizeOptional(form.subtitle),
    description: form.description.trim(),
    logoUrl: normalizeOptional(form.logoUrl),
    mainUrl: normalizeOptional(form.mainUrl),
    mainLabel: redirect ? null : normalizeOptional(form.mainLabel),
    subUrl: redirect ? null : normalizeOptional(form.subUrl),
    subLabel: redirect ? null : normalizeOptional(form.subLabel),
    markdownContent: redirect ? null : normalizeOptional(form.markdownContent),
    status: form.status,
    sortOrder: Number.isFinite(form.sortOrder) ? form.sortOrder : 0,
  }
}

function normalizeOptional(value: string): string | null {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}
