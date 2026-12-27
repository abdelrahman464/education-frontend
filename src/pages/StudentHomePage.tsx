import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { clearStudentSession, getStudentToken } from '../auth/storage'

type Me = { role: 'student'; code: string; groupCode: string }
type LessonItem = {
  id: string
  code: string
  title: string
  order: number
  status: 'not_started' | 'in_progress' | 'quiz_done'
  score: number | null
  quizTotal: number | null
}
type Home = { completed: number; total: number; items: LessonItem[] }

const statusLabel = {
  not_started: 'لم يبدأ',
  in_progress: 'قيد الدراسة',
  quiz_done: 'تم الاختبار',
}

export default function StudentHomePage() {
  const navigate = useNavigate()
  const me = useQuery({
    queryKey: ['student-me'],
    queryFn: () => api<Me>('/auth/me', { token: getStudentToken() }),
  })
  const home = useQuery({
    queryKey: ['student-lessons'],
    queryFn: () => api<Home>('/student/lessons', { token: getStudentToken() }),
  })

  if (me.isLoading || home.isLoading) {
    return <p className="p-6">جاري التحميل...</p>
  }

  if (me.isError) {
    clearStudentSession()
    navigate('/')
    return null
  }

  if (home.isError) {
    return <p className="p-6 text-red-700">تعذر تحميل الدروس.</p>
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

      <p className="mb-4 text-slate-600">
        أكملت {home.data?.completed ?? 0} من {home.data?.total ?? 0} دروس
      </p>

      {!home.data?.items.length ? (
        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="leading-8 text-slate-600">لا توجد دروس معيّنة لمجموعتك بعد.</p>
        </section>
      ) : (
        <div className="space-y-3">
          {home.data.items.map((lesson, index) => (
            <article key={lesson.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-sm text-slate-500">
                {index + 1} · {statusLabel[lesson.status]}
                {lesson.status === 'quiz_done' && lesson.score !== null && lesson.quizTotal
                  ? ` · النتيجة ${lesson.score} / ${lesson.quizTotal}`
                  : ''}
              </p>
              <h2 className="mt-1 text-lg font-semibold">{lesson.title}</h2>
              <Link
                to={`/lesson/${lesson.id}`}
                className="btn mt-3 inline-flex items-center rounded-xl bg-teal px-4 text-white"
              >
                {lesson.status === 'not_started' ? 'ابدأ' : lesson.status === 'quiz_done' ? 'مراجعة' : 'أكمل'}
              </Link>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
