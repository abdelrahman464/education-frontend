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

  it('builds the cone and dihedral from their default measurements', () => {
    const cone = catalogMap.cone
    const coneMetrics = cone.compute(cone.defaults)
    const coneBuilt = cone.build(cone.defaults, coneMetrics)
    expect(coneBuilt.meshes[0]).toMatchObject({ type: 'cone', radius: 3, height: 6 })
    expect(cone.formulas(cone.defaults, coneMetrics).length).toBeGreaterThan(0)

    const dihedral = catalogMap.dihedral
    const dihedralMetrics = dihedral.compute(dihedral.defaults)
    const dihedralBuilt = dihedral.build(dihedral.defaults, dihedralMetrics)
    expect(dihedralBuilt.faces).toHaveLength(2)
    expect(dihedralBuilt.faces.every((face) => face.points.every((point) => point.every(Number.isFinite)))).toBe(
      true,
    )
    expect(dihedral.formulas(dihedral.defaults, dihedralMetrics)[0]?.parts[0]?.text).toContain('60')
  })
})
