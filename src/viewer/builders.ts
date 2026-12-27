import { formatCm } from './geometry'
import type { BuiltShape, PartId, ShapeParams, Vec3 } from './types'

export function regularPolygon(n: number, radius: number, y: number, rotate = 0): Vec3[] {
  return Array.from({ length: n }, (_, index) => {
    const angle = rotate + (index * 2 * Math.PI) / n - Math.PI / 2
    return [Math.cos(angle) * radius, y, Math.sin(angle) * radius]
  })
}

export function polygonRadius(n: number, side: number) {
  return side / (2 * Math.sin(Math.PI / n))
}

export function polygonArea(n: number, side: number) {
  return (n * side * side) / (4 * Math.tan(Math.PI / n))
}

function faceFrom(points: Vec3[], part: PartId) {
  return { points, part }
}

function edgesFrom(points: Vec3[], part: PartId, closed = true) {
  const edges = []
  const last = closed ? points.length : points.length - 1
  for (let i = 0; i < last; i += 1) {
    edges.push({ a: points[i], b: points[(i + 1) % points.length], part })
  }
  return edges
}

export function buildPrism(params: ShapeParams, sides: number, oblique = false): BuiltShape {
  const side = params.side
  const height = params.height
  const shift = oblique ? (params.shift ?? 2) : 0
  const radius = polygonRadius(sides, side)
  const base = regularPolygon(sides, radius, 0)
  const top = regularPolygon(sides, radius, height).map(
    (point) => [point[0] + shift, point[1], point[2]] as Vec3,
  )
  const faces = [
    faceFrom(base, 'base'),
    faceFrom([...top].reverse(), 'top'),
    ...base.map((point, index) =>
      faceFrom([point, base[(index + 1) % sides], top[(index + 1) % sides], top[index]], 'face'),
    ),
  ]
  return {
    vertices: [...base, ...top],
    faces,
    edges: [
      ...edgesFrom(base, 'base'),
      ...edgesFrom(top, 'top'),
      ...base.map((point, index) => ({ a: point, b: top[index], part: 'edge' as const })),
      { a: [0, 0, 0], b: [shift, height, 0], part: 'height', dashed: true },
    ],
    labels: [
      { part: 'base', position: [0, 0.2, radius + 0.4], text: `الضلع ${formatCm(side)} سم` },
      { part: 'height', position: [0.4, height / 2, 0], text: `الارتفاع ${formatCm(height)} سم` },
    ],
    meshes: [],
    handles: [
      { param: 'height', position: [shift, height, 0], color: '#D97706' },
      { param: 'side', position: [0, 0.05, radius], color: '#17756F' },
    ],
  }
}

export function buildPyramid(params: ShapeParams, sides: number, oblique = false): BuiltShape {
  const side = params.side
  const height = params.height
  const shift = oblique ? (params.shift ?? 2) : 0
  const radius = polygonRadius(sides, side)
  const base = regularPolygon(sides, radius, 0)
  const apex: Vec3 = [shift, height, 0]
  const slantPoint = [
    (base[0][0] + base[1][0]) / 2,
    0,
    (base[0][2] + base[1][2]) / 2,
  ] as Vec3
  return {
    vertices: [...base, apex],
    faces: [
      faceFrom(base, 'base'),
      ...base.map((point, index) => faceFrom([apex, point, base[(index + 1) % sides]], 'face')),
    ],
    edges: [
      ...edgesFrom(base, 'base'),
      ...base.map((point) => ({ a: apex, b: point, part: 'edge' as const })),
      { a: [0, 0, 0], b: apex, part: 'height', dashed: true },
      { a: apex, b: slantPoint, part: 'slant' },
    ],
    labels: [
      { part: 'base', position: [0, 0.2, radius + 0.4], text: `الضلع ${formatCm(side)} سم` },
      { part: 'height', position: [0.4, height / 2, 0], text: `الارتفاع ${formatCm(height)} سم` },
      { part: 'apex', position: [shift, height + 0.5, 0], text: 'رأس الهرم' },
    ],
    meshes: [],
    handles: [
      { param: 'height', position: apex, color: '#D97706' },
      { param: 'side', position: [0, 0.05, radius], color: '#17756F' },
    ],
  }
}

export function buildBox(params: ShapeParams, cube = false): BuiltShape {
  const length = cube ? params.side : params.length
  const width = cube ? params.side : params.width
  const height = cube ? params.side : params.height
  const x = length / 2
  const z = width / 2
  const b: Vec3[] = [
    [-x, 0, -z],
    [x, 0, -z],
    [x, 0, z],
    [-x, 0, z],
  ]
  const t: Vec3[] = b.map((point) => [point[0], height, point[2]])
  return {
    vertices: [...b, ...t],
    faces: [
      faceFrom(b, 'base'),
      faceFrom([...t].reverse(), 'top'),
      faceFrom([b[0], b[1], t[1], t[0]], 'face'),
      faceFrom([b[1], b[2], t[2], t[1]], 'face'),
      faceFrom([b[2], b[3], t[3], t[2]], 'face'),
      faceFrom([b[3], b[0], t[0], t[3]], 'face'),
    ],
    edges: [
      ...edgesFrom(b, 'base'),
      ...edgesFrom(t, 'top'),
      ...b.map((point, index) => ({ a: point, b: t[index], part: 'edge' as const })),
      { a: [0, 0, 0], b: [0, height, 0], part: 'height', dashed: true },
    ],
    labels: [
      { part: 'base', position: [0, 0.2, z + 0.4], text: cube ? `الضلع ${formatCm(length)} سم` : `الطول ${formatCm(length)} سم` },
      { part: 'height', position: [0.4, height / 2, 0], text: `الارتفاع ${formatCm(height)} سم` },
    ],
    meshes: [],
    handles: [{ param: cube ? 'side' : 'height', position: [0, height, 0], color: '#D97706' }],
  }
}

export function buildFrustumPyramid(params: ShapeParams): BuiltShape {
  const sides = 4
  const bottom = regularPolygon(sides, polygonRadius(sides, params.side), 0)
  const top = regularPolygon(sides, polygonRadius(sides, params.topSide), params.height)
  return {
    vertices: [...bottom, ...top],
    faces: [
      faceFrom(bottom, 'base'),
      faceFrom([...top].reverse(), 'top'),
      ...bottom.map((point, index) =>
        faceFrom(
          [point, bottom[(index + 1) % sides], top[(index + 1) % sides], top[index]],
          'face',
        ),
      ),
    ],
    edges: [
      ...edgesFrom(bottom, 'base'),
      ...edgesFrom(top, 'top'),
      ...bottom.map((point, index) => ({ a: point, b: top[index], part: 'edge' as const })),
      { a: [0, 0, 0], b: [0, params.height, 0], part: 'height', dashed: true },
    ],
    labels: [
      { part: 'height', position: [0.4, params.height / 2, 0], text: `الارتفاع ${formatCm(params.height)} سم` },
    ],
    meshes: [],
    handles: [{ param: 'height', position: [0, params.height, 0], color: '#D97706' }],
  }
}

export function buildPlatonic(kind: 'octahedron' | 'dodecahedron' | 'icosahedron', size: number): BuiltShape {
  return {
    vertices: [],
    faces: [],
    edges: [],
    labels: [{ part: 'face', position: [0, size + 0.4, 0], text: `المقياس ${formatCm(size)} سم` }],
    meshes: [{ type: 'platonic', kind, size, part: 'face' }],
    handles: [{ param: 'size', position: [0, size, 0], color: '#D97706' }],
  }
}

export function buildCylinderLike(params: ShapeParams, hollow = false): BuiltShape {
  const radius = params.radius
  const height = params.height
  const inner = hollow ? params.innerRadius : 0
  return {
    vertices: [],
    faces: [],
    edges: [
      { a: [0, 0, 0], b: [0, height, 0], part: 'height', dashed: true },
      { a: [0, 0, 0], b: [radius, 0, 0], part: 'radius' },
      { a: [-radius, 0, 0], b: [radius, 0, 0], part: 'diameter' },
    ],
    labels: [
      { part: 'radius', position: [radius / 2, 0.3, 0], text: `نق ${formatCm(radius)} سم` },
      { part: 'height', position: [0.4, height / 2, 0], text: `الارتفاع ${formatCm(height)} سم` },
    ],
    meshes: hollow
      ? [{ type: 'tube', inner, outer: radius, height, part: 'face' }]
      : [{ type: 'cylinder', radius, height, position: [0, height / 2, 0], part: 'face' }],
    handles: [
      { param: 'height', position: [0, height, 0], color: '#D97706' },
      { param: 'radius', position: [radius, 0.1, 0], color: '#7C3AED' },
    ],
  }
}

export function buildConeLike(params: ShapeParams, frustum = false): BuiltShape {
  const radius = params.radius
  const height = params.height
  const top = frustum ? params.topRadius : 0
  return {
    vertices: frustum ? [] : [[0, height, 0]],
    faces: [],
    edges: [
      { a: [0, 0, 0], b: [0, height, 0], part: 'height', dashed: true },
      { a: [0, 0, 0], b: [radius, 0, 0], part: 'radius' },
      { a: [radius, 0, 0], b: [top, height, 0], part: 'slant' },
    ],
    labels: [
      { part: 'radius', position: [radius / 2, 0.3, 0], text: `نق ${formatCm(radius)} سم` },
      { part: 'height', position: [0.4, height / 2, 0], text: `الارتفاع ${formatCm(height)} سم` },
    ],
    meshes: frustum
      ? [{ type: 'frustum', radius, topRadius: top, height, part: 'face' }]
      : [{ type: 'cone', radius, height, position: [0, height / 2, 0], part: 'face' }],
    handles: [
      { param: 'height', position: [0, height, 0], color: '#D97706' },
      { param: 'radius', position: [radius, 0.1, 0], color: '#7C3AED' },
    ],
  }
}

export function buildSphereLike(params: ShapeParams, hemisphere = false): BuiltShape {
  const radius = params.radius
  return {
    vertices: [],
    faces: [],
    edges: [
      { a: [0, hemisphere ? 0 : -radius, 0], b: [0, radius, 0], part: 'axis', dashed: true },
      { a: [0, 0, 0], b: [radius, 0, 0], part: 'radius' },
      { a: [-radius, 0, 0], b: [radius, 0, 0], part: 'diameter' },
    ],
    labels: [
      { part: 'radius', position: [radius / 2, 0.3, 0], text: `نق ${formatCm(radius)} سم` },
      { part: 'diameter', position: [0, -0.4, 0], text: `القطر ${formatCm(radius * 2)} سم` },
    ],
    meshes: [
      {
        type: 'sphere',
        radius,
        position: [0, hemisphere ? 0 : radius, 0],
        part: 'face',
        hemisphere,
      },
    ],
    handles: [{ param: 'radius', position: [radius, hemisphere ? 0 : radius, 0], color: '#7C3AED' }],
  }
}

export function buildComposite(params: ShapeParams, kind: 'coneOnCylinder' | 'hemisphereOnCylinder'): BuiltShape {
  const radius = params.radius
  const height = params.height
  const extra = params.extra ?? 3
  const meshes: BuiltShape['meshes'] = [
    { type: 'cylinder', radius, height, position: [0, height / 2, 0], part: 'base' },
  ]
  if (kind === 'coneOnCylinder') {
    meshes.push({ type: 'cone', radius, height: extra, position: [0, height + extra / 2, 0], part: 'face' })
  } else {
    meshes.push({
      type: 'sphere',
      radius,
      position: [0, height, 0],
      part: 'top',
      hemisphere: true,
    })
  }
  return {
    vertices: [],
    faces: [],
    edges: [
      { a: [0, 0, 0], b: [0, height, 0], part: 'height', dashed: true },
      { a: [0, 0, 0], b: [radius, 0, 0], part: 'radius' },
    ],
    labels: [
      { part: 'radius', position: [radius / 2, 0.3, 0], text: `نق ${formatCm(radius)} سم` },
      { part: 'height', position: [0.4, height / 2, 0], text: `الارتفاع ${formatCm(height)} سم` },
    ],
    meshes,
    handles: [{ param: 'height', position: [0, height, 0], color: '#D97706' }],
  }
}

export function buildRevolution(params: ShapeParams, kind: 'rectangle' | 'triangle' | 'semicircle'): BuiltShape {
  if (kind === 'rectangle') {
    return buildCylinderLike({ radius: params.radius, height: params.height })
  }
  if (kind === 'triangle') {
    return buildConeLike({ radius: params.radius, height: params.height })
  }
  return buildSphereLike({ radius: params.radius })
}

export function buildLines(kind: 'parallel' | 'intersecting' | 'skew' | 'perpendicular'): BuiltShape {
  const a1: Vec3 = [-4, 1, -2]
  const a2: Vec3 = [4, 1, -2]
  let b1: Vec3 = [-4, 3, 2]
  let b2: Vec3 = [4, 3, 2]
  if (kind === 'intersecting') {
    b1 = [-3, 1, 3]
    b2 = [3, 1, -3]
  }
  if (kind === 'skew') {
    b1 = [-3, 3, 3]
    b2 = [3, 3, -1]
  }
  if (kind === 'perpendicular') {
    b1 = [0, 1, -4]
    b2 = [0, 1, 4]
  }
  return {
    vertices: [a1, a2, b1, b2],
    faces: [],
    edges: [
      { a: a1, b: a2, part: 'line' },
      { a: b1, b: b2, part: 'axis' },
    ],
    labels: [
      { part: 'line', position: [0, 1.4, -2], text: 'المستقيم ل' },
      { part: 'axis', position: [0, kind === 'parallel' ? 3.4 : 1.6, 2], text: 'المستقيم م' },
    ],
    meshes: [],
    handles: [],
  }
}

export function buildPlanes(kind: 'parallel' | 'intersecting' | 'dihedral', angle = 60): BuiltShape {
  const plane = (y: number, tilt = 0): Vec3[] => {
    const rad = (tilt * Math.PI) / 180
    return [
      [-4, y, -3],
      [4, y, -3],
      [4, y + Math.sin(rad) * 6, -3 + Math.cos(rad) * 6],
      [-4, y + Math.sin(rad) * 6, -3 + Math.cos(rad) * 6],
    ]
  }
  const first = plane(1, 0)
  const second = kind === 'parallel' ? plane(4, 0) : plane(1, kind === 'dihedral' ? angle : 70)
  return {
    vertices: [...first, ...second],
    faces: [
      faceFrom(first, 'plane'),
      faceFrom(second, 'top'),
    ],
    edges: [...edgesFrom(first, 'plane'), ...edgesFrom(second, 'top')],
    labels: [
      { part: 'plane', position: [0, 1.3, 0], text: 'المستوى أ' },
      { part: 'top', position: [0, kind === 'parallel' ? 4.3 : 2.4, 2], text: 'المستوى ب' },
    ],
    meshes: [],
    handles: kind === 'dihedral' ? [{ param: 'angle', position: [0, 2, 2], color: '#D97706' }] : [],
  }
}
