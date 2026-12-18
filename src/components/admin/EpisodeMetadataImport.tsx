'use client'

import { Button, useDocumentInfo } from '@payloadcms/ui'
import { useState } from 'react'

type Platform = 'youtube' | 'instagram' | 'facebook'
type Meta = { title: string; description?: string; caption?: string; hashtags?: string[]; tags?: string[]; pinnedComment?: string; firstComment?: string }
type Package = { schemaVersion: string; episodeId: string; channelSlug: string; platforms: Partial<Record<Platform, Meta>> }
type RecordDoc = { id: number | string; platform: Platform; title: string; description?: string; hashtags?: string; tags?: string; pinnedComment?: string }

const slugMap: Record<string, string> = { 'raaz-ka-frame': 'raaz-ka-frame', tumblelens: 'tumblelens', 'wobble-and-dot': 'wobble-and-dot', gathadrishya: 'gathadrishya' }
const names: Platform[] = ['youtube', 'instagram', 'facebook']

export function EpisodeMetadataImport() {
  const { id } = useDocumentInfo()
  const [data, setData] = useState<Package | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [replace, setReplace] = useState(false)
  const [selected, setSelected] = useState<Platform>('youtube')

  const read = async (file?: File) => {
    setData(null); setError(''); setMessage(''); setReplace(false)
    if (!file) return
    if (file.size > 1024 * 1024) { setError('JSON file must be smaller than 1 MB.'); return }
    try {
      const raw: unknown = JSON.parse(await file.text())
      if (!raw || typeof raw !== 'object') throw Error('Invalid JSON object.')
      const p = raw as Package
      if (p.schemaVersion !== '1.0' || typeof p.episodeId !== 'string' || !slugMap[p.channelSlug] || !p.platforms || typeof p.platforms !== 'object') throw Error('Unsupported metadata schema, channel or episode ID.')
      if (!names.some(name => p.platforms[name])) throw Error('No supported platform metadata found.')
      for (const name of names) {
        const m = p.platforms[name]
        if (!m) continue
        if (typeof m.title !== 'string' || !m.title.trim() || (m.description !== undefined && typeof m.description !== 'string') || (m.caption !== undefined && typeof m.caption !== 'string') || (m.hashtags !== undefined && (!Array.isArray(m.hashtags) || !m.hashtags.every(x => typeof x === 'string'))) || (m.tags !== undefined && (!Array.isArray(m.tags) || !m.tags.every(x => typeof x === 'string'))) || (m.pinnedComment !== undefined && typeof m.pinnedComment !== 'string') || (m.firstComment !== undefined && typeof m.firstComment !== 'string')) throw Error('Invalid ' + name + ' metadata fields.')
        if (name === 'youtube' && (m.tags ?? []).join(', ').length > 500) throw Error('YouTube tags exceed 500 characters.')
        if (name === 'facebook' && [m.caption ?? '', ...(m.hashtags ?? [])].filter(Boolean).join(' ').length > 400) throw Error('Facebook caption and hashtags exceed 400 characters.')
      }
      setSelected(names.find(name => !!p.platforms[name])!)
      setData(p)
    } catch (e) { setError(e instanceof Error ? e.message : 'Invalid JSON file.') }
  }

  const importData = async () => {
    if (!id || !data) return
    setBusy(true); setError(''); setMessage('')
    try {
      const [episodeResponse, recordsResponse] = await Promise.all([
        fetch('/api/episodes/' + encodeURIComponent(String(id)) + '?depth=1', { credentials: 'same-origin' }),
        fetch('/api/publishing-records?where[episode][equals]=' + encodeURIComponent(String(id)) + '&limit=20&depth=0', { credentials: 'same-origin' }),
      ])
      if (!episodeResponse.ok || !recordsResponse.ok) throw Error('Could not verify episode or publishing records.')
      const episode = await episodeResponse.json() as { folderKey: string; channel?: { slug?: string } | number | string }
      const records = await recordsResponse.json() as { docs: RecordDoc[] }
      if (episode.folderKey !== data.episodeId || typeof episode.channel !== 'object' || episode.channel === null || episode.channel.slug !== data.channelSlug) throw Error('JSON episodeId or channelSlug does not match this episode. Import cancelled.')
      let count = 0
      for (const name of names) {
        const meta = data.platforms[name]
        if (!meta) continue
        const matches = records.docs.filter(r => r.platform === name)
        if (matches.length !== 1) throw Error(name + ': expected exactly one publishing record; no new records were created.')
        const record = matches[0]
        if (!replace && [record.description, record.hashtags, record.tags, record.pinnedComment].some(v => !!v?.trim())) throw Error(name + ' already contains metadata. Enable overwrite to replace it.')
      }
      for (const name of names) {
        const meta = data.platforms[name]
        if (!meta) continue
        const record = records.docs.find(r => r.platform === name)!
        const payload = { title: meta.title, description: name === 'youtube' ? (meta.description ?? '') : (meta.caption ?? ''), hashtags: (meta.hashtags ?? []).join(' '), tags: name === 'youtube' ? (meta.tags ?? []).join(', ') : '', pinnedComment: meta.pinnedComment ?? meta.firstComment ?? '' }
        const response = await fetch('/api/publishing-records/' + encodeURIComponent(String(record.id)), { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        if (!response.ok) throw Error('Import stopped on ' + name + ' (' + response.status + '). ' + count + ' platform(s) were updated; review before retrying.')
        count++
      }
      setMessage('Imported metadata for ' + count + ' platform(s). Publishing statuses and dates were not changed. Refresh to see the records.')
      setData(null)
    } catch (e) { setError(e instanceof Error ? e.message : 'Import failed.') }
    finally { setBusy(false) }
  }

  const meta = data?.platforms[selected]
  const copy = (value: string) => { void navigator.clipboard.writeText(value).then(() => setMessage('Copied to clipboard.')).catch(() => setError('Clipboard unavailable.')) }
  return <section style={{ padding: '16px 0', display: 'grid', gap: 12 }} aria-label="Publishing metadata import">
    <h3>Antigravity publishing metadata</h3>
    <p>Import publishing_metadata.json for this episode. Video files are not uploaded. Existing publishing statuses and dates remain unchanged.</p>
    {!id ? <p>Save this episode first.</p> : <>
      <input type="file" accept=".json,application/json" aria-label="Choose publishing metadata JSON" onChange={e => void read(e.target.files?.[0])} />
      {data && <>
        <p>Episode: <strong>{data.episodeId}</strong> · Channel: {data.channelSlug}</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{names.filter(n => data.platforms[n]).map(n => <button key={n} type="button" onClick={() => setSelected(n)} aria-pressed={selected === n} style={{ padding: 8, border: '1px solid var(--theme-elevation-300)', background: selected === n ? 'var(--theme-elevation-150)' : 'transparent', color: 'inherit', cursor: 'pointer' }}>{n}</button>)}</div>
        {meta && <div style={{ display: 'grid', gap: 8 }}>{([
          ['Title', meta.title],
          ['Description / caption', meta.description ?? meta.caption ?? ''],
          ['Hashtags', (meta.hashtags ?? []).join(' ')],
          ['YouTube tags', (meta.tags ?? []).join(', ')],
          ['Pinned / first comment', meta.pinnedComment ?? meta.firstComment ?? ''],
        ] as [string,string][]).filter(([,v]) => !!v).map(([label,value]) => <div key={label} style={{ border: '1px solid var(--theme-elevation-250)', padding: 10, borderRadius: 4 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><strong>{label}</strong><button type="button" onClick={() => copy(value)}>Copy</button></div><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginTop: 8 }}>{value}</p></div>)}</div>}
        <label><input type="checkbox" checked={replace} onChange={e => setReplace(e.target.checked)} /> Replace existing metadata fields (never publishing status or dates)</label>
        <Button disabled={busy} onClick={() => void importData()}>{busy ? 'Importing…' : 'Import metadata into publishing records'}</Button>
      </>}
    </>}
    {error && <p role="alert" style={{ color: 'var(--theme-error-500)' }}>{error}</p>}
    {message && <p role="status">{message}</p>}
  </section>
}
