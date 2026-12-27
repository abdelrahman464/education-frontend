const ADMIN_KEY = 'sg_admin_token'
const STUDENT_KEY = 'sg_student_token'
const STUDENT_GROUP_KEY = 'sg_student_group'
const PENDING_LESSON_KEY = 'sg_pending_lesson'

export function getAdminToken() {
  return localStorage.getItem(ADMIN_KEY)
}

export function setAdminToken(token: string) {
  localStorage.setItem(ADMIN_KEY, token)
}

export function clearAdminToken() {
  localStorage.removeItem(ADMIN_KEY)
}

export function getStudentToken() {
  return localStorage.getItem(STUDENT_KEY)
}

export function getStudentGroupCode() {
  return localStorage.getItem(STUDENT_GROUP_KEY)
}

export function setStudentSession(token: string, groupCode: string) {
  localStorage.setItem(STUDENT_KEY, token)
  localStorage.setItem(STUDENT_GROUP_KEY, groupCode)
}

export function clearStudentSession() {
  localStorage.removeItem(STUDENT_KEY)
  localStorage.removeItem(STUDENT_GROUP_KEY)
}

export function setPendingLesson(path: string) {
  localStorage.setItem(PENDING_LESSON_KEY, path)
}

export function takePendingLesson() {
  const path = localStorage.getItem(PENDING_LESSON_KEY)
  localStorage.removeItem(PENDING_LESSON_KEY)
  return path
}

export function peekPendingLesson() {
  return localStorage.getItem(PENDING_LESSON_KEY)
}
