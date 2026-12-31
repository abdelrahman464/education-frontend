import { useEffect, useState } from 'react'
import { fetchAuthFile } from '../api/files'

export default function AuthImage({
  path,
  token,
  alt = '',
}: {
  path: string
  token: string | null
  alt?: string
}) {
  const [url, setUrl] = useState('')

  useEffect(() => {
    let current = ''
    let cancelled = false
    void fetchAuthFile(path, token)
      .then((next) => {
        if (cancelled) {
          URL.revokeObjectURL(next)
          return
        }
        current = next
        setUrl(next)
      })
      .catch(() => {
        if (!cancelled) {
          setUrl('')
        }
      })
    return () => {
      cancelled = true
      if (current) {
        URL.revokeObjectURL(current)
      }
    }
  }, [path, token])

  if (!url) {
    return null
  }
  return <img src={url} alt={alt} className="mt-3 max-h-56 w-full rounded-xl object-contain" />
}
