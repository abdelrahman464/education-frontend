import type { GuidedStep, ShapeMetrics, ShapeParamDef, ShapeParams } from '../types'

export const squarePyramidParams: ShapeParamDef[] = [
  { key: 'side', label: 'ضلع القاعدة', min: 2, max: 16, step: 0.5 },
  { key: 'height', label: 'الارتفاع', min: 2, max: 16, step: 0.5 },
]

export const squarePyramidDefaults: ShapeParams = {
  side: 6,
  height: 4,
}

export function computeSquarePyramid(params: ShapeParams): ShapeMetrics {
  const side = params.side
  const height = params.height
  const slant = Math.sqrt(height * height + (side / 2) * (side / 2))
  const baseArea = side * side
  const lateralArea = 0.5 * (4 * side) * slant
  return {
    slant,
    baseArea,
    lateralArea,
    totalArea: lateralArea + baseArea,
    volume: (baseArea * height) / 3,
  }
}

export const squarePyramidSteps: GuidedStep[] = [
  {
    id: 'parts',
    title: 'أجزاء الهرم',
    caption: 'هذا هرم رباعي منتظم: قاعدته مربع، وأوجهه الجانبية مثلثات تلتقي في رأس واحد.',
    camera: [9, 6, 9],
    highlight: ['base', 'face', 'apex', 'vertex'],
  },
  {
    id: 'height',
    title: 'الارتفاع',
    caption: 'الارتفاع هو العمود النازل من الرأس إلى مركز القاعدة، وليس الحرف المائل.',
    camera: [10, 3, 0.2],
    highlight: ['height', 'apex'],
  },
  {
    id: 'slant',
    title: 'الارتفاع الجانبي',
    caption: 'الارتفاع الجانبي يصل من الرأس إلى منتصف ضلع القاعدة. مع الارتفاع ونصف الضلع يتكوّن مثلث قائم.',
    camera: [0.2, 3, 10],
    highlight: ['slant', 'height'],
    showTriangle: true,
  },
  {
    id: 'area',
    title: 'المساحة',
    caption: 'المساحة الجانبية = ½ × محيط القاعدة × الارتفاع الجانبي. المساحة الكلية = الجانبية + مساحة القاعدة.',
    camera: [8, 8, 8],
    highlight: ['face', 'base', 'slant'],
  },
  {
    id: 'volume',
    title: 'الحجم',
    caption: 'الحجم = ⅓ × مساحة القاعدة × الارتفاع.',
    camera: [9, 5, 7],
    highlight: ['base', 'height'],
  },
]

export const PART_COLORS: Record<string, string> = {
  vertex: '#1B304F',
  edge: '#1B304F',
  face: '#4A7FB5',
  base: '#17756F',
  height: '#D97706',
  slant: '#C2410C',
  apex: '#1B304F',
}

export const PART_LABELS: Record<string, string> = {
  vertex: 'رأس',
  edge: 'حرف',
  face: 'وجه جانبي',
  base: 'القاعدة',
  height: 'الارتفاع',
  slant: 'الارتفاع الجانبي',
  apex: 'رأس الهرم',
}
