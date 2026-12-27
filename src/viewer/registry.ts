import {
  computeSquarePyramid,
  squarePyramidDefaults,
  squarePyramidParams,
  squarePyramidSteps,
} from './shapes/squarePyramid'
import type { GuidedStep, ShapeMetrics, ShapeParamDef, ShapeParams } from './types'

export type ShapeDefinition = {
  id: string
  title: string
  params: ShapeParamDef[]
  defaults: ShapeParams
  compute: (params: ShapeParams) => ShapeMetrics
  steps: GuidedStep[]
}

export const shapeRegistry: Record<string, ShapeDefinition> = {
  squarePyramid: {
    id: 'squarePyramid',
    title: 'الهرم الرباعي المنتظم',
    params: squarePyramidParams,
    defaults: squarePyramidDefaults,
    compute: computeSquarePyramid,
    steps: squarePyramidSteps,
  },
}

export function getShape(id: string): ShapeDefinition {
  const shape = shapeRegistry[id]
  if (!shape) {
    throw new Error(`Unknown shape: ${id}`)
  }
  return shape
}
