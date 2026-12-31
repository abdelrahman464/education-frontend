import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { api } from '../../api/client'
import { getAdminToken } from '../../auth/storage'

type Group = {
  id: string
  name: string
  code: string
  capacity: 'high' | 'low'
  mode: 'video' | '3d'
  studentCount: number
}

type QrPayload = {
  groups: Array<{ id: string; name: string; code: string; url: string; qr: string }>
  students: Array<{ id: string; code: string; groupCode: string; qr: string }>
}

const capacityLabel = { high: 'السعة العقلية المرتفعة', low: 'السعة العقلية المنخفضة' }
const modeLabel = { video: 'فيديو تعليمي', '3d': 'مجسمات تفاعلية' }

export default function GroupDetailsPage() {
  const { groupId = '' } = useParams()
  const groups = useQuery({
    queryKey: ['admin-groups'],
    queryFn: () => api<Group[]>('/admin/groups', { token: getAdminToken() }),
  })
  const qr = useQuery({
    queryKey: ['admin-qr'],
    queryFn: () => api<QrPayload>('/admin/qr', { token: getAdminToken() }),
  })

  if (groups.isLoading || qr.isLoading) {
    return <p>جاري التحميل...</p>
  }
  if (groups.isError || qr.isError || !groups.data || !qr.data) {
    return <p className="text-red-700">تعذر تحميل بيانات المجموعة.</p>
  }

  const group = groups.data.find((item) => item.id === groupId)
  const groupQr = qr.data.groups.find((item) => item.id === groupId)
  if (!group || !groupQr) {
    return <p className="text-red-700">المجموعة غير موجودة.</p>
  }

  const students = qr.data.students.filter((student) => student.groupCode === group.code)

  return (
    <section>
      <div className="page-head no-print">
        <div>
          <Link to="/admin/groups" className="text-teal">
            رجوع للمجموعات
          </Link>
          <h2 className="mt-2">{group.name}</h2>
        </div>
        <button type="button" className="btn btn-teal" onClick={() => window.print()}>
          طباعة
        </button>
      </div>

      <article className="card mt-4 p-5 text-center">
        <p className="text-sm text-slate-500">رمز دخول المجموعة</p>
        <img src={groupQr.qr} alt={`رمز ${group.code}`} className="mx-auto mt-3 h-44 w-44" />
        <h3 className="mt-3 text-2xl font-bold tracking-wider">{group.code}</h3>
        <p className="mt-1 text-slate-600">{capacityLabel[group.capacity]}</p>
        <p className="text-slate-600">{modeLabel[group.mode]}</p>
        <p className="mt-1 text-sm text-slate-500">{groupQr.url}</p>
        <p className="mt-2">{students.length} طالب</p>
      </article>

      <h3 className="mt-6 font-medium">طلاب المجموعة</h3>
      {students.length === 0 ? <p className="card mt-3 p-4">لا يوجد طلاب في هذه المجموعة.</p> : null}
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {students.map((student) => (
          <article key={student.id} className="card p-4 text-center">
            <img src={student.qr} alt={`رمز ${student.code}`} className="mx-auto h-36 w-36" />
            <p className="mt-3 text-xl font-bold tracking-wider">{student.code}</p>
            <p className="text-sm text-slate-500">المجموعة {group.code}</p>
            <Link to={`/admin/students/${student.id}`} className="btn btn-ghost mt-3 no-print">
              سجل الطالب
            </Link>
          </article>
        ))}
      </div>
    </section>
  )
}
