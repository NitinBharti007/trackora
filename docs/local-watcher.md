# Phase 2 — Step 1: Read-only local discovery

This first step scans only `<root>/episodes/<folderKey>/output/*.mp4` for each configured channel. It prints JSON and does **not** create episodes, upload MP4s, or change publishing status.

1. Copy `watcher.config.example.json` to `watcher.config.json`.
2. Set each channel's actual absolute Windows folder path. Do not assume all Antigravity projects use the same layout.
3. Run `pnpm watcher:discover -- watcher.config.json`.
4. Inspect the reported paths and counts. Missing episode/output folders are skipped; permission errors are surfaced.

The config is local and ignored by Git. Step 2 will introduce stable-file detection before metadata processing. Future authenticated sync will require an explicit security review; this discovery script has no network access.
