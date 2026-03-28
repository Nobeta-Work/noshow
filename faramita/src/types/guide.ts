export type GuideStatus = 'DRAFT' | 'PUBLISHED'

export interface GuidePublicListItem {
  slug: string
  title: string
  subtitle: string | null
  description: string
  logoUrl: string | null
  mainLink: string
  mainLinkLabel: string | null
  secondaryLink: string | null
  secondaryLinkLabel: string | null
  sortOrder: number
}

export interface GuidePublicDetail extends GuidePublicListItem {
  markdownContent: string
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
  markdownContent: string
  mainLink: string
  mainLinkLabel: string | null
  secondaryLink: string | null
  secondaryLinkLabel: string | null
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
  markdownContent: string
  mainLink: string
  mainLinkLabel: string
  secondaryLink: string
  secondaryLinkLabel: string
  status: GuideStatus
  sortOrder: number
}

export interface GuideUpsertRequest {
  slug: string
  title: string
  subtitle: string | null
  description: string
  logoUrl: string | null
  markdownContent: string
  mainLink: string
  mainLinkLabel: string | null
  secondaryLink: string | null
  secondaryLinkLabel: string | null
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
    markdownContent: '',
    mainLink: '',
    mainLinkLabel: '',
    secondaryLink: '',
    secondaryLinkLabel: '',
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
    markdownContent: detail.markdownContent,
    mainLink: detail.mainLink,
    mainLinkLabel: detail.mainLinkLabel ?? '',
    secondaryLink: detail.secondaryLink ?? '',
    secondaryLinkLabel: detail.secondaryLinkLabel ?? '',
    status: detail.status,
    sortOrder: detail.sortOrder ?? 0,
  }
}

export function toGuideUpsertRequest(form: GuideFormModel): GuideUpsertRequest {
  return {
    slug: form.slug.trim(),
    title: form.title.trim(),
    subtitle: normalizeOptional(form.subtitle),
    description: form.description.trim(),
    logoUrl: normalizeOptional(form.logoUrl),
    markdownContent: form.markdownContent.trim(),
    mainLink: form.mainLink.trim(),
    mainLinkLabel: normalizeOptional(form.mainLinkLabel),
    secondaryLink: normalizeOptional(form.secondaryLink),
    secondaryLinkLabel: normalizeOptional(form.secondaryLinkLabel),
    status: form.status,
    sortOrder: Number.isFinite(form.sortOrder) ? form.sortOrder : 0,
  }
}

function normalizeOptional(value: string): string | null {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}
