import { useEffect, useMemo, useRef, useState } from 'react'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { getShape } from './registry'
import { formatCm } from './geometry'
import { PART_COLORS, PART_LABELS } from './shapes/squarePyramid'
import type { LessonSolid, PartId, ShapeParams, Vec3 } from './types'
import ViewerScene from './ViewerScene'
import { xrStore } from './xrStore'
import 'katex/dist/katex.min.css'

type Props = {
  solids: LessonSolid[]
}

const GUIDE_KEY = 'sg_viewer_guide_seen'

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl') || canvas.getContext('webgl2'))
  } catch {
    return false
  }
}

export default function SolidViewer({ solids }: Props) {
  const [index, setIndex] = useState(0)
  const solid = solids[index] ?? solids[0]
  const shape = getShape(solid.shapeId)
  const [params, setParams] = useState<ShapeParams>({ ...shape.defaults, ...solid.params })
  const [activeSolid, setActiveSolid] = useState(solid.shapeId + solid.caption)
  const metrics = useMemo(() => shape.compute(params), [params, shape])
  const [selected, setSelected] = useState<PartId | null>(null)
  const [displayMode, setDisplayMode] = useState<'solid' | 'transparent' | 'wireframe'>('solid')
  const [showFaces, setShowFaces] = useState(true)
  const [showEdges, setShowEdges] = useState(true)
  const [showVertices, setShowVertices] = useState(true)
  const [showLabels, setShowLabels] = useState(true)
  const [showMeasures, setShowMeasures] = useState(true)
  const [unfold, setUnfold] = useState(0)
  const [step, setStep] = useState(0)
  const [cameraGoal, setCameraGoal] = useState<Vec3>([9, 6, 9])
  const [cameraNonce, setCameraNonce] = useState(0)
  const [orbit, setOrbit] = useState(true)
  const [triangleLift, setTriangleLift] = useState(0)
  const [guide, setGuide] = useState(() => localStorage.getItem(GUIDE_KEY) !== '1')
  const [arSupported, setArSupported] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [webgl] = useState(() => hasWebGL())
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const currentStep = shape.steps[step]

  useEffect(() => {
    const xr = navigator.xr
    if (!xr?.isSessionSupported) {
      return
    }
    void xr.isSessionSupported('immersive-ar').then(setArSupported)
  }, [])

  const solidKey = `${solid.shapeId}:${solid.caption}`
  if (solidKey !== activeSolid) {
    setActiveSolid(solidKey)
    setParams({ ...shape.defaults, ...solid.params })
    setStep(0)
    setUnfold(0)
  }

  useEffect(() => {
    if (!currentStep?.showTriangle) {
      setTriangleLift(0)
      return
    }
    let frame = 0
    const id = window.setInterval(() => {
      frame += 1
      setTriangleLift(Math.min(1, frame / 20))
      if (frame >= 20) {
        window.clearInterval(id)
      }
    }, 16)
    return () => window.clearInterval(id)
  }, [currentStep])

  function flash(message: string) {
    setFeedback(message)
    window.setTimeout(() => setFeedback(''), 1200)
  }

  function moveCamera(position: Vec3) {
    setCameraGoal(position)
    setCameraNonce((value) => value + 1)
  }

  function zoom(factor: number) {
    const controls = controlsRef.current
    if (!controls) {
      return
    }
    const camera = controls.object
    camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target)
    controls.update()
    flash(factor < 1 ? 'تم التكبير' : 'تم التصغير')
  }

  if (!webgl) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        تعذر تشغيل العرض ثلاثي الأبعاد على هذا الجهاز. المتصفح لا يدعم WebGL.
      </div>
    )
  }

  const side = params.side
  const height = params.height

  return (
    <section className="space-y-4">
      {solids.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          {solids.map((item, itemIndex) => (
            <button
              key={`${item.shapeId}-${itemIndex}`}
              type="button"
              className={`btn rounded-xl px-4 ${itemIndex === index ? 'bg-navy text-white' : 'bg-white'}`}
              onClick={() => setIndex(itemIndex)}
            >
              {item.caption}
            </button>
          ))}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="relative h-[56vh] min-h-[320px] bg-[#eef3f8]">
          <ViewerScene
            side={side}
            height={height}
            slant={metrics.slant}
            unfold={unfold}
            displayMode={displayMode}
            showFaces={showFaces}
            showEdges={showEdges}
            showVertices={showVertices}
            showLabels={showLabels}
            showMeasures={showMeasures}
            selected={selected}
            showTriangle={Boolean(currentStep?.showTriangle)}
            triangleLift={triangleLift}
            cameraGoal={cameraGoal}
            cameraNonce={cameraNonce}
            orbit={orbit}
            onSelect={(part) => {
              setSelected(part)
              flash(PART_LABELS[part])
            }}
            onDragHeight={(next) => setParams((current) => ({ ...current, height: Number(next.toFixed(1)) }))}
            onDragSide={(next) => setParams((current) => ({ ...current, side: Number(next.toFixed(1)) }))}
            onOrbit={setOrbit}
            controlsRef={controlsRef}
          />
          {guide ? (
            <div className="absolute inset-0 flex items-end bg-navy/40 p-4">
              <div className="w-full rounded-2xl bg-white p-4">
                <h3 className="font-semibold">طريقة الاستخدام</h3>
                <p className="mt-2 leading-7 text-slate-600">
                  اسحب بإصبع واحد للتدوير، وبإصبعين للتكبير والتحريك. اسحب المقبض البرتقالي لتغيير الارتفاع، والأخضر لتغيير الضلع.
                </p>
                <button
                  type="button"
                  className="btn mt-3 rounded-xl bg-teal px-4 text-white"
                  onClick={() => {
                    localStorage.setItem(GUIDE_KEY, '1')
                    setGuide(false)
                  }}
                >
                  فهمت
                </button>
              </div>
            </div>
          ) : null}
        </div>
        <p className="px-4 pt-3 text-sm text-slate-500">اسحب للتدوير · بإصبعين للتكبير والتحريك</p>
        {feedback ? <p className="px-4 text-sm text-teal">{feedback}</p> : null}

        <div className="flex flex-wrap gap-2 p-4">
          <button type="button" className="btn rounded-xl border px-4" onClick={() => zoom(0.85)}>
            تكبير
          </button>
          <button type="button" className="btn rounded-xl border px-4" onClick={() => zoom(1.15)}>
            تصغير
          </button>
          <button
            type="button"
            className="btn rounded-xl border px-4"
            onClick={() => {
              moveCamera([9, 6, 9])
              flash('تمت إعادة الضبط')
            }}
          >
            إعادة
          </button>
          <button type="button" className="btn rounded-xl border px-4" onClick={() => moveCamera([0.01, 14, 0.01])}>
            أعلى
          </button>
          <button type="button" className="btn rounded-xl border px-4" onClick={() => moveCamera([0.01, 3, 12])}>
            أمام
          </button>
          <button type="button" className="btn rounded-xl border px-4" onClick={() => moveCamera([12, 3, 0.01])}>
            جانب
          </button>
          {arSupported ? (
            <button
              type="button"
              className="btn rounded-xl bg-teal px-4 text-white"
              onClick={() => {
                void xrStore.enterAR()
              }}
            >
              عرض AR
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-2">
        {shape.params.map((param) => (
          <label key={param.key} className="block">
            <span className="mb-2 flex justify-between">
              <span>{param.label}</span>
              <span>{formatCm(params[param.key])} سم</span>
            </span>
            <input
              className="w-full"
              type="range"
              min={param.min}
              max={param.max}
              step={param.step}
              value={params[param.key]}
              onChange={(event) =>
                setParams((current) => ({ ...current, [param.key]: Number(event.target.value) }))
              }
            />
          </label>
        ))}
        <label className="block sm:col-span-2">
          <span className="mb-2 flex justify-between">
            <span>فرد / طي الشبكة</span>
            <span>{Math.round(unfold * 100)}%</span>
          </span>
          <input
            className="w-full"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={unfold}
            onChange={(event) => setUnfold(Number(event.target.value))}
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['الأوجه', showFaces, setShowFaces],
            ['الأحرف', showEdges, setShowEdges],
            ['الرؤوس', showVertices, setShowVertices],
            ['التسميات', showLabels, setShowLabels],
            ['القياسات', showMeasures, setShowMeasures],
          ] as const
        ).map(([label, value, setter]) => (
          <button
            key={label}
            type="button"
            className={`btn rounded-xl px-4 ${value ? 'bg-navy text-white' : 'border bg-white'}`}
            onClick={() => setter(!value)}
          >
            {value ? `إخفاء ${label}` : `إظهار ${label}`}
          </button>
        ))}
        {(['solid', 'transparent', 'wireframe'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            className={`btn rounded-xl px-4 ${displayMode === mode ? 'bg-teal text-white' : 'border bg-white'}`}
            onClick={() => setDisplayMode(mode)}
          >
            {mode === 'solid' ? 'مصمت' : mode === 'transparent' ? 'شفاف' : 'هيكلي'}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <h3 className="font-semibold">دليل الألوان</h3>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          {(['base', 'height', 'slant', 'face', 'edge'] as PartId[]).map((part) => (
            <button
              key={part}
              type="button"
              className="btn inline-flex items-center gap-2 rounded-xl border px-3"
              onClick={() => setSelected(part)}
            >
              <span className="inline-block h-3 w-6 rounded" style={{ background: PART_COLORS[part] }} />
              {PART_LABELS[part]}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="btn rounded-xl border px-4"
            disabled={step === 0}
            onClick={() => {
              const next = Math.max(0, step - 1)
              setStep(next)
              moveCamera(shape.steps[next].camera)
            }}
          >
            السابق
          </button>
          <div className="text-center">
            <p className="font-semibold">{currentStep.title}</p>
            <p className="text-sm text-slate-500">
              خطوة {step + 1} من {shape.steps.length}
            </p>
          </div>
          <button
            type="button"
            className="btn rounded-xl border px-4"
            disabled={step === shape.steps.length - 1}
            onClick={() => {
              const next = Math.min(shape.steps.length - 1, step + 1)
              setStep(next)
              moveCamera(shape.steps[next].camera)
            }}
          >
            التالي
          </button>
        </div>
        <p className="mt-3 leading-8 text-slate-700">{currentStep.caption}</p>
        {currentStep.showTriangle ? (
          <p className="mt-2 leading-8">
            فيثاغورس: الارتفاع الجانبي = √(الارتفاع² + (نصف الضلع)²) = √({formatCm(height)}² + {formatCm(side / 2)}²) ={' '}
            {formatCm(metrics.slant)} سم
          </p>
        ) : null}
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm leading-8">
        <p>
          <button type="button" className="btn px-1" style={{ color: PART_COLORS.base }} onClick={() => setSelected('base')}>
            مساحة القاعدة
          </button>{' '}
          = الضلع × الضلع = {formatCm(side)} × {formatCm(side)} = {formatCm(metrics.baseArea)} سم²
        </p>
        <p>
          المساحة الجانبية = ½ × المحيط ×{' '}
          <button type="button" className="btn px-1" style={{ color: PART_COLORS.slant }} onClick={() => setSelected('slant')}>
            الارتفاع الجانبي
          </button>{' '}
          = ½ × {formatCm(4 * side)} × {formatCm(metrics.slant)} = {formatCm(metrics.lateralArea)} سم²
        </p>
        <p>
          المساحة الكلية = {formatCm(metrics.lateralArea)} + {formatCm(metrics.baseArea)} = {formatCm(metrics.totalArea)} سم²
        </p>
        <p>
          الحجم = ⅓ ×{' '}
          <button type="button" className="btn px-1" style={{ color: PART_COLORS.base }} onClick={() => setSelected('base')}>
            مساحة القاعدة
          </button>{' '}
          ×{' '}
          <button type="button" className="btn px-1" style={{ color: PART_COLORS.height }} onClick={() => setSelected('height')}>
            الارتفاع
          </button>{' '}
          = ⅓ × {formatCm(metrics.baseArea)} × {formatCm(height)} = {formatCm(metrics.volume)} سم³
        </p>
      </div>
    </section>
  )
}
