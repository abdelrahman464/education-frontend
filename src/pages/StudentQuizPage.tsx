import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { getStudentToken } from '../auth/storage'

type QuizQuestion = { index: number; prompt: string; options: string[] }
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
  }>
}

export default function StudentQuizPage() {
  const { lessonId = '' } = useParams()
  const queryClient = useQueryClient()
  const [answers, setAnswers] = useState<number[]>([])
  const [error, setError] = useState('')
  const quiz = useQuery({
    queryKey: ['student-quiz', lessonId],
    queryFn: () => api<QuizOpen | QuizResult>(`/student/lessons/${lessonId}/quiz`, { token: getStudentToken() }),
  })

  const submit = useMutation({
    mutationFn: () =>
      api<QuizResult>(`/student/lessons/${lessonId}/quiz`, {
        token: getStudentToken(),
        body: { answers },
      }),
    onSuccess: async () => {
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

  if (data.submitted) {
    return (
      <main className="mx-auto min-h-screen max-w-md px-4 py-6">
        <Link to={`/lesson/${lessonId}`} className="btn inline-flex items-center rounded-xl border px-4">
          مراجعة الدرس
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">
          النتيجة {data.score} / {data.total}
        </h1>
        <div className="mt-4 space-y-3">
          {data.items.map((item) => (
            <article key={item.index} className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="font-medium">
                السؤال {item.index + 1} · {item.correct ? 'صحيح' : 'خطأ'}
              </p>
              <p className="mt-2 leading-7">{item.prompt}</p>
              <p className="mt-2 text-sm text-slate-600">إجابتك: {item.options[item.chosenIndex] ?? '—'}</p>
              {!item.correct ? (
                <p className="mt-1 text-sm text-teal">الصحيحة: {item.options[item.correctIndex]}</p>
              ) : null}
            </article>
          ))}
        </div>
        <Link to="/home" className="btn mt-4 inline-flex items-center rounded-xl bg-teal px-4 text-white">
          دروسي
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-4 py-6">
      <Link to={`/lesson/${lessonId}`} className="btn inline-flex items-center rounded-xl border px-4">
        رجوع للدرس
      </Link>
      <h1 className="mt-4 text-2xl font-semibold">اختبار الدرس</h1>
      <p className="mt-2 text-slate-600">المحاولة واحدة فقط.</p>
      <div className="mt-4 space-y-4">
        {data.questions.map((question) => (
          <section key={question.index} className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="font-medium">
              السؤال {question.index + 1} من {data.questions.length}
            </p>
            <p className="mt-2 leading-7">{question.prompt}</p>
            <div className="mt-3 space-y-2">
              {question.options.map((option, optionIndex) => (
                <button
                  key={option}
                  type="button"
                  className={`btn w-full rounded-xl px-4 text-right ${
                    answers[question.index] === optionIndex ? 'bg-teal text-white' : 'border bg-white'
                  }`}
                  onClick={() =>
                    setAnswers((current) => {
                      const next = [...current]
                      next[question.index] = optionIndex
                      return next
                    })
                  }
                >
                  {option}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      {error ? <p className="mt-3 text-red-700">{error}</p> : null}
      <button
        type="button"
        className="btn mt-4 w-full rounded-xl bg-navy px-4 text-white"
        disabled={submit.isPending || answers.filter((value) => value !== undefined).length !== data.questions.length}
        onClick={() => submit.mutate()}
      >
        {submit.isPending ? 'جاري التسليم...' : 'تسليم الاختبار'}
      </button>
    </main>
  )
}
