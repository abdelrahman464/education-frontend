import { Line } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import {
  CylinderGeometry,
  DoubleSide,
  DodecahedronGeometry,
  IcosahedronGeometry,
  OctahedronGeometry,
  type Plane,
} from 'three'
import { PART_COLORS, type BuiltShape, type MeshPart, type PartId, type Vec3 } from './types'

type Props = {
  built: BuiltShape
  displayMode: 'solid' | 'transparent' | 'wireframe'
  showFaces: boolean
  showEdges: boolean
  showVertices: boolean
  selected: PartId | null
  unfold: number
  clipPlanes?: Plane[]
  hideHandles?: boolean
  onSelect: (part: PartId) => void
  onDragParam: (param: string, next: number) => void
  orbitEnabled: (enabled: boolean) => void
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
  const positions = useMemo(() => {
    const triangles: number[] = []
    for (let i = 1; i < points.length - 1; i += 1) {
      triangles.push(...points[0], ...points[i], ...points[i + 1])
    }
    return new Float32Array(triangles)
  }, [points])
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
        clippingPlanes={clipPlanes}
      />
    </mesh>
  )
}

function MeshItem({
  mesh,
  color,
  opacity,
  wireframe,
  clipPlanes,
  onClick,
}: {
  mesh: MeshPart
  color: string
  opacity: number
  wireframe: boolean
  clipPlanes?: Plane[]
  onClick: () => void
}) {
  const material = (
    <meshStandardMaterial
      color={color}
      transparent={opacity < 1 || wireframe}
      opacity={wireframe ? 0.1 : opacity}
      wireframe={wireframe}
      side={DoubleSide}
      clippingPlanes={clipPlanes}
    />
  )
  if (mesh.type === 'cylinder') {
    return (
      <mesh position={mesh.position} onClick={onClick}>
        <cylinderGeometry args={[mesh.radius, mesh.radius, mesh.height, 32]} />
        {material}
      </mesh>
    )
  }
  if (mesh.type === 'cone') {
    return (
      <mesh position={mesh.position} onClick={onClick}>
        <coneGeometry args={[mesh.radius, mesh.height, 32]} />
        {material}
      </mesh>
    )
  }
  if (mesh.type === 'frustum') {
    return (
      <mesh position={[0, mesh.height / 2, 0]} onClick={onClick}>
        <primitive object={new CylinderGeometry(mesh.topRadius, mesh.radius, mesh.height, 32)} attach="geometry" />
        {material}
      </mesh>
    )
  }
  if (mesh.type === 'tube') {
    return (
      <group>
        <mesh position={[0, mesh.height / 2, 0]} onClick={onClick}>
          <cylinderGeometry args={[mesh.outer, mesh.outer, mesh.height, 32, 1, true]} />
          {material}
        </mesh>
        <mesh position={[0, mesh.height / 2, 0]} onClick={onClick}>
          <cylinderGeometry args={[mesh.inner, mesh.inner, mesh.height, 32, 1, true]} />
          {material}
        </mesh>
      </group>
    )
  }
  if (mesh.type === 'sphere') {
    return (
      <mesh position={mesh.position} onClick={onClick}>
        <sphereGeometry args={[mesh.radius, 32, 24, 0, Math.PI * 2, 0, mesh.hemisphere ? Math.PI / 2 : Math.PI]} />
        {material}
      </mesh>
    )
  }
  const geometry =
    mesh.kind === 'octahedron'
      ? new OctahedronGeometry(mesh.size / 1.6)
      : mesh.kind === 'dodecahedron'
        ? new DodecahedronGeometry(mesh.size / 1.4)
        : new IcosahedronGeometry(mesh.size / 1.4)
  return (
    <mesh position={[0, mesh.size / 2, 0]} onClick={onClick}>
      <primitive object={geometry} attach="geometry" />
      {material}
    </mesh>
  )
}

export default function ShapeModel({
  built,
  displayMode,
  showFaces,
  showEdges,
  showVertices,
  selected,
  unfold,
  clipPlanes,
  hideHandles,
  onSelect,
  onDragParam,
  orbitEnabled,
}: Props) {
  const { camera } = useThree()
  const opacity = displayMode === 'transparent' ? 0.38 : 1
  const wireframe = displayMode === 'wireframe'
  const highlight = (part: PartId, fallback: string) => (selected === part ? '#F59E0B' : fallback)
  const folded = unfold < 0.05
  const hiddenEdge = (a: Vec3, b: Vec3) => {
    const mx = (a[0] + b[0]) / 2
    const my = (a[1] + b[1]) / 2
    const mz = (a[2] + b[2]) / 2
    return mx * camera.position.x + my * (camera.position.y - 2) + mz * camera.position.z < 0
  }

  return (
    <group>
      {folded
        ? built.faces.map((face, index) => (
            <Face
              key={`f-${index}`}
              points={face.points}
              color={highlight(face.part, PART_COLORS[face.part])}
              opacity={opacity}
              visible={showFaces}
              wireframe={wireframe}
              clipPlanes={clipPlanes}
              onClick={() => onSelect(face.part)}
            />
          ))
        : built.faces.map((face, index) => (
            <Face
              key={`n-${index}`}
              points={face.points.map((point) => [point[0] * (1 + unfold), 0.02 * index, point[2] * (1 + unfold) + unfold * 4] as Vec3)}
              color={highlight(face.part, PART_COLORS[face.part])}
              opacity={opacity}
              visible={showFaces}
              wireframe={wireframe}
              clipPlanes={clipPlanes}
              onClick={() => onSelect(face.part)}
            />
          ))}
      {folded
        ? built.meshes.map((mesh, index) => (
            <MeshItem
              key={`m-${index}`}
              mesh={mesh}
              color={highlight(mesh.part, PART_COLORS[mesh.part])}
              opacity={opacity}
              wireframe={wireframe}
              clipPlanes={clipPlanes}
              onClick={() => onSelect(mesh.part)}
            />
          ))
        : null}
      {showEdges
        ? built.edges.map((edge, index) => {
            const hidden = edge.dashed || hiddenEdge(edge.a, edge.b)
            return (
            <Line
              key={`e-${index}`}
              points={[edge.a, edge.b]}
              color={highlight(edge.part, hidden ? '#94A3B8' : PART_COLORS[edge.part])}
              lineWidth={selected === edge.part ? 4 : 2.4}
              dashed={hidden}
              dashSize={0.2}
              gapSize={0.12}
              onClick={(event) => {
                event.stopPropagation()
                onSelect(edge.part)
              }}
            />
            )
          })
        : null}
      {showVertices
        ? built.vertices.map((point, index) => (
            <mesh
              key={`v-${index}`}
              position={point}
              onClick={(event) => {
                event.stopPropagation()
                onSelect('vertex')
              }}
            >
              <sphereGeometry args={[0.12, 12, 12]} />
              <meshStandardMaterial color={highlight('vertex', PART_COLORS.vertex)} />
            </mesh>
          ))
        : null}
      {hideHandles
        ? null
        : built.handles.map((handle) => (
            <mesh
              key={handle.param}
              position={handle.position}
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
                const next =
                  handle.param === 'height' || handle.param === 'size'
                    ? event.point.y
                    : handle.param === 'radius' || handle.param === 'side'
                      ? Math.hypot(event.point.x, event.point.z)
                      : event.point.y
                onDragParam(handle.param, next)
              }}
            >
              <sphereGeometry args={[0.22, 16, 16]} />
              <meshStandardMaterial color={handle.color} />
            </mesh>
          ))}
    </group>
  )
}
