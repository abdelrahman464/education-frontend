import { lazy, Suspense, useMemo, useState } from 'react'
import { studyShapeList } from '../../viewer/registry'

const SolidViewer = lazy(() => import('../../viewer/SolidViewer'))

export default function AdminViewerPage() {
  const [shapeId, setShapeId] = useState('squarePyramid')
  const shape = studyShapeList.find((item) => item.id === shapeId) ?? studyShapeList[0]
  const solids = useMemo(
    () => [
      {
        shapeId: shape.id,
        caption: shape.title,
        params: { ...shape.defaults },
      },
    ],
    [shape],
  )

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">معاينة المجسمات</h2>
      <label className="mb-4 block">
        <span className="mb-2 block">اختر المجسم</span>
        <select
          className="h-12 w-full rounded-xl border border-slate-200 px-3"
          value={shapeId}
          onChange={(event) => setShapeId(event.target.value)}
        >
          {studyShapeList.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>
      <Suspense fallback={<p>جاري تحميل العارض...</p>}>
        <SolidViewer solids={solids} />
      </Suspense>
    </section>
  )
}
