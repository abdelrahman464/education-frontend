import { Navigate, useParams } from 'react-router-dom'
import { getStudentToken, setPendingLesson } from '../auth/storage'

export default function LessonEntryPage() {
  const { lessonCode = '' } = useParams()
  const target = `/lesson/${lessonCode}`

  if (getStudentToken()) {
    return <Navigate to={target} replace />
  }

  setPendingLesson(target)
  return <Navigate to="/" replace />
}
