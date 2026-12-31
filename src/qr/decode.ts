import jsQR from 'jsqr'

export function decodeQrFromImageData(image: ImageData) {
  return jsQR(image.data, image.width, image.height, { inversionAttempts: 'attemptBoth' })?.data ?? null
}

export function decodeQrFromVideo(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
  if (!video.videoWidth || !video.videoHeight) {
    return null
  }
  canvas.width = video.videoWidth
  canvas.height = video.videoHeight
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) {
    return null
  }
  context.drawImage(video, 0, 0, canvas.width, canvas.height)
  return decodeQrFromImageData(context.getImageData(0, 0, canvas.width, canvas.height))
}

export async function decodeQrFromFile(file: File) {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const context = canvas.getContext('2d')
  if (!context) {
    return null
  }
  context.drawImage(bitmap, 0, 0)
  return decodeQrFromImageData(context.getImageData(0, 0, canvas.width, canvas.height))
}

export function extractStudentCode(raw: string) {
  const value = raw.trim().toUpperCase()
  const match = value.match(/ST-[A-Z0-9]+/)
  return match?.[0] ?? null
}

export function cameraErrorMessage(error: unknown) {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    return 'المتصفح يمنع الكاميرا على هذا الرابط. افتح النسخة التي تبدأ بـ https ثم اسمح بالكاميرا، أو اكتب الكود يدوياً.'
  }
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'تم رفض إذن الكاميرا. اسمح بالكاميرا من إعدادات المتصفح، أو اكتب الكود يدوياً.'
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'لا توجد كاميرا متاحة. اكتب الكود يدوياً.'
  }
  return 'تعذر فتح الكاميرا. اكتب الكود يدوياً.'
}
