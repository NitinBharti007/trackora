import { describe, expect, it } from 'vitest'
import { PublishingRecords } from './PublishingRecords'

const hook = PublishingRecords.hooks?.beforeChange?.[0]
async function validate(data: Record<string, unknown>, originalDoc?: Record<string, unknown>) {
  if (typeof hook !== 'function') throw new Error('Missing validation hook')
  return hook({ data, originalDoc } as never)
}

describe('PublishingRecords validation', () => {
  it('offers uploaded as a distinct manual publishing status', () => {
    const status = PublishingRecords.fields.find((field) => 'name' in field && field.name === 'status')
    expect(status).toMatchObject({ type: 'select', options: expect.arrayContaining([
      expect.objectContaining({ value: 'uploaded' }),
      expect.objectContaining({ value: 'scheduled' }),
      expect.objectContaining({ value: 'published' }),
    ]) })
  })

  it('limits YouTube tags to 500 characters', async () => {
    await expect(validate({ platform: 'youtube', tags: 'x'.repeat(501) })).rejects.toThrow('500 characters')
    await expect(validate({ platform: 'youtube', tags: 'x'.repeat(500) })).resolves.toBeDefined()
  })

  it('limits Facebook captions to 400 characters', async () => {
    await expect(validate({ platform: 'facebook', description: 'x'.repeat(401) })).rejects.toThrow('400 characters')
  })

  it('requires a scheduled date for scheduled records', async () => {
    await expect(validate({ status: 'scheduled' })).rejects.toThrow('scheduled date')
    await expect(validate({ status: 'scheduled', scheduledAt: '2027-01-01T09:00:00Z' })).resolves.toBeDefined()
  })

  it('requires a published date for published records', async () => {
    await expect(validate({ status: 'published' })).rejects.toThrow('published date')
    await expect(validate({ status: 'published', publishedAt: '2027-01-01T09:00:00Z' })).resolves.toBeDefined()
  })
})
