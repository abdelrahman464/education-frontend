import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { getAdminToken, getStudentToken, setPendingLesson } from './auth/storage'
import AdminHomePage from './pages/admin/AdminHomePage'
import AdminLayout from './pages/admin/AdminLayout'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import GroupDetailsPage from './pages/admin/GroupDetailsPage'
import GroupsPage from './pages/admin/GroupsPage'
import QrPage from './pages/admin/QrPage'
import LessonEditorPage from './pages/admin/LessonEditorPage'
import LessonsPage from './pages/admin/LessonsPage'
import QuestionsPage from './pages/admin/QuestionsPage'
import ResultsPage from './pages/admin/ResultsPage'
import UsagePage from './pages/admin/UsagePage'
import StudentDetailsPage from './pages/admin/StudentDetailsPage'
import StudentsPage from './pages/admin/StudentsPage'
import GroupLoginPage from './pages/GroupLoginPage'
import LandingPage from './pages/LandingPage'
import LessonEntryPage from './pages/LessonEntryPage'
import StudentHomePage from './pages/StudentHomePage'
import StudentLessonPage from './pages/StudentLessonPage'
import StudentProfilePage from './pages/StudentProfilePage'
import StudentQuizPage from './pages/StudentQuizPage'

const AdminViewerPage = lazy(() => import('./pages/admin/AdminViewerPage'))

function RequireAdmin({ children }: { children: ReactNode }) {
  if (!getAdminToken()) {
    return <Navigate to="/admin/login" replace />
  }
  return children
}

function RequireStudent({ children }: { children: ReactNode }) {
  const location = useLocation()
  if (!getStudentToken()) {
    setPendingLesson(`${location.pathname}${location.search}`)
    return <Navigate to="/" replace />
  }
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/g/:groupCode" element={<GroupLoginPage />} />
      <Route path="/l/:lessonCode" element={<LessonEntryPage />} />
      <Route
        path="/home"
        element={
          <RequireStudent>
            <StudentHomePage />
          </RequireStudent>
        }
      />
      <Route
        path="/profile"
        element={
          <RequireStudent>
            <StudentProfilePage />
          </RequireStudent>
        }
      />
      <Route
        path="/lesson/:lessonId"
        element={
          <RequireStudent>
            <StudentLessonPage />
          </RequireStudent>
        }
      />
      <Route
        path="/lesson/:lessonId/quiz"
        element={
          <RequireStudent>
            <StudentQuizPage />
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
        <Route path="groups/:groupId" element={<GroupDetailsPage />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="students/:studentId" element={<StudentDetailsPage />} />
        <Route
          path="viewer"
          element={
            <Suspense fallback={<p>جاري تحميل العارض...</p>}>
              <AdminViewerPage />
            </Suspense>
          }
        />
        <Route path="lessons" element={<LessonsPage />} />
        <Route path="lessons/:lessonId" element={<LessonEditorPage />} />
        <Route path="questions" element={<QuestionsPage />} />
        <Route path="results" element={<ResultsPage />} />
        <Route path="qr" element={<QrPage />} />
        <Route path="usage" element={<UsagePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
