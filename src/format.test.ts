import { describe, expect, it } from 'vitest'
import { formatDuration } from './format'

describe('formatDuration', () => {
  it('shows seconds, then minutes, then hours', () => {
    expect(formatDuration(9)).toBe('9 ث')
    expect(formatDuration(75)).toBe('1 د 15 ث')
    expect(formatDuration(3661)).toBe('1 س 1 د 1 ث')
  })
})
