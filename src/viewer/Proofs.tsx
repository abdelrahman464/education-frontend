import { Line } from '@react-three/drei'
import { useMemo } from 'react'
import { DoubleSide } from 'three'
import { polygonRadius, regularPolygon } from './builders'
import type { ShapeParams, Vec3 } from './types'

function Face({ points, color }: { points: Vec3[]; color: string }) {
  const positions = useMemo(() => {
    const triangles: number[] = []
    for (let i = 1; i < points.length - 1; i += 1) {
      triangles.push(...points[0], ...points[i], ...points[i + 1])
    }
    return new Float32Array(triangles)
  }, [points])
  return (
    <mesh>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <meshStandardMaterial color={color} transparent opacity={0.82} side={DoubleSide} />
    </mesh>
  )
}

function Tetra({ points, color, offset }: { points: Vec3[]; color: string; offset: Vec3 }) {
  const moved = points.map((point) => [point[0] + offset[0], point[1] + offset[1], point[2] + offset[2]] as Vec3)
  const faces: Vec3[][] = [
    [moved[0], moved[1], moved[2]],
    [moved[0], moved[1], moved[3]],
    [moved[0], moved[2], moved[3]],
    [moved[1], moved[2], moved[3]],
  ]
  return (
    <group>
      {faces.map((face, index) => (
        <Face key={index} points={face} color={color} />
      ))}
    </group>
  )
}

export function PrismSplit({ params, progress }: { params: ShapeParams; progress: number }) {
  const radius = polygonRadius(3, params.side)
  const base = regularPolygon(3, radius, 0)
  const top = regularPolygon(3, radius, params.height)
  const tets: Array<{ points: Vec3[]; color: string; dir: Vec3 }> = [
    { points: [base[0], base[1], base[2], top[0]], color: '#17756F', dir: [-2.4, 0.2, -1.2] },
    { points: [base[1], base[2], top[0], top[1]], color: '#4A7FB5', dir: [2.4, 0.4, -0.6] },
    { points: [base[2], top[0], top[1], top[2]], color: '#D97706', dir: [0, 0.3, 2.6] },
  ]
  return (
    <group>
      {tets.map((tet, index) => (
        <Tetra
          key={index}
          points={tet.points}
          color={tet.color}
          offset={[tet.dir[0] * progress, tet.dir[1] * progress, tet.dir[2] * progress]}
        />
      ))}
    </group>
  )
}

export function ConeFill({ params, progress }: { params: ShapeParams; progress: number }) {
  const fills = progress * 3
  const current = fills % 1
  const completed = Math.min(3, Math.floor(fills))
  const level = completed >= 3 ? 1 : current
  return (
    <group>
      <mesh position={[0, params.height / 2, 0]}>
        <cylinderGeometry args={[params.radius, params.radius, params.height, 32, 1, true]} />
        <meshStandardMaterial color="#1B304F" transparent opacity={0.18} side={DoubleSide} />
      </mesh>
      <mesh position={[0, (params.height * level) / 2, 0]}>
        <cylinderGeometry args={[params.radius * 0.98, params.radius * 0.98, Math.max(0.04, params.height * level), 32]} />
        <meshStandardMaterial color="#17756F" transparent opacity={0.55} />
      </mesh>
      <mesh position={[params.radius * 3.2, params.height / 2, 0]}>
        <coneGeometry args={[params.radius, params.height, 32]} />
        <meshStandardMaterial color="#D97706" transparent opacity={0.85} />
      </mesh>
    </group>
  )
}

export function CylinderUnroll({ params, progress }: { params: ShapeParams; progress: number }) {
  const width = 2 * Math.PI * params.radius
  return (
    <group>
      <mesh position={[0, params.height / 2, 0]} rotation={[0, progress * Math.PI, 0]}>
        <cylinderGeometry args={[params.radius, params.radius, params.height, 32, 1, true]} />
        <meshStandardMaterial color="#4A7FB5" transparent opacity={1 - progress * 0.75} side={DoubleSide} />
      </mesh>
      <mesh position={[params.radius + 1.2 + (width / 2) * progress, params.height / 2, 0]}>
        <planeGeometry args={[Math.max(0.05, width * progress), params.height]} />
        <meshStandardMaterial color="#17756F" side={DoubleSide} />
      </mesh>
    </group>
  )
}

export function RevolutionSweep({
  params,
  kind,
  progress,
}: {
  params: ShapeParams
  kind: 'rectangle' | 'triangle' | 'semicircle'
  progress: number
}) {
  const radius = params.radius
  const height = params.height ?? radius
  const angle = progress * Math.PI * 2
  const profile: Vec3[] =
    kind === 'rectangle'
      ? [
          [0, 0, 0],
          [radius, 0, 0],
          [radius, height, 0],
          [0, height, 0],
        ]
      : kind === 'triangle'
        ? [
            [0, 0, 0],
            [radius, 0, 0],
            [0, height, 0],
          ]
        : Array.from({ length: 17 }, (_, index) => {
            const t = -Math.PI / 2 + (index * Math.PI) / 16
            return [Math.cos(t) * radius, radius + Math.sin(t) * radius, 0] as Vec3
          })
  return (
    <group>
      <Line points={profile} color="#D97706" lineWidth={3} />
      <group rotation={[0, angle, 0]}>
        <Line points={profile} color="#17756F" lineWidth={4} />
        {kind !== 'semicircle' ? (
          <mesh position={[radius / 2, height / 2, 0]}>
            <planeGeometry args={[radius, height]} />
            <meshStandardMaterial color="#4A7FB5" transparent opacity={0.35} side={DoubleSide} />
          </mesh>
        ) : (
          <mesh>
            <circleGeometry args={[radius, 24]} />
            <meshStandardMaterial color="#4A7FB5" transparent opacity={0.35} side={DoubleSide} />
          </mesh>
        )}
      </group>
      {kind === 'rectangle' ? (
        <mesh position={[0, height / 2, 0]}>
          <cylinderGeometry args={[radius, radius, height, 32, 1, true]} />
          <meshStandardMaterial color="#17756F" transparent opacity={0.2 + progress * 0.45} side={DoubleSide} />
        </mesh>
      ) : null}
      {kind === 'triangle' ? (
        <mesh position={[0, height / 2, 0]}>
          <coneGeometry args={[radius, height, 32]} />
          <meshStandardMaterial color="#17756F" transparent opacity={0.2 + progress * 0.45} />
        </mesh>
      ) : null}
      {kind === 'semicircle' ? (
        <mesh position={[0, radius, 0]}>
          <sphereGeometry args={[radius, 32, 24]} />
          <meshStandardMaterial color="#17756F" transparent opacity={0.2 + progress * 0.45} />
        </mesh>
      ) : null}
    </group>
  )
}

export function proofCaption(kind: string, progress: number) {
  if (kind === 'prismSplit') {
    return 'المنشور الثلاثي ينقسم إلى ثلاثة أهرام متساوية الحجم.'
  }
  if (kind === 'coneFill') {
    const fills = Math.min(3, Math.floor(progress * 3) + (progress >= 1 ? 0 : 1))
    return `المخروط يملأ الأسطوانة ${fills} من ٣ مرات إذا تساوى نصف القطر والارتفاع.`
  }
  if (kind === 'cylinderUnroll') {
    return 'السطح الجانبي للأسطوانة ينفرد ليصبح مستطيلاً عرضه محيط القاعدة.'
  }
  if (kind.startsWith('revolution')) {
    return 'الشكل المستوي يدور حول المحور فيتكوّن المجسم الدوراني.'
  }
  return ''
}
