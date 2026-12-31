export function formatDuration(totalSec: number) {
  const sec = Math.max(0, Math.round(totalSec || 0))
  const hours = Math.floor(sec / 3600)
  const minutes = Math.floor((sec % 3600) / 60)
  const seconds = sec % 60
  if (hours > 0) {
    return `${hours} س ${minutes} د ${seconds} ث`
  }
  if (minutes > 0) {
    return `${minutes} د ${seconds} ث`
  }
  return `${seconds} ث`
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) {
    return '—'
  }
  return new Date(value).toLocaleString('ar-EG')
}

export const statusLabel = {
  not_started: 'لم يبدأ',
  in_progress: 'قيد الدراسة',
  quiz_done: 'تم الاختبار',
} as const
