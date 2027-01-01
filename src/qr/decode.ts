import jsQR from 'jsqr'

type Drawable = CanvasImageSource & { width?: number; height?: number }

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

function sourceSize(source: Drawable) {
  if (source instanceof HTMLImageElement) {
    return { width: source.naturalWidth || source.width, height: source.naturalHeight || source.height }
  }
  if (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap) {
    return { width: source.width, height: source.height }
  }
  return {
    width: Number(source.width) || 0,
    height: Number(source.height) || 0,
  }
}

function decodeAtSize(source: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) {
    return null
  }
  context.drawImage(source, 0, 0, width, height)
  return decodeQrFromImageData(context.getImageData(0, 0, width, height))
}

function decodeFromSource(source: Drawable) {
  const { width, height } = sourceSize(source)
  if (!width || !height) {
    return null
  }
  const longest = Math.max(width, height)
  const targets = [longest, 1400, 1000, 720].filter(
    (size, index, list) => size <= longest && list.indexOf(size) === index,
  )
  for (const target of targets) {
    const scale = target / longest
    const decoded = decodeAtSize(
      source,
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
    )
    if (decoded) {
      return decoded
    }
  }
  return null
}

async function loadImageElement(file: File) {
  const url = URL.createObjectURL(file)
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('image'))
      image.src = url
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

type BarcodeDetectorLike = {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>
}

function createBarcodeDetector() {
  const Detector = (
    globalThis as {
      BarcodeDetector?: new (options: { formats: string[] }) => BarcodeDetectorLike
    }
  ).BarcodeDetector
  if (!Detector) {
    return null
  }
  try {
    return new Detector({ formats: ['qr_code'] })
  } catch {
    return null
  }
}

async function decodeWithBarcodeDetector(file: File) {
  const detector = createBarcodeDetector()
  if (!detector) {
    return null
  }
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    try {
      const codes = await detector.detect(bitmap)
      return codes.find((code) => code.rawValue)?.rawValue ?? null
    } finally {
      bitmap.close()
    }
  } catch {
    return null
  }
}

export async function decodeQrFromFile(file: File) {
  const fromDetector = await decodeWithBarcodeDetector(file)
  if (fromDetector) {
    return fromDetector
  }
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const decoded = decodeFromSource(bitmap)
    bitmap.close()
    if (decoded) {
      return decoded
    }
  } catch {
    // Fall back to an HTML image when the browser cannot build a bitmap.
  }
  const image = await loadImageElement(file)
  return decodeFromSource(image)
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
