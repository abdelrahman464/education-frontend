import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api/client'
import { getAdminToken } from '../../auth/storage'

type AnalysisRow = { prompt: string; total: number; correct: number; percent: number }
type ResultRow = {
  id: string
  studentId: string
  studentCode: string
  lessonId: string
  lessonTitle: string
  score: number
  total: number
}
type ResultList = { page: number; limit: number; total: number; items: ResultRow[] }

export default function ResultsPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const results = useQuery({
    queryKey: ['admin-results', page, q],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (q.trim()) params.set('q', q.trim())
      return api<ResultList>(`/admin/results?${params.toString()}`, { token: getAdminToken() })
    },
  })
  const analysis = useQuery({
    queryKey: ['admin-analysis'],
    queryFn: () => api<AnalysisRow[]>('/admin/results/analysis', { token: getAdminToken() }),
  })
  const reset = useMutation({
    mutationFn: (row: ResultRow) =>
      api('/admin/results/reset', {
        token: getAdminToken(),
        body: { studentId: row.studentId, lessonId: row.lessonId },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-results'] })
    },
  })

  const pages = Math.max(1, Math.ceil((results.data?.total ?? 0) / 20))
  const searching = Boolean(q.trim())

  return (
    <section>
      <div className="page-head">
        <h2>النتائج</h2>
      </div>
      <div className="mt-4">
        <input
          placeholder="بحث بالكود"
          value={q}
          onChange={(event) => {
            setPage(1)
            setQ(event.target.value)
          }}
        />
      </div>
      {results.isLoading ? <p className="mt-4">جاري التحميل...</p> : null}
      {results.isError ? <p className="mt-4 text-red-700">تعذر تحميل النتائج.</p> : null}
      {results.data && !results.data.items.length ? (
        <p className="card mt-4 p-4">
          {searching ? 'لا توجد نتائج مطابقة لهذا الكود.' : 'لا توجد محاولات بعد.'}
        </p>
      ) : results.data?.items.length ? (
        <div className="card mt-4 overflow-x-auto">
          <table className="responsive-table w-full text-right">
            <thead>
              <tr className="border-b border-slate-100 text-sm text-slate-500">
                <th className="p-3">الطالب</th>
                <th className="p-3">الدرس</th>
                <th className="p-3">النتيجة</th>
                <th className="p-3">إجراء</th>
              </tr>
            </thead>
            <tbody>
              {results.data.items.map((row) => (
                <tr key={row.id} className="border-b border-slate-50">
                  <td className="p-3 tracking-wider" data-label="الطالب">
                    <Link to={`/admin/students/${row.studentId}`} className="font-semibold text-teal">
                      {row.studentCode}
                    </Link>
                  </td>
                  <td className="p-3" data-label="الدرس">{row.lessonTitle}</td>
                  <td className="p-3" data-label="النتيجة">
                    {row.score} / {row.total}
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
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn rounded-xl border px-4" disabled={page <= 1} onClick={() => setPage(page - 1)}>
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
      <h3 className="mt-6 font-medium">تحليل الأسئلة · نسبة الإجابة الصحيحة</h3>
      <div className="card mt-3 p-4 leading-8">
        {analysis.data?.length
          ? analysis.data.map((row, index) => (
              <span key={row.prompt}>
                السؤال {index + 1}: {row.percent}%
                {index < analysis.data.length - 1 ? ' · ' : ''}
              </span>
            ))
          : 'لا يوجد تحليل بعد.'}
      </div>
    </section>
  )
}
