import { Link } from 'react-router-dom'
import { peekPendingLesson } from '../auth/storage'

export default function LandingPage() {
  const pendingLesson = peekPendingLesson()
  return (
    <main className="student-shell flex flex-col justify-center">
      <section className="card p-6">
        <div className="rounded-2xl bg-navy px-4 py-5 text-center text-white">
          <p className="text-sm text-white/75">الهندسة الفراغية · الصف الثاني الثانوي</p>
          <h1 className="mt-2 text-2xl font-bold">ادخل بمسح رمز مجموعتك</h1>
        </div>
        <p className="mt-5 leading-8 text-slate-600">
          امسح رمز مجموعتك بكاميرا الهاتف للدخول. إذا ظهرت لك بطاقة الطالب، استخدم الكود المكتوب عليها.
        </p>
        {pendingLesson ? (
          <p className="mt-3 leading-8 text-slate-600">بعد الدخول سيُفتح الدرس المطلوب إذا كان معيّناً لمجموعتك.</p>
        ) : null}
        <Link to="/admin/login" className="btn btn-ghost mt-6 w-full">
          دخول الباحث
        </Link>
      </section>
    </main>
  )
}
