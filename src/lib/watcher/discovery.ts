import { readdir, realpath, stat } from 'node:fs/promises'
import path from 'node:path'

export type WatcherRoot = { channel: string; root: string }
export type DiscoveredVideo = {
  channel: string
  folderKey: string
  absolutePath: string
  relativePath: string
  sizeBytes: number
  modifiedAt: string
}

const isMp4 = (name: string) => path.extname(name).toLowerCase() === '.mp4'

/**
 * Read-only discovery: <root>/episodes/<folderKey>/output/*.mp4.
 * No database writes, uploads, or file modification.
 */
export async function discoverVideos(roots: WatcherRoot[]): Promise<DiscoveredVideo[]> {
  const videos: DiscoveredVideo[] = []
  for (const { channel, root } of roots) {
    if (!channel.trim() || !path.isAbsolute(root)) throw new Error('Each channel needs a name and absolute root path.')
    const episodesRoot = path.join(root, 'episodes')
    let folders
    try {
      folders = await readdir(episodesRoot, { withFileTypes: true })
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue
      throw error
    }
    for (const folder of folders) {
      if (!folder.isDirectory() || folder.isSymbolicLink()) continue
      const output = path.join(episodesRoot, folder.name, 'output')
      let entries
      try {
        entries = await readdir(output, { withFileTypes: true })
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue
        throw error
      }
      for (const entry of entries) {
        if (!entry.isFile() || !isMp4(entry.name)) continue
        const absolutePath = path.join(output, entry.name)
        // Resolve and verify the file remains under the configured root.
        const [resolvedRoot, resolvedFile] = await Promise.all([realpath(root), realpath(absolutePath)])
        if (!resolvedFile.startsWith(resolvedRoot + path.sep)) continue
        const info = await stat(resolvedFile)
        if (!info.isFile()) continue
        videos.push({
          channel,
          folderKey: folder.name,
          absolutePath: resolvedFile,
          relativePath: path.relative(resolvedRoot, resolvedFile),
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
