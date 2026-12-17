export const PUBLICATION_STATUSES = ['pending', 'scheduled', 'published', 'failed', 'skipped'] as const
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number]
export const PLATFORMS = ['youtube', 'instagram', 'facebook'] as const
export type Platform = (typeof PLATFORMS)[number]
export function isPublicationStatus(value: string): value is PublicationStatus {
  return PUBLICATION_STATUSES.some((status) => status === value)
}
