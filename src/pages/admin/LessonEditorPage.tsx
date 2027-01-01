import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { lazy, Suspense, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../../api/client'
import { uploadAdminFile } from '../../api/files'
import { getAdminToken } from '../../auth/storage'
import { getShape, studyShapeList } from '../../viewer/registry'
import type { LessonSolid } from '../../viewer/types'

const SolidViewer = lazy(() => import('../../viewer/SolidViewer'))

type Group = { id: string; name: string }
type QuestionSet = { id: string; name: string }
type Lesson = {
  id: string
  title: string
  explanation: string
  formulas: string
  examples: string
  youtubeUrl: string
  solids: LessonSolid[]
  groupIds: string[]
  setIds?: string[]
  status: 'draft' | 'published'
}

const emptySolid = (shapeId = 'squarePyramid'): LessonSolid => {
  const shape = getShape(shapeId)
  return {
    shapeId: shape.id,
    caption: shape.title,
    params: { ...shape.defaults },
    glbPath: '',
  }
}

export default function LessonEditorPage() {
  const { lessonId } = useParams()
  const isNew = !lessonId || lessonId === 'new'
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(false)

  const groups = useQuery({
    queryKey: ['admin-groups'],
    queryFn: () => api<Group[]>('/admin/groups', { token: getAdminToken() }),
  })

  const sets = useQuery({
    queryKey: ['admin-sets'],
    queryFn: () => api<QuestionSet[]>('/admin/question-sets', { token: getAdminToken() }),
  })

  const existing = useQuery({
    queryKey: ['admin-lesson', lessonId],
    enabled: !isNew,
    queryFn: () => api<Lesson>(`/admin/lessons/${lessonId}`, { token: getAdminToken() }),
  })

  const [title, setTitle] = useState('')
  const [explanation, setExplanation] = useState('')
  const [formulas, setFormulas] = useState('')
  const [examples, setExamples] = useState('')
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [solids, setSolids] = useState<LessonSolid[]>([emptySolid()])
  const [groupIds, setGroupIds] = useState<string[]>([])
  const [setIds, setSetIds] = useState<string[]>([])
  const [status, setStatus] = useState<'draft' | 'published'>('draft')

  useEffect(() => {
    if (!existing.data) {
      return
    }
    setTitle(existing.data.title)
    setExplanation(existing.data.explanation)
    setFormulas(existing.data.formulas)
    setExamples(existing.data.examples)
    setYoutubeUrl(existing.data.youtubeUrl)
    setSolids(
      existing.data.solids.length
        ? existing.data.solids.map((solid) => ({
            ...solid,
            params: solid.params ?? {},
            glbPath: solid.glbPath ?? '',
          }))
        : [emptySolid()],
    )
    setGroupIds(existing.data.groupIds)
    setSetIds(existing.data.setIds ?? [])
    setStatus(existing.data.status)
  }, [existing.data])

  const payload = useMemo(
    () => ({
      title,
      explanation,
      formulas,
      examples,
      youtubeUrl,
      solids: solids.map((solid) => ({
        shapeId: solid.shapeId,
        caption: solid.caption,
        params: solid.params ?? {},
        glbPath: solid.glbPath ?? '',
      })),
      groupIds,
      status,
    }),
    [title, explanation, formulas, examples, youtubeUrl, solids, groupIds, status],
  )

  const save = useMutation({
    mutationFn: async () => {
      const saved = await api<Lesson>(isNew ? '/admin/lessons' : `/admin/lessons/${lessonId}`, {
        method: isNew ? 'POST' : 'PATCH',
        token: getAdminToken(),
        body: payload,
      })
      await api(`/admin/lessons/${saved.id}/sets`, {
        method: 'PATCH',
        token: getAdminToken(),
        body: { setIds },
      })
      return saved
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-lessons'] })
      navigate('/admin/lessons')
    },
    onError: (err: unknown) => {
      setError(err instanceof ApiError ? err.message : 'تعذر حفظ الدرس')
    },
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    save.mutate()
  }

  function moveSolid(index: number, direction: -1 | 1) {
    const next = index + direction
    if (next < 0 || next >= solids.length) {
      return
    }
    const copy = [...solids]
    const current = copy[index]
    copy[index] = copy[next]
    copy[next] = current
    setSolids(copy)
  }

  if (!isNew && existing.isLoading) {
    return <p>جاري التحميل...</p>
  }
  if (!isNew && existing.isError) {
    return <p className="text-red-700">تعذر تحميل الدرس.</p>
  }

  return (
    <section>
      <Link to="/admin/lessons" className="btn inline-flex items-center rounded-xl border px-4">
        رجوع للدروس
      </Link>
      <div className="page-head mt-4">
        <h2>{isNew ? 'درس جديد' : 'تعديل الدرس'}</h2>
      </div>
      <form className="mt-4 space-y-4" onSubmit={onSubmit}>
        <label className="block rounded-2xl bg-white p-4 shadow-sm">
          <span className="mb-2 block font-medium">العنوان</span>
          <input
            className="h-12 w-full rounded-xl border border-slate-200 px-3"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
        </label>
        <label className="block rounded-2xl bg-white p-4 shadow-sm">
          <span className="mb-2 block font-medium">الشرح</span>
          <textarea
            className="min-h-28 w-full rounded-xl border border-slate-200 px-3 py-2"
            value={explanation}
            onChange={(event) => setExplanation(event.target.value)}
            required
          />
        </label>
        <label className="block rounded-2xl bg-white p-4 shadow-sm">
          <span className="mb-2 block font-medium">القوانين</span>
          <textarea
            className="min-h-28 w-full rounded-xl border border-slate-200 px-3 py-2"
            value={formulas}
            onChange={(event) => setFormulas(event.target.value)}
            required
          />
        </label>
        <label className="block rounded-2xl bg-white p-4 shadow-sm">
          <span className="mb-2 block font-medium">أمثلة</span>
          <textarea
            className="min-h-24 w-full rounded-xl border border-slate-200 px-3 py-2"
            value={examples}
            onChange={(event) => setExamples(event.target.value)}
          />
        </label>
        <label className="block rounded-2xl bg-white p-4 shadow-sm">
          <span className="mb-2 block font-medium">رابط يوتيوب</span>
          <input
            className="h-12 w-full rounded-xl border border-slate-200 px-3"
            value={youtubeUrl}
            onChange={(event) => setYoutubeUrl(event.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
          />
        </label>

        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-medium">المجسمات</h3>
            <button
              type="button"
              className="btn rounded-xl border px-4"
              onClick={() => setSolids((current) => [...current, emptySolid()])}
            >
              إضافة مجسم
            </button>
          </div>
          <div className="mt-3 space-y-3">
            {solids.map((solid, index) => (
              <div key={`${solid.caption}-${index}`} className="rounded-xl border border-slate-100 p-3">
                <label className="block">
                  <span className="mb-1 block text-sm">المجسم</span>
                  <select
                    className="h-12 w-full rounded-xl border border-slate-200 px-3"
                    value={solid.shapeId}
                    onChange={(event) =>
                      setSolids((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index ? emptySolid(event.target.value) : item,
                        ),
                      )
                    }
                  >
                    {studyShapeList.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="mt-2 block">
                  <span className="mb-1 block text-sm">التعليق</span>
                  <input
                    className="h-12 w-full rounded-xl border border-slate-200 px-3"
                    value={solid.caption}
                    onChange={(event) =>
                      setSolids((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, caption: event.target.value } : item,
                        ),
                      )
                    }
                  />
                </label>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {getShape(solid.shapeId).params.map((param) => (
                    <label key={param.key} className="block">
                      <span className="mb-1 block text-sm">{param.label}</span>
                      <input
                        className="h-12 w-full rounded-xl border border-slate-200 px-3"
                        type="number"
                        min={param.min}
                        max={param.max}
                        step={param.step}
                        value={solid.params?.[param.key] ?? param.min}
                        onChange={(event) =>
                          setSolids((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, params: { ...(item.params ?? {}), [param.key]: Number(event.target.value) } }
                                : item,
                            ),
                          )
                        }
                      />
                    </label>
                  ))}
                </div>
                <label className="mt-2 block">
                  <span className="mb-1 block text-sm">ملف مجسم اختياري (.glb)</span>
                  <input
                    type="file"
                    accept=".glb,model/gltf-binary"
                    className="h-12 w-full"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (!file) {
                        return
                      }
                      void uploadAdminFile(file, file.name, getAdminToken()).then((uploaded) =>
                        setSolids((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, glbPath: uploaded.path } : item,
                          ),
                        ),
                      )
                    }}
                  />
                  {solid.glbPath ? <p className="mt-1 text-sm text-teal">تم رفع ملف المجسم</p> : null}
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className="btn rounded-xl border px-4" onClick={() => moveSolid(index, -1)}>
                    أعلى
                  </button>
                  <button type="button" className="btn rounded-xl border px-4" onClick={() => moveSolid(index, 1)}>
                    أسفل
                  </button>
                  <button
                    type="button"
                    className="btn rounded-xl border px-4"
                    onClick={() => setSolids((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  >
                    حذف المجسم
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn mt-3 rounded-xl border px-4"
            onClick={() => setPreview((value) => !value)}
          >
            {preview ? 'إخفاء المعاينة' : 'معاينة المجسمات'}
          </button>
          {preview && solids.length ? (
            <div className="mt-3">
              <Suspense fallback={<p>جاري تحميل العارض...</p>}>
                <SolidViewer solids={solids} />
              </Suspense>
            </div>
          ) : null}
        </div>

        <fieldset className="rounded-2xl bg-white p-4 shadow-sm">
          <legend className="font-medium">تعيين المجموعات</legend>
          <div className="mt-3 space-y-2">
            {groups.data?.map((group) => (
              <label key={group.id} className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={groupIds.includes(group.id)}
                  onChange={(event) =>
                    setGroupIds((current) =>
                      event.target.checked
                        ? [...current, group.id]
                        : current.filter((id) => id !== group.id),
                    )
                  }
                />
                {group.name}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="rounded-2xl bg-white p-4 shadow-sm">
          <legend className="font-medium">مجموعات الأسئلة المرتبطة</legend>
          <div className="mt-3 space-y-2">
            {sets.data?.map((set) => (
              <label key={set.id} className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={setIds.includes(set.id)}
                  onChange={(event) =>
                    setSetIds((current) =>
                      event.target.checked ? [...current, set.id] : current.filter((id) => id !== set.id),
                    )
                  }
                />
                {set.name}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block rounded-2xl bg-white p-4 shadow-sm">
          <span className="mb-2 block font-medium">الحالة</span>
          <select
            className="h-12 w-full rounded-xl border border-slate-200 px-3"
            value={status}
            onChange={(event) => setStatus(event.target.value as 'draft' | 'published')}
          >
            <option value="draft">مسودة</option>
            <option value="published">منشور</option>
          </select>
        </label>

        {error ? <p className="text-red-700">{error}</p> : null}
        <button type="submit" className="btn btn-teal w-full" disabled={save.isPending}>
          {save.isPending ? 'جاري الحفظ...' : 'حفظ الدرس'}
        </button>
      </form>
    </section>
  )
}
