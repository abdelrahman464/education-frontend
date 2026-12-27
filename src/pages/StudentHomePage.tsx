import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { clearStudentSession, getStudentToken } from '../auth/storage'

type Me = { role: 'student'; code: string; groupCode: string }

export default function StudentHomePage() {
  const navigate = useNavigate()
  const me = useQuery({
    queryKey: ['student-me'],
    queryFn: () => api<Me>('/auth/me', { token: getStudentToken() }),
  })

  if (me.isLoading) {
    return <p className="p-6">جاري التحميل...</p>
  }

  if (me.isError) {
    clearStudentSession()
    navigate('/')
    return null
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-4 py-6">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">دروسي</h1>
          <p className="text-sm text-slate-500">{me.data?.code}</p>
        </div>
        <button
          type="button"
          className="btn rounded-xl border border-slate-200 px-4"
          onClick={() => {
            clearStudentSession()
            navigate(`/g/${me.data?.groupCode ?? ''}`)
          }}
        >
          خروج
        </button>
      </header>
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <p className="leading-8 text-slate-600">لا توجد دروس معيّنة لمجموعتك بعد.</p>
      </section>
    </main>
  )
}
