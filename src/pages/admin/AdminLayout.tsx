import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { clearAdminToken } from '../../auth/storage'

const links = [
  { to: '/admin', label: 'الرئيسية', end: true },
  { to: '/admin/groups', label: 'المجموعات' },
  { to: '/admin/students', label: 'الطلاب' },
  { to: '/admin/lessons', label: 'الدروس' },
  { to: '/admin/questions', label: 'بنك الأسئلة' },
  { to: '/admin/results', label: 'النتائج' },
  { to: '/admin/qr', label: 'رموز QR' },
  { to: '/admin/usage', label: 'الاستخدام' },
  { to: '/admin/viewer', label: 'معاينة المجسمات' },
]

export default function AdminLayout() {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [desktopNav, setDesktopNav] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)')
    const sync = () => {
      setDesktopNav(media.matches)
      if (media.matches) setMenuOpen(false)
    }
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  function logout() {
    clearAdminToken()
    navigate('/admin/login')
  }

  return (
    <div className="min-h-screen bg-page lg:flex">
      {menuOpen ? (
        <button
          type="button"
          className="admin-overlay no-print fixed inset-0 z-30 bg-navy/45 lg:hidden"
          aria-label="إغلاق القائمة"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <aside
        id="admin-sidebar"
        className={`admin-sidebar no-print ${menuOpen ? 'is-open' : ''}`}
        inert={!desktopNav && !menuOpen ? true : undefined}
        aria-hidden={!desktopNav && !menuOpen ? true : undefined}
      >
        <div className="flex items-start justify-between gap-3 px-4 py-5">
          <p className="text-sm text-white/70">لوحة الباحث</p>
          <button
            type="button"
            className="btn rounded-xl bg-white/15 px-3 text-white lg:hidden"
            onClick={() => setMenuOpen(false)}
          >
            إغلاق
          </button>
        </div>
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-4" aria-label="قائمة الباحث">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `admin-nav-link ${isActive ? 'is-active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/15 p-3">
          <button type="button" className="btn w-full rounded-xl bg-white/10 px-4 text-white" onClick={logout}>
            خروج
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-navy px-3 py-3 text-white lg:hidden">
          <button
            type="button"
            className="btn rounded-xl bg-white/15 px-4"
            aria-expanded={menuOpen}
            aria-controls="admin-sidebar"
            onClick={() => setMenuOpen(true)}
          >
            القائمة
          </button>
          <p className="font-bold">لوحة الباحث</p>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
