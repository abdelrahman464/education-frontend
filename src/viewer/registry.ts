import { catalog, catalogMap, type CatalogShape } from './shapes/catalog'

export type ShapeDefinition = CatalogShape

export const shapeRegistry = catalogMap
export const shapeList = catalog

const STUDY_SHAPE_IDS = [
  'parallelLines',
  'intersectingLines',
  'skewLines',
  'perpendicularLines',
  'parallelPlanes',
  'intersectingPlanes',
  'dihedral',
  'triangularPyramid',
  'squarePyramid',
  'triangularPrism',
  'squarePrism',
  'cone',
] as const

export const studyShapeList = STUDY_SHAPE_IDS.map((id) => catalogMap[id]).filter(
  (shape): shape is CatalogShape => Boolean(shape),
)

export function getShape(id: string): ShapeDefinition {
  const shape = shapeRegistry[id]
  if (!shape) {
    throw new Error(`Unknown shape: ${id}`)
  }
  return shape
}
