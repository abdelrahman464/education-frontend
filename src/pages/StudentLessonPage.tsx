import { useQuery } from '@tanstack/react-query'
import { lazy, Suspense, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { clearStudentSession, getStudentToken } from '../auth/storage'
import YoutubePlayer from '../components/YoutubePlayer'
import type { LessonSolid } from '../viewer/types'

const SolidViewer = lazy(() => import('../viewer/SolidViewer'))

type VideoLesson = {
  id: string
  code: string
  title: string
  explanation: string
  formulas: string
  examples: string
  media: { type: 'video'; youtubeUrl: string; youtubeId: string | null }
}

type ThreeLesson = {
  id: string
  code: string
  title: string
  explanation: string
  formulas: string
  examples: string
  media: { type: '3d'; solids: LessonSolid[] }
}

type StudentLesson = VideoLesson | ThreeLesson

export default function StudentLessonPage() {
  const { lessonId = '' } = useParams()
  const navigate = useNavigate()
  const lesson = useQuery({
    queryKey: ['student-lesson', lessonId],
    queryFn: () => api<StudentLesson>(`/student/lessons/${lessonId}`, { token: getStudentToken() }),
  })

  useEffect(() => {
    if (!lesson.data?.id) {
      return
    }
    const started = Date.now()
    let usageId = ''
    void api<{ id: string }>(`/student/lessons/${lesson.data.id}/open`, {
      token: getStudentToken(),
      body: {},
    }).then((result) => {
      usageId = result.id
    })
    const timer = window.setInterval(() => {
      if (!usageId) {
        return
      }
      void api(`/student/usage/${usageId}/heartbeat`, {
        token: getStudentToken(),
        body: { durationSec: Math.round((Date.now() - started) / 1000) },
      })
    }, 15000)
    return () => {
      window.clearInterval(timer)
      if (usageId) {
        void api(`/student/usage/${usageId}/heartbeat`, {
          token: getStudentToken(),
          body: {
            durationSec: Math.round((Date.now() - started) / 1000),
            completed: true,
          },
        })
      }
    }
  }, [lesson.data?.id])

  if (lesson.isLoading) {
    return <p className="p-6">جاري التحميل...</p>
  }

  if (lesson.isError) {
    const message = lesson.error instanceof ApiError ? lesson.error.message : 'تعذر فتح الدرس'
    if (lesson.error instanceof ApiError && lesson.error.status === 401) {
      clearStudentSession()
      navigate('/')
      return null
    }
    return (
      <main className="mx-auto min-h-screen max-w-md px-4 py-6">
        <p className="rounded-2xl bg-white p-6 text-red-700 shadow-sm">{message}</p>
        <Link to="/home" className="btn mt-4 inline-flex items-center rounded-xl border px-4">
          رجوع لدروسي
        </Link>
      </main>
    )
  }

  const data = lesson.data
  if (!data) {
    return null
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-6">
      <Link to="/home" className="btn inline-flex items-center rounded-xl border border-slate-200 px-4">
        رجوع لدروسي
      </Link>
      <h1 className="mt-4 text-2xl font-semibold">{data.title}</h1>

      <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold">الشرح</h2>
        <p className="mt-2 whitespace-pre-line leading-8 text-slate-700">{data.explanation}</p>
      </section>

      <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold">القوانين</h2>
        <p className="mt-2 whitespace-pre-line leading-8 text-slate-700">{data.formulas}</p>
      </section>

      {data.examples ? (
        <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold">أمثلة</h2>
          <p className="mt-2 whitespace-pre-line leading-8 text-slate-700">{data.examples}</p>
        </section>
      ) : null}

      <section className="mt-4">
        {data.media.type === 'video' ? (
          data.media.youtubeId ? (
            <YoutubePlayer videoId={data.media.youtubeId} />
          ) : (
            <p className="rounded-2xl bg-white p-4 shadow-sm">لم يُضف رابط الفيديو بعد. اسأل المعلم.</p>
          )
        ) : data.media.solids.length ? (
          <Suspense fallback={<p>جاري تحميل العارض...</p>}>
            <SolidViewer solids={data.media.solids} />
          </Suspense>
        ) : (
          <p className="rounded-2xl bg-white p-4 shadow-sm">لا توجد مجسمات في هذا الدرس.</p>
        )}
      </section>

      <Link
        to={`/lesson/${data.id}/quiz`}
        className="btn mt-4 inline-flex items-center rounded-xl bg-navy px-4 text-white"
      >
        ابدأ الاختبار (محاولة واحدة)
      </Link>
    </main>
  )
}
