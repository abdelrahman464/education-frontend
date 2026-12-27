import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../../api/client'
import { getAdminToken } from '../../auth/storage'

type Group = {
  id: string
  name: string
  code: string
  capacity: 'high' | 'low'
  mode: 'video' | '3d'
  studentCount: number
}

const capacityLabel = { high: 'السعة العقلية المرتفعة', low: 'السعة العقلية المنخفضة' }
const modeLabel = { video: 'فيديو تعليمي', '3d': 'مجسمات تفاعلية' }

export default function GroupsPage() {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<Group | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const groups = useQuery({
    queryKey: ['admin-groups'],
    queryFn: () => api<Group[]>('/admin/groups', { token: getAdminToken() }),
  })

  const rename = useMutation({
    mutationFn: () =>
      api(`/admin/groups/${editing?.id}`, {
        method: 'PATCH',
        token: getAdminToken(),
        body: { name },
      }),
    onSuccess: async () => {
      setEditing(null)
      await queryClient.invalidateQueries({ queryKey: ['admin-groups'] })
    },
    onError: (err: unknown) => {
      setError(err instanceof ApiError ? err.message : 'تعذر حفظ الاسم')
    },
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    rename.mutate()
  }

  if (groups.isLoading) {
    return <p>جاري التحميل...</p>
  }
  if (groups.isError) {
    return <p className="text-red-700">تعذر تحميل المجموعات.</p>
  }
  if (!groups.data?.length) {
    return <p>لا توجد مجموعات.</p>
  }

  const sections: Array<'high' | 'low'> = ['high', 'low']

  return (
    <section>
      <h2 className="text-xl font-semibold">المجموعات</h2>
      {sections.map((capacity) => (
        <div key={capacity} className="mt-6">
          <h3 className="mb-3 font-medium">{capacityLabel[capacity]}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {groups.data
              .filter((group) => group.capacity === capacity)
              .map((group) => (
                <article key={group.id} className="rounded-2xl bg-white p-4 shadow-sm">
                  <p className="text-sm text-slate-500">{modeLabel[group.mode]}</p>
                  <h4 className="mt-1 text-lg font-semibold">{group.name}</h4>
                  <p className="mt-2 tracking-wider">{group.code}</p>
                  <p className="mt-1 text-sm text-slate-600">{group.studentCount} طالب</p>
                  <button
                    type="button"
                    className="btn mt-3 rounded-xl border border-slate-200 px-4"
                    onClick={() => {
                      setEditing(group)
                      setName(group.name)
                      setError('')
                    }}
                  >
                    تعديل الاسم
                  </button>
                </article>
              ))}
          </div>
        </div>
      ))}

      {editing ? (
        <form className="mt-6 rounded-2xl bg-white p-4 shadow-sm" onSubmit={onSubmit}>
          <h3 className="font-medium">تعديل اسم المجموعة</h3>
          <p className="mt-1 text-sm text-slate-500">الكود وطريقة التعلم يبقيان كما هما.</p>
          <input
            className="mt-3 h-12 w-full rounded-xl border border-slate-200 px-3"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          {error ? <p className="mt-2 text-red-700">{error}</p> : null}
          <div className="mt-3 flex gap-2">
            <button type="submit" className="btn rounded-xl bg-teal px-4 text-white">
              حفظ
            </button>
            <button
              type="button"
              className="btn rounded-xl border border-slate-200 px-4"
              onClick={() => setEditing(null)}
            >
              إلغاء
            </button>
          </div>
        </form>
      ) : null}
    </section>
  )
}
