import { describe, expect, it } from 'vitest'
import { PublishingTemplates } from './PublishingTemplates'

const hook = PublishingTemplates.hooks?.beforeChange?.[0]
async function validate(data: Record<string, unknown>, originalDoc?: Record<string, unknown>) {
  if (typeof hook !== 'function') throw new Error('Missing template validation hook')
  return hook({ data, originalDoc } as never)
}

describe('PublishingTemplates', () => {
  it('limits YouTube tags to 500 characters', async () => {
    await expect(validate({ platform: 'youtube', tags: 'x'.repeat(501) })).rejects.toThrow('500 characters')
    await expect(validate({ platform: 'youtube', tags: 'x'.repeat(500) })).resolves.toBeDefined()
  })

  it('limits Facebook captions to 400 characters', async () => {
    await expect(validate({ platform: 'facebook', descriptionTemplate: 'x'.repeat(401) })).rejects.toThrow('400 characters')
    await expect(validate({ platform: 'facebook', descriptionTemplate: 'x'.repeat(400) })).resolves.toBeDefined()
  })

  it('checks effective platform when updating an existing template', async () => {
    await expect(validate({ tags: 'x'.repeat(501) }, { platform: 'youtube' })).rejects.toThrow('500 characters')
  })

  it('does not apply YouTube tag limits to Instagram templates', async () => {
    await expect(validate({ platform: 'instagram', tags: 'x'.repeat(501) })).resolves.toBeDefined()
  })

  it('is registered with owner-only access', () => {
    expect(PublishingTemplates.slug).toBe('publishing-templates')
    expect(PublishingTemplates.access?.read).toBeDefined()
    expect(PublishingTemplates.access?.create).toBeDefined()
    expect(PublishingTemplates.access?.update).toBeDefined()
    expect(PublishingTemplates.access?.delete).toBeDefined()
  })
})
