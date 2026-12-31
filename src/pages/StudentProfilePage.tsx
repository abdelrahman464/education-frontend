import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { clearStudentSession, getStudentToken } from '../auth/storage'
import StudentCard from '../components/StudentCard'
import { formatDateTime, formatDuration, statusLabel } from '../format'

type Profile = {
  code: string
  groupCode: string
  lastLoginAt: string | null
  qr: string
  totals: {
    openCount: number
    durationSec: number
    completedLessons: number
    totalLessons: number
  }
  lessons: Array<{
    lessonId: string
    lessonTitle: string
    status: keyof typeof statusLabel
    score: number | null
    quizTotal: number | null
    attemptCount: number
    openCount: number
    durationSec: number
    lastOpenedAt: string | null
  }>
}

export default function StudentProfilePage() {
  const navigate = useNavigate()
  const profile = useQuery({
    queryKey: ['student-profile'],
    queryFn: () => api<Profile>('/student/profile', { token: getStudentToken() }),
  })

  if (profile.isLoading) {
    return <p className="p-6">جاري التحميل...</p>
  }
  if (profile.isError || !profile.data) {
    clearStudentSession()
    navigate('/')
    return null
  }

  const data = profile.data

  return (
    <main className="student-shell">
      <Link to="/home" className="text-teal">
        رجوع لدروسي
      </Link>
      <div className="mt-4">
        <StudentCard code={data.code} groupCode={data.groupCode} qr={data.qr} />
      </div>
      <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
        <h3 className="font-semibold">بياناتي</h3>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">آخر دخول</dt>
            <dd>{formatDateTime(data.lastLoginAt)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">الدروس المكتملة</dt>
            <dd>
              {data.totals.completedLessons} / {data.totals.totalLessons}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">مرات الفتح</dt>
            <dd>{data.totals.openCount}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">إجمالي المدة</dt>
            <dd>{formatDuration(data.totals.durationSec)}</dd>
          </div>
        </dl>
      </section>
      <section className="mt-4 space-y-3">
        {data.lessons.map((lesson) => (
          <article key={lesson.lessonId} className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">{statusLabel[lesson.status]}</p>
            <h3 className="mt-1 font-semibold">{lesson.lessonTitle}</h3>
            <p className="mt-2 text-sm text-slate-600">
              مرات الفتح {lesson.openCount} · المدة {formatDuration(lesson.durationSec)}
            </p>
            <p className="mt-1 text-sm text-slate-600">آخر فتح: {formatDateTime(lesson.lastOpenedAt)}</p>
            {lesson.score !== null && lesson.quizTotal ? (
              <p className="mt-1 text-sm">
                النتيجة {lesson.score} / {lesson.quizTotal}
                {lesson.attemptCount > 1 ? ` · المحاولات ${lesson.attemptCount}` : ''}
              </p>
            ) : null}
          </article>
        ))}
      </section>
    </main>
  )
}
