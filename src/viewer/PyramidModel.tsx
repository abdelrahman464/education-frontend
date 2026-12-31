import { Line } from '@react-three/drei'
import { useMemo } from 'react'
import { DoubleSide, type Plane } from 'three'
import { lerp3, midpoint, pyramidPoints } from './geometry'
import { PART_COLORS } from './shapes/squarePyramid'
import type { PartId, Vec3 } from './types'

type DisplayMode = 'solid' | 'transparent' | 'wireframe'

type Props = {
  side: number
  height: number
  slant: number
  unfold: number
  displayMode: DisplayMode
  showFaces: boolean
  showEdges: boolean
  showVertices: boolean
  selected: PartId | null
  showTriangle: boolean
  triangleLift: number
  onSelect: (part: PartId) => void
  onDragHeight: (next: number) => void
  onDragSide: (next: number) => void
  orbitEnabled: (enabled: boolean) => void
  clipPlanes?: Plane[]
  hideHandles?: boolean
}

function Face({
  points,
  color,
  opacity,
  visible,
  wireframe,
  clipPlanes,
  onClick,
}: {
  points: Vec3[]
  color: string
  opacity: number
  visible: boolean
  wireframe: boolean
  clipPlanes?: Plane[]
  onClick: () => void
}) {
  const positions = useMemo(() => new Float32Array(points.flat()), [points])
  if (!visible && !wireframe) {
    return null
  }
  return (
    <mesh
      onClick={(event) => {
        event.stopPropagation()
        onClick()
      }}
    >
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <meshStandardMaterial
        color={color}
        transparent={opacity < 1 || wireframe}
        opacity={wireframe ? 0.08 : opacity}
        side={DoubleSide}
        wireframe={wireframe}
        roughness={0.45}
        metalness={0.05}
        clippingPlanes={clipPlanes}
      />
    </mesh>
  )
}

export default function PyramidModel({
  side,
  height,
  slant,
  unfold,
  displayMode,
  showFaces,
  showEdges,
  showVertices,
  selected,
  showTriangle,
  triangleLift,
  onSelect,
  onDragHeight,
  onDragSide,
  orbitEnabled,
  clipPlanes,
  hideHandles,
}: Props) {
  const { apex, base } = pyramidPoints(side, height)
  const folded = unfold < 0.02
  const opacity = displayMode === 'transparent' ? 0.38 : 1
  const wireframe = displayMode === 'wireframe'

  const faces = [0, 1, 2, 3].map((index) => {
    const a = base[index]
    const b = base[(index + 1) % 4]
    const mid = midpoint(a, b)
    const outward: Vec3 = [mid[0] === 0 ? 0 : Math.sign(mid[0]), 0, mid[2] === 0 ? 0 : Math.sign(mid[2])]
    const length = Math.hypot(outward[0], outward[2]) || 1
    const unfoldedApex: Vec3 = [
      mid[0] + (outward[0] / length) * slant,
      0,
      mid[2] + (outward[2] / length) * slant,
    ]
    const currentApex = lerp3(apex, unfoldedApex, unfold)
    return { a, b, apex: currentApex, mid }
  })

  const highlight = (part: PartId, fallback: string) =>
    selected === part ? '#F59E0B' : fallback

  return (
    <group>
      <Face
        points={[base[0], base[1], base[2]]}
        color={highlight('base', PART_COLORS.base)}
        opacity={opacity}
        visible={showFaces}
        wireframe={wireframe}
        clipPlanes={clipPlanes}
        onClick={() => onSelect('base')}
      />
      <Face
        points={[base[0], base[2], base[3]]}
        color={highlight('base', PART_COLORS.base)}
        opacity={opacity}
        visible={showFaces}
        wireframe={wireframe}
        clipPlanes={clipPlanes}
        onClick={() => onSelect('base')}
      />
      {faces.map((face, index) => (
        <Face
          key={index}
          points={[face.apex, face.a, face.b]}
          color={highlight('face', PART_COLORS.face)}
          opacity={opacity}
          visible={showFaces}
          wireframe={wireframe}
          clipPlanes={clipPlanes}
          onClick={() => onSelect('face')}
        />
      ))}

      {showEdges
        ? faces.flatMap((face, index) => [
            <Line
              key={`e-${index}-a`}
              points={[face.apex, face.a]}
              color={highlight('edge', PART_COLORS.edge)}
              lineWidth={selected === 'edge' ? 4 : 2.5}
              onClick={(event) => {
                event.stopPropagation()
                onSelect('edge')
              }}
            />,
            <Line
              key={`e-${index}-b`}
              points={[face.a, face.b]}
              color={highlight(folded ? 'base' : 'edge', PART_COLORS.edge)}
              lineWidth={2.5}
              onClick={(event) => {
                event.stopPropagation()
                onSelect(folded ? 'base' : 'edge')
              }}
            />,
          ])
        : null}

      {showEdges && folded
        ? [
            [apex, base[0]],
            [apex, base[1]],
            [apex, base[2]],
            [apex, base[3]],
            [base[0], base[1]],
            [base[1], base[2]],
            [base[2], base[3]],
            [base[3], base[0]],
          ].map((pair, index) => (
            <Line
              key={`hidden-${index}`}
              points={pair}
              color="#94A3B8"
              lineWidth={1.5}
              dashed
              dashSize={0.18}
              gapSize={0.12}
              depthTest
              transparent
              opacity={0.7}
            />
          ))
        : null}

      {showEdges && folded ? (
        <>
          <Line
            points={[[0, 0, 0], apex]}
            color={highlight('height', PART_COLORS.height)}
            lineWidth={selected === 'height' ? 5 : 3}
            dashed
            dashSize={0.25}
            gapSize={0.15}
            onClick={(event) => {
              event.stopPropagation()
              onSelect('height')
            }}
          />
          <Line
            points={[apex, faces[2].mid]}
            color={highlight('slant', PART_COLORS.slant)}
            lineWidth={selected === 'slant' ? 5 : 3}
            onClick={(event) => {
              event.stopPropagation()
              onSelect('slant')
            }}
          />
        </>
      ) : null}

      {showVertices
        ? [apex, ...base].map((point, index) => (
            <mesh
              key={`v-${index}`}
              position={folded || index > 0 ? (index === 0 ? faces[0].apex : point) : point}
              onClick={(event) => {
                event.stopPropagation()
                onSelect(index === 0 ? 'apex' : 'vertex')
              }}
            >
              <sphereGeometry args={[0.16, 16, 16]} />
              <meshStandardMaterial
                color={highlight(index === 0 ? 'apex' : 'vertex', PART_COLORS.vertex)}
              />
            </mesh>
          ))
        : null}

      {folded && !hideHandles ? (
        <>
          <mesh
            position={[0, height, 0]}
            onPointerDown={(event) => {
              event.stopPropagation()
              orbitEnabled(false)
            }}
            onPointerUp={() => orbitEnabled(true)}
            onPointerMove={(event) => {
              if (event.buttons !== 1 && event.pointerType !== 'touch') {
                return
              }
              event.stopPropagation()
              onDragHeight(Math.max(2, Math.min(16, event.point.y)))
            }}
          >
            <sphereGeometry args={[0.28, 16, 16]} />
            <meshStandardMaterial color="#D97706" />
          </mesh>
          <mesh
            position={[0, 0.05, side / 2]}
            onPointerDown={(event) => {
              event.stopPropagation()
              orbitEnabled(false)
            }}
            onPointerUp={() => orbitEnabled(true)}
            onPointerMove={(event) => {
              event.stopPropagation()
              onDragSide(Math.max(2, Math.min(16, Math.abs(event.point.z) * 2)))
            }}
          >
            <sphereGeometry args={[0.24, 16, 16]} />
            <meshStandardMaterial color="#17756F" />
          </mesh>
        </>
      ) : null}

      {showTriangle && folded ? (
        <group position={[triangleLift * (side * 0.9), 0, 0]}>
          <Line points={[[0, 0, 0], [0, height, 0]]} color={PART_COLORS.height} lineWidth={4} />
          <Line
            points={[
              [0, 0, 0],
              [0, 0, side / 2],
            ]}
            color={PART_COLORS.base}
            lineWidth={4}
          />
          <Line
            points={[
              [0, height, 0],
              [0, 0, side / 2],
            ]}
            color={PART_COLORS.slant}
            lineWidth={4}
          />
        </group>
      ) : null}
    </group>
  )
}
