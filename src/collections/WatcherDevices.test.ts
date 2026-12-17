import { describe, expect, it } from 'vitest'
import { WatcherDevices } from './WatcherDevices'
import { ActivityLogs } from './ActivityLogs'

const owner = { user: { id: 1, email: 'owner@example.com' } }
const guest = { user: null }

describe('watcher registry', () => {
  it('uses unique non-secret device identifiers', () => {
    const field = WatcherDevices.fields.find((item) => 'name' in item && item.name === 'deviceId')
    expect(field).toMatchObject({ unique: true, required: true, index: true })
  })

  it('does not contain credential or token fields', () => {
    const names = WatcherDevices.fields.map((field) => 'name' in field ? field.name : '')
    expect(names).not.toContain('token')
    expect(names).not.toContain('secret')
    expect(names).not.toContain('password')
  })

  it('requires owner access', () => {
    const access = WatcherDevices.access
    expect(access?.read?.({ req: guest } as never)).toBe(false)
    expect(access?.create?.({ req: guest } as never)).toBe(false)
    expect(access?.delete?.({ req: guest } as never)).toBe(false)
  })
})

describe('activity logs', () => {
  it('does not allow direct client mutations', () => {
    expect(ActivityLogs.access?.create?.({ req: { user: owner.user } } as never)).toBe(false)
    expect(ActivityLogs.access?.update?.({ req: { user: owner.user } } as never)).toBe(false)
    expect(ActivityLogs.access?.delete?.({ req: { user: owner.user } } as never)).toBe(false)
  })

  it('has owner-only read access', () => {
    expect(ActivityLogs.access?.read?.({ req: guest } as never)).toBe(false)
  })
})
