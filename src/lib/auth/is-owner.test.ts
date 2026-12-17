import { afterEach, describe, expect, it } from 'vitest'
import { isOwner } from './is-owner'

const previous = process.env.TRACKORA_OWNER_EMAIL
afterEach(() => {
  if (previous === undefined) delete process.env.TRACKORA_OWNER_EMAIL
  else process.env.TRACKORA_OWNER_EMAIL = previous
})

describe('isOwner', () => {
  it('denies requests when no owner is configured', () => {
    delete process.env.TRACKORA_OWNER_EMAIL
    expect(isOwner({ user: { email: 'owner@example.com' } } as never)).toBe(false)
  })
  it('denies anonymous and non-owner users', () => {
    process.env.TRACKORA_OWNER_EMAIL = 'owner@example.com'
    expect(isOwner({ user: null } as never)).toBe(false)
    expect(isOwner({ user: { email: 'other@example.com' } } as never)).toBe(false)
  })
  it('allows the configured owner regardless of email casing', () => {
    process.env.TRACKORA_OWNER_EMAIL = 'Owner@Example.com'
    expect(isOwner({ user: { email: 'owner@example.com' } } as never)).toBe(true)
  })
})
