// Node 22.18+. The fixtures are 2×2 still WebPs (opaque, lossy with alpha, lossless with alpha).
import assert from 'node:assert/strict'
import test from 'node:test'
import { encodeGif } from '../src/utils/animatedWebp.ts'

const stills = [
  'UklGRj4AAABXRUJQVlA4IDIAAAAwAgCdASoCAAIAAUAmJaACdLoB+AH4AAShAAD+6mX//dk7ZXI/37f/unpCBo/5KAAAAA==',
  'UklGRloAAABXRUJQVlA4WAoAAAAQAAAAAQAAAQAAQUxQSAUAAAAAVVVVVQBWUDggLgAAALABAJ0BKgIAAgABQCYloAJ0ugAGIgAA/vFNr18AU/Z//o43/0cb/6ON/6LgAAA=',
  'UklGRhwAAABXRUJQVlA4TBAAAAAvAUAAEAcQRex/7wIR0f8A',
].map(s => Uint8Array.from(Buffer.from(s, 'base64')).buffer)
const gif = new File(['GIF89a'], 'animation.gif', { type: 'image/gif' })
const delays = [40, 110, 240]

function simulateBrowser(t, repetitionCount) {
  const closed = []
  const originalDecoder = globalThis.ImageDecoder
  const originalDocument = globalThis.document
  t.after(() => {
    globalThis.ImageDecoder = originalDecoder
    globalThis.document = originalDocument
  })
  globalThis.ImageDecoder = class {
    tracks = {
      ready: Promise.resolve(),
      selectedTrack: { frameCount: 3, animated: true, repetitionCount },
    }
    async decode({ frameIndex }) {
      return { image: {
        frameIndex, displayWidth: 2, displayHeight: 2,
        duration: delays[frameIndex] * 1000,
        close() { closed.push(frameIndex) },
      } }
    }
    close() { closed.push('decoder') }
  }
  const ctx = {
    drawImage(image) { this.frame = image.frameIndex },
    getImageData() { return this.frame },
  }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  return closed
}

test('GIF retains every frame, timing, alpha and finite loop count', async t => {
  const closed = simulateBrowser(t, 2)
  const blob = await encodeGif(gif, async index => stills[index])
  assert.equal(blob.type, 'image/webp')
  const data = Buffer.from(await blob.arrayBuffer())
  assert.equal(data.toString('ascii', 0, 4), 'RIFF')
  assert.equal(data.readUInt32LE(4), data.length - 8)
  assert.equal(data.toString('ascii', 8, 16), 'WEBPVP8X')
  assert.equal(data[20], 0x12)
  assert.equal(data.toString('ascii', 30, 34), 'ANIM')
  assert.equal(data.readUInt16LE(42), 3)
  let offset = 44
  for (const [i, delay] of delays.entries()) {
    assert.equal(data.toString('ascii', offset, offset + 4), 'ANMF')
    const end = offset + 8 + data.readUInt32LE(offset + 4)
    assert.equal(data.readUIntLE(offset + 14, 3), 1)
    assert.equal(data.readUIntLE(offset + 17, 3), 1)
    assert.equal(data.readUIntLE(offset + 20, 3), delay)
    assert.equal(data[offset + 23], 2) // Full frame replaces any previously opaque pixels.
    assert.deepEqual(data.subarray(offset + 24, end), Buffer.from(stills[i], i === 1 ? 30 : 12))
    offset = end
  }
  assert.equal(offset, data.length)
  assert.deepEqual(closed, [0, 1, 2, 'decoder'])
})

test('infinite repeats stay infinite', async t => {
  simulateBrowser(t, Infinity)
  const blob = await encodeGif(gif, async () => stills[0])
  const data = Buffer.from(await blob.arrayBuffer())
  assert.equal(data.readUInt16LE(42), 0)
  assert.equal(data[20], 0x02)
})

test('unsupported or failed decoding never returns a partial or still image', async t => {
  const closed = simulateBrowser(t, 0)
  assert.equal(await encodeGif(gif, async index => index === 1 ? new ArrayBuffer(0) : stills[index]), null)
  assert.deepEqual(closed, [0, 1, 'decoder'])
  globalThis.ImageDecoder = undefined
  assert.equal(await encodeGif(gif, async () => stills[0]), null)
})
