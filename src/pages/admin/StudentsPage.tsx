import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../../api/client'
import { getAdminToken } from '../../auth/storage'

type Group = { id: string; name: string }
type Student = {
  id: string
  code: string
  groupId: string
  groupName: string
  lastLoginAt: string | null
}
type StudentList = { page: number; limit: number; total: number; items: Student[] }

export default function StudentsPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [groupId, setGroupId] = useState('')
  const [q, setQ] = useState('')
  const [newGroupId, setNewGroupId] = useState('')
  const [error, setError] = useState('')
  const [importResult, setImportResult] = useState('')

  const groups = useQuery({
    queryKey: ['admin-groups'],
    queryFn: () => api<Group[]>('/admin/groups', { token: getAdminToken() }),
  })

  const students = useQuery({
    queryKey: ['admin-students', page, groupId, q],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (groupId) params.set('groupId', groupId)
      if (q.trim()) params.set('q', q.trim())
      return api<StudentList>(`/admin/students?${params.toString()}`, {
        token: getAdminToken(),
      })
    },
  })

  const createStudent = useMutation({
    mutationFn: () =>
      api('/admin/students', {
        token: getAdminToken(),
        body: { groupId: newGroupId },
      }),
    onSuccess: async () => {
      setError('')
      await queryClient.invalidateQueries({ queryKey: ['admin-students'] })
      await queryClient.invalidateQueries({ queryKey: ['admin-groups'] })
    },
    onError: (err: unknown) => {
      setError(err instanceof ApiError ? err.message : 'تعذر إضافة الطالب')
    },
  })

  const moveStudent = useMutation({
    mutationFn: ({ id, nextGroupId }: { id: string; nextGroupId: string }) =>
      api(`/admin/students/${id}`, {
        method: 'PATCH',
        token: getAdminToken(),
        body: { groupId: nextGroupId },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-students'] })
      await queryClient.invalidateQueries({ queryKey: ['admin-groups'] })
    },
  })

  const removeStudent = useMutation({
    mutationFn: (id: string) =>
      api(`/admin/students/${id}`, { method: 'DELETE', token: getAdminToken() }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-students'] })
      await queryClient.invalidateQueries({ queryKey: ['admin-groups'] })
    },
  })

  async function onImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fileInput = form.elements.namedItem('file') as HTMLInputElement
    const file = fileInput.files?.[0]
    if (!file) {
      setError('اختر ملف CSV')
      return
    }
    const data = new FormData()
    data.append('file', file)
    try {
      const result = await api<{ createdCount: number; errors: { line: number; message: string }[] }>(
        '/admin/students/import',
        { token: getAdminToken(), form: data },
      )
      setImportResult(
        `تم إنشاء ${result.createdCount} طالب` +
          (result.errors.length ? `، وأخطاء: ${result.errors.length}` : ''),
      )
      setError('')
      form.reset()
      await queryClient.invalidateQueries({ queryKey: ['admin-students'] })
      await queryClient.invalidateQueries({ queryKey: ['admin-groups'] })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذر الاستيراد')
    }
  }

  const totalPages = Math.max(1, Math.ceil((students.data?.total ?? 0) / 20))

  return (
    <section>
      <div className="page-head">
        <h2>الطلاب</h2>
        <div className="page-actions">
          <Link to="/admin/qr" className="btn btn-ghost">
            طباعة البطاقات
          </Link>
        </div>
      </div>

      <form
        className="card mt-4 flex flex-col gap-3 p-4 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault()
          if (!newGroupId) {
            setError('اختر مجموعة')
            return
          }
          createStudent.mutate()
        }}
      >
        <select value={newGroupId} onChange={(event) => setNewGroupId(event.target.value)}>
          <option value="">اختر المجموعة</option>
          {groups.data?.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-teal">
          إضافة طالب
        </button>
      </form>

      <form className="card mt-3 p-4" onSubmit={onImport}>
        <p className="text-sm text-slate-600">استيراد CSV بعمود groupCode</p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input name="file" type="file" accept=".csv,text/csv" className="flex-1" />
          <button type="submit" className="btn btn-ghost">
            استيراد CSV
          </button>
        </div>
        {importResult ? <p className="mt-2 text-teal">{importResult}</p> : null}
      </form>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          placeholder="بحث بالكود"
          value={q}
          onChange={(event) => {
            setPage(1)
            setQ(event.target.value)
          }}
        />
        <select
          value={groupId}
          onChange={(event) => {
            setPage(1)
            setGroupId(event.target.value)
          }}
        >
          <option value="">كل المجموعات</option>
          {groups.data?.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </select>
      </div>

      {error ? <p className="mt-3 text-red-700">{error}</p> : null}
      {students.isLoading ? <p className="mt-4">جاري التحميل...</p> : null}
      {students.isError ? <p className="mt-4 text-red-700">تعذر تحميل الطلاب.</p> : null}
      {students.data && students.data.items.length === 0 ? (
        <p className="card mt-4 p-4">لا يوجد طلاب مطابقون.</p>
      ) : null}

      <div className="card mt-4 overflow-x-auto">
        <table className="responsive-table w-full text-right">
          <thead>
            <tr className="border-b border-slate-100 text-sm text-slate-500">
              <th className="p-3">الكود</th>
              <th className="p-3">المجموعة</th>
              <th className="p-3">آخر دخول</th>
              <th className="p-3">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {students.data?.items.map((student) => (
              <tr key={student.id} className="border-b border-slate-50">
                <td className="p-3 tracking-wider" data-label="الكود">{student.code}</td>
                <td className="p-3" data-label="المجموعة">
                  <select
                    className="h-12 rounded-xl border border-slate-200 px-2"
                    value={student.groupId}
                    onChange={(event) =>
                      moveStudent.mutate({ id: student.id, nextGroupId: event.target.value })
                    }
                  >
                    {groups.data?.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-3" data-label="آخر دخول">
                  {student.lastLoginAt
                    ? new Date(student.lastLoginAt).toLocaleString('ar-EG')
                    : '—'}
                </td>
                <td className="p-3" data-label="إجراءات">
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/admin/students/${student.id}`} className="btn btn-ghost px-3">
                      سجل الدخول
                    </Link>
                    <Link to="/admin/qr" className="btn btn-ghost px-3">
                      QR
                    </Link>
                    <button
                      type="button"
                      className="btn btn-ghost px-3"
                      onClick={() => removeStudent.mutate(student.id)}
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

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className="btn rounded-xl border border-slate-200 px-4"
          disabled={page <= 1}
          onClick={() => setPage((value) => value - 1)}
        >
          السابق
        </button>
        <span>
          صفحة {page} من {totalPages}
        </span>
        <button
          type="button"
          className="btn rounded-xl border border-slate-200 px-4"
          disabled={page >= totalPages}
          onClick={() => setPage((value) => value + 1)}
        >
          التالي
        </button>
      </div>
    </section>
  )
}
