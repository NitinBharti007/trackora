'use client'

import { Button, SelectInput, TextInput, useDocumentInfo } from '@payloadcms/ui'
import { useCallback, useEffect, useState } from 'react'
import { Facebook, Instagram, Youtube, ChevronDown, Save } from 'lucide-react'


type Platform = 'youtube' | 'instagram' | 'facebook'
type Status = 'unknown' | 'pending' | 'planned' | 'uploaded' | 'scheduled' | 'published' | 'skipped'
type PublishingRecord = {
  id: number | string
  platform: Platform
  status: Status
  scheduledAt?: string | null
  publishedAt?: string | null
  publishedUrl?: string | null
}
type EditableRecord = PublishingRecord & { dirty?: boolean }

const statuses: { value: Status; label: string }[] = [
  { value: 'unknown', label: 'Unknown (historical)' },
  { value: 'pending', label: 'Pending' },
  { value: 'planned', label: 'Planned' },
  { value: 'uploaded', label: 'Uploaded' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'published', label: 'Published' },
  { value: 'skipped', label: 'Skipped' },
]
const labels: Record<Platform, string> = {
  youtube: 'YouTube',
  instagram: 'Instagram',
  facebook: 'Facebook',
}
const platformIcons = { youtube: Youtube, instagram: Instagram, facebook: Facebook }
const dateInput = (value?: string | null) => value ? value.slice(0, 16) : ''
const dateValue = (value: string) => value ? new Date(value).toISOString() : null

export function EpisodePublishingStatus() {
  const { id } = useDocumentInfo()
  const [records, setRecords] = useState<EditableRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState<string | number | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [expanded, setExpanded] = useState<string | number | null>(null)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError('')
    try {
      const response = await fetch(
        `/api/publishing-records?where[episode][equals]=${encodeURIComponent(String(id))}&limit=10&depth=0`,
        { credentials: 'same-origin', cache: 'no-store' },
      )
      if (!response.ok) throw new Error(`Could not load publishing records (${response.status})`)
      const result = (await response.json()) as { docs?: PublishingRecord[] }
      setRecords((result.docs ?? []).sort((a, b) => (
        ['youtube', 'instagram', 'facebook'].indexOf(a.platform) -
        ['youtube', 'instagram', 'facebook'].indexOf(b.platform)
      )))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load publishing records')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { void Promise.resolve().then(load) }, [load])

  const change = (recordId: string | number, patch: Partial<EditableRecord>) => {
    setNotice('')
    setRecords((current) => current.map((record) =>
      record.id === recordId ? { ...record, ...patch, dirty: true } : record,
    ))
  }

  const save = async (record: EditableRecord) => {
    setError('')
    setNotice('')
    if (record.status === 'scheduled' && !record.scheduledAt) {
      setError(`${labels[record.platform]}: scheduled date is required.`)
      return
    }
    if (record.status === 'published' && !record.publishedAt) {
      setError(`${labels[record.platform]}: published date is required.`)
      return
    }
    setSaving(record.id)
    try {
      const response = await fetch(`/api/publishing-records/${encodeURIComponent(String(record.id))}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: record.status,
          scheduledAt: record.scheduledAt || null,
          publishedAt: record.publishedAt || null,
          publishedUrl: record.publishedUrl || '',
        }),
      })
      if (!response.ok) {
        const result = await response.json().catch(() => null) as { errors?: { message?: string }[]; message?: string } | null
        throw new Error(result?.errors?.[0]?.message || result?.message || `Save failed (${response.status})`)
      }
      await load()
      setExpanded(null)
      setNotice(`${labels[record.platform]} publishing status saved.`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save changes')
    } finally {
      setSaving(null)
    }
  }

  return (
    <section style={{ marginTop: 24, marginBottom: 24 }} aria-label="Episode publishing status">
      <h3 style={{ marginBottom: 8 }}>Publishing status</h3>
      <p style={{ marginBottom: 16, opacity: 0.75 }}>
        Track each enabled platform here. Saving does not publish to social networks.
        These changes are saved separately from the episode form.
      </p>
      {!id ? (
        <p>Save the episode first to manage platform publishing statuses.</p>
      ) : (
        <>
          {loading && <p role="status">Loading publishing records…</p>}
          {error && <p role="alert" style={{ color: 'var(--theme-error-500)' }}>{error}</p>}
          {notice && <p role="status" style={{ color: 'var(--theme-success-500)' }}>{notice}</p>}
          {!loading && records.length === 0 && !error && (
            <p>No publishing records found for this episode. Check the channel enabled platforms.</p>
          )}
          <div style={{ display: 'grid', gap: 8 }}>
            {records.map((record) => {
              const PlatformIcon = platformIcons[record.platform]
              return (
              <div key={record.id} style={{
                border: '1px solid var(--theme-elevation-300)',
                background: 'var(--theme-elevation-50)',
                borderRadius: 8, padding: 12, display: 'grid', gap: 10,
              }}>
                <button type="button" onClick={() => setExpanded(expanded === record.id ? null : record.id)}
                  aria-expanded={expanded === record.id}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    gap: 12, width: '100%', border: 0, background: 'transparent', color: 'inherit',
                    cursor: 'pointer', padding: 4, textAlign: 'left' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                    <PlatformIcon size={19} strokeWidth={1.8} aria-hidden="true" />
                    <strong>{labels[record.platform]}</strong>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                    <span style={{ padding: '5px 9px', borderRadius: 5, background: 'var(--theme-elevation-150)',
                      border: '1px solid var(--theme-elevation-250)' }}>
                      {statuses.find((item) => item.value === record.status)?.label}{record.dirty ? ' • Unsaved' : ''}
                    </span>
                    <ChevronDown size={17} aria-hidden="true" style={{ transform: expanded === record.id ? 'rotate(180deg)' : undefined, transition: 'transform 150ms' }} />
                  </span>
                </button>
                {expanded === record.id && <div style={{
                  display: 'grid', gap: 16,
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                  alignItems: 'end',
                }}>
                  <div style={{ minWidth: 0 }}>
                    <label htmlFor={`publishing-status-${record.id}`} style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Status</label>
                    <SelectInput
                      path={`publishing-status-${record.id}`}
                      name={`publishing-status-${record.id}`}
                      options={statuses}
                      value={record.status}
                      onChange={(option) => change(record.id, { status: (option as { value: Status }).value })}
                      readOnly={saving !== null}
                    />
                  </div>
                  {record.status === 'scheduled' && (
                    <label style={{ display: 'grid', gap: 8, minWidth: 0 }}>
                      Scheduled date and time
                      <input type="datetime-local" value={dateInput(record.scheduledAt)}
                        disabled={saving !== null}
                        onChange={(event) => change(record.id, { scheduledAt: dateValue(event.target.value) })}
                        className="date-time-picker__input"
                        style={{ width: '100%', minHeight: 40, color: 'inherit', background: 'transparent',
                          border: '1px solid var(--theme-elevation-250)', borderRadius: 4, padding: 8 }} />
                    </label>
                  )}
                  {record.status === 'published' && (
                    <label style={{ display: 'grid', gap: 8, minWidth: 0 }}>
                      Published date and time
                      <input type="datetime-local" value={dateInput(record.publishedAt)}
                        disabled={saving !== null}
                        onChange={(event) => change(record.id, { publishedAt: dateValue(event.target.value) })}
                        className="date-time-picker__input"
                        style={{ width: '100%', minHeight: 40, color: 'inherit', background: 'transparent',
                          border: '1px solid var(--theme-elevation-250)', borderRadius: 4, padding: 8 }} />
                    </label>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <label htmlFor={`publishing-url-${record.id}`} style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>Published URL (optional)</label>
                    <TextInput
                      path={`publishing-url-${record.id}`}
                      name={`publishing-url-${record.id}`}
                      value={record.publishedUrl ?? ''}
                      placeholder="https://..."
                      onChange={(event) => change(record.id, { publishedUrl: event.target.value })}
                      readOnly={saving !== null}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'end' }}>
                    <Button
                      buttonStyle="primary"
                      size="medium"
                      disabled={!record.dirty || saving !== null}
                      onClick={() => void save(record)}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <Save size={16} aria-hidden="true" />
                        {saving === record.id ? 'Saving…' : 'Save changes'}
                      </span>
                    </Button>
                  </div>
                </div>}
              </div>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
