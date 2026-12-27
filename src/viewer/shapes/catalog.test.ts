import { describe, expect, it } from 'vitest'
import { catalog, catalogMap } from './catalog'

describe('shape catalog', () => {
  it('includes the reference-site shapes and the extra required solids', () => {
    const ids = catalog.map((shape) => shape.id)
    for (const id of [
      'cube',
      'cuboid',
      'squarePyramid',
      'cone',
      'cylinder',
      'sphere',
      'triangularPrism',
      'tetrahedron',
      'skewLines',
      'hexagonalPrism',
      'pyramidFrustum',
      'hollowCylinder',
      'coneFrustum',
      'hemisphere',
      'octahedron',
      'dodecahedron',
      'icosahedron',
      'coneOnCylinder',
      'revolutionRectangle',
      'dihedral',
    ]) {
      expect(ids).toContain(id)
    }
  })

  it('computes cube and cylinder volumes', () => {
    expect(catalogMap.cube.compute({ side: 3 }).volume).toBe(27)
    expect(catalogMap.cylinder.compute({ radius: 2, height: 5 }).volume).toBeCloseTo(Math.PI * 20)
  })
})
