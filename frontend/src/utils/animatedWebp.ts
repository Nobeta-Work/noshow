// Only the WebCodecs surface we use. Some versions of lib.dom lack ImageDecoder.
declare const ImageDecoder: new (options: {
  data: ArrayBuffer
  type: 'image/gif'
  preferAnimation: boolean
}) => {
  tracks: {
    ready: Promise<void>
    selectedTrack: { animated: boolean; frameCount: number; repetitionCount: number } | null
  }
  decode(options: { frameIndex: number }): Promise<{ image: VideoFrame }>
  close(): void
}

function uint24(bytes: Uint8Array, offset: number, n: number) {
  bytes[offset] = n
  bytes[offset + 1] = n >>> 8
  bytes[offset + 2] = n >>> 16
}

function header(type: string, size: number) {
  const result = new Uint8Array(8)
  result.set(new TextEncoder().encode(type))
  new DataView(result.buffer).setUint32(4, size, true)
  return result
}

// ANMF embeds the image chunks of a still WebP, never its RIFF/VP8X wrapper.
// Keep ALPH and the even-byte padding of each subchunk.
function frameData(encoded: ArrayBuffer) {
  const view = new DataView(encoded)
  const payload: BlobPart[] = []
  let alpha = false
  for (let offset = 12; offset + 8 <= encoded.byteLength;) {
    const type = String.fromCharCode(...new Uint8Array(encoded, offset, 4))
    const size = view.getUint32(offset + 4, true)
    const length = 8 + size + (size & 1)
    if (type === 'ALPH' || type === 'VP8 ' || type === 'VP8L') {
      payload.push(new Uint8Array(encoded, offset, length))
      if (type === 'ALPH') alpha = true
      else {
        if (type === 'VP8L') alpha = Boolean(view.getUint8(offset + 12) & 0x10)
        return { payload: new Blob(payload), alpha }
      }
    }
    offset += length
  }
  throw new Error('Invalid WebP frame')
}

type FrameEncoder = (image: ImageData) => Promise<ArrayBuffer>

async function encodeFrames(decoder: InstanceType<typeof ImageDecoder>, encode: FrameEncoder) {
  await decoder.tracks.ready
  const track = decoder.tracks.selectedTrack
  if (!track?.frameCount || (track.animated && track.frameCount < 2)) return null

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  const extended = new Uint8Array(10)
  extended[0] = 0x02 // Animation
  const animation = new Uint8Array(6)
  // WebCodecs counts repeats after the first play. WebP counts all plays.
  const loops = track.repetitionCount === Infinity ? 0 : Math.min(65535, track.repetitionCount + 1)
  new DataView(animation.buffer).setUint16(4, loops, true)
  const frames: BlobPart[] = []

  for (let frameIndex = 0; frameIndex < track.frameCount; frameIndex++) {
    const { image } = await decoder.decode({ frameIndex })
    const frame = new Uint8Array(16)
    try {
      if (frameIndex === 0) {
        canvas.width = image.displayWidth
        canvas.height = image.displayHeight
        uint24(extended, 4, canvas.width - 1)
        uint24(extended, 7, canvas.height - 1)
        // ImageDecoder already composited the GIF's partial frames and disposal.
        ctx.globalCompositeOperation = 'copy'
      }
      ctx.drawImage(image, 0, 0)
      frame.set(extended.subarray(4), 6)
      uint24(frame, 12, image.duration ? Math.round(image.duration / 1000) : 100)
      frame[15] = 0x02 // Replace all pixels, including newly transparent ones.
    } finally {
      image.close()
    }
    const webp = await encode(ctx.getImageData(0, 0, canvas.width, canvas.height))
    if (track.frameCount === 1) return new Blob([webp], { type: 'image/webp' })
    const { payload, alpha } = frameData(webp)
    if (alpha) extended[0] |= 0x10
    frames.push(header('ANMF', frame.byteLength + payload.size), frame, payload)
  }

  const data = new Blob(['WEBP', header('VP8X', 10), extended, header('ANIM', 6), animation, ...frames])
  return new Blob([header('RIFF', data.size), data], { type: 'image/webp' })
}

export async function encodeGif(file: File, encode: FrameEncoder) {
  if (typeof ImageDecoder === 'undefined') return null
  try {
    const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type: 'image/gif', preferAnimation: true })
    try {
      return await encodeFrames(decoder, encode)
    } finally {
      decoder.close()
    }
  } catch {
    // No GIF codec or a failed frame: the caller uploads the original animation.
    return null
  }
}
