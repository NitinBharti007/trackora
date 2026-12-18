import { afterEach, describe, expect, it, vi } from 'vitest'
import { VideoVersions } from './VideoVersions'

const previous = process.env.TRACKORA_OWNER_EMAIL
afterEach(() => {
  if (previous === undefined) delete process.env.TRACKORA_OWNER_EMAIL
  else process.env.TRACKORA_OWNER_EMAIL = previous
})

describe('VideoVersions collection', () => {
  it('stores episode-linked local metadata without an upload field', () => {
    expect(VideoVersions.slug).toBe('video-versions')
    expect(VideoVersions.fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'episode', type: 'relationship', relationTo: 'episodes', required: true }),
        expect.objectContaining({ name: 'localPath', type: 'text', required: true }),
        expect.objectContaining({ name: 'fingerprint', type: 'text', required: true }),
      ]),
    )
    expect(VideoVersions.upload).toBeUndefined()
  })

  it('denies non-owner reads', async () => {
    process.env.TRACKORA_OWNER_EMAIL = 'owner@example.com'
    const read = VideoVersions.access?.read
    expect(typeof read).toBe('function')
    if (typeof read !== 'function') return
    expect(await read({ req: { user: { email: 'other@example.com' } } } as never)).toBe(false)
    expect(await read({ req: { user: { email: 'owner@example.com' } } } as never)).toBe(true)
  })
})

describe('final approval safeguards', () => {
  const beforeChange = VideoVersions.hooks?.beforeChange?.[0]
  const run = async (data: Record<string, unknown>, originalDoc?: Record<string, unknown>, docs: unknown[] = []) => {
    if (typeof beforeChange !== 'function') throw new Error('Missing beforeChange hook')
    const find = vi.fn().mockResolvedValue({ totalDocs: docs.length, docs })
    const result = await beforeChange({
      data,
      originalDoc,
      req: { payload: { find } },
    } as never)
    return { result, find }
  }

  it('requires reapproval when an approved fingerprint changes', async () => {
    const { result } = await run(
      { fingerprint: 'new' },
      { id: 1, episode: 10, fingerprint: 'old', approvalStatus: 'approved' },
    )
    expect(result.approvalStatus).toBe('reapproval_required')
  })

  it('rejects approving another version of the same episode', async () => {
    await expect(run({ episode: 10, approvalStatus: 'approved' }, undefined, [{ id: 5 }])).rejects.toThrow(
      'already has an approved final version',
    )
  })

  it('prevents approving a missing video', async () => {
    await expect(run({ episode: 10, fileStatus: 'missing', approvalStatus: 'approved' })).rejects.toThrow(
      'A missing file cannot be approved',
    )
  })

  it('prevents marking an approved video missing without removing approval', async () => {
    await expect(run(
      { fileStatus: 'missing' },
      { id: 1, episode: 10, fileStatus: 'available', approvalStatus: 'approved' },
    )).rejects.toThrow('A missing file cannot be approved')
  })

  it('allows a first approval', async () => {
    const { result } = await run({ episode: 10, approvalStatus: 'approved' })
    expect(result.approvalStatus).toBe('approved')
  })

  it('does not allow fingerprint changes and immediate reapproval in one update', async () => {
    await expect(
      run(
        { fingerprint: 'new', approvalStatus: 'approved' },
        { id: 1, episode: 10, fingerprint: 'old', approvalStatus: 'approved' },
      ),
    ).rejects.toThrow('File changed')
  })
})
