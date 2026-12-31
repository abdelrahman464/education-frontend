import type { BuiltShape, MeshPart, ShapeParams, Vec3 } from './types'

function consider(range: { min: number; max: number }, y: number) {
  range.min = Math.min(range.min, y)
  range.max = Math.max(range.max, y)
}

function meshRange(mesh: MeshPart, range: { min: number; max: number }) {
  if (mesh.type === 'sphere') {
    consider(range, mesh.position[1] - (mesh.hemisphere ? 0 : mesh.radius))
    consider(range, mesh.position[1] + mesh.radius)
    return
  }
  if (mesh.type === 'platonic') {
    consider(range, 0)
    consider(range, mesh.size)
    return
  }
  if (mesh.type === 'cylinder' || mesh.type === 'cone') {
    consider(range, mesh.position[1] - mesh.height / 2)
    consider(range, mesh.position[1] + mesh.height / 2)
    return
  }
  consider(range, 0)
  consider(range, mesh.height)
}

export function solidExtent(built: BuiltShape, params: ShapeParams) {
  const range = { min: Infinity, max: -Infinity }
  for (const vertex of built.vertices) {
    consider(range, vertex[1])
  }
  for (const face of built.faces) {
    for (const point of face.points) {
      consider(range, point[1])
    }
  }
  for (const mesh of built.meshes) {
    meshRange(mesh, range)
  }
  if (!Number.isFinite(range.min) || !Number.isFinite(range.max) || range.max - range.min < 0.01) {
    return { min: 0, max: params.height ?? params.size ?? (params.radius ?? 2) * 2 }
  }
  return range
}

export function sectionHeight(section: number, min: number, max: number) {
  return min + (max - min) * Math.min(1, Math.max(0, section))
}

function pushHit(hits: Vec3[], a: Vec3, b: Vec3, y: number) {
  if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) {
    return
  }
  const t = (y - a[1]) / (b[1] - a[1])
  hits.push([a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t])
}

function circleHits(hits: Vec3[], radius: number, y: number, cx = 0, cz = 0) {
  if (radius <= 0.02) {
    return
  }
  for (let i = 0; i < 32; i += 1) {
    const angle = (i * 2 * Math.PI) / 32
    hits.push([cx + Math.cos(angle) * radius, y, cz + Math.sin(angle) * radius])
  }
}

function meshHits(hits: Vec3[], mesh: MeshPart, y: number) {
  if (mesh.type === 'cylinder') {
    const bottom = mesh.position[1] - mesh.height / 2
    const top = mesh.position[1] + mesh.height / 2
    if (y >= bottom && y <= top) {
      circleHits(hits, mesh.radius, y, mesh.position[0], mesh.position[2])
    }
    return
  }
  if (mesh.type === 'cone') {
    const bottom = mesh.position[1] - mesh.height / 2
    const top = mesh.position[1] + mesh.height / 2
    if (y >= bottom && y <= top) {
      const t = (top - y) / mesh.height
      circleHits(hits, mesh.radius * t, y, mesh.position[0], mesh.position[2])
    }
    return
  }
  if (mesh.type === 'frustum') {
    if (y >= 0 && y <= mesh.height) {
      const t = y / mesh.height
      circleHits(hits, mesh.radius + (mesh.topRadius - mesh.radius) * t, y)
    }
    return
  }
  if (mesh.type === 'tube') {
    if (y >= 0 && y <= mesh.height) {
      circleHits(hits, mesh.outer, y)
      circleHits(hits, mesh.inner, y)
    }
    return
  }
  if (mesh.type === 'sphere') {
    const dy = y - mesh.position[1]
    if (Math.abs(dy) <= mesh.radius && (!mesh.hemisphere || y >= mesh.position[1])) {
      circleHits(hits, Math.sqrt(Math.max(0, mesh.radius * mesh.radius - dy * dy)), y)
    }
  }
}

function uniquePoints(points: Vec3[]) {
  const seen = new Set<string>()
  const next: Vec3[] = []
  for (const point of points) {
    const key = `${point[0].toFixed(3)}:${point[2].toFixed(3)}`
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    next.push(point)
  }
  return next
}

export function sectionPolygon(built: BuiltShape, y: number): Vec3[] {
  const hits: Vec3[] = []
  for (const face of built.faces) {
    for (let i = 0; i < face.points.length; i += 1) {
      pushHit(hits, face.points[i], face.points[(i + 1) % face.points.length], y)
    }
  }
  for (const mesh of built.meshes) {
    meshHits(hits, mesh, y)
  }
  const unique = uniquePoints(hits)
  if (unique.length < 3) {
    return unique
  }
  const cx = unique.reduce((sum, point) => sum + point[0], 0) / unique.length
  const cz = unique.reduce((sum, point) => sum + point[2], 0) / unique.length
  return unique.sort((a, b) => Math.atan2(a[2] - cz, a[0] - cx) - Math.atan2(b[2] - cz, b[0] - cx))
}
