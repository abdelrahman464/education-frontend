import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../../api/client'
import { getAdminToken } from '../../auth/storage'

type Lesson = { id: string; title: string }
type QuestionSet = { id: string; name: string; questionCount: number }
type Question = {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  lessonId: string | null
  setId: string | null
}

export default function QuestionsPage() {
  const queryClient = useQueryClient()
  const [setName, setSetName] = useState('')
  const [lessonId, setLessonId] = useState('')
  const [setId, setSetId] = useState('')
  const [prompt, setPrompt] = useState('')
  const [options, setOptions] = useState(['', '', '', ''])
  const [correctIndex, setCorrectIndex] = useState(0)
  const [error, setError] = useState('')

  const lessons = useQuery({
    queryKey: ['admin-lessons'],
    queryFn: () => api<Lesson[]>('/admin/lessons', { token: getAdminToken() }),
  })
  const sets = useQuery({
    queryKey: ['admin-sets'],
    queryFn: () => api<QuestionSet[]>('/admin/question-sets', { token: getAdminToken() }),
  })
  const questions = useQuery({
    queryKey: ['admin-questions', lessonId, setId],
    queryFn: () => {
      const params = new URLSearchParams()
      if (lessonId) params.set('lessonId', lessonId)
      if (setId) params.set('setId', setId)
      return api<Question[]>(`/admin/questions?${params.toString()}`, { token: getAdminToken() })
    },
  })

  const createSet = useMutation({
    mutationFn: () => api('/admin/question-sets', { token: getAdminToken(), body: { name: setName } }),
    onSuccess: async () => {
      setSetName('')
      await queryClient.invalidateQueries({ queryKey: ['admin-sets'] })
    },
  })

  const createQuestion = useMutation({
    mutationFn: () =>
      api('/admin/questions', {
        token: getAdminToken(),
        body: {
          prompt,
          options,
          correctIndex,
          lessonId: lessonId || undefined,
          setId: setId || undefined,
        },
      }),
    onSuccess: async () => {
      setPrompt('')
      setOptions(['', '', '', ''])
      setError('')
      await queryClient.invalidateQueries({ queryKey: ['admin-questions'] })
      await queryClient.invalidateQueries({ queryKey: ['admin-sets'] })
    },
    onError: (err: unknown) => {
      setError(err instanceof ApiError ? err.message : 'تعذر حفظ السؤال')
    },
  })

  const removeQuestion = useMutation({
    mutationFn: (id: string) => api(`/admin/questions/${id}`, { method: 'DELETE', token: getAdminToken() }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-questions'] })
    },
  })

  function onCreateSet(event: FormEvent) {
    event.preventDefault()
    createSet.mutate()
  }

  function onCreateQuestion(event: FormEvent) {
    event.preventDefault()
    createQuestion.mutate()
  }

  return (
    <section>
      <h2 className="text-xl font-semibold">بنك الأسئلة</h2>
      <form className="mt-4 flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm sm:flex-row" onSubmit={onCreateSet}>
        <input
          className="h-12 flex-1 rounded-xl border border-slate-200 px-3"
          placeholder="اسم مجموعة الأسئلة"
          value={setName}
          onChange={(event) => setSetName(event.target.value)}
        />
        <button type="submit" className="btn rounded-xl bg-teal px-4 text-white">
          إنشاء مجموعة
        </button>
      </form>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <select
          className="h-12 rounded-xl border border-slate-200 px-3"
          value={lessonId}
          onChange={(event) => setLessonId(event.target.value)}
        >
          <option value="">أسئلة درس</option>
          {lessons.data?.map((lesson) => (
            <option key={lesson.id} value={lesson.id}>
              {lesson.title}
            </option>
          ))}
        </select>
        <select
          className="h-12 rounded-xl border border-slate-200 px-3"
          value={setId}
          onChange={(event) => setSetId(event.target.value)}
        >
          <option value="">مجموعة أسئلة</option>
          {sets.data?.map((set) => (
            <option key={set.id} value={set.id}>
              {set.name} ({set.questionCount})
            </option>
          ))}
        </select>
      </div>

      <form className="mt-4 space-y-3 rounded-2xl bg-white p-4 shadow-sm" onSubmit={onCreateQuestion}>
        <textarea
          className="min-h-24 w-full rounded-xl border border-slate-200 px-3 py-2"
          placeholder="نص السؤال"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
        />
        {options.map((option, index) => (
          <input
            key={index}
            className="h-12 w-full rounded-xl border border-slate-200 px-3"
            placeholder={`الاختيار ${index + 1}`}
            value={option}
            onChange={(event) =>
              setOptions((current) => current.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))
            }
          />
        ))}
        <label className="block">
          <span className="mb-2 block">الإجابة الصحيحة</span>
          <select
            className="h-12 w-full rounded-xl border border-slate-200 px-3"
            value={correctIndex}
            onChange={(event) => setCorrectIndex(Number(event.target.value))}
          >
            {options.map((_, index) => (
              <option key={index} value={index}>
                الاختيار {index + 1}
              </option>
            ))}
          </select>
        </label>
        {error ? <p className="text-red-700">{error}</p> : null}
        <button type="submit" className="btn rounded-xl bg-navy px-4 text-white">
          إضافة سؤال
        </button>
      </form>

      <div className="mt-4 space-y-3">
        {questions.data?.map((question) => (
          <article key={question.id} className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="font-medium">{question.prompt}</p>
            <p className="mt-2 text-sm text-slate-600">الصحيحة: {question.options[question.correctIndex]}</p>
            <button
              type="button"
              className="btn mt-3 rounded-xl border px-4"
              onClick={() => removeQuestion.mutate(question.id)}
            >
              حذف
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}
