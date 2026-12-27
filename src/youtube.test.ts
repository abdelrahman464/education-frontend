import { describe, expect, it } from 'vitest'
import { extractYoutubeId } from './youtube'

describe('extractYoutubeId', () => {
  it('reads a watch URL', () => {
    expect(extractYoutubeId('https://www.youtube.com/watch?v=abcdefghijk')).toBe('abcdefghijk')
  })
})
