import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import type { DiscoveredVideo } from './discovery'

export type VideoMetadata = {
  durationSeconds: number
  width: number
  height: number
  frameRate: number | null
  videoCodec: string
  audioCodec: string | null
  sizeBytes: number
  sha256: string
}
type ProbeStream = { codec_type?: string; codec_name?: string; width?: number; height?: number; avg_frame_rate?: string }
type ProbeData = { format?: { duration?: string }; streams?: ProbeStream[] }

function frameRate(value: string | undefined): number | null {
  if (!value || value === '0/0') return null
  const [numerator, denominator = '1'] = value.split('/').map(Number)
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0 || numerator <= 0) return null
  return numerator / denominator
}

export function parseProbe(data: ProbeData): Omit<VideoMetadata, 'sizeBytes' | 'sha256'> {
  const video = data.streams?.find((stream) => stream.codec_type === 'video')
  const audio = data.streams?.find((stream) => stream.codec_type === 'audio')
  const durationSeconds = Number(data.format?.duration)
  if (!video || !Number.isFinite(durationSeconds) || durationSeconds <= 0 ||
    !Number.isInteger(video.width) || !Number.isInteger(video.height) ||
    (video.width ?? 0) <= 0 || (video.height ?? 0) <= 0 || !video.codec_name) {
    throw new Error('Invalid or incomplete video metadata.')
  }
  return {
    durationSeconds,
    width: video.width!,
    height: video.height!,
    frameRate: frameRate(video.avg_frame_rate),
    videoCodec: video.codec_name,
    audioCodec: audio?.codec_name ?? null,
  }
}

export async function probeVideo(filePath: string, timeoutMs = 30_000): Promise<ReturnType<typeof parseProbe>> {
  return new Promise((resolve, reject) => {
    const child = spawn('ffprobe', ['-v', 'error', '-show_entries',
      'format=duration:stream=codec_type,codec_name,width,height,avg_frame_rate',
      '-of', 'json', filePath], { windowsHide: true })
    let stdout = ''
    let stderr = ''
    let settled = false
    const finish = (error?: Error, value?: ReturnType<typeof parseProbe>) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(value!)
    }
    const timer = setTimeout(() => {
      child.kill()
      finish(new Error('FFprobe timed out.'))
    }, timeoutMs)
    child.on('error', (error) => finish(error))
    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString()
      if (stdout.length > 1_000_000) { child.kill(); finish(new Error('FFprobe output too large.')) }
    })
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString()
      if (stderr.length > 100_000) stderr = stderr.slice(-100_000)
    })
    child.on('close', (code) => {
      if (settled) return
      if (code !== 0) return finish(new Error('FFprobe failed: ' + stderr.slice(-500)))
      try { finish(undefined, parseProbe(JSON.parse(stdout) as ProbeData)) }
      catch (error) { finish(error as Error) }
    })
  })
}

export async function sha256File(filePath: string): Promise<string> {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(filePath)) hash.update(chunk as Buffer)
  return hash.digest('hex')
}

export async function inspectVideo(video: DiscoveredVideo): Promise<VideoMetadata> {
  const before = await stat(video.absolutePath)
  if (before.size !== video.sizeBytes || before.mtime.toISOString() !== video.modifiedAt) {
    throw new Error('Video changed since discovery.')
  }
  const metadata = await probeVideo(video.absolutePath)
  const sha256 = await sha256File(video.absolutePath)
  const after = await stat(video.absolutePath)
  if (after.size !== before.size || after.mtimeMs !== before.mtimeMs) {
    throw new Error('Video changed during inspection.')
  }
  return { ...metadata, sizeBytes: after.size, sha256 }
}
