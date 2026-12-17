import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

export type WatcherQueueItem<T> = {
  id: string
  payload: T
  attempts: number
  nextAttemptAt: number
}

export function retryDelayMs(attempts: number): number {
  return Math.min(300_000, 1_000 * 2 ** Math.min(Math.max(attempts - 1, 0), 9))
}

/**
 * Single-process, local JSON queue. Keep its directory private; never enqueue
 * credentials or video bytes. Do not run multiple writers against one file.
 */
export class WatcherQueue<T> {
  private items: WatcherQueueItem<T>[] = []
  private constructor(private readonly filePath: string) {}

  static async open<T>(filePath: string): Promise<WatcherQueue<T>> {
    const queue = new WatcherQueue<T>(filePath)
    try {
      const parsed: unknown = JSON.parse(await readFile(filePath, 'utf8'))
      if (!Array.isArray(parsed) || !parsed.every((item) =>
        item && typeof item.id === 'string' && Number.isInteger(item.attempts) &&
        typeof item.nextAttemptAt === 'number' && 'payload' in item
      )) throw new Error('Invalid watcher queue file.')
      queue.items = parsed as WatcherQueueItem<T>[]
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    return queue
  }

  snapshot(): WatcherQueueItem<T>[] {
    return this.items.map((item) => ({ ...item }))
  }

  private async persist(): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true })
    const temporary = this.filePath + '.' + randomUUID() + '.tmp'
    await writeFile(temporary, JSON.stringify(this.items, null, 2), { encoding: 'utf8', mode: 0o600 })
    await rename(temporary, this.filePath)
  }

  async enqueue(payload: T, id: string = randomUUID()): Promise<void> {
    if (this.items.some((item) => item.id === id)) return
    this.items.push({ id, payload, attempts: 0, nextAttemptAt: 0 })
    await this.persist()
  }

  async acknowledge(id: string): Promise<void> {
    this.items = this.items.filter((item) => item.id !== id)
    await this.persist()
  }

  async fail(id: string, now = Date.now()): Promise<void> {
    const item = this.items.find((entry) => entry.id === id)
    if (!item) return
    item.attempts += 1
    item.nextAttemptAt = now + retryDelayMs(item.attempts)
    await this.persist()
  }

  ready(now = Date.now()): WatcherQueueItem<T>[] {
    return this.snapshot().filter((item) => item.nextAttemptAt <= now)
  }
}
