import { onBeforeUnmount, ref } from 'vue'
import { ApiError } from '@/types/api'

export function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 ** 2) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 ** 2).toFixed(1) + ' MB'
}

export async function copyUrl(path: string) {
  const url = new URL(path, window.location.origin).href
  try {
    await navigator.clipboard.writeText(url)
    return '已复制链接'
  } catch {
    window.prompt('请复制链接', url)
    return ''
  }
}

// Serial uploads keep at most one image decoded at a time. Preserve successful
// files on partial failure, and stop submitting new files when leaving the page.
export function useUploadBatch(upload: (file: File) => Promise<{ id: number }>) {
  const progress = ref('')
  const failures = ref<string[]>([])
  let active = true
  onBeforeUnmount(() => { active = false })

  async function run(files: FileList) {
    if (progress.value || !files.length) return []
    const queue = Array.from(files)
    const ids: number[] = []
    failures.value = []
    for (const [index, file] of queue.entries()) {
      if (!active) break
      progress.value = '正在上传 ' + (index + 1) + ' / ' + queue.length
      try {
        const result = await upload(file)
        ids.push(result.id)
      } catch (e) {
        const message = e instanceof ApiError ? e.message : '无法上传，请检查文件后重试'
        failures.value.push(file.name + ' · ' + message)
        if (e instanceof ApiError && [401, 403].includes(e.status)) break
      }
    }
    progress.value = ''
    return active ? ids : []
  }
  return { run, progress, failures }
}
