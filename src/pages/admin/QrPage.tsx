import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../../api/client'
import { getAdminToken } from '../../auth/storage'

type QrPayload = {
  groups: Array<{ id: string; name: string; code: string; url: string; qr: string }>
  students: Array<{ id: string; code: string; groupCode: string; qr: string }>
  lessons: Array<{ id: string; title: string; code: string; url: string; qr: string }>
}

export default function QrPage() {
  const qr = useQuery({
    queryKey: ['admin-qr'],
    queryFn: () => api<QrPayload>('/admin/qr', { token: getAdminToken() }),
  })

  if (qr.isLoading) {
    return <p>جاري التحميل...</p>
  }
  if (qr.isError || !qr.data) {
    return <p className="text-red-700">تعذر تحميل رموز QR.</p>
  }

  return (
    <section>
      <div className="page-head">
        <h2>رموز QR</h2>
        <button type="button" className="btn btn-teal" onClick={() => window.print()}>
          طباعة
        </button>
      </div>

      <h3 className="mt-6 font-medium">المجموعات</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {qr.data.groups.map((group) => (
          <article key={group.id} className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-center">
            <img src={group.qr} alt={`رمز ${group.code}`} className="mx-auto h-36 w-36" />
            <p className="mt-3 font-medium">{group.name}</p>
            <p className="tracking-wider">{group.code}</p>
            <Link to={`/admin/groups/${group.id}`} className="btn btn-ghost mt-3 no-print">
              طلاب المجموعة
            </Link>
          </article>
        ))}
      </div>

      <h3 className="mt-6 font-medium">بطاقات الطلاب</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {qr.data.students.map((student) => (
          <article key={student.id} className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-center">
            <img src={student.qr} alt={`رمز ${student.code}`} className="student-qr mx-auto h-48 w-48" />
            <p className="mt-3 tracking-wider">{student.code}</p>
            <p className="text-sm text-slate-500">{student.groupCode}</p>
          </article>
        ))}
      </div>

      <h3 className="mt-6 font-medium">الدروس</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {qr.data.lessons.map((lesson) => (
          <article key={lesson.id} className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-center">
            <img src={lesson.qr} alt={`رمز ${lesson.code}`} className="mx-auto h-36 w-36" />
            <p className="mt-3 font-medium">{lesson.title}</p>
            <p className="tracking-wider">{lesson.code}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
