# Phase 2 Step 3 — Local video metadata

Run `pnpm watcher:inspect -- watcher.config.json` after discovery and stability checks. This CLI currently inspects all discovered videos; it does not itself wait for file stability. It reads MP4 metadata using installed `ffprobe` and calculates a full-file SHA-256 fingerprint. Exact duplicate hashes are reported within the current scan; different versions of an episode remain separate. An old proof-of-concept file may still appear and must not be auto-approved.

This is read-only: no uploads, database writes, or publication status changes. FFprobe metadata validation does not guarantee that the entire MP4 plays without corruption. Full-file hashing may take time on large videos. A file changing during inspection is rejected if its size or modification timestamp changes; a same-size/same-mtime concurrent rewrite cannot be reliably detected by this check.
