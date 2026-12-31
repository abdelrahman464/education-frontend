import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api/client'
import { getAdminToken } from '../../auth/storage'
import MathText from '../../components/MathText'

type AnalysisRow = {
  prompt: string
  total: number
  correct: number
  percent: number
  lessonId?: string
  lessonTitle?: string
  lessonOrder?: number
  order?: number
}
type ResultRow = {
  id: string
  studentId: string
  studentCode: string
  groupId: string
  groupName: string
  lessonId: string
  lessonTitle: string
  score: number
  total: number
  attemptCount: number
}
type ResultList = { page: number; limit: number; total: number; items: ResultRow[] }
type GroupOption = { id: string; name: string }
type LessonOption = { id: string; title: string }
type LessonGroup = {
  key: string
  title: string
  order: number
  rows: AnalysisRow[]
}

function percentTone(percent: number) {
  if (percent >= 75) return { bar: '#17756f', text: 'text-teal' }
  if (percent >= 50) return { bar: '#b5811a', text: 'text-amber-700' }
  return { bar: '#b42318', text: 'text-red-700' }
}

function groupAnalysis(rows: AnalysisRow[]): LessonGroup[] {
  const groups = new Map<string, LessonGroup>()
  rows.forEach((row, index) => {
    const key = row.lessonId || row.lessonTitle || 'all'
    const current = groups.get(key) ?? {
      key,
      title: row.lessonTitle || 'كل الأسئلة',
      order: row.lessonOrder ?? 0,
      rows: [],
    }
    current.rows.push({ ...row, order: row.order ?? index + 1 })
    groups.set(key, current)
  })
  return [...groups.values()]
    .sort((left, right) => left.order - right.order)
    .map((group) => ({
      ...group,
      rows: [...group.rows].sort((left, right) => (left.order ?? 0) - (right.order ?? 0)),
    }))
}

export default function ResultsPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [groupId, setGroupId] = useState('')
  const [lessonId, setLessonId] = useState('')
  const groups = useQuery({
    queryKey: ['admin-groups'],
    queryFn: () => api<GroupOption[]>('/admin/groups', { token: getAdminToken() }),
  })
  const lessons = useQuery({
    queryKey: ['admin-lessons'],
    queryFn: () => api<LessonOption[]>('/admin/lessons', { token: getAdminToken() }),
  })
  const results = useQuery({
    queryKey: ['admin-results', page, q, groupId, lessonId],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (q.trim()) params.set('q', q.trim())
      if (groupId) params.set('groupId', groupId)
      if (lessonId) params.set('lessonId', lessonId)
      return api<ResultList>(`/admin/results?${params.toString()}`, { token: getAdminToken() })
    },
  })
  const analysis = useQuery({
    queryKey: ['admin-analysis', groupId, lessonId],
    queryFn: () => {
      const params = new URLSearchParams()
      if (groupId) params.set('groupId', groupId)
      if (lessonId) params.set('lessonId', lessonId)
      const query = params.toString()
      return api<AnalysisRow[]>(`/admin/results/analysis${query ? `?${query}` : ''}`, {
        token: getAdminToken(),
      })
    },
  })
  const reset = useMutation({
    mutationFn: (row: ResultRow) =>
      api('/admin/results/reset', {
        token: getAdminToken(),
        body: { studentId: row.studentId, lessonId: row.lessonId },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-results'] })
      await queryClient.invalidateQueries({ queryKey: ['admin-analysis'] })
    },
  })

  const pages = Math.max(1, Math.ceil((results.data?.total ?? 0) / 20))
  const searching = Boolean(q.trim() || groupId || lessonId)
  const lessonGroups = useMemo(() => groupAnalysis(analysis.data ?? []), [analysis.data])
  const selectedGroup = groups.data?.find((group) => group.id === groupId)?.name
  const selectedLesson = lessons.data?.find((lesson) => lesson.id === lessonId)?.title

  return (
    <section>
      <div className="page-head">
        <div>
          <h2>النتائج</h2>
          <p className="mt-1 text-slate-500">نتائج الاختبارات وتحليل نسبة الإجابة الصحيحة لكل سؤال.</p>
        </div>
      </div>

      <div className="card mt-4 grid gap-3 p-4 sm:grid-cols-3">
        <label className="block text-sm text-slate-500">
          بحث بكود الطالب
          <input
            id="results-search"
            className="mt-2"
            placeholder="مثال: ST-2GA9"
            value={q}
            onChange={(event) => {
              setPage(1)
              setQ(event.target.value)
            }}
          />
        </label>
        <label className="block text-sm text-slate-500">
          المجموعة
          <select
            className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3"
            value={groupId}
            onChange={(event) => {
              setPage(1)
              setGroupId(event.target.value)
            }}
          >
            <option value="">كل المجموعات</option>
            {groups.data?.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-slate-500">
          الدرس
          <select
            className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3"
            value={lessonId}
            onChange={(event) => {
              setPage(1)
              setLessonId(event.target.value)
            }}
          >
            <option value="">كل الدروس</option>
            {lessons.data?.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                {lesson.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      {results.isLoading ? <p className="mt-4">جاري التحميل...</p> : null}
      {results.isError ? <p className="mt-4 text-red-700">تعذر تحميل النتائج.</p> : null}
      {results.data && !results.data.items.length ? (
        <p className="card mt-4 p-4">
          {searching ? 'لا توجد نتائج مطابقة لهذه الفلاتر.' : 'لا توجد محاولات بعد.'}
        </p>
      ) : results.data?.items.length ? (
        <div className="card mt-4 overflow-x-auto">
          <table className="responsive-table w-full text-right">
            <thead>
              <tr className="border-b border-slate-100 text-sm text-slate-500">
                <th className="p-3">الطالب</th>
                <th className="p-3">المجموعة</th>
                <th className="p-3">الدرس</th>
                <th className="p-3">النتيجة</th>
                <th className="p-3">المحاولات</th>
                <th className="p-3">إجراء</th>
              </tr>
            </thead>
            <tbody>
              {results.data.items.map((row) => (
                <tr key={row.id} className="border-b border-slate-50">
                  <td className="whitespace-nowrap p-3 tracking-wider" data-label="الطالب">
                    <Link to={`/admin/students/${row.studentId}`} className="font-semibold text-teal">
                      {row.studentCode}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap p-3" data-label="المجموعة">
                    {row.groupName}
                  </td>
                  <td className="p-3" data-label="الدرس">
                    {row.lessonTitle}
                  </td>
                  <td className="whitespace-nowrap p-3" data-label="النتيجة">
                    {row.score} / {row.total}
                  </td>
                  <td className="whitespace-nowrap p-3" data-label="المحاولات">
                    {row.attemptCount}
                    {row.attemptCount > 1 ? ' · إعادة' : ''}
                  </td>
                  <td className="p-3" data-label="إجراء">
                    <button
                      type="button"
                      className="btn rounded-xl border px-3"
                      onClick={() => reset.mutate(row)}
                    >
                      إعادة المحاولة
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          {results.data ? `${results.data.total} محاولة` : ''}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn rounded-xl border px-4"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            السابق
          </button>
          <span className="inline-flex min-h-11 items-center">
            صفحة {page} من {pages}
          </span>
          <button
            type="button"
            className="btn rounded-xl border px-4"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            التالي
          </button>
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-xl">تحليل الأسئلة</h3>
        <p className="mt-1 text-slate-500">
          نسبة الإجابة الصحيحة لكل سؤال
          {selectedGroup ? ` · ${selectedGroup}` : ' · كل المجموعات'}
          {selectedLesson ? ` · ${selectedLesson}` : ' · كل الدروس'}
        </p>
      </div>

      {analysis.isLoading ? <p className="mt-4">جاري تحميل التحليل...</p> : null}
      {analysis.isError ? <p className="mt-4 text-red-700">تعذر تحميل تحليل الأسئلة.</p> : null}
      {analysis.data && !analysis.data.length ? (
        <p className="card mt-4 p-4">لا يوجد تحليل بعد.</p>
      ) : null}

      {lessonGroups.map((group) => {
        const average = group.rows.length
          ? Math.round(group.rows.reduce((sum, row) => sum + row.percent, 0) / group.rows.length)
          : 0
        return (
          <article key={group.key} className="card mt-4 overflow-hidden">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4">
              <div>
                <h4 className="text-lg">{group.title}</h4>
                <p className="text-sm text-slate-500">{group.rows.length} سؤال</p>
              </div>
              <p className="rounded-full bg-page px-3 py-1 text-sm font-bold text-navy">
                متوسط {average}%
              </p>
            </header>
            <ul>
              {group.rows.map((row) => {
                const tone = percentTone(row.percent)
                return (
                  <li
                    key={`${group.key}-${row.order}-${row.prompt}`}
                    className="grid gap-3 border-b border-slate-50 px-4 py-4 last:border-b-0 sm:grid-cols-[2.75rem_minmax(0,1fr)_5.5rem] sm:items-start"
                  >
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-page font-bold text-navy">
                      {row.order}
                    </span>
                    <div className="min-w-0">
                      <p className="leading-7">
                        <MathText text={row.prompt} />
                      </p>
                      <div className="progress-track mt-3">
                        <span style={{ width: `${row.percent}%`, background: tone.bar }} />
                      </div>
                      <p className="mt-2 text-sm text-slate-500">
                        {row.correct} إجابة صحيحة من {row.total}
                      </p>
                    </div>
                    <p className={`text-left text-xl font-bold sm:pt-1 ${tone.text}`}>{row.percent}%</p>
                  </li>
                )
              })}
            </ul>
          </article>
        )
      })}
    </section>
  )
}
