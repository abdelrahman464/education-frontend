import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import { getAdminToken } from '../../auth/storage'

type Group = {
  id: string
  name: string
  studentCount: number
}

export default function AdminHomePage() {
  const groups = useQuery({
    queryKey: ['admin-groups'],
    queryFn: () => api<Group[]>('/admin/groups', { token: getAdminToken() }),
  })

  if (groups.isLoading) {
    return <p>جاري التحميل...</p>
  }
  if (groups.isError) {
    return <p className="text-red-700">تعذر تحميل البيانات.</p>
  }

  return (
    <section>
      <h2 className="text-xl font-semibold">الرئيسية</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {groups.data?.map((group) => (
          <article key={group.id} className="rounded-2xl bg-white p-4 shadow-sm">
            <h3 className="font-medium">{group.name}</h3>
            <p className="mt-2 text-slate-600">{group.studentCount} طالب</p>
          </article>
        ))}
      </div>
    </section>
  )
}
