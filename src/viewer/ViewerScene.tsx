import { DeviceOrientationControls, Html, OrbitControls, useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  IfInSessionMode,
  XR,
  XRDomOverlay,
  useXRHitTest,
  useXRRequestHitTest,
} from '@react-three/xr'
import { xrStore } from './xrStore'
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { DoubleSide, Matrix4, Plane, TOUCH, Vector3, type Group } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import PyramidModel from './PyramidModel'
import { ConeFill, CylinderUnroll, PrismSplit, RevolutionSweep } from './Proofs'
import ShapeModel from './ShapeModel'
import { sectionHeight, sectionPolygon, solidExtent } from './section'
import type { BuiltShape, PartId, ShapeParams, Vec3 } from './types'

type SceneProps = {
  shapeId: string
  params: ShapeParams
  built: BuiltShape
  unfold: number
  section: number
  displayMode: 'solid' | 'transparent' | 'wireframe'
  showFaces: boolean
  showEdges: boolean
  showVertices: boolean
  showLabels: boolean
  showMeasures: boolean
  selected: PartId | null
  showTriangle: boolean
  triangleLift: number
  cameraGoal: Vec3
  cameraNonce: number
  orbit: boolean
  quizMode?: boolean
  visibleLabels?: string[]
  glbUrl?: string
  proof?: string
  proofProgress?: number
  vrMode?: boolean
  onSelect: (part: PartId) => void
  onDragParam: (param: string, next: number) => void
  onOrbit: (enabled: boolean) => void
  controlsRef: RefObject<OrbitControlsImpl | null>
}

function VrCameraSetup({ enabled, targetY }: { enabled: boolean; targetY: number }) {
  const { camera } = useThree()
  useEffect(() => {
    if (!enabled) {
      return
    }
    camera.position.set(0, targetY + 1.4, 9)
    camera.lookAt(0, targetY, 0)
  }, [camera, enabled, targetY])
  return null
}

function VrLookControls({ enabled, targetY }: { enabled: boolean; targetY: number }) {
  const { camera, gl } = useThree()
  const [gyro, setGyro] = useState(false)

  useEffect(() => {
    if (!enabled) {
      return
    }
    const onOrient = (event: DeviceOrientationEvent) => {
      if (event.alpha !== null || event.beta !== null || event.gamma !== null) {
        setGyro(true)
      }
    }
    window.addEventListener('deviceorientation', onOrient)
    return () => window.removeEventListener('deviceorientation', onOrient)
  }, [enabled])

  useEffect(() => {
    if (!enabled || gyro) {
      return
    }
    const element = gl.domElement
    let dragging = false
    let lastX = 0
    let lastY = 0
    const onDown = (event: PointerEvent) => {
      dragging = true
      lastX = event.clientX
      lastY = event.clientY
    }
    const onMove = (event: PointerEvent) => {
      if (!dragging) {
        return
      }
      camera.rotation.y -= (event.clientX - lastX) * 0.005
      camera.rotation.x -= (event.clientY - lastY) * 0.005
      camera.rotation.x = Math.max(-1.2, Math.min(1.2, camera.rotation.x))
      lastX = event.clientX
      lastY = event.clientY
    }
    const onUp = () => {
      dragging = false
    }
    element.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    camera.lookAt(0, targetY, 0)
    return () => {
      element.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [camera, enabled, gl, gyro, targetY])

  if (!enabled || !gyro) {
    return null
  }
  return <DeviceOrientationControls />
}

function StereoRig({ enabled }: { enabled: boolean }) {
  const { gl, scene, camera } = useThree()
  const offset = useMemo(() => new Vector3(), [])
  useFrame(() => {
    if (!enabled) {
      gl.render(scene, camera)
      return
    }
    const eye = 0.35
    const width = gl.domElement.width
    const height = gl.domElement.height
    const half = width / 2
    gl.setScissorTest(true)

    offset.set(-eye, 0, 0).applyQuaternion(camera.quaternion)
    camera.position.add(offset)
    gl.setViewport(0, 0, half, height)
    gl.setScissor(0, 0, half, height)
    gl.render(scene, camera)
    camera.position.sub(offset)

    offset.set(eye, 0, 0).applyQuaternion(camera.quaternion)
    camera.position.add(offset)
    gl.setViewport(half, 0, half, height)
    gl.setScissor(half, 0, half, height)
    gl.render(scene, camera)
    camera.position.sub(offset)

    gl.setScissorTest(false)
    gl.setViewport(0, 0, width, height)
  }, 1)
  return null
}

function CameraRig({
  goal,
  nonce,
  targetY,
}: {
  goal: Vec3
  nonce: number
  targetY: number
}) {
  const { camera, controls } = useThree()
  const frames = useRef(0)
  const lastNonce = useRef(nonce)
  useFrame(() => {
    if (lastNonce.current !== nonce) {
      lastNonce.current = nonce
      frames.current = 40
    }
    if (frames.current <= 0) {
      return
    }
    frames.current -= 1
    camera.position.lerp(new Vector3(...goal), 0.12)
    const orbit = controls as OrbitControlsImpl | null
    if (orbit) {
      orbit.target.lerp(new Vector3(0, targetY, 0), 0.12)
      orbit.update()
    }
  })
  return null
}

function MeasureLabels({
  built,
  showLabels,
  selected,
  visibleLabels,
}: {
  built: BuiltShape
  showLabels: boolean
  selected: PartId | null
  visibleLabels?: string[]
}) {
  if (!showLabels) {
    return null
  }
  const labels = visibleLabels?.length
    ? built.labels.filter((item) => visibleLabels.includes(item.part))
    : built.labels
  const placed: Vec3[] = []
  const spread = labels.map((item) => {
    const position: Vec3 = [...item.position]
    for (const other of placed) {
      if (Math.hypot(position[0] - other[0], position[1] - other[1], position[2] - other[2]) < 0.9) {
        position[1] += 0.75
      }
    }
    placed.push(position)
    return { ...item, position }
  })
  return (
    <>
      {spread.map((item, index) => (
        <Html
          key={`${item.part}-${index}`}
          position={item.position}
          center
          style={{
            pointerEvents: 'none',
            background: selected === item.part ? '#F59E0B' : '#1B304F',
            color: 'white',
            padding: '4px 8px',
            borderRadius: 8,
            fontSize: 14,
            whiteSpace: 'nowrap',
            fontFamily: 'IBM Plex Sans Arabic, sans-serif',
          }}
        >
          {item.text}
        </Html>
      ))}
    </>
  )
}

function ARPlacer({ children }: { children: ReactNode }) {
  const reticle = useRef<Group>(null)
  const [placed, setPlaced] = useState<Vector3 | null>(null)
  const hit = useRef(new Vector3())
  const matrix = useMemo(() => new Matrix4(), [])
  const requestHitTest = useXRRequestHitTest()

  useXRHitTest((results, getWorldMatrix) => {
    if (!results.length || !reticle.current || placed) {
      return
    }
    getWorldMatrix(matrix, results[0])
    hit.current.setFromMatrixPosition(matrix)
    reticle.current.position.copy(hit.current)
  }, 'viewer')

  return (
    <>
      {!placed ? (
        <mesh
          ref={reticle}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={async () => {
            const result = await requestHitTest?.('viewer', ['plane', 'mesh'])
            if (result?.results.length) {
              result.getWorldMatrix(matrix, result.results[0])
              setPlaced(new Vector3().setFromMatrixPosition(matrix))
            } else {
              setPlaced(hit.current.clone())
            }
          }}
        >
          <ringGeometry args={[0.08, 0.1, 32]} />
          <meshBasicMaterial color="#17756F" />
        </mesh>
      ) : null}
      {placed ? (
        <group position={placed} scale={0.01}>
          {children}
        </group>
      ) : null}
      <XRDomOverlay>
        <div className="pointer-events-none absolute inset-x-0 top-3 text-center text-white">
          {placed ? 'حرّك الهاتف حول المجسم' : 'وجّه الكاميرا نحو الأرض ثم المس الحلقة لوضع المجسم بمقياسه الحقيقي'}
        </div>
      </XRDomOverlay>
    </>
  )
}

function GlbModel({ url }: { url: string }) {
  const gltf = useGLTF(url)
  return <primitive object={gltf.scene.clone()} />
}

function SectionCap({ points }: { points: Vec3[] }) {
  const positions = useMemo(() => {
    const triangles: number[] = []
    for (let i = 1; i < points.length - 1; i += 1) {
      triangles.push(...points[0], ...points[i], ...points[i + 1])
    }
    return new Float32Array(triangles)
  }, [points])
  if (points.length < 3) {
    return null
  }
  return (
    <mesh>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <meshStandardMaterial color="#F59E0B" transparent opacity={0.72} side={DoubleSide} />
    </mesh>
  )
}

function SceneContent(props: SceneProps) {
  const extent = solidExtent(props.built, props.params)
  const cutY = props.section > 0 ? sectionHeight(props.section, extent.min, extent.max) : null
  const clipPlanes = useMemo(
    () => (cutY === null ? undefined : [new Plane(new Vector3(0, -1, 0), cutY)]),
    [cutY],
  )
  const cap = cutY === null ? [] : sectionPolygon(props.built, cutY)
  const height = props.params.height ?? props.params.size ?? props.params.radius ?? 4
  const proofProgress = props.proofProgress ?? 0
  const proofModel =
    props.proof === 'prismSplit' ? (
      <PrismSplit params={props.params} progress={proofProgress} />
    ) : props.proof === 'coneFill' ? (
      <ConeFill params={props.params} progress={proofProgress} />
    ) : props.proof === 'cylinderUnroll' ? (
      <CylinderUnroll params={props.params} progress={proofProgress} />
    ) : props.proof === 'revolutionRectangle' ? (
      <RevolutionSweep params={props.params} kind="rectangle" progress={proofProgress} />
    ) : props.proof === 'revolutionTriangle' ? (
      <RevolutionSweep params={props.params} kind="triangle" progress={proofProgress} />
    ) : props.proof === 'revolutionSemicircle' ? (
      <RevolutionSweep params={props.params} kind="semicircle" progress={proofProgress} />
    ) : null
  const model = proofModel ? (
    proofModel
  ) : props.glbUrl ? (
    <GlbModel url={props.glbUrl} />
  ) : props.shapeId === 'squarePyramid' ? (
    <PyramidModel
      side={props.params.side}
      height={props.params.height}
      slant={Math.hypot(props.params.height, props.params.side / 2)}
      unfold={props.unfold}
      displayMode={props.displayMode}
      showFaces={props.showFaces}
      showEdges={props.showEdges}
      showVertices={props.showVertices}
      selected={props.selected}
      showTriangle={props.showTriangle && !props.quizMode}
      triangleLift={props.triangleLift}
      onSelect={props.onSelect}
      onDragHeight={(next) => props.onDragParam('height', next)}
      onDragSide={(next) => props.onDragParam('side', next)}
      orbitEnabled={props.onOrbit}
      clipPlanes={clipPlanes}
      hideHandles={props.quizMode}
    />
  ) : (
    <ShapeModel
      built={props.built}
      displayMode={props.displayMode}
      showFaces={props.showFaces}
      showEdges={props.showEdges}
      showVertices={props.showVertices}
      selected={props.selected}
      unfold={props.unfold}
      onSelect={props.onSelect}
      onDragParam={props.onDragParam}
      orbitEnabled={props.onOrbit}
      clipPlanes={clipPlanes}
      hideHandles={props.quizMode}
    />
  )

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight
        position={[8, 12, 6]}
        intensity={1.15}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <hemisphereLight args={['#ffffff', '#dbe4ee', 0.45]} />
      <IfInSessionMode deny="immersive-ar">
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
          <circleGeometry args={[14, 48]} />
          <meshStandardMaterial color="#e8eef5" />
        </mesh>
        {model}
        {cutY !== null ? (
          <>
            <mesh position={[0, cutY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[10, 10]} />
              <meshStandardMaterial color="#F59E0B" transparent opacity={0.12} side={2} />
            </mesh>
            <SectionCap points={cap} />
          </>
        ) : null}
        {props.unfold < 0.02 ? (
          <MeasureLabels
            built={props.built}
            showLabels={props.showLabels || props.showMeasures}
            selected={props.selected}
            visibleLabels={props.quizMode ? props.visibleLabels : undefined}
          />
        ) : null}
        <VrCameraSetup enabled={Boolean(props.vrMode)} targetY={height / 2} />
        {props.vrMode ? (
          <VrLookControls enabled targetY={height / 2} />
        ) : (
          <OrbitControls
            ref={props.controlsRef}
            makeDefault
            enabled={props.orbit}
            enablePan
            enableZoom
            enableRotate
            minDistance={4}
            maxDistance={28}
            touches={{ ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }}
          />
        )}
        {props.vrMode ? null : (
          <CameraRig goal={props.cameraGoal} nonce={props.cameraNonce} targetY={height / 2} />
        )}
        {props.vrMode ? <StereoRig enabled /> : null}
      </IfInSessionMode>
      <IfInSessionMode allow="immersive-ar">
        <ARPlacer>{model}</ARPlacer>
      </IfInSessionMode>
    </>
  )
}

export default function ViewerScene(props: SceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [9, 6, 9], fov: 42 }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      style={{ touchAction: 'none', width: '100%', height: '100%' }}
      onCreated={({ gl }) => {
        gl.domElement.style.touchAction = 'none'
        gl.localClippingEnabled = true
      }}
    >
      <XR store={xrStore}>
        <Suspense fallback={null}>
          <SceneContent {...props} />
        </Suspense>
      </XR>
    </Canvas>
  )
}
