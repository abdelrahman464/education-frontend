import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { compressImage, uploadAdminFile } from '../../api/files'
import { api, ApiError } from '../../api/client'
import { getAdminToken } from '../../auth/storage'
import AuthImage from '../../components/AuthImage'
import MathText from '../../components/MathText'
import { getShape, studyShapeList } from '../../viewer/registry'
import type { QuizAttachment, ShapeParams } from '../../viewer/types'

const SolidViewer = lazy(() => import('../../viewer/SolidViewer'))

type Lesson = { id: string; title: string; solids?: Array<{ shapeId: string; caption: string; params: ShapeParams }> }
type QuestionSet = { id: string; name: string; questionCount: number }
type Question = {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  lessonId: string | null
  setId: string | null
  hasAttempts?: boolean
  promptAttachment?: QuizAttachment
  optionAttachments?: QuizAttachment[]
}

const emptyAttachment = (): QuizAttachment => ({ kind: 'none', display: 'static', visibleLabels: [] })

function mediaLabel(attachment?: QuizAttachment) {
  if (!attachment || attachment.kind === 'none') {
    return 'نص فقط'
  }
  if (attachment.kind === 'image') {
    return 'صورة'
  }
  return attachment.display === 'rotatable' ? 'شكل تفاعلي' : 'مجسم'
}

function mediaPreviewPath(attachment?: QuizAttachment) {
  if (!attachment || attachment.kind === 'none') {
    return ''
  }
  if (attachment.kind === 'image') {
    return attachment.imagePath ?? ''
  }
  return attachment.snapshotPath ?? ''
}
const LABEL_NAMES: Record<string, string> = {
  height: 'الارتفاع',
  base: 'القاعدة',
  slant: 'الراسم',
  radius: 'نصف القطر',
  face: 'الوجه',
}

export default function QuestionsPage() {
  const queryClient = useQueryClient()
  const captureRef = useRef<(() => string | null) | null>(null)
  const formRef = useRef<HTMLFormElement | null>(null)
  const [view, setView] = useState<'lessons' | 'sets'>('lessons')
  const [setName, setSetName] = useState('')
  const [lessonId, setLessonId] = useState('')
  const [setId, setSetId] = useState('')
  const [copyFromLessonId, setCopyFromLessonId] = useState('')
  const [prompt, setPrompt] = useState('')
  const [options, setOptions] = useState(['', '', '', ''])
  const [correctIndex, setCorrectIndex] = useState(0)
  const [promptAttachment, setPromptAttachment] = useState<QuizAttachment>(emptyAttachment())
  const [optionAttachments, setOptionAttachments] = useState<QuizAttachment[]>([
    emptyAttachment(),
    emptyAttachment(),
    emptyAttachment(),
    emptyAttachment(),
  ])
  const [shapeId, setShapeId] = useState('squarePyramid')
  const [params, setParams] = useState<ShapeParams>({ ...getShape('squarePyramid').defaults })
  const [display, setDisplay] = useState<'static' | 'rotatable'>('static')
  const [visibleLabels, setVisibleLabels] = useState<string[]>(['height', 'base'])
  const [editingId, setEditingId] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [error, setError] = useState('')
  const [affected, setAffected] = useState('')

  const lessons = useQuery({
    queryKey: ['admin-lessons'],
    queryFn: () => api<Lesson[]>('/admin/lessons', { token: getAdminToken() }),
  })
  const sets = useQuery({
    queryKey: ['admin-sets'],
    queryFn: () => api<QuestionSet[]>('/admin/question-sets', { token: getAdminToken() }),
  })

  const activeLessonId = view === 'lessons' ? lessonId || lessons.data?.[0]?.id || '' : ''
  const activeSetId = view === 'sets' ? setId : ''
  const selectedLesson = lessons.data?.find((lesson) => lesson.id === activeLessonId)
  const selectedSet = sets.data?.find((set) => set.id === activeSetId)
  const canLoadQuestions = view === 'lessons' ? Boolean(activeLessonId) : Boolean(activeSetId)

  const questions = useQuery({
    queryKey: ['admin-questions', view, activeLessonId, activeSetId],
    enabled: canLoadQuestions,
    queryFn: () => {
      const search = new URLSearchParams()
      if (activeLessonId) search.set('lessonId', activeLessonId)
      if (activeSetId) search.set('setId', activeSetId)
      return api<Question[]>(`/admin/questions?${search.toString()}`, { token: getAdminToken() })
    },
  })

  const createSet = useMutation({
    mutationFn: () => api('/admin/question-sets', { token: getAdminToken(), body: { name: setName } }),
    onSuccess: async () => {
      setSetName('')
      await queryClient.invalidateQueries({ queryKey: ['admin-sets'] })
    },
  })

  const saveQuestion = useMutation({
    mutationFn: () =>
      api(editingId ? `/admin/questions/${editingId}` : '/admin/questions', {
        method: editingId ? 'PATCH' : 'POST',
        token: getAdminToken(),
        body: {
          prompt,
          options,
          correctIndex,
          lessonId: activeLessonId || undefined,
          setId: activeSetId || undefined,
          promptAttachment:
            promptAttachment.kind === 'solid'
              ? { ...promptAttachment, shapeId, params, display, visibleLabels }
              : promptAttachment,
          optionAttachments,
        },
      }),
    onSuccess: async () => {
      resetForm()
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

  function resetForm() {
    setPrompt('')
    setOptions(['', '', '', ''])
    setCorrectIndex(0)
    setPromptAttachment(emptyAttachment())
    setOptionAttachments([emptyAttachment(), emptyAttachment(), emptyAttachment(), emptyAttachment()])
    setEditingId('')
    setFormOpen(false)
    setAffected('')
  }

  async function uploadImage(file: File) {
    const compressed = await compressImage(file)
    const uploaded = await uploadAdminFile(compressed, 'question.jpg', getAdminToken())
    return uploaded.path
  }

  async function saveSnapshot() {
    const dataUrl = captureRef.current?.()
    if (!dataUrl) {
      setError('تعذر التقاط لقطة المجسم')
      return
    }
    const blob = await (await fetch(dataUrl)).blob()
    const uploaded = await uploadAdminFile(blob, 'snapshot.png', getAdminToken())
    setPromptAttachment({
      kind: 'solid',
      shapeId,
      params,
      display,
      visibleLabels,
      snapshotPath: uploaded.path,
    })
  }

  function onCreateSet(event: FormEvent) {
    event.preventDefault()
    createSet.mutate()
  }

  function onSaveQuestion(event: FormEvent) {
    event.preventDefault()
    if (!activeLessonId && !activeSetId) {
      setError('اختر درسًا أو مجموعة أسئلة أولًا')
      return
    }
    if (editingId) {
      const current = questions.data?.find((item) => item.id === editingId)
      if (current?.hasAttempts && !window.confirm('لهذا السؤال محاولات سابقة. النتائج القديمة لن تتغير. هل تريد المتابعة؟')) {
        return
      }
    }
    if (activeSetId) {
      void api<Array<{ title: string }>>(`/admin/question-sets/${activeSetId}/lessons`, { token: getAdminToken() }).then(
        (rows) => {
          if (rows.length) {
            setAffected(`هذا التعديل سيظهر في: ${rows.map((row) => row.title).join('، ')}`)
          }
        },
      )
    }
    saveQuestion.mutate()
  }

  async function moveQuestion(index: number, direction: -1 | 1) {
    const list = questions.data ?? []
    const next = index + direction
    if (next < 0 || next >= list.length) {
      return
    }
    const ids = list.map((item) => item.id)
    const current = ids[index]
    ids[index] = ids[next]
    ids[next] = current
    await api('/admin/questions/reorder', { method: 'PATCH', token: getAdminToken(), body: { ids } })
    await queryClient.invalidateQueries({ queryKey: ['admin-questions'] })
  }

  function startEdit(question: Question) {
    if (question.hasAttempts && !window.confirm('لهذا السؤال محاولات سابقة. النتائج القديمة لن تتغير.')) {
      return
    }
    setEditingId(question.id)
    setPrompt(question.prompt)
    setOptions(question.options)
    setCorrectIndex(question.correctIndex)
    setPromptAttachment(question.promptAttachment ?? emptyAttachment())
    setOptionAttachments(
      question.optionAttachments?.length ? question.optionAttachments : question.options.map(() => emptyAttachment()),
    )
    setFormOpen(true)
    setError('')
  }

  const listTitle =
    view === 'lessons'
      ? selectedLesson?.title ?? 'اختر درسًا'
      : selectedSet?.name ?? 'اختر مجموعة أسئلة'

  useEffect(() => {
    if (!formOpen) {
      return
    }
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [formOpen, editingId])

  return (
    <section>
      <div className="page-head">
        <div>
          <h2>بنك الأسئلة</h2>
          <p className="mt-1 text-sm text-slate-600">
            {view === 'lessons'
              ? 'اختر الدرس أولًا، ثم راجع أسئلته أو أضف سؤالًا جديدًا.'
              : 'المجموعة تحفظ أسئلة يمكن إعادة استخدامها في أكثر من درس.'}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className={`btn px-4 ${view === 'lessons' ? 'btn-teal' : 'btn-ghost'}`}
          onClick={() => {
            setView('lessons')
            resetForm()
          }}
        >
          أسئلة الدروس
        </button>
        <button
          type="button"
          className={`btn px-4 ${view === 'sets' ? 'btn-teal' : 'btn-ghost'}`}
          onClick={() => {
            setView('sets')
            resetForm()
          }}
        >
          مجموعات الأسئلة
        </button>
      </div>

      {view === 'lessons' ? (
        <div className="card mt-4 p-4">
          <p className="font-bold">1. اختر الدرس</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {lessons.data?.map((lesson, index) => (
              <button
                key={lesson.id}
                type="button"
                className={`btn w-full justify-start px-4 text-right ${
                  activeLessonId === lesson.id ? 'btn-navy' : 'btn-ghost'
                }`}
                onClick={() => {
                  setLessonId(lesson.id)
                  resetForm()
                }}
              >
                {index + 1}. {lesson.title}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="card mt-4 space-y-3 p-4">
          <p className="font-bold">1. اختر مجموعة الأسئلة</p>
          <form className="flex flex-col gap-3 sm:flex-row" onSubmit={onCreateSet}>
            <input
              placeholder="اسم مجموعة جديدة"
              value={setName}
              onChange={(event) => setSetName(event.target.value)}
            />
            <button type="submit" className="btn btn-teal shrink-0 whitespace-nowrap px-4">
              إنشاء مجموعة
            </button>
          </form>
          <div className="grid gap-2">
            {sets.data?.length ? (
              sets.data.map((set) => (
                <button
                  key={set.id}
                  type="button"
                  className={`btn w-full justify-start px-4 text-right ${
                    activeSetId === set.id ? 'btn-navy' : 'btn-ghost'
                  }`}
                  onClick={() => {
                    setSetId(set.id)
                    resetForm()
                  }}
                >
                  {set.name} · {set.questionCount} سؤال
                </button>
              ))
            ) : (
              <p className="text-sm text-slate-600">لا توجد مجموعات بعد. أنشئ مجموعة إذا أردت إعادة استخدام الأسئلة.</p>
            )}
          </div>
          {activeSetId ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-ghost px-4"
                onClick={() =>
                  void api(`/admin/question-sets/${activeSetId}/copy`, { token: getAdminToken() }).then(() =>
                    queryClient.invalidateQueries({ queryKey: ['admin-sets'] }),
                  )
                }
              >
                نسخ المجموعة
              </button>
              <button
                type="button"
                className="btn btn-ghost px-4"
                onClick={() =>
                  void api(`/admin/question-sets/${activeSetId}`, { method: 'DELETE', token: getAdminToken() }).then(
                    () => {
                      setSetId('')
                      return queryClient.invalidateQueries({ queryKey: ['admin-sets'] })
                    },
                  )
                }
              >
                حذف المجموعة
              </button>
            </div>
          ) : null}
        </div>
      )}

      <div className="card mt-4 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-bold">2. أسئلة {view === 'lessons' ? 'الدرس' : 'المجموعة'}</p>
            <p className="mt-1 text-sm text-slate-600">{listTitle}</p>
            <p className="text-sm text-slate-600">
              {canLoadQuestions ? `${questions.data?.length ?? 0} سؤال` : 'اختر مجموعة أولًا لعرض أسئلتها.'}
            </p>
            {canLoadQuestions ? (
              <p className="mt-1 text-sm text-slate-600">الإجابة الصحيحة مميزة باللون الأخضر.</p>
            ) : null}
          </div>
          <button
            type="button"
            className="btn btn-teal px-4 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!canLoadQuestions}
            onClick={() => {
              resetForm()
              setFormOpen(true)
            }}
          >
            إضافة سؤال
          </button>
        </div>

        {formOpen ? (
          <form ref={formRef} className="mt-4 space-y-4 rounded-2xl border border-teal/20 bg-page p-4" onSubmit={onSaveQuestion}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">{editingId ? 'تعديل السؤال' : 'إضافة سؤال جديد'}</p>
              <button type="button" className="btn btn-ghost px-4" onClick={resetForm}>
                إلغاء
              </button>
            </div>
            <p className="text-sm text-slate-600">سيُحفظ السؤال في: {listTitle}</p>
            <label className="block">
              <span className="mb-2 block">نص السؤال</span>
              <textarea
                className="min-h-24 w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                placeholder="اكتب السؤال، ويمكن وضع الصيغ بين علامتي $"
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
              />
            </label>
            {options.map((option, index) => (
              <div key={index} className="rounded-xl border border-slate-100 bg-white p-3">
                <label className="block">
                  <span className="mb-2 block">الاختيار {index + 1}</span>
                  <input
                    value={option}
                    onChange={(event) =>
                      setOptions((current) =>
                        current.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)),
                      )
                    }
                  />
                </label>
                <label className="mt-3 flex min-h-11 items-center gap-2">
                  <input
                    type="radio"
                    name="correct-option"
                    checked={correctIndex === index}
                    onChange={() => setCorrectIndex(index)}
                  />
                  هذه هي الإجابة الصحيحة
                </label>
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm text-slate-600">مرفق اختياري لهذا الاختيار</summary>
                  <input
                    type="file"
                    accept="image/*"
                    className="mt-2"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (!file) {
                        return
                      }
                      void uploadImage(file).then((path) =>
                        setOptionAttachments((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { kind: 'image', imagePath: path } : item,
                          ),
                        ),
                      )
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost mt-2 px-4"
                    onClick={() =>
                      setOptionAttachments((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? {
                                kind: 'solid',
                                shapeId,
                                params,
                                display,
                                visibleLabels,
                                snapshotPath: promptAttachment.snapshotPath,
                              }
                            : item,
                        ),
                      )
                    }
                  >
                    إرفاق مجسم السؤال بهذا الاختيار
                  </button>
                </details>
              </div>
            ))}
            <label className="block">
              <span className="mb-2 block">مرفق السؤال</span>
              <select
                value={promptAttachment.kind}
                onChange={(event) =>
                  setPromptAttachment({
                    ...emptyAttachment(),
                    kind: event.target.value as QuizAttachment['kind'],
                  })
                }
              >
                <option value="none">بدون مرفق</option>
                <option value="image">صورة</option>
                <option value="solid">مجسم</option>
              </select>
            </label>
            {promptAttachment.kind === 'image' ? (
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (!file) {
                    return
                  }
                  void uploadImage(file).then((path) => setPromptAttachment({ kind: 'image', imagePath: path }))
                }}
              />
            ) : null}
            {promptAttachment.kind === 'solid' ? (
              <div className="space-y-3 rounded-xl border border-slate-100 bg-white p-3">
                <select
                  value={shapeId}
                  onChange={(event) => {
                    const next = event.target.value
                    setShapeId(next)
                    setParams({ ...getShape(next).defaults })
                  }}
                >
                  {studyShapeList.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
                {selectedLesson?.solids?.map((solid, index) => (
                  <button
                    key={`${solid.caption}-${index}`}
                    type="button"
                    className="btn btn-ghost px-4"
                    onClick={() => {
                      setShapeId(solid.shapeId)
                      setParams({ ...(solid.params ?? {}) })
                    }}
                  >
                    استخدام {solid.caption}
                  </button>
                ))}
                {getShape(shapeId).params.map((param) => (
                  <label key={param.key} className="block">
                    <span className="mb-1 block text-sm">{param.label}</span>
                    <input
                      type="number"
                      value={params[param.key] ?? param.min}
                      onChange={(event) => setParams((current) => ({ ...current, [param.key]: Number(event.target.value) }))}
                    />
                  </label>
                ))}
                <select
                  value={display}
                  onChange={(event) => setDisplay(event.target.value as 'static' | 'rotatable')}
                >
                  <option value="static">ثابت بلقطة</option>
                  <option value="rotatable">قابل للتدوير</option>
                </select>
                <div className="flex flex-wrap gap-2">
                  {['height', 'base', 'slant', 'radius', 'face'].map((label) => (
                    <label key={label} className="flex min-h-11 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={visibleLabels.includes(label)}
                        onChange={(event) =>
                          setVisibleLabels((current) =>
                            event.target.checked ? [...current, label] : current.filter((item) => item !== label),
                          )
                        }
                      />
                      {LABEL_NAMES[label]}
                    </label>
                  ))}
                </div>
                <Suspense fallback={<p>جاري تحميل العارض...</p>}>
                  <SolidViewer
                    compact
                    quizMode
                    visibleLabels={visibleLabels}
                    captureRef={captureRef}
                    solids={[{ shapeId, caption: 'معاينة', params }]}
                  />
                </Suspense>
                {display === 'static' ? (
                  <button type="button" className="btn btn-ghost px-4" onClick={() => void saveSnapshot()}>
                    حفظ لقطة العرض
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-ghost px-4"
                    onClick={() =>
                      setPromptAttachment({
                        kind: 'solid',
                        shapeId,
                        params,
                        display: 'rotatable',
                        visibleLabels,
                      })
                    }
                  >
                    اعتماد المجسم القابل للتدوير
                  </button>
                )}
                {promptAttachment.snapshotPath ? <p className="text-sm text-teal">تم حفظ اللقطة</p> : null}
              </div>
            ) : null}
            {affected ? <p className="text-sm text-slate-600">{affected}</p> : null}
            {error ? <p className="text-red-700">{error}</p> : null}
            <button type="submit" className="btn btn-navy w-full">
              {editingId ? 'حفظ التعديل' : 'حفظ السؤال'}
            </button>
          </form>
        ) : null}

        {questions.isLoading ? <p className="mt-4">جاري التحميل...</p> : null}
        {questions.isError ? <p className="mt-4 text-red-700">تعذر تحميل الأسئلة.</p> : null}
        {canLoadQuestions && questions.data && !questions.data.length ? (
          <p className="mt-4 rounded-xl bg-page p-4">لا توجد أسئلة هنا بعد. اضغط إضافة سؤال.</p>
        ) : null}

        <div className="mt-4 space-y-3">
          {questions.data?.map((question, index) => (
            <article key={question.id} className="rounded-2xl border border-slate-100 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-slate-600">السؤال {index + 1}</p>
                <p className="rounded-full bg-page px-3 py-1 text-sm text-navy">{mediaLabel(question.promptAttachment)}</p>
              </div>
              <p className="mt-1 font-bold">
                <MathText text={question.prompt} />
              </p>
              {mediaPreviewPath(question.promptAttachment) ? (
                <AuthImage
                  path={mediaPreviewPath(question.promptAttachment)}
                  token={getAdminToken()}
                  alt={mediaLabel(question.promptAttachment)}
                />
              ) : null}
              <ol className="mt-3 space-y-1">
                {question.options.map((option, optionIndex) => (
                  <li
                    key={`${question.id}-${optionIndex}`}
                    className={`rounded-xl px-3 py-2 ${
                      optionIndex === question.correctIndex ? 'bg-teal/10 font-bold text-teal' : 'bg-page'
                    }`}
                  >
                    {optionIndex + 1}. <MathText text={option} />
                    {optionIndex === question.correctIndex ? ' · الإجابة الصحيحة' : ''}
                  </li>
                ))}
              </ol>
              {question.hasAttempts ? <p className="mt-2 text-sm text-amber-700">لهذا السؤال محاولات محفوظة.</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn btn-ghost px-4" onClick={() => void moveQuestion(index, -1)}>
                  أعلى
                </button>
                <button type="button" className="btn btn-ghost px-4" onClick={() => void moveQuestion(index, 1)}>
                  أسفل
                </button>
                <button type="button" className="btn btn-ghost px-4" onClick={() => startEdit(question)}>
                  تعديل
                </button>
                <button type="button" className="btn btn-ghost px-4" onClick={() => removeQuestion.mutate(question.id)}>
                  حذف
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {error && !formOpen ? <p className="mt-3 text-red-700">{error}</p> : null}

      <div className="card mt-4 p-4">
        <button type="button" className="btn btn-ghost px-4" onClick={() => setToolsOpen((open) => !open)}>
          {toolsOpen ? 'إخفاء الأدوات الإضافية' : 'أدوات إضافية: نسخ الأسئلة'}
        </button>
        {toolsOpen ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-slate-600">انسخ أسئلة درس إلى الدرس أو المجموعة المحددة حاليًا.</p>
            <select value={copyFromLessonId} onChange={(event) => setCopyFromLessonId(event.target.value)}>
              <option value="">اختر الدرس المصدر</option>
              {lessons.data?.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  {lesson.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-ghost px-4"
              onClick={() => {
                if (!copyFromLessonId || (!activeLessonId && !activeSetId)) {
                  setError('اختر درسًا مصدرًا وهدفًا للنسخ')
                  return
                }
                void api(`/admin/lessons/${copyFromLessonId}/copy-questions`, {
                  token: getAdminToken(),
                  body: { lessonId: activeLessonId || undefined, setId: activeSetId || undefined },
                }).then(() => queryClient.invalidateQueries({ queryKey: ['admin-questions'] }))
              }}
            >
              نسخ الأسئلة
            </button>
            <button
              type="button"
              className="btn btn-ghost px-4"
              onClick={() => {
                const ids = questions.data?.map((item) => item.id) ?? []
                if (!ids.length || !setName.trim()) {
                  setError('اكتب اسم مجموعة من تبويب مجموعات الأسئلة، ثم احفظ الأسئلة الظاهرة')
                  setView('sets')
                  return
                }
                void api('/admin/question-sets/from-questions', {
                  token: getAdminToken(),
                  body: { name: setName, questionIds: ids },
                }).then(() => queryClient.invalidateQueries({ queryKey: ['admin-sets'] }))
              }}
            >
              حفظ الأسئلة الظاهرة كمجموعة
            </button>
          </div>
        ) : null}
      </div>
    </section>
  )
}
