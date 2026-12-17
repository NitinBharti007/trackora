# Phase 2 — Step 1: Read-only local discovery

The watcher accepts per-channel layouts:

- `output` (default): `<root>/episodes/<folderKey>/output/*.mp4` — Raaz Ka Frame and GathaDrishya.
- `numbered-videos`: `<root>/Videos/<number>/*.mp4` — Wobble & Dot (manually saved Gemini videos).
- `direct`: `<root>/episodes/<folderKey>/*.mp4` — TumbleLens (set root to the `curiosity-animation-engine` folder).

It skips filenames containing preview, sample, test, or watermarked tokens, but **discovery does not certify final approval**. Older POC renders and alternate versions may still be discovered; future stages must require explicit approval before publishing.

1. Copy `watcher.config.example.json` to `watcher.config.json`.
2. Set each channel's actual absolute Windows folder path and layout.
3. Run `pnpm watcher:discover -- watcher.config.json`.
4. Inspect paths and counts. Missing episode/output folders are skipped; permission errors surface.

The config is local and ignored by Git. This stage performs no network calls, database writes, or video uploads. The next step adds stable-file detection.
