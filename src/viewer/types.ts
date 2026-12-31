export type Vec3 = [number, number, number]

export type PartId =
  | 'vertex'
  | 'edge'
  | 'face'
  | 'base'
  | 'height'
  | 'slant'
  | 'apex'
  | 'radius'
  | 'diameter'
  | 'top'
  | 'axis'
  | 'line'
  | 'plane'

export type ShapeParamDef = {
  key: string
  label: string
  min: number
  max: number
  step: number
}

export type ShapeParams = Record<string, number>

export type GuidedStep = {
  id: string
  title: string
  caption: string
  camera: Vec3
  highlight: PartId[]
  showTriangle?: boolean
}

export type ShapeMetrics = {
  slant: number
  baseArea: number
  lateralArea: number
  totalArea: number
  volume: number
  extra?: Record<string, number>
}

export type FormulaLine = {
  parts: Array<{ text: string; part?: PartId }>
}

export type MeshPart =
  | {
      type: 'cylinder'
      radius: number
      height: number
      position: Vec3
      part: PartId
    }
  | {
      type: 'cone'
      radius: number
      height: number
      position: Vec3
      part: PartId
    }
  | {
      type: 'sphere'
      radius: number
      position: Vec3
      part: PartId
      hemisphere?: boolean
    }
  | {
      type: 'tube'
      inner: number
      outer: number
      height: number
      part: PartId
    }
  | {
      type: 'frustum'
      radius: number
      topRadius: number
      height: number
      part: PartId
    }
  | {
      type: 'platonic'
      kind: 'octahedron' | 'dodecahedron' | 'icosahedron'
      size: number
      part: PartId
    }

export type BuiltShape = {
  vertices: Vec3[]
  faces: Array<{ points: Vec3[]; part: PartId }>
  edges: Array<{ a: Vec3; b: Vec3; part: PartId; dashed?: boolean }>
  labels: Array<{ part: PartId; position: Vec3; text: string }>
  meshes: MeshPart[]
  handles: Array<{ param: string; position: Vec3; color: string }>
}

export type LessonSolid = {
  shapeId: string
  caption: string
  params: ShapeParams
  glbPath?: string
}

export type QuizAttachment = {
  kind: 'none' | 'image' | 'solid'
  imagePath?: string
  snapshotPath?: string
  shapeId?: string
  params?: ShapeParams
  display?: 'static' | 'rotatable'
  visibleLabels?: string[]
}

export const PART_COLORS: Record<PartId, string> = {
  vertex: '#1B304F',
  edge: '#1B304F',
  face: '#4A7FB5',
  base: '#17756F',
  height: '#D97706',
  slant: '#C2410C',
  apex: '#1B304F',
  radius: '#7C3AED',
  diameter: '#BE185D',
  top: '#0F766E',
  axis: '#D97706',
  line: '#1B304F',
  plane: '#4A7FB5',
}

export const PART_LABELS: Record<PartId, string> = {
  vertex: 'رأس',
  edge: 'حرف',
  face: 'وجه',
  base: 'القاعدة',
  height: 'الارتفاع',
  slant: 'الارتفاع الجانبي',
  apex: 'رأس المجسم',
  radius: 'نصف القطر',
  diameter: 'القطر',
  top: 'القاعدة العليا',
  axis: 'المحور',
  line: 'مستقيم',
  plane: 'مستوى',
}
