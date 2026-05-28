export type GuideStatus = 'DRAFT' | 'PUBLISHED'

export interface GuidePublicListItem {
  slug: string
  title: string
  subtitle: string | null
  description: string
  logoUrl: string | null
  mainActionType: string | null
  mainExternalUrl: string | null
  mainFileId: number | null
  mainLinkLabel: string | null
  secondaryActionType: string | null
  secondaryExternalUrl: string | null
  secondaryFileId: number | null
  secondaryLinkLabel: string | null
  downloadUrl: string | null
  downloadLabel: string | null
  webVersionUrl: string | null
  webVersionLabel: string | null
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
  mainActionType: string | null
  mainExternalUrl: string | null
  mainFileId: number | null
  mainLinkLabel: string | null
  secondaryActionType: string | null
  secondaryExternalUrl: string | null
  secondaryFileId: number | null
  secondaryLinkLabel: string | null
  downloadUrl: string | null
  downloadLabel: string | null
  webVersionUrl: string | null
  webVersionLabel: string | null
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
  mainActionType: string
  mainExternalUrl: string
  mainFileId: number | null
  mainLinkLabel: string
  secondaryActionType: string
  secondaryExternalUrl: string
  secondaryFileId: number | null
  secondaryLinkLabel: string
  downloadUrl: string
  downloadLabel: string
  webVersionUrl: string
  webVersionLabel: string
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
  mainActionType: string | null
  mainExternalUrl: string | null
  mainFileId: number | null
  mainLinkLabel: string | null
  secondaryActionType: string | null
  secondaryExternalUrl: string | null
  secondaryFileId: number | null
  secondaryLinkLabel: string | null
  downloadUrl: string | null
  downloadLabel: string | null
  webVersionUrl: string | null
  webVersionLabel: string | null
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
    mainActionType: 'EXTERNAL_URL',
    mainExternalUrl: '',
    mainFileId: null,
    mainLinkLabel: '',
    secondaryActionType: 'EXTERNAL_URL',
    secondaryExternalUrl: '',
    secondaryFileId: null,
    secondaryLinkLabel: '',
    downloadUrl: '',
    downloadLabel: '',
    webVersionUrl: '',
    webVersionLabel: '',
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
    mainActionType: detail.mainActionType ?? 'EXTERNAL_URL',
    mainExternalUrl: detail.mainExternalUrl ?? '',
    mainFileId: detail.mainFileId ?? null,
    mainLinkLabel: detail.mainLinkLabel ?? '',
    secondaryActionType: detail.secondaryActionType ?? 'EXTERNAL_URL',
    secondaryExternalUrl: detail.secondaryExternalUrl ?? '',
    secondaryFileId: detail.secondaryFileId ?? null,
    secondaryLinkLabel: detail.secondaryLinkLabel ?? '',
    downloadUrl: detail.downloadUrl ?? '',
    downloadLabel: detail.downloadLabel ?? '',
    webVersionUrl: detail.webVersionUrl ?? '',
    webVersionLabel: detail.webVersionLabel ?? '',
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
    mainActionType: normalizeOptional(form.mainActionType),
    mainExternalUrl: normalizeOptional(form.mainExternalUrl),
    mainFileId: normalizeOptionalNumber(form.mainFileId),
    mainLinkLabel: normalizeOptional(form.mainLinkLabel),
    secondaryActionType: normalizeOptional(form.secondaryActionType),
    secondaryExternalUrl: normalizeOptional(form.secondaryExternalUrl),
    secondaryFileId: normalizeOptionalNumber(form.secondaryFileId),
    secondaryLinkLabel: normalizeOptional(form.secondaryLinkLabel),
    downloadUrl: normalizeOptional(form.downloadUrl),
    downloadLabel: normalizeOptional(form.downloadLabel),
    webVersionUrl: normalizeOptional(form.webVersionUrl),
    webVersionLabel: normalizeOptional(form.webVersionLabel),
    status: form.status,
    sortOrder: Number.isFinite(form.sortOrder) ? form.sortOrder : 0,
  }
}

function normalizeOptional(value: string): string | null {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function normalizeOptionalNumber(value: number | null): number | null {
  return Number.isFinite(value as number) ? value : null
}
