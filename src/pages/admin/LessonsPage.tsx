import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../../api/client'
import { getAdminToken } from '../../auth/storage'

type Lesson = {
  id: string
  code: string
  title: string
  order: number
  status: 'draft' | 'published'
  groupNames: string[]
}

export default function LessonsPage() {
  const queryClient = useQueryClient()
  const lessons = useQuery({
    queryKey: ['admin-lessons'],
    queryFn: () => api<Lesson[]>('/admin/lessons', { token: getAdminToken() }),
  })

  const reorder = useMutation({
    mutationFn: ({ id, direction }: { id: string; direction: 'up' | 'down' }) =>
      api(`/admin/lessons/${id}/reorder`, {
        method: 'PATCH',
        token: getAdminToken(),
        body: { direction },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-lessons'] })
    },
  })

  const remove = useMutation({
    mutationFn: (id: string) =>
      api(`/admin/lessons/${id}`, { method: 'DELETE', token: getAdminToken() }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-lessons'] })
    },
  })

  if (lessons.isLoading) {
    return <p>جاري التحميل...</p>
  }
  if (lessons.isError) {
    return <p className="text-red-700">تعذر تحميل الدروس.</p>
  }

  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">الدروس</h2>
        <Link to="/admin/lessons/new" className="btn inline-flex items-center rounded-xl bg-teal px-4 text-white">
          درس جديد
        </Link>
      </div>

      {!lessons.data?.length ? (
        <p className="mt-4 rounded-2xl bg-white p-4">لا توجد دروس بعد.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {lessons.data.map((lesson, index) => (
            <article key={lesson.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-sm text-slate-500">
                {index + 1} · {lesson.status === 'published' ? 'منشور' : 'مسودة'} · {lesson.code}
              </p>
              <h3 className="mt-1 text-lg font-semibold">{lesson.title}</h3>
              <p className="mt-1 text-sm text-slate-600">
                {lesson.groupNames.filter(Boolean).join('، ') || 'غير معيّن لمجموعة'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  to={`/admin/lessons/${lesson.id}`}
                  className="btn inline-flex items-center rounded-xl bg-navy px-4 text-white"
                >
                  تعديل
                </Link>
                <button
                  type="button"
                  className="btn rounded-xl border px-4"
                  disabled={index === 0 || reorder.isPending}
                  onClick={() => reorder.mutate({ id: lesson.id, direction: 'up' })}
                >
                  أعلى
                </button>
                <button
                  type="button"
                  className="btn rounded-xl border px-4"
                  disabled={index === lessons.data.length - 1 || reorder.isPending}
                  onClick={() => reorder.mutate({ id: lesson.id, direction: 'down' })}
                >
                  أسفل
                </button>
                <button
                  type="button"
                  className="btn rounded-xl border px-4"
                  onClick={() => {
                    if (window.confirm('حذف هذا الدرس؟')) {
                      remove.mutate(lesson.id)
                    }
                  }}
                >
                  حذف
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {remove.isError ? (
        <p className="mt-3 text-red-700">
          {remove.error instanceof ApiError ? remove.error.message : 'تعذر حذف الدرس'}
        </p>
      ) : null}
    </section>
  )
}
