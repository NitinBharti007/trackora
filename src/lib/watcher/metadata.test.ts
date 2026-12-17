import { describe, expect, it } from 'vitest'
import { parseProbe } from './metadata'

describe('FFprobe metadata parser', () => {
  it('extracts video and audio metadata', () => {
    expect(parseProbe({
      format: { duration: '53.2' },
      streams: [
        { codec_type: 'video', codec_name: 'h264', width: 1080, height: 1920, avg_frame_rate: '30000/1001' },
        { codec_type: 'audio', codec_name: 'aac' },
      ],
    })).toEqual({
      durationSeconds: 53.2, width: 1080, height: 1920,
      frameRate: 30000 / 1001, videoCodec: 'h264', audioCodec: 'aac',
    })
  })

  it('accepts silent video and unknown frame rate', () => {
    const result = parseProbe({
      format: { duration: '20' },
      streams: [{ codec_type: 'video', codec_name: 'vp9', width: 720, height: 1280, avg_frame_rate: '0/0' }],
    })
    expect(result.audioCodec).toBeNull()
    expect(result.frameRate).toBeNull()
  })

  it('rejects incomplete videos', () => {
    expect(() => parseProbe({ streams: [] })).toThrow('Invalid')
    expect(() => parseProbe({ format: { duration: '0' }, streams: [
      { codec_type: 'video', codec_name: 'h264', width: 1080, height: 1920 },
    ] })).toThrow('Invalid')
  })
})
