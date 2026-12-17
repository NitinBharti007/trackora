import { readdir, realpath, stat } from 'node:fs/promises'
import path from 'node:path'

export type WatcherRoot = {
  channel: string
  root: string
  layout?: 'output' | 'direct' | 'numbered-videos'
}
export type DiscoveredVideo = {
  channel: string
  folderKey: string
  absolutePath: string
  relativePath: string
  sizeBytes: number
  modifiedAt: string
}

const isCandidate = (name: string) =>
  path.extname(name).toLowerCase() === '.mp4' &&
  !/(^|[_\-.])(preview|watermarked|sample|test)([_\-.]|$)/i.test(name)

async function directoriesAt(folder: string) {
  try {
    return await readdir(folder, { withFileTypes: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

/**
 * Read-only discovery from <root>/episodes/<folderKey>/output/*.mp4 (output)
 * or <root>/episodes/<folderKey>/*.mp4 (direct),
 * or <root>/Videos/<number>/*.mp4 (numbered-videos).
 * Excludes preview/sample/test/watermarked files by filename.
 * Does not guarantee a discovered file is a final approved render.
 */
export async function discoverVideos(roots: WatcherRoot[]): Promise<DiscoveredVideo[]> {
  const videos: DiscoveredVideo[] = []
  for (const { channel, root, layout = 'output' } of roots) {
    if (!channel.trim() || !path.isAbsolute(root)) {
      throw new Error('Each channel needs a name and absolute root path.')
    }
    if (layout !== 'output' && layout !== 'direct' && layout !== 'numbered-videos') throw new Error('Unsupported watcher layout.')
    const parentFolder = layout === 'numbered-videos' ? 'Videos' : 'episodes'
    const folders = await directoriesAt(path.join(root, parentFolder))
    for (const folder of folders) {
      if (!folder.isDirectory() || folder.isSymbolicLink()) continue
      const scanDir = path.join(root, parentFolder, folder.name, ...(layout === 'output' ? ['output'] : []))
      const entries = await directoriesAt(scanDir)
      for (const entry of entries) {
        if (!entry.isFile() || !isCandidate(entry.name)) continue
        const absolutePath = path.join(scanDir, entry.name)
        const [resolvedRoot, resolvedFile] = await Promise.all([realpath(root), realpath(absolutePath)])
        const relativePath = path.relative(resolvedRoot, resolvedFile)
        if (relativePath.startsWith('..' + path.sep) || relativePath === '..' || path.isAbsolute(relativePath)) continue
        const info = await stat(resolvedFile)
        if (!info.isFile()) continue
        videos.push({
          channel,
          folderKey: folder.name,
          absolutePath: resolvedFile,
          relativePath,
          sizeBytes: info.size,
          modifiedAt: info.mtime.toISOString(),
        })
      }
    }
  }
  return videos.sort((a, b) =>
    a.channel.localeCompare(b.channel) ||
    a.folderKey.localeCompare(b.folderKey) ||
    a.relativePath.localeCompare(b.relativePath),
  )
}
