import { randomBytes } from 'node:crypto'
import { signWatcherRequest } from '../src/lib/watcher/auth'

const [baseUrl, deviceId] = process.argv.slice(2)
const secret = process.env.WATCHER_DEVICE_SECRET
if (!baseUrl || !deviceId || !secret || secret.length < 32) {
  console.error('Usage: pnpm watcher:test-replay -- http://localhost:3000 <device-id> (set WATCHER_DEVICE_SECRET)')
  process.exitCode = 1
} else {
  try {
    const url = new URL('/api/watcher/heartbeat', baseUrl)
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) {
      throw new Error('HTTPS required outside localhost.')
    }
    const body = JSON.stringify({ kind: 'heartbeat' })
    const timestamp = Date.now()
    const nonce = randomBytes(24).toString('hex')
    const signature = signWatcherRequest(secret, deviceId, timestamp, nonce, body)
    const headers = {
      'content-type': 'application/json',
      'x-watcher-device': deviceId,
      'x-watcher-timestamp': String(timestamp),
      'x-watcher-nonce': nonce,
      'x-watcher-signature': signature,
    }
    const send = () => fetch(url, {
      method: 'POST', headers, body, signal: AbortSignal.timeout(15_000),
    })
    const first = await send()
    console.log('First request:', first.status, await first.text())
    const second = await send()
    console.log('Identical replay:', second.status, await second.text())
    if (first.status !== 200 || second.status !== 409) {
      console.error('FAIL: Expected first request 200 and identical replay 409.')
      process.exitCode = 1
    } else {
      console.log('PASS: Identical signed request was rejected.')
    }
  } catch (error) {
    console.error((error as Error).message)
    process.exitCode = 1
  }
}
