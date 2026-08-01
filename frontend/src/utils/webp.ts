import encode from '@jsquash/webp/encode'

function guessOutputName(inputName: string) {
  const base = inputName.replace(/\.[^.]+$/, '')
  return `${base || 'image'}.webp`
}

async function imageDataFromFile(file: File) {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file)
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('Canvas 2D context is unavailable')
    context.drawImage(bitmap, 0, 0)
    bitmap.close()
    return context.getImageData(0, 0, canvas.width, canvas.height)
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('Unable to decode the image'))
      element.src = objectUrl
    })
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('Canvas 2D context is unavailable')
    context.drawImage(image, 0, 0)
    return context.getImageData(0, 0, canvas.width, canvas.height)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export async function convertImageToWebp(file: File) {
  const imageData = await imageDataFromFile(file)
  const bytes = await encode(imageData, { quality: 90, method: 4 })
  const outputName = guessOutputName(file.name || 'image')

  return new File([bytes], outputName, {
    type: 'image/webp',
    lastModified: file.lastModified,
  })
}
