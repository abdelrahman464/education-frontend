import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getApiUrl } from '../../api/base'
import { api } from '../../api/client'
import { getAdminToken } from '../../auth/storage'
import { formatDateTime, formatDuration } from '../../format'

type UsageRow = {
  id: string
  studentId: string
  studentCode: string
  lessonTitle: string
  openedAt: string
  lastOpenedAt: string
  durationSec: number
  openCount: number
}
type UsageList = { page: number; limit: number; total: number; items: UsageRow[] }
type Group = { id: string; name: string }
type Lesson = { id: string; title: string }
type StudentList = { items: Array<{ id: string; code: string }> }

export default function UsagePage() {
  const [page, setPage] = useState(1)
  const [groupId, setGroupId] = useState('')
  const [lessonId, setLessonId] = useState('')
  const [studentId, setStudentId] = useState('')
  const [q, setQ] = useState('')
  const groups = useQuery({
    queryKey: ['admin-groups'],
    queryFn: () => api<Group[]>('/admin/groups', { token: getAdminToken() }),
  })
  const lessons = useQuery({
    queryKey: ['admin-lessons'],
    queryFn: () => api<Lesson[]>('/admin/lessons', { token: getAdminToken() }),
  })
  const students = useQuery({
    queryKey: ['admin-students-filter', groupId],
    queryFn: () => {
      const params = new URLSearchParams({ page: '1', limit: '100' })
      if (groupId) params.set('groupId', groupId)
      return api<StudentList>(`/admin/students?${params.toString()}`, { token: getAdminToken() })
    },
  })
  const usage = useQuery({
    queryKey: ['admin-usage', page, groupId, lessonId, studentId, q],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (groupId) params.set('groupId', groupId)
      if (lessonId) params.set('lessonId', lessonId)
      if (studentId) params.set('studentId', studentId)
      if (q.trim()) params.set('q', q.trim())
      return api<UsageList>(`/admin/usage?${params.toString()}`, { token: getAdminToken() })
    },
  })

  async function download(path: string, filename: string) {
    const apiUrl = getApiUrl()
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

  const pages = Math.max(1, Math.ceil((usage.data?.total ?? 0) / 20))
  const searching = Boolean(q.trim() || groupId || lessonId || studentId)

  return (
    <section>
      <div className="page-head">
        <h2>سجل الاستخدام والتصدير</h2>
      </div>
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
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          placeholder="بحث بالكود"
          value={q}
          onChange={(event) => {
            setPage(1)
            setQ(event.target.value)
          }}
        />
        <select
          className="h-12 rounded-xl border border-slate-200 px-3"
          value={groupId}
          onChange={(event) => {
            setPage(1)
            setGroupId(event.target.value)
            setStudentId('')
          }}
        >
          <option value="">كل المجموعات</option>
          {groups.data?.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </select>
        <select
          className="h-12 rounded-xl border border-slate-200 px-3"
          value={studentId}
          onChange={(event) => {
            setPage(1)
            setStudentId(event.target.value)
          }}
        >
          <option value="">كل الطلاب</option>
          {students.data?.items.map((student) => (
            <option key={student.id} value={student.id}>
              {student.code}
            </option>
          ))}
        </select>
        <select
          className="h-12 rounded-xl border border-slate-200 px-3"
          value={lessonId}
          onChange={(event) => {
            setPage(1)
            setLessonId(event.target.value)
          }}
        >
          <option value="">كل الدروس</option>
          {lessons.data?.map((lesson) => (
            <option key={lesson.id} value={lesson.id}>
              {lesson.title}
            </option>
          ))}
        </select>
      </div>
      {usage.isLoading ? <p className="mt-4">جاري التحميل...</p> : null}
      {usage.isError ? <p className="mt-4 text-red-700">تعذر تحميل سجل الاستخدام.</p> : null}
      {usage.data && !usage.data.items.length ? (
        <p className="card mt-4 p-4">
          {searching ? 'لا توجد سجلات مطابقة لهذا البحث.' : 'لا يوجد استخدام بعد.'}
        </p>
      ) : null}
      {usage.data?.items.length ? (
      <div className="card mt-4 overflow-x-auto">
        <table className="responsive-table w-full text-right">
          <thead>
            <tr className="border-b border-slate-100 text-sm text-slate-500">
              <th className="p-3">الطالب</th>
              <th className="p-3">الدرس</th>
              <th className="p-3">مرات الفتح</th>
              <th className="p-3">آخر فتح</th>
              <th className="p-3">إجمالي المدة</th>
            </tr>
          </thead>
          <tbody>
            {usage.data?.items.map((row) => (
              <tr key={row.id} className="border-b border-slate-50">
                <td className="p-3 tracking-wider" data-label="الطالب">
                  <Link to={`/admin/students/${row.studentId}`} className="font-semibold text-teal">
                    {row.studentCode}
                  </Link>
                </td>
                <td className="p-3" data-label="الدرس">{row.lessonTitle}</td>
                <td className="p-3" data-label="مرات الفتح">{row.openCount}</td>
                <td className="p-3" data-label="آخر فتح">{formatDateTime(row.lastOpenedAt || row.openedAt)}</td>
                <td className="p-3" data-label="إجمالي المدة">{formatDuration(row.durationSec)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn rounded-xl border px-4" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          السابق
        </button>
        <span className="inline-flex min-h-11 items-center">
          صفحة {page} من {pages}
        </span>
        <button
          type="button"
          className="btn rounded-xl border px-4"
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
        >
          التالي
        </button>
      </div>
    </section>
  )
}
