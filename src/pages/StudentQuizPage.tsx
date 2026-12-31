import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { getStudentToken } from '../auth/storage'
import MathText from '../components/MathText'
import QuizAttachment from '../components/QuizAttachment'
import type { QuizAttachment as Attachment } from '../viewer/types'

type QuizQuestion = {
  index: number
  prompt: string
  options: string[]
  imagePath?: string
  promptAttachment?: Attachment
  optionAttachments?: Attachment[]
}
type QuizOpen = { submitted: false; questions: QuizQuestion[] }
type QuizResult = {
  submitted: true
  score: number
  total: number
  items: Array<{
    index: number
    prompt: string
    options: string[]
    chosenIndex: number
    correctIndex: number
    correct: boolean
    promptAttachment?: Attachment
    optionAttachments?: Attachment[]
  }>
}

function studentIdFromToken() {
  const token = getStudentToken()
  if (!token) {
    return 'anon'
  }
  try {
    const part = token.split('.')[1] ?? ''
    const padded = part.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((part.length + 3) % 4)
    const payload = JSON.parse(atob(padded)) as { sub?: string }
    return payload.sub || 'anon'
  } catch {
    return 'anon'
  }
}

function answersKey(lessonId: string) {
  return `sg_quiz_answers_${studentIdFromToken()}_${lessonId}`
}

export default function StudentQuizPage() {
  const { lessonId = '' } = useParams()
  const queryClient = useQueryClient()
  const [answers, setAnswers] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(answersKey(lessonId)) ?? '[]') as number[]
    } catch {
      return []
    }
  })
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const quiz = useQuery({
    queryKey: ['student-quiz', lessonId],
    queryFn: () => api<QuizOpen | QuizResult>(`/student/lessons/${lessonId}/quiz`, { token: getStudentToken() }),
  })
  const lesson = useQuery({
    queryKey: ['student-lesson', lessonId],
    queryFn: () => api<{ title: string }>(`/student/lessons/${lessonId}`, { token: getStudentToken() }),
  })

  useEffect(() => {
    localStorage.setItem(answersKey(lessonId), JSON.stringify(answers))
  }, [answers, lessonId])

  const submit = useMutation({
    mutationFn: () =>
      api<QuizResult>(`/student/lessons/${lessonId}/quiz`, {
        token: getStudentToken(),
        body: { answers },
      }),
    onSuccess: async () => {
      localStorage.removeItem(answersKey(lessonId))
      await queryClient.invalidateQueries({ queryKey: ['student-quiz', lessonId] })
      await queryClient.invalidateQueries({ queryKey: ['student-lessons'] })
    },
    onError: (err: unknown) => {
      setError(err instanceof ApiError ? err.message : 'تعذر تسليم الاختبار')
    },
  })

  if (quiz.isLoading) {
    return <p className="p-6">جاري التحميل...</p>
  }
  if (quiz.isError || !quiz.data) {
    return <p className="p-6 text-red-700">تعذر فتح الاختبار.</p>
  }

  const data = quiz.data
  const lessonTitle = lesson.data?.title ?? 'الدرس'

  if (data.submitted) {
    return (
      <main className="student-shell">
        <section className="rounded-2xl bg-navy px-4 py-6 text-center text-white">
          <h1 className="text-xl font-bold">نتيجتك في درس {lessonTitle}</h1>
          <p className="mt-3 text-5xl font-bold text-[#3dcdc4]">
            {data.score} / {data.total}
          </p>
        </section>
        <h2 className="mt-5 text-lg font-bold">تصحيح الأسئلة</h2>
        <div className="mt-3 space-y-3">
          {data.items.map((item) => (
            <article
              key={item.index}
              className={`rounded-2xl p-4 ${item.correct ? 'bg-white' : 'bg-[#fde8e4]'}`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-bold">السؤال {item.index + 1}</p>
                <p className={`font-bold ${item.correct ? 'text-teal' : 'text-red-700'}`}>
                  {item.correct ? 'صحيح' : 'خطأ'}
                </p>
              </div>
              <p className="mt-2 leading-7">
                <MathText text={item.prompt} />
              </p>
              <QuizAttachment attachment={item.promptAttachment} />
              {!item.correct ? (
                <p className="mt-2 text-sm text-slate-600">
                  إجابتك: <MathText text={item.options[item.chosenIndex] ?? '—'} />
                  {' · '}
                  الصحيحة: <MathText text={item.options[item.correctIndex]} />
                </p>
              ) : null}
            </article>
          ))}
        </div>
        <Link to={`/lesson/${lessonId}`} className="btn btn-ghost mt-5 w-full">
          مراجعة الدرس
        </Link>
        <Link to="/home" className="btn btn-teal mt-3 w-full">
          دروسي
        </Link>
      </main>
    )
  }

  const question = data.questions[step]
  const last = step === data.questions.length - 1
  const answered = answers[question.index] !== undefined
  const progress = Math.round(((step + 1) / data.questions.length) * 100)

  return (
    <main className="student-shell">
      <p className="text-center text-slate-600">
        اختبار {lessonTitle} · السؤال {step + 1} من {data.questions.length}
      </p>
      <div className="progress-track mt-3">
        <span style={{ width: `${progress}%` }} />
      </div>
      <h1 className="mt-5 text-2xl font-bold leading-10">
        <MathText text={question.prompt} />
      </h1>
      <QuizAttachment attachment={question.promptAttachment} />
      <div className="mt-5 space-y-3">
        {question.options.map((option, optionIndex) => {
          const selected = answers[question.index] === optionIndex
          return (
            <button
              key={`${question.index}-${optionIndex}`}
              type="button"
              className={`btn w-full rounded-2xl px-4 text-center font-bold ${
                selected ? 'border-2 border-teal bg-[#e7f5f3] text-navy' : 'border border-slate-200 bg-white'
              }`}
              onClick={() =>
                setAnswers((current) => {
                  const next = [...current]
                  next[question.index] = optionIndex
                  return next
                })
              }
            >
              <MathText text={option} />
              <QuizAttachment attachment={question.optionAttachments?.[optionIndex]} />
            </button>
          )
        })}
      </div>
      {error ? <p className="mt-3 text-red-700">{error}</p> : null}
      <button
        type="button"
        className="btn btn-teal mt-8 w-full"
        disabled={!answered || submit.isPending}
        onClick={() => {
          if (!last) {
            setStep((value) => value + 1)
            return
          }
          if (answers.filter((value) => value !== undefined).length !== data.questions.length) {
            setError('أجب عن كل الأسئلة قبل التسليم')
            return
          }
          submit.mutate()
        }}
      >
        {submit.isPending ? 'جاري التسليم...' : last ? 'تسليم الاختبار' : 'التالي'}
      </button>
    </main>
  )
}
