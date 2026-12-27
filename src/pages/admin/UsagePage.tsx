import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import { getAdminToken } from '../../auth/storage'

type UsageRow = {
  id: string
  studentCode: string
  lessonTitle: string
  openedAt: string
  durationSec: number
  completed: boolean
  error: string
}

export default function UsagePage() {
  const usage = useQuery({
    queryKey: ['admin-usage'],
    queryFn: () => api<UsageRow[]>('/admin/usage', { token: getAdminToken() }),
  })

  async function download(path: string, filename: string) {
    const apiUrl = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:3000' : '')
    const response = await fetch(`${apiUrl}${path}`, {
      headers: { Authorization: `Bearer ${getAdminToken() ?? ''}` },
    })
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  if (usage.isLoading) {
    return <p>جاري التحميل...</p>
  }
  if (usage.isError) {
    return <p className="text-red-700">تعذر تحميل سجل الاستخدام.</p>
  }

  return (
    <section>
      <h2 className="text-xl font-semibold">سجل الاستخدام والتصدير</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn rounded-xl border px-4" onClick={() => void download('/admin/export/results.csv', 'results.csv')}>
          نتائج CSV
        </button>
        <button type="button" className="btn rounded-xl border px-4" onClick={() => void download('/admin/export/results.xlsx', 'results.xlsx')}>
          نتائج Excel
        </button>
        <button type="button" className="btn rounded-xl border px-4" onClick={() => void download('/admin/export/usage.csv', 'usage.csv')}>
          الاستخدام CSV
        </button>
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-right">
          <thead>
            <tr className="border-b border-slate-100 text-sm text-slate-500">
              <th className="p-3">الطالب</th>
              <th className="p-3">الدرس</th>
              <th className="p-3">وقت الفتح</th>
              <th className="p-3">المدة</th>
            </tr>
          </thead>
          <tbody>
            {usage.data?.map((row) => (
              <tr key={row.id} className="border-b border-slate-50">
                <td className="p-3 tracking-wider">{row.studentCode}</td>
                <td className="p-3">{row.lessonTitle}</td>
                <td className="p-3 text-sm">{new Date(row.openedAt).toLocaleString('ar-EG')}</td>
                <td className="p-3">{row.durationSec} ث</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
