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
    let usageId = ''
    const sendHeartbeat = (completed = false, resume = false) => {
      if (!usageId) {
        return
      }
      void api(`/student/usage/${usageId}/heartbeat`, {
        token: getStudentToken(),
        body: { completed, resume },
        keepalive: true,
      })
    }
    void api<{ id: string }>(`/student/lessons/${lesson.data.id}/open`, {
      token: getStudentToken(),
      body: {},
    }).then((result) => {
      usageId = result.id
      sendHeartbeat(false, true)
    })
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat()
      }
    }, 10000)
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        sendHeartbeat()
        return
      }
      sendHeartbeat(false, true)
    }
    const onPageHide = () => {
      sendHeartbeat(true)
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      sendHeartbeat(true)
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
      <main className="student-shell">
        <p className="card p-6 text-red-700">{message}</p>
        <Link to="/home" className="btn btn-ghost mt-4">
          رجوع لدروسي
        </Link>
      </main>
    )
  }

  const data = lesson.data
  if (!data) {
    return null
  }

  const isThree = data.media.type === '3d'

  return (
    <main className={`student-shell ${isThree ? 'max-w-3xl' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-bold">{data.title}</h1>
        <Link to="/home" className="text-teal">
          رجوع لدروسي
        </Link>
      </div>

      {data.media.type === 'video' ? (
        <section className="mt-4 overflow-hidden rounded-2xl bg-navy">
          {data.media.youtubeId ? (
            <YoutubePlayer videoId={data.media.youtubeId} />
          ) : (
            <p className="p-8 text-center text-white">لم يُضف رابط الفيديو بعد. اسأل المعلم.</p>
          )}
        </section>
      ) : (
        <section className="mt-4 overflow-hidden rounded-2xl bg-navy p-3">
          {data.media.solids.length ? (
            <Suspense fallback={<p className="p-4 text-white">جاري تحميل العارض...</p>}>
              <SolidViewer solids={data.media.solids} />
            </Suspense>
          ) : (
            <p className="p-6 text-white">لا توجد مجسمات في هذا الدرس.</p>
          )}
        </section>
      )}

      <section className="card mt-4 p-4">
        <h2 className="font-bold">الشرح</h2>
        <p className="mt-2 whitespace-pre-line leading-8 text-slate-700">{data.explanation}</p>
      </section>

      <section className="card mt-4 p-4">
        <h2 className="font-bold">القوانين</h2>
        <p className="mt-2 whitespace-pre-line leading-8 text-slate-700">{data.formulas}</p>
      </section>

      {data.examples ? (
        <section className="card mt-4 p-4">
          <h2 className="font-bold">أمثلة</h2>
          <p className="mt-2 whitespace-pre-line leading-8 text-slate-700">{data.examples}</p>
        </section>
      ) : null}

      <Link to={`/lesson/${data.id}/quiz`} className="btn btn-teal mt-5 w-full">
        ابدأ الاختبار (محاولة واحدة)
      </Link>
    </main>
  )
}
