import { describe, expect, it } from 'vitest'
import { computeSquarePyramid } from './squarePyramid'

describe('square pyramid formulas', () => {
  it('matches the textbook 6-4-5 example', () => {
    const metrics = computeSquarePyramid({ side: 6, height: 4 })
    expect(metrics.baseArea).toBe(36)
    expect(metrics.slant).toBeCloseTo(5)
    expect(metrics.lateralArea).toBeCloseTo(60)
    expect(metrics.totalArea).toBeCloseTo(96)
    expect(metrics.volume).toBeCloseTo(48)
  })

  it('updates instantly when a dimension changes', () => {
    const metrics = computeSquarePyramid({ side: 8, height: 6 })
    expect(metrics.baseArea).toBe(64)
    expect(metrics.volume).toBeCloseTo(128)
    expect(metrics.slant).toBeCloseTo(Math.sqrt(36 + 16))
  })
})
