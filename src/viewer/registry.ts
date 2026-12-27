import { catalog, catalogMap, type CatalogShape } from './shapes/catalog'

export type ShapeDefinition = CatalogShape

export const shapeRegistry = catalogMap
export const shapeList = catalog

export function getShape(id: string): ShapeDefinition {
  const shape = shapeRegistry[id]
  if (!shape) {
    throw new Error(`Unknown shape: ${id}`)
  }
  return shape
}
