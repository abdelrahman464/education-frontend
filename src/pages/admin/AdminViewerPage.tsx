import { lazy, Suspense, useMemo } from 'react'

const SolidViewer = lazy(() => import('../../viewer/SolidViewer'))

export default function AdminViewerPage() {
  const solids = useMemo(
    () => [
      {
        shapeId: 'squarePyramid',
        caption: 'هرم رباعي منتظم',
        params: { side: 6, height: 4 },
      },
    ],
    [],
  )

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">معاينة الهرم الرباعي</h2>
      <Suspense fallback={<p>جاري تحميل العارض...</p>}>
        <SolidViewer solids={solids} />
      </Suspense>
    </section>
  )
}
