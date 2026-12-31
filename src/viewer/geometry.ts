import type { Vec3 } from './types'

export function pyramidPoints(side: number, height: number) {
  const s = side / 2
  const apex: Vec3 = [0, height, 0]
  const base: Vec3[] = [
    [-s, 0, -s],
    [s, 0, -s],
    [s, 0, s],
    [-s, 0, s],
  ]
  return { apex, base, center: [0, 0, 0] as Vec3 }
}

export function midpoint(a: Vec3, b: Vec3): Vec3 {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

export function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
}

export function formatCm(value: number, digits = 1) {
  if (!Number.isFinite(value)) {
    return '—'
  }
  const rounded = Number(value.toFixed(digits))
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(digits)
}
