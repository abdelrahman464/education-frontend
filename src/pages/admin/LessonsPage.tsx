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
      <div className="page-head">
        <h2>الدروس</h2>
        <Link to="/admin/lessons/new" className="btn btn-teal">
          إضافة درس
        </Link>
      </div>

      {!lessons.data?.length ? (
        <p className="card mt-4 p-4">لا توجد دروس بعد.</p>
      ) : (
        <div className="card mt-4 overflow-x-auto">
          <table className="responsive-table w-full text-right">
            <thead>
              <tr className="border-b border-slate-100 text-sm">
                <th className="p-3">الترتيب</th>
                <th className="p-3">الدرس</th>
                <th className="p-3">المجموعات</th>
                <th className="p-3">الحالة</th>
                <th className="p-3">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {lessons.data.map((lesson, index) => (
                <tr key={lesson.id} className="border-b border-slate-50">
                  <td className="p-3" data-label="الترتيب">
                    <div className="flex items-center gap-2">
                      <span>{index + 1}</span>
                      <button
                        type="button"
                        className="btn btn-ghost px-3"
                        disabled={index === 0 || reorder.isPending}
                        onClick={() => reorder.mutate({ id: lesson.id, direction: 'up' })}
                      >
                        ▲
                      </button>
                    </div>
                  </td>
                  <td className="p-3 font-semibold" data-label="الدرس">{lesson.title}</td>
                  <td className="p-3" data-label="المجموعات">
                    {lesson.groupNames.filter(Boolean).join('، ') || 'غير معيّن'}
                  </td>
                  <td className="p-3" data-label="الحالة">
                    {lesson.status === 'published' ? 'منشور' : 'مسودة'}
                  </td>
                  <td className="p-3" data-label="إجراءات">
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/admin/lessons/${lesson.id}`} className="text-teal">
                        تعديل
                      </Link>
                      <button
                        type="button"
                        className="text-red-700"
                        onClick={() => {
                          if (window.confirm('حذف هذا الدرس؟')) {
                            remove.mutate(lesson.id)
                          }
                        }}
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
