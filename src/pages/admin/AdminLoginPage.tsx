import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../../api/client'
import { setAdminToken } from '../../auth/storage'

export default function AdminLoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const login = useMutation({
    mutationFn: () =>
      api<{ token: string }>('/auth/admin/login', { body: { email, password } }),
    onSuccess: (data) => {
      setAdminToken(data.token)
      navigate('/admin')
    },
    onError: (err: unknown) => {
      setError(err instanceof ApiError ? err.message : 'تعذر تسجيل الدخول')
    },
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    login.mutate()
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <form className="rounded-2xl bg-white p-6 shadow-sm" onSubmit={onSubmit}>
        <h1 className="text-2xl font-semibold">لوحة الباحث</h1>
        <label className="mt-6 block">
          <span className="mb-2 block">البريد الإلكتروني</span>
          <input
            className="h-12 w-full rounded-xl border border-slate-200 px-3"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label className="mt-4 block">
          <span className="mb-2 block">كلمة المرور</span>
          <input
            className="h-12 w-full rounded-xl border border-slate-200 px-3"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {error ? <p className="mt-3 text-red-700">{error}</p> : null}
        <button
          type="submit"
          className="btn mt-6 w-full rounded-xl bg-navy px-4 font-semibold text-white"
          disabled={login.isPending}
        >
          {login.isPending ? 'جاري الدخول...' : 'دخول'}
        </button>
      </form>
    </main>
  )
}
