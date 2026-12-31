import { describe, expect, it } from 'vitest'
import { buildCylinderLike, buildPrism } from './builders'
import { sectionHeight, sectionPolygon, solidExtent } from './section'

describe('cross-section', () => {
  it('cuts a square prism into a 4-sided polygon', () => {
    const built = buildPrism({ side: 4, height: 6 }, 4)
    const extent = solidExtent(built, { side: 4, height: 6 })
    const polygon = sectionPolygon(built, sectionHeight(0.5, extent.min, extent.max))
    expect(polygon.length).toBeGreaterThanOrEqual(4)
  })

  it('cuts a cylinder into a circle', () => {
    const built = buildCylinderLike({ radius: 3, height: 8 })
    const polygon = sectionPolygon(built, 4)
    expect(polygon.length).toBeGreaterThanOrEqual(16)
  })
})
