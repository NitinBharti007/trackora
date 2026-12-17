# Step 4D: Automatic local watcher

This optional process runs on the creator's Windows PC. It **never uploads video bytes**, modifies MP4 files, or publishes content. It reads MP4 metadata and delivers signed events to the existing Trackora API.

## Configuration

Create a private, Git-ignored `watcher.config.json` at the repository root. Example (replace roots with actual folders):

```json
[
  { "channel": "Raaz Ka Frame", "root": "C:/Users/YOU/Documents/Raaz ka Frame", "layout": "output" },
  { "channel": "TumbleLens", "root": "C:/Users/YOU/Documents/TumbleLens", "layout": "output" }
]
```

Supported layouts: `output` = `episodes/<episode>/output/*.mp4`, `direct` = `episodes/<episode>/*.mp4`, `numbered-videos` = `Videos/<number>/*.mp4`. Add Wobble & Dot and GathaDrishya only after verifying their actual folder layouts. All roots must be absolute.

The device must already be active in Trackora Admin. Set `WATCHER_DEVICE_ID`, `WATCHER_DEVICE_SECRET` (same secret as server's `WATCHER_DEVICE_SECRETS` mapping), and optionally `WATCHER_SERVER_URL` (defaults to localhost:3000). The watcher reads the client secret from its **process environment**, not from the server-side mapping. Never commit secrets or queue files.

Run from PowerShell:

```powershell
$env:WATCHER_DEVICE_ID = 'windows-pc-01'
$env:WATCHER_DEVICE_SECRET = Read-Host 'Watcher secret'
$env:WATCHER_SERVER_URL = 'http://localhost:3000'
pnpm watcher:auto -- watcher.config.json
```

Keep the server running in another terminal. Stop watcher with Ctrl+C. For a new PowerShell session, set the secret again. Remove the environment secret when finished.

State defaults to `.watcher-private/state.json` and queue to `.watcher-private/queue.json` (both ignored by Git). **Never delete them casually:** they record already-discovered revisions and pending deliveries. Only one watcher process should own these files. Polling defaults to 30 seconds; a file must remain unchanged across polls for at least 30 seconds before inspection. `ffprobe` must be installed and on PATH. A file passing stability/ffprobe is not automatically approved for publishing.

Network failures retain queued events for exponential-backoff retry. Event IDs are deterministic per channel/path/revision/hash and server receipts are idempotent. This feature does not install a Windows background service; start the CLI explicitly.
