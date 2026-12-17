import { afterEach, describe, expect, it } from 'vitest'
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
