import { getApiUrl } from './base'

const API_URL = getApiUrl()

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Options = {
  method?: string
  body?: unknown
  token?: string | null
  form?: FormData
  keepalive?: boolean
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? (options.body || options.form ? 'POST' : 'GET'),
    headers,
    body: options.form ?? (options.body !== undefined ? JSON.stringify(options.body) : undefined),
    keepalive: options.keepalive,
  })

  const text = await response.text()
  const data = text ? (JSON.parse(text) as { message?: string | string[] }) : null

  if (!response.ok) {
    const raw = data?.message
    const message = Array.isArray(raw) ? raw.join('، ') : raw || 'حدث خطأ، حاول مرة أخرى'
    throw new ApiError(response.status, message)
  }

  return data as T
}
