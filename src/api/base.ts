export function getApiUrl() {
  const configured = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
  if (import.meta.env.DEV) {
    if (!configured || /localhost|127\.0\.0\.1/.test(configured)) {
      return '/api-proxy'
    }
  }
  return configured
}
