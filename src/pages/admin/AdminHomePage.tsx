import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../../api/client'
import { getAdminToken } from '../../auth/storage'
import { formatDateTime, formatDuration } from '../../format'

type Group = {
  id: string
  name: string
  studentCount: number
}
type UsageRow = {
  id: string
  studentId: string
  studentCode: string
  lessonTitle: string
  lastOpenedAt: string
  openedAt: string
  durationSec: number
  openCount: number
}
type UsageList = { items: UsageRow[] }

export default function AdminHomePage() {
  const groups = useQuery({
    queryKey: ['admin-groups'],
    queryFn: () => api<Group[]>('/admin/groups', { token: getAdminToken() }),
  })
  const usage = useQuery({
    queryKey: ['admin-usage-home'],
    queryFn: () => api<UsageList>('/admin/usage?page=1&limit=8', { token: getAdminToken() }),
  })

  if (groups.isLoading) {
    return <p>جاري التحميل...</p>
  }
  if (groups.isError) {
    return <p className="text-red-700">تعذر تحميل البيانات.</p>
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h2>الرئيسية</h2>
        </div>
        <Link to="/admin/viewer" className="btn btn-teal">
          معاينة المجسمات
        </Link>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {groups.data?.map((group) => (
          <Link key={group.id} to={`/admin/groups/${group.id}`} className="card block p-4 text-center">
            <h3 className="font-medium">{group.name}</h3>
            <p className="mt-2 text-3xl font-bold">{group.studentCount}</p>
            <p className="text-slate-600">طالب</p>
          </Link>
        ))}
      </div>

      <h3 className="mt-6 font-bold">سجل الاستخدام</h3>
      <div className="card mt-3 overflow-x-auto">
        <table className="responsive-table w-full text-right">
          <thead>
            <tr className="border-b border-slate-100 text-sm">
              <th className="p-3">الكود</th>
              <th className="p-3">الدرس</th>
              <th className="p-3">آخر فتح</th>
              <th className="p-3">المدة</th>
              <th className="p-3">مرات الفتح</th>
            </tr>
          </thead>
          <tbody>
            {usage.data?.items.map((row) => (
              <tr key={row.id} className="border-b border-slate-50">
                <td className="p-3 tracking-wider" data-label="الكود">
                  <Link to={`/admin/students/${row.studentId}`} className="font-semibold text-teal">
                    {row.studentCode}
                  </Link>
                </td>
                <td className="p-3" data-label="الدرس">{row.lessonTitle}</td>
                <td className="p-3" data-label="آخر فتح">{formatDateTime(row.lastOpenedAt || row.openedAt)}</td>
                <td className="p-3" data-label="المدة">{formatDuration(row.durationSec)}</td>
                <td className="p-3" data-label="مرات الفتح">{row.openCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
