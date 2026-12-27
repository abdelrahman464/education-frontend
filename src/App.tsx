import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { getAdminToken, getStudentToken } from './auth/storage'
import AdminHomePage from './pages/admin/AdminHomePage'
import AdminLayout from './pages/admin/AdminLayout'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import ComingSoonPage from './pages/admin/ComingSoonPage'
import GroupsPage from './pages/admin/GroupsPage'
import StudentsPage from './pages/admin/StudentsPage'

const AdminViewerPage = lazy(() => import('./pages/admin/AdminViewerPage'))
import GroupLoginPage from './pages/GroupLoginPage'
import LandingPage from './pages/LandingPage'
import StudentHomePage from './pages/StudentHomePage'

function RequireAdmin({ children }: { children: ReactNode }) {
  if (!getAdminToken()) {
    return <Navigate to="/admin/login" replace />
  }
  return children
}

function RequireStudent({ children }: { children: ReactNode }) {
  if (!getStudentToken()) {
    return <Navigate to="/" replace />
  }
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/g/:groupCode" element={<GroupLoginPage />} />
      <Route
        path="/home"
        element={
          <RequireStudent>
            <StudentHomePage />
          </RequireStudent>
        }
      />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<AdminHomePage />} />
        <Route path="groups" element={<GroupsPage />} />
        <Route path="students" element={<StudentsPage />} />
        <Route
          path="viewer"
          element={
            <Suspense fallback={<p>جاري تحميل العارض...</p>}>
              <AdminViewerPage />
            </Suspense>
          }
        />
        <Route path="lessons" element={<ComingSoonPage title="الدروس" />} />
        <Route path="questions" element={<ComingSoonPage title="بنك الأسئلة" />} />
        <Route path="results" element={<ComingSoonPage title="النتائج" />} />
        <Route path="qr" element={<ComingSoonPage title="رموز QR" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
