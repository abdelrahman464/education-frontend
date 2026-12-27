import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { getAdminToken } from '../../auth/storage'

type ResultRow = {
  id: string
  studentId: string
  studentCode: string
  lessonId: string
  lessonTitle: string
  score: number
  total: number
}

export default function ResultsPage() {
  const queryClient = useQueryClient()
  const results = useQuery({
    queryKey: ['admin-results'],
    queryFn: () => api<ResultRow[]>('/admin/results', { token: getAdminToken() }),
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

  if (results.isLoading) {
    return <p>جاري التحميل...</p>
  }
  if (results.isError) {
    return <p className="text-red-700">تعذر تحميل النتائج.</p>
  }

  return (
    <section>
      <h2 className="text-xl font-semibold">النتائج</h2>
      {!results.data?.length ? (
        <p className="mt-4 rounded-2xl bg-white p-4">لا توجد محاولات بعد.</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-right">
            <thead>
              <tr className="border-b border-slate-100 text-sm text-slate-500">
                <th className="p-3">الطالب</th>
                <th className="p-3">الدرس</th>
                <th className="p-3">النتيجة</th>
                <th className="p-3">إجراء</th>
              </tr>
            </thead>
            <tbody>
              {results.data.map((row) => (
                <tr key={row.id} className="border-b border-slate-50">
                  <td className="p-3 tracking-wider">{row.studentCode}</td>
                  <td className="p-3">{row.lessonTitle}</td>
                  <td className="p-3">
                    {row.score} / {row.total}
                  </td>
                  <td className="p-3">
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
      )}
    </section>
  )
}
