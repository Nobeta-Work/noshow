import { convertImageToWebp } from '@/utils/webp'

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
  const uploadFile = useWebp ? await convertImageToWebp(file) : file
  const dimensions = await measureImage(uploadFile)
  return { uploadFile, ...dimensions }
}
