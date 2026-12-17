import { describe, expect, it, vi } from 'vitest'
import { Episodes } from './Episodes'

const hook = Episodes.hooks?.afterChange?.[0]

async function run(source: string, operation = 'create') {
  if (typeof hook !== 'function') throw new Error('Missing afterChange hook')
  const create = vi.fn().mockResolvedValue({ id: 1 })
  const find = vi.fn().mockResolvedValue({ totalDocs: 0, docs: [] })
  await hook({
    doc: { id: 7, title: 'A mystery', source },
    operation,
    req: { payload: { create, find } },
  } as never)
  return { create, find }
}

describe('episode publishing record initialization', () => {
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

  it('does not create records on episode updates', async () => {
    const { create } = await run('watcher', 'update')
    expect(create).not.toHaveBeenCalled()
  })
})
