import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile, toBlobURL } from '@ffmpeg/util'

const ffmpeg = new FFmpeg()
let loadPromise: Promise<void> | null = null

async function ensureLoaded() {
  if (ffmpeg.loaded) {
    return
  }

  if (!loadPromise) {
    loadPromise = (async () => {
      const base = 'https://unpkg.com/@ffmpeg/core@0.12.9/dist/umd'
      await ffmpeg.load({
        coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, 'application/wasm'),
        workerURL: await toBlobURL(`${base}/ffmpeg-core.worker.js`, 'text/javascript'),
      })
    })()
  }

  await loadPromise
}

function guessOutputName(inputName: string) {
  const base = inputName.replace(/\.[^.]+$/, '')
  return `${base || 'image'}.webp`
}

export async function convertImageToWebp(file: File) {
  await ensureLoaded()

  const inputName = file.name || 'image'
  const outputName = guessOutputName(inputName)
  const inputBytes = await fetchFile(file)

  await ffmpeg.writeFile(inputName, inputBytes)
  await ffmpeg.exec(['-i', inputName, '-c:v', 'libwebp', '-quality', '90', '-loop', '0', outputName])
  const output = await ffmpeg.readFile(outputName)

  await ffmpeg.deleteFile(inputName).catch(() => {})
  await ffmpeg.deleteFile(outputName).catch(() => {})

  if (typeof output === 'string') {
    throw new Error('FFmpeg returned text data for a WebP image')
  }

  const bytes = output
  const copiedBytes = Uint8Array.from(bytes)
  return new File([copiedBytes], outputName, { type: 'image/webp' })
}
