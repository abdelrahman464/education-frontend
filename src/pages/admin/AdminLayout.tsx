import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { clearAdminToken } from '../../auth/storage'

const links = [
  { to: '/admin', label: 'الرئيسية', end: true },
  { to: '/admin/groups', label: 'المجموعات' },
  { to: '/admin/students', label: 'الطلاب' },
  { to: '/admin/viewer', label: 'معاينة المجسمات' },
  { to: '/admin/lessons', label: 'الدروس' },
  { to: '/admin/questions', label: 'بنك الأسئلة' },
  { to: '/admin/results', label: 'النتائج' },
  { to: '/admin/qr', label: 'رموز QR' },
  { to: '/admin/usage', label: 'الاستخدام' },
]

export default function AdminLayout() {
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-page">
      <header className="bg-navy px-4 py-4 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <h1 className="text-lg font-semibold">لوحة الباحث</h1>
          <button
            type="button"
            className="btn rounded-xl bg-white/10 px-4"
            onClick={() => {
              clearAdminToken()
              navigate('/admin/login')
            }}
          >
            خروج
          </button>
        </div>
      </header>
      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-4 py-2">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `btn inline-flex items-center rounded-xl px-3 text-sm ${
                  isActive ? 'bg-teal text-white' : 'text-navy'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
