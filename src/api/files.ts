import { getApiUrl } from './base'

const API_URL = getApiUrl()

export async function compressImage(file: File) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) {
    return file
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82))
  return blob ?? file
}

export async function uploadAdminFile(file: Blob, filename: string, token: string | null) {
  const form = new FormData()
  form.append('file', file, filename)
  const response = await fetch(`${API_URL}/admin/files`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: form,
  })
  if (!response.ok) {
    throw new Error('تعذر رفع الملف')
  }
  return (await response.json()) as { path: string }
}

export async function fetchAuthFile(path: string, token: string | null) {
  const response = await fetch(`${API_URL}/files/${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })
  if (!response.ok) {
    throw new Error('تعذر تحميل الملف')
  }
  return URL.createObjectURL(await response.blob())
}
