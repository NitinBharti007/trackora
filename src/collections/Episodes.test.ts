import { afterEach, describe, expect, it } from 'vitest'
import { Episodes } from './Episodes'

const previous = process.env.TRACKORA_OWNER_EMAIL
afterEach(() => {
  if (previous === undefined) delete process.env.TRACKORA_OWNER_EMAIL
  else process.env.TRACKORA_OWNER_EMAIL = previous
})

describe('Episodes collection', () => {
  it('uses the episodes slug and required channel relationship', () => {
    expect(Episodes.slug).toBe('episodes')
    const collectFields = (fields: typeof Episodes.fields): typeof Episodes.fields =>
      fields.flatMap((field) => {
        if (field.type === 'tabs') {
          return field.tabs.flatMap((tab) => collectFields(tab.fields))
        }
        if (field.type === 'row' || field.type === 'collapsible') {
          return collectFields(field.fields)
        }
        return [field]
      })
    const fields = collectFields(Episodes.fields)
    expect(fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'channel', type: 'relationship', relationTo: 'channels', required: true }),
        expect.objectContaining({ name: 'folderKey', type: 'text', required: true }),
        expect.objectContaining({ name: 'productionStage', type: 'select', required: true, defaultValue: 'idea' }),
      ]),
    )
  })

  it('denies unauthenticated and non-owner reads', async () => {
    process.env.TRACKORA_OWNER_EMAIL = 'owner@example.com'
    const read = Episodes.access?.read
    expect(typeof read).toBe('function')
    if (typeof read !== 'function') return
    expect(await read({ req: { user: null } } as never)).toBe(false)
    expect(await read({ req: { user: { email: 'other@example.com' } } } as never)).toBe(false)
    expect(await read({ req: { user: { email: 'owner@example.com' } } } as never)).toBe(true)
  })
})
