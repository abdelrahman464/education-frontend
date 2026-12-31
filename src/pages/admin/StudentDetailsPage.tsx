import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { api } from '../../api/client'
import { getAdminToken } from '../../auth/storage'
import StudentCard from '../../components/StudentCard'
import { formatDateTime, formatDuration, statusLabel } from '../../format'

type Profile = {
  id: string
  code: string
  groupCode: string
  groupName: string
  mode: 'video' | '3d'
  capacity: 'high' | 'low'
  createdAt: string | null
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
  opens: Array<{
    id: string
    lessonTitle: string
    openedAt: string
    durationSec: number
    completed: boolean
    error: string
  }>
}

const modeLabel = { video: 'فيديو', '3d': 'مجسمات' }
const capacityLabel = { high: 'مرتفعة', low: 'منخفضة' }

export default function StudentDetailsPage() {
  const { studentId = '' } = useParams()
  const profile = useQuery({
    queryKey: ['admin-student-profile', studentId],
    queryFn: () => api<Profile>(`/admin/students/${studentId}`, { token: getAdminToken() }),
  })

  if (profile.isLoading) {
    return <p>جاري التحميل...</p>
  }
  if (profile.isError || !profile.data) {
    return <p className="text-red-700">تعذر تحميل بيانات الطالب.</p>
  }

  const data = profile.data

  return (
    <section>
      <div className="no-print flex flex-wrap gap-2">
        <Link to="/admin/students" className="btn inline-flex items-center rounded-xl border px-4">
          رجوع للطلاب
        </Link>
        <button type="button" className="btn rounded-xl bg-teal px-4 text-white" onClick={() => window.print()}>
          طباعة البطاقة
        </button>
      </div>

      <div className="mt-4">
        <StudentCard
          code={data.code}
          groupCode={data.groupCode}
          groupName={data.groupName}
          qr={data.qr}
        />
      </div>

      <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
        <h3 className="font-semibold">كل بيانات الطالب</h3>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">كود المجموعة</dt>
            <dd className="tracking-wider">{data.groupCode}</dd>
          </div>
          <div>
            <dt className="text-slate-500">الشعبة</dt>
            <dd>{capacityLabel[data.capacity]}</dd>
          </div>
          <div>
            <dt className="text-slate-500">طريقة التعلم</dt>
            <dd>{modeLabel[data.mode]}</dd>
          </div>
          <div>
            <dt className="text-slate-500">تاريخ الإنشاء</dt>
            <dd>{formatDateTime(data.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">آخر دخول</dt>
            <dd>{formatDateTime(data.lastLoginAt)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">الدروس المكتملة</dt>
            <dd>
              {data.totals.completedLessons} / {data.totals.totalLessons}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">مرات الفتح</dt>
            <dd>{data.totals.openCount}</dd>
          </div>
          <div>
            <dt className="text-slate-500">إجمالي المدة</dt>
            <dd>{formatDuration(data.totals.durationSec)}</dd>
          </div>
        </dl>
      </section>

      <h3 className="mt-6 font-medium">الدروس</h3>
      <div className="mt-3 space-y-3">
        {data.lessons.map((lesson) => (
          <article key={lesson.lessonId} className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="font-medium">{lesson.lessonTitle}</p>
            <p className="mt-1 text-sm text-slate-600">{statusLabel[lesson.status]}</p>
            <p className="mt-1 text-sm text-slate-600">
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
      </div>

      <h3 className="mt-6 font-medium">سجل الفتح</h3>
      <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="responsive-table w-full text-right">
          <thead>
            <tr className="border-b border-slate-100 text-sm text-slate-500">
              <th className="p-3">الدرس</th>
              <th className="p-3">وقت الفتح</th>
              <th className="p-3">المدة</th>
              <th className="p-3">الحالة</th>
            </tr>
          </thead>
          <tbody>
            {data.opens.map((row) => (
              <tr key={row.id} className="border-b border-slate-50">
                <td className="p-3" data-label="الدرس">{row.lessonTitle}</td>
                <td className="p-3" data-label="وقت الفتح">{formatDateTime(row.openedAt)}</td>
                <td className="p-3" data-label="المدة">{formatDuration(row.durationSec)}</td>
                <td className="p-3" data-label="الحالة">
                  {row.completed ? 'اكتمل العرض' : 'لم يُغلق'}
                  {row.error ? ` · ${row.error}` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
