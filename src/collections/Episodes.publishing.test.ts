import { describe, expect, it, vi } from 'vitest'
import { Episodes } from './Episodes'

const hook = Episodes.hooks?.afterChange?.[0]

async function run(source: string, operation = 'create', platforms = ['youtube', 'instagram', 'facebook']) {
  if (typeof hook !== 'function') throw new Error('Missing afterChange hook')
  const create = vi.fn().mockResolvedValue({ id: 1 })
  const find = vi.fn().mockResolvedValue({ totalDocs: 0, docs: [] })
  await hook({
    doc: { id: 7, channel: 3, title: 'A mystery', source },
    operation,
    req: { payload: { create, find, findByID: vi.fn().mockResolvedValue({ id: 3, platforms }) } },
  } as never)
  return { create, find }
}

describe('episode publishing record initialization', () => {
  it('applies only the matching active channel-platform template', async () => {
    if (typeof hook !== 'function') throw new Error('Missing afterChange hook')
    const create = vi.fn().mockResolvedValue({ id: 1 })
    const find = vi.fn().mockImplementation(async ({ collection }: { collection: string }) =>
      collection === 'publishing-templates'
        ? { totalDocs: 1, docs: [{ descriptionTemplate: 'Ready caption', hashtags: '#mystery', tags: 'horror', pinnedComment: 'Your theory?' }] }
        : { totalDocs: 0, docs: [] },
    )
    await hook({
      doc: { id: 7, channel: 3, title: 'A mystery', source: 'watcher' },
      operation: 'create',
      req: { payload: { create, find, findByID: vi.fn().mockResolvedValue({ id: 3, platforms: ['youtube'] }) } },
    } as never)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'publishing-templates',
      where: { and: [
        { channel: { equals: 3 } },
        { platform: { equals: 'youtube' } },
        { isActive: { equals: true } },
      ] },
    }))
    expect(create.mock.calls[0][0].data).toMatchObject({
      title: 'A mystery', description: 'Ready caption', hashtags: '#mystery', tags: 'horror',
    })
  })

  it('rejects ambiguous active templates instead of picking one', async () => {
    if (typeof hook !== 'function') throw new Error('Missing afterChange hook')
    const create = vi.fn()
    const find = vi.fn().mockImplementation(async ({ collection }: { collection: string }) =>
      collection === 'publishing-templates'
        ? { totalDocs: 2, docs: [{}, {}] }
        : { totalDocs: 0, docs: [] },
    )
    await expect(hook({
      doc: { id: 7, channel: 3, title: 'A mystery', source: 'watcher' },
      operation: 'create',
      req: { payload: { create, find, findByID: vi.fn().mockResolvedValue({ id: 3, platforms: ['youtube'] }) } },
    } as never)).rejects.toThrow('Multiple active publishing templates')
    expect(create).not.toHaveBeenCalled()
  })

  it('creates one pending record for each platform', async () => {
    const { create } = await run('watcher')
    expect(create).toHaveBeenCalledTimes(3)
    expect(create.mock.calls.map(([arg]) => arg.data.platform)).toEqual(['youtube', 'instagram', 'facebook'])
    expect(create.mock.calls.every(([arg]) => arg.data.status === 'pending')).toBe(true)
  })

  it('marks historical imports as unknown', async () => {
    const { create } = await run('historical_import')
    expect(create).toHaveBeenCalledTimes(3)
    expect(create.mock.calls.every(([arg]) => arg.data.status === 'unknown')).toBe(true)
  })

  it('only initializes enabled platforms', async () => {
    const { create } = await run('watcher', 'create', ['youtube'])
    expect(create).toHaveBeenCalledTimes(1)
    expect(create.mock.calls[0][0].data.platform).toBe('youtube')
  })

  it('does not create records on episode updates', async () => {
    const { create } = await run('watcher', 'update')
    expect(create).not.toHaveBeenCalled()
  })
})
