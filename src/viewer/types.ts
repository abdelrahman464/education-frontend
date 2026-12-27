export type Vec3 = [number, number, number]

export type PartId =
  | 'vertex'
  | 'edge'
  | 'face'
  | 'base'
  | 'height'
  | 'slant'
  | 'apex'

export type ShapeParamDef = {
  key: string
  label: string
  min: number
  max: number
  step: number
}

export type ShapeParams = Record<string, number>

export type FormulaTerm = {
  id: string
  text: string
  part: PartId
}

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
}

export type LessonSolid = {
  shapeId: string
  caption: string
  params: ShapeParams
}
