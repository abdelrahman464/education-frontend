import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { fetchAuthFile } from '../api/files'
import { getStudentToken, getAdminToken } from '../auth/storage'
import { getShape } from './registry'
import { formatCm } from './geometry'
import { PART_COLORS, PART_LABELS, type LessonSolid, type PartId, type ShapeParams, type Vec3 } from './types'
import { proofCaption } from './Proofs'
import ViewerScene from './ViewerScene'
import { xrStore } from './xrStore'

type Props = {
  solids: LessonSolid[]
  quizMode?: boolean
  visibleLabels?: string[]
  compact?: boolean
  captureRef?: MutableRefObject<(() => string | null) | null>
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

export default function SolidViewer({ solids, quizMode, visibleLabels, compact, captureRef }: Props) {
  const [index, setIndex] = useState(0)
  const solid = solids[index] ?? solids[0]
  const shape = getShape(solid.shapeId)
  const [params, setParams] = useState<ShapeParams>({ ...shape.defaults, ...(solid.params ?? {}) })
  const [activeSolid, setActiveSolid] = useState(`${solid.shapeId}:${solid.caption}`)
  const solidKey = `${solid.shapeId}:${solid.caption}`
  const viewParams = useMemo(
    () => (solidKey === activeSolid ? params : { ...shape.defaults, ...(solid.params ?? {}) }),
    [activeSolid, params, shape.defaults, solid.params, solidKey],
  )
  const metrics = useMemo(() => shape.compute(viewParams), [viewParams, shape])
  const built = useMemo(() => shape.build(viewParams, metrics), [viewParams, metrics, shape])
  const [selected, setSelected] = useState<PartId | null>(null)
  const [displayMode, setDisplayMode] = useState<'solid' | 'transparent' | 'wireframe'>('solid')
  const [showFaces, setShowFaces] = useState(true)
  const [showEdges, setShowEdges] = useState(true)
  const [showVertices, setShowVertices] = useState(true)
  const [showLabels, setShowLabels] = useState(true)
  const [showMeasures, setShowMeasures] = useState(true)
  const [unfold, setUnfold] = useState(0)
  const [section, setSection] = useState(0)
  const [proof, setProof] = useState('')
  const [proofProgress, setProofProgress] = useState(0)
  const [step, setStep] = useState(0)
  const [cameraGoal, setCameraGoal] = useState<Vec3>([9, 6, 9])
  const [cameraNonce, setCameraNonce] = useState(0)
  const [orbit, setOrbit] = useState(true)
  const [triangleLift, setTriangleLift] = useState(0)
  const [guide, setGuide] = useState(() => localStorage.getItem(GUIDE_KEY) !== '1')
  const [arSupported, setArSupported] = useState(false)
  const [vrSupported, setVrSupported] = useState(false)
  const [phoneVr, setPhoneVr] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [webgl] = useState(() => hasWebGL())
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const [glbUrl, setGlbUrl] = useState('')
  const currentStep = shape.steps[step] ?? shape.steps[0]
  const legendParts = [...new Set(shape.steps.flatMap((item) => item.highlight))]

  useEffect(() => {
    if (!captureRef) {
      return
    }
    captureRef.current = () => wrapRef.current?.querySelector('canvas')?.toDataURL('image/png') ?? null
    return () => {
      captureRef.current = null
    }
  }, [captureRef])

  useEffect(() => {
    if (!solid.glbPath) {
      setGlbUrl('')
      return
    }
    let current = ''
    let cancelled = false
    const token = getAdminToken() ?? getStudentToken()
    void fetchAuthFile(solid.glbPath, token).then((url) => {
      if (cancelled) {
        URL.revokeObjectURL(url)
        return
      }
      current = url
      setGlbUrl(url)
    })
    return () => {
      cancelled = true
      if (current) {
        URL.revokeObjectURL(current)
      }
    }
  }, [solid.glbPath])

  useEffect(() => {
    const xr = navigator.xr
    if (!xr?.isSessionSupported) {
      return
    }
    void xr.isSessionSupported('immersive-ar').then(setArSupported)
    void xr.isSessionSupported('immersive-vr').then(setVrSupported)
  }, [])

  if (solidKey !== activeSolid) {
    setActiveSolid(solidKey)
    setParams(viewParams)
    setStep(0)
    setUnfold(0)
    setProof('')
    setProofProgress(0)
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

  async function openVr() {
    if (vrSupported) {
      void xrStore.enterVR()
      return
    }
    const orientationEvent = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>
    }
    if (typeof orientationEvent.requestPermission === 'function') {
      try {
        const permission = await orientationEvent.requestPermission()
        if (permission !== 'granted') {
          flash('يلزم السماح بحركة الهاتف لتشغيل VR')
          return
        }
      } catch {
        flash('تعذر تشغيل حساس الحركة. حرّك الصفحة بإصبعك داخل وضع VR')
      }
    }
    setPhoneVr(true)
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

  function clampParam(key: string, value: number) {
    const def = shape.params.find((item) => item.key === key)
    if (!def) {
      return value
    }
    return Math.max(def.min, Math.min(def.max, Number(value.toFixed(1))))
  }

  if (!webgl) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        تعذر تشغيل العرض ثلاثي الأبعاد على هذا الجهاز. المتصفح لا يدعم WebGL.
      </div>
    )
  }

  const sceneProps = {
    shapeId: shape.id,
    params: viewParams,
    built,
    unfold,
    section: quizMode ? 0 : section,
    proof: quizMode ? '' : proof,
    proofProgress,
    displayMode,
    showFaces,
    showEdges,
    showVertices,
    showLabels,
    showMeasures,
    selected,
    showTriangle: Boolean(currentStep?.showTriangle) && !quizMode,
    triangleLift,
    cameraGoal,
    cameraNonce,
    orbit,
    quizMode,
    visibleLabels,
    glbUrl: glbUrl || undefined,
    onSelect: (part: PartId) => {
      setSelected(part)
      flash(PART_LABELS[part])
    },
    onDragParam: (param: string, next: number) =>
      setParams((current) => ({ ...current, [param]: clampParam(param, next) })),
    onOrbit: setOrbit,
    controlsRef,
  }

  return (
    <section className="viewer-panel space-y-4">
      {phoneVr ? (
        <div className="fixed inset-0 z-50 bg-black">
          <div className="h-full w-full">
            <ViewerScene {...sceneProps} vrMode orbit={false} />
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-3 text-center text-white">
            ضع الهاتف أفقياً وحرّكه للنظر حول المجسم
          </div>
          <button
            type="button"
            className="btn absolute bottom-4 left-1/2 z-10 -translate-x-1/2 rounded-xl bg-white px-4 text-navy"
            onClick={() => setPhoneVr(false)}
          >
            إغلاق VR
          </button>
        </div>
      ) : null}
      {solids.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          {solids.map((item, itemIndex) => (
            <button
              key={`${item.shapeId}-${itemIndex}`}
              type="button"
              className={`btn rounded-xl px-4 ${itemIndex === index ? 'bg-navy text-white' : 'bg-white text-navy'}`}
              onClick={() => setIndex(itemIndex)}
            >
              {item.caption}
            </button>
          ))}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        <div ref={wrapRef} className={`relative bg-[#eef3f8] ${compact ? 'h-[240px]' : 'h-[42svh] min-h-[240px] sm:h-[56vh] sm:min-h-[320px]'}`}>
          {phoneVr ? null : <ViewerScene {...sceneProps} />}
          {guide ? (
            <div className="absolute inset-0 flex items-end bg-navy/40 p-4">
              <div className="w-full rounded-2xl bg-white p-4">
                <h3 className="font-semibold">طريقة الاستخدام</h3>
                <p className="mt-2 leading-7 text-slate-600">
                  اسحب بإصبع واحد للتدوير، وبإصبعين للتكبير والتحريك. استخدم المقابض الملونة لتغيير الأبعاد.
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
        {proof ? <p className="px-4 text-sm text-navy">{proofCaption(proof, proofProgress)}</p> : null}

        <div className="flex flex-wrap gap-2 p-4">
          <button type="button" className="btn rounded-xl border px-4 text-navy" onClick={() => zoom(0.85)}>
            تكبير
          </button>
          <button type="button" className="btn rounded-xl border px-4 text-navy" onClick={() => zoom(1.15)}>
            تصغير
          </button>
          <button
            type="button"
            className="btn rounded-xl border px-4 text-navy"
            onClick={() => {
              moveCamera([9, 6, 9])
              flash('تمت إعادة الضبط')
            }}
          >
            إعادة
          </button>
          <button type="button" className="btn rounded-xl border px-4 text-navy" onClick={() => moveCamera([0.01, 14, 0.01])}>
            أعلى
          </button>
          <button type="button" className="btn rounded-xl border px-4 text-navy" onClick={() => moveCamera([0.01, 3, 12])}>
            أمام
          </button>
          <button type="button" className="btn rounded-xl border px-4 text-navy" onClick={() => moveCamera([12, 3, 0.01])}>
            جانب
          </button>
          {!quizMode && shape.id === 'triangularPrism' ? (
            <button type="button" className="btn rounded-xl border px-4 text-navy" onClick={() => setProof('prismSplit')}>
              تقسيم المنشور
            </button>
          ) : null}
          {!quizMode && shape.id === 'cone' ? (
            <button type="button" className="btn rounded-xl border px-4 text-navy" onClick={() => setProof('coneFill')}>
              ملء الأسطوانة
            </button>
          ) : null}
          {!quizMode && shape.id === 'cylinder' ? (
            <button type="button" className="btn rounded-xl border px-4 text-navy" onClick={() => setProof('cylinderUnroll')}>
              فرد السطح الجانبي
            </button>
          ) : null}
          {!quizMode && shape.id.startsWith('revolution') ? (
            <button type="button" className="btn rounded-xl border px-4 text-navy" onClick={() => setProof(shape.id)}>
              تحريك الدوران
            </button>
          ) : null}
          {proof ? (
            <button
              type="button"
              className="btn rounded-xl border px-4 text-navy"
              onClick={() => {
                setProof('')
                setProofProgress(0)
              }}
            >
              إنهاء البرهان
            </button>
          ) : null}
          {!quizMode ? (
            <button
              type="button"
              className="btn rounded-xl bg-teal px-4 text-white"
              onClick={() => {
                void openVr()
              }}
            >
              عرض VR
            </button>
          ) : null}
          {arSupported ? (
            <button
              type="button"
              className="btn rounded-xl bg-navy px-4 text-white"
              onClick={() => {
                void xrStore.enterAR()
              }}
            >
              عرض AR
            </button>
          ) : null}
        </div>
      </div>

      {!quizMode && shape.params.length ? (
        <div className="grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-2">
          {shape.params.map((param) => (
            <label key={param.key} className="block">
              <span className="mb-2 flex justify-between">
                <span>{param.label}</span>
                <span>
                  {formatCm(viewParams[param.key])} {param.key === 'angle' ? '°' : 'سم'}
                </span>
              </span>
              <input
                className="w-full"
                type="range"
                min={param.min}
                max={param.max}
                step={param.step}
                value={viewParams[param.key]}
                onChange={(event) =>
                  setParams((current) => ({ ...current, [param.key]: Number(event.target.value) }))
                }
              />
            </label>
          ))}
          <label className="block sm:col-span-2">
            <span className="mb-2 flex justify-between">
              <span>المقطع المستوي</span>
              <span>{Math.round(section * 100)}%</span>
            </span>
            <input
              className="w-full"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={section}
              onChange={(event) => setSection(Number(event.target.value))}
            />
          </label>
          {proof ? (
            <label className="block sm:col-span-2">
              <span className="mb-2 flex justify-between">
                <span>تقدم البرهان</span>
                <span>{Math.round(proofProgress * 100)}%</span>
              </span>
              <input
                className="w-full"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={proofProgress}
                onChange={(event) => setProofProgress(Number(event.target.value))}
              />
            </label>
          ) : null}
          {shape.hasNet ? (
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
          ) : null}
        </div>
      ) : null}

      {!quizMode ? (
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
            className={`btn rounded-xl px-4 ${value ? 'bg-navy text-white' : 'border bg-white text-navy'}`}
            onClick={() => setter(!value)}
          >
            {value ? `إخفاء ${label}` : `إظهار ${label}`}
          </button>
        ))}
        {(['solid', 'transparent', 'wireframe'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            className={`btn rounded-xl px-4 ${displayMode === mode ? 'bg-teal text-white' : 'border bg-white text-navy'}`}
            onClick={() => setDisplayMode(mode)}
          >
            {mode === 'solid' ? 'مصمت' : mode === 'transparent' ? 'شفاف' : 'هيكلي'}
          </button>
        ))}
      </div>
      ) : null}

      {!quizMode ? (
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <h3 className="font-semibold">دليل الألوان</h3>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          {legendParts.map((part) => (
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
      ) : null}

      {!quizMode ? (
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="btn rounded-xl border px-4 text-navy"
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
            className="btn rounded-xl border px-4 text-navy"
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
        {currentStep.showTriangle && viewParams.side && viewParams.height ? (
          <p className="mt-2 leading-8">
            فيثاغورس: الارتفاع الجانبي = √(الارتفاع² + (نصف الضلع)²) = √({formatCm(viewParams.height)}² +{' '}
            {formatCm(viewParams.side / 2)}²) = {formatCm(metrics.slant)} سم
          </p>
        ) : null}
      </div>
      ) : null}

      {!quizMode ? (
      <div className="rounded-2xl bg-white p-4 shadow-sm leading-8">
        {shape.formulas(viewParams, metrics).map((formula, formulaIndex) => (
          <p key={formulaIndex}>
            {formula.parts.map((part, partIndex) =>
              part.part ? (
                <button
                  key={partIndex}
                  type="button"
                  className="btn px-1"
                  style={{ color: PART_COLORS[part.part] }}
                  onClick={() => setSelected(part.part ?? null)}
                >
                  {part.text}
                </button>
              ) : (
                <span key={partIndex}>{part.text}</span>
              ),
            )}
          </p>
        ))}
      </div>
      ) : null}
    </section>
  )
}
