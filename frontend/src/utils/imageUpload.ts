const svgType = 'image/svg+xml'

export function asSVG(file: File): File | null {
  const hasSuffix = /\.svg$/i.test(file.name)
  if (!hasSuffix && file.type.split(';')[0]?.trim().toLowerCase() !== svgType) return null
  if (hasSuffix && file.type === svgType) return file
  return new File([file], hasSuffix ? file.name : file.name + '.svg', {
    type: svgType, lastModified: file.lastModified,
  })
}

export function measureImage(file: File) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('无法读取图片尺寸'))
    }
    image.src = objectUrl
  })
}

export async function prepareImageUpload(file: File, useWebp = true) {
  // SVG stays vector, including when the browser supplies no MIME type.
  const vector = asSVG(file)
  let uploadFile = vector ?? file
  if (useWebp && !vector) {
    const { convertImageToWebp } = await import('@/utils/webp')
    uploadFile = await convertImageToWebp(file)
  }
  const dimensions = await measureImage(uploadFile)
  return { uploadFile, ...dimensions }
}
