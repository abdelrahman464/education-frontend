import { lazy, Suspense } from 'react'
import { getAdminToken, getStudentToken } from '../auth/storage'
import type { QuizAttachment as Attachment } from '../viewer/types'
import AuthImage from './AuthImage'

const SolidViewer = lazy(() => import('../viewer/SolidViewer'))

export default function QuizAttachment({ attachment }: { attachment?: Attachment | null }) {
  if (!attachment || attachment.kind === 'none') {
    return null
  }
  const token = getStudentToken() ?? getAdminToken()
  if (attachment.kind === 'image' && attachment.imagePath) {
    return <AuthImage path={attachment.imagePath} token={token} />
  }
  if (attachment.kind === 'solid' && attachment.display !== 'rotatable' && attachment.snapshotPath) {
    return <AuthImage path={attachment.snapshotPath} token={token} />
  }
  if (attachment.kind === 'solid' && attachment.shapeId) {
    return (
      <div className="mt-3">
        <p className="mb-2 text-sm text-slate-600">يمكنك تدوير الشكل بإصبعك أو بالفأرة.</p>
        <Suspense fallback={<p>جاري تحميل المجسم...</p>}>
          <SolidViewer
            compact
            quizMode
            visibleLabels={attachment.visibleLabels}
            solids={[
              {
                shapeId: attachment.shapeId,
                caption: 'مجسم السؤال',
                params: attachment.params ?? {},
              },
            ]}
          />
        </Suspense>
      </div>
    )
  }
  return null
}
