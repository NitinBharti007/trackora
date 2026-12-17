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

## Step 4E: one-time historical baseline (recommended before first full run)

After verifying `watcher.config.json` includes all four real channel roots, **stop any running watcher**. For a fresh installation, mark already-existing MP4 revisions as seen without uploading metadata or creating server events:

```powershell
pnpm watcher:baseline -- watcher.config.json
```

This command reads only approved discovery layouts, validates each root, and creates `.watcher-private/state.json` with exclusive-create semantics. It **refuses to overwrite** an existing state file. Do not delete an existing state file to rerun baseline: it may contain important processed revisions. It does not modify video files, call ffprobe, or contact the API. A newly created or changed MP4 revision will be processed after the normal stability period.

Then, with Trackora running on localhost:3000 and the active watcher device configured, start the continuous watcher in a **separate terminal**:

```powershell
$env:WATCHER_DEVICE_ID = 'windows-pc-01'
$env:WATCHER_SERVER_URL = 'http://localhost:3000'
$secureSecret = Read-Host 'Watcher secret' -AsSecureString
$env:WATCHER_DEVICE_SECRET = [System.Net.NetworkCredential]::new('', $secureSecret).Password
pnpm watcher:auto -- watcher.config.json
```

After a successful baseline, the first cycle should report the existing MP4 files as scanned; after stability confirmation, they should be counted as skipped, not queued. Stop with Ctrl+C and remove the secret from the terminal with `Remove-Item Env:WATCHER_DEVICE_SECRET`. Keep `.watcher-private/state.json` and `.watcher-private/queue.json` for restart safety. This CLI is not a Windows service and must be explicitly restarted after reboot.

**Scope:** This is metadata event monitoring, not automatic episode creation, production-status updates, or publishing. The current discovery rules also exclude root-level TumbleLens pilot files.

## Step 5: automatic episode candidates

For newly delivered, authenticated MP4 metadata events, the server now matches the **exact** channel name and supported folder layout, creates a detected episode if the folder key is new, and adds an unapproved video-version candidate. Existing identical fingerprints are not duplicated; a changed render creates another candidate instead of overwriting an approved version. Publishing statuses are not automatically marked as uploaded, scheduled, or published. Only relative paths and metadata are stored; no MP4 bytes are uploaded.

The channel must already exist in Payload with an **exactly matching name** and active status. Unknown channels and unsupported paths remain watcher event receipts and do not create episodes. A receipt from a prior deployment is not automatically backfilled: this integration applies on new delivery or retry. The 31 historical baseline files remain skipped unless they change. The watcher and Next.js server must both be running. Verify new candidate records in Payload Admin under Episodes and Video Versions. The implementation uses application-level deduplication; concurrent distinct events for the same new folder can still race until database uniqueness constraints are added.

## Step 6: channel matching and diagnostics

The reconciler now validates the channel-specific layout for each of the four configured channels. The watcher label `Wobble & Dot` explicitly maps to the existing Payload channel display name `Wobble and Dot`; other channel names require an exact match. Payload Admin exposes **Watcher Receipts** as a read-only collection for inspecting delivered metadata; **Episodes** and **Video Versions** expose review candidates. No MP4 bytes are stored. Watcher event acknowledgements include `reconciliation` outcomes.

**Not yet implemented:** database-backed concurrency constraints for episode folder keys and video fingerprints, persisted reconciliation status on each receipt, and a custom dashboard summary. Do not assume application-level duplicate checks are safe against concurrent writers. The existing `pnpm watcher:reconcile` dry-run and `-- --apply` recovery flow remain available. No historical watcher state should be reset.
