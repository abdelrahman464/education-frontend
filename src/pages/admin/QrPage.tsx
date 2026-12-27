import { useQuery } from '@tanstack/react-query'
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
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">رموز QR</h2>
        <button type="button" className="btn rounded-xl bg-teal px-4 text-white" onClick={() => window.print()}>
          طباعة
        </button>
      </div>

      <h3 className="mt-6 font-medium">المجموعات</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {qr.data.groups.map((group) => (
          <article key={group.id} className="rounded-2xl bg-white p-4 text-center shadow-sm">
            <p className="font-medium">{group.name}</p>
            <p className="tracking-wider">{group.code}</p>
            <img src={group.qr} alt={`رمز ${group.code}`} className="mx-auto mt-3 h-40 w-40" />
          </article>
        ))}
      </div>

      <h3 className="mt-6 font-medium">بطاقات الطلاب</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {qr.data.students.map((student) => (
          <article key={student.id} className="rounded-2xl bg-white p-4 text-center shadow-sm">
            <p className="tracking-wider">{student.code}</p>
            <p className="text-sm text-slate-500">{student.groupCode}</p>
            <img src={student.qr} alt={`رمز ${student.code}`} className="mx-auto mt-3 h-32 w-32" />
          </article>
        ))}
      </div>

      <h3 className="mt-6 font-medium">الدروس</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {qr.data.lessons.map((lesson) => (
          <article key={lesson.id} className="rounded-2xl bg-white p-4 text-center shadow-sm">
            <p className="font-medium">{lesson.title}</p>
            <p className="tracking-wider">{lesson.code}</p>
            <img src={lesson.qr} alt={`رمز ${lesson.code}`} className="mx-auto mt-3 h-40 w-40" />
          </article>
        ))}
      </div>
    </section>
  )
}
