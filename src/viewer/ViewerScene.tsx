import { Html, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  IfInSessionMode,
  XR,
  XRDomOverlay,
  useXRHitTest,
  useXRRequestHitTest,
} from '@react-three/xr'
import { xrStore } from './xrStore'
import { Suspense, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Matrix4, TOUCH, Vector3, type Group } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import PyramidModel from './PyramidModel'
import ShapeModel from './ShapeModel'
import type { BuiltShape, PartId, ShapeParams, Vec3 } from './types'

type SceneProps = {
  shapeId: string
  params: ShapeParams
  built: BuiltShape
  unfold: number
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
  onSelect: (part: PartId) => void
  onDragParam: (param: string, next: number) => void
  onOrbit: (enabled: boolean) => void
  controlsRef: RefObject<OrbitControlsImpl | null>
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
}: {
  built: BuiltShape
  showLabels: boolean
  selected: PartId | null
}) {
  if (!showLabels) {
    return null
  }
  return (
    <>
      {built.labels.map((item, index) => (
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

function SceneContent(props: SceneProps) {
  const height = props.params.height ?? props.params.size ?? props.params.radius ?? 4
  const model =
    props.shapeId === 'squarePyramid' ? (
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
        showTriangle={props.showTriangle}
        triangleLift={props.triangleLift}
        onSelect={props.onSelect}
        onDragHeight={(next) => props.onDragParam('height', next)}
        onDragSide={(next) => props.onDragParam('side', next)}
        orbitEnabled={props.onOrbit}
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
      <IfInSessionMode deny={['immersive-ar', 'immersive-vr']}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
          <circleGeometry args={[14, 48]} />
          <meshStandardMaterial color="#e8eef5" />
        </mesh>
        {model}
        {props.unfold < 0.02 ? (
          <MeasureLabels built={props.built} showLabels={props.showLabels || props.showMeasures} selected={props.selected} />
        ) : null}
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
        <CameraRig goal={props.cameraGoal} nonce={props.cameraNonce} targetY={height / 2} />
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
      gl={{ antialias: true, alpha: true }}
      style={{ touchAction: 'none' }}
      onCreated={({ gl }) => {
        gl.domElement.style.touchAction = 'none'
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
