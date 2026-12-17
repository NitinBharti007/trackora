import { describe, expect, it } from 'vitest'
import { isPublicationStatus } from './publication-status'
describe('publication status', () => {
  it('accepts supported statuses', () => expect(isPublicationStatus('published')).toBe(true))
  it('rejects unknown statuses', () => expect(isPublicationStatus('not enabled')).toBe(false))
})
