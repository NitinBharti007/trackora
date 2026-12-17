import { randomBytes } from 'node:crypto'
import { signWatcherRequest } from '../src/lib/watcher/auth'

const [baseUrl, deviceId] = process.argv.slice(2)
const secret = process.env.WATCHER_DEVICE_SECRET
if (!baseUrl || !deviceId || !secret || secret.length < 32) {
  console.error('Usage: WATCHER_DEVICE_SECRET=<secret> pnpm watcher:heartbeat -- http://localhost:3000 <device-id>')
  process.exitCode = 1
} else {
  try {
    const url = new URL('/api/watcher/heartbeat', baseUrl)
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
      throw new Error('HTTPS required outside localhost.')
    const body = JSON.stringify({ kind: 'heartbeat' })
    const timestamp = Date.now()
    const nonce = randomBytes(24).toString('hex')
    const signature = signWatcherRequest(secret, deviceId, timestamp, nonce, body)
    const response = await fetch(url, { method: 'POST', headers: {
      'content-type': 'application/json', 'x-watcher-device': deviceId,
      'x-watcher-timestamp': String(timestamp), 'x-watcher-nonce': nonce,
      'x-watcher-signature': signature,
    }, body, signal: AbortSignal.timeout(15_000) })
    console.log('HTTP', response.status, await response.text())
    if (!response.ok) process.exitCode = 1
  } catch (error) {
    console.error((error as Error).message)
    process.exitCode = 1
  }
}
