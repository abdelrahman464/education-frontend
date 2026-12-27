import { Link } from 'react-router-dom'
import { peekPendingLesson } from '../auth/storage'

export default function LandingPage() {
  const pendingLesson = peekPendingLesson()
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8">
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <p className="text-sm text-teal">الصف الثاني الثانوي</p>
        <h1 className="mt-2 text-2xl font-semibold text-navy">الهندسة الفراغية</h1>
        <p className="mt-3 leading-8 text-slate-600">
          امسح رمز مجموعتك بكاميرا الهاتف للدخول. إذا ظهرت لك بطاقة الطالب، استخدم الكود المكتوب عليها.
        </p>
        {pendingLesson ? (
          <p className="mt-3 leading-8 text-slate-600">بعد الدخول سيُفتح الدرس المطلوب إذا كان معيّناً لمجموعتك.</p>
        ) : null}
        <Link
          to="/admin/login"
          className="btn mt-6 inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 text-navy"
        >
          دخول الباحث
        </Link>
      </section>
    </main>
  )
}
