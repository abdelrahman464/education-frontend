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

  const completed = home.data?.completed ?? 0
  const total = home.data?.total ?? 0
  const progress = total ? Math.round((completed / total) * 100) : 0

  return (
    <main className="student-shell">
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">دروسي</h1>
          <p className="text-slate-600">{me.data?.code}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Link to="/profile" className="btn btn-ghost px-3">
            بطاقتي
          </Link>
          <button
            type="button"
            className="text-teal"
            onClick={() => {
              clearStudentSession()
              navigate(`/g/${me.data?.groupCode ?? ''}`)
            }}
          >
            خروج
          </button>
        </div>
      </header>

      <section className="rounded-2xl bg-navy p-4 text-white">
        <p className="text-end font-semibold">
          أكملت {completed} من {total} دروس
        </p>
        <div className="progress-track mt-3 bg-white/15">
          <span style={{ width: `${progress}%` }} />
        </div>
      </section>

      {!home.data?.items.length ? (
        <section className="card mt-4 p-6">
          <p className="leading-8 text-slate-600">لا توجد دروس معيّنة لمجموعتك بعد.</p>
        </section>
      ) : (
        <div className="mt-4 space-y-3">
          {home.data.items.map((lesson, index) => {
            const action =
              lesson.status === 'not_started' ? 'ابدأ' : lesson.status === 'quiz_done' ? 'مراجعة' : 'أكمل'
            return (
              <Link
                key={lesson.id}
                to={`/lesson/${lesson.id}`}
                className={`card flex items-center justify-between gap-3 p-4 ${
                  lesson.status === 'in_progress' ? 'border-2 border-teal' : ''
                }`}
              >
                <div>
                  <h2 className="text-lg font-bold">
                    {index + 1} · {lesson.title}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {statusLabel[lesson.status]}
                    {lesson.status === 'quiz_done' && lesson.score !== null && lesson.quizTotal
                      ? ` · النتيجة ${lesson.score} / ${lesson.quizTotal}`
                      : ''}
                  </p>
                </div>
                <span className="font-bold text-teal">{action}</span>
              </Link>
            )
          })}
        </div>
      )}
    </main>
  )
}
