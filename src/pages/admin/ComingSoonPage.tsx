export default function ComingSoonPage({ title }: { title: string }) {
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-3 text-slate-600">هذه الصفحة ستتوفر في مرحلة لاحقة.</p>
    </section>
  )
}
