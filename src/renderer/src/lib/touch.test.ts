import { describe, expect, it } from 'vitest'
import { swipeDirection } from './touch'

describe('swipeDirection', () => {
  it('finger to the left goes forward, to the right goes back', () => {
    expect(swipeDirection(-120, 10, 200)).toBe(1)
    expect(swipeDirection(120, -10, 200)).toBe(-1)
  })
  it('ignores short, slow and mostly vertical strokes', () => {
    expect(swipeDirection(-30, 0, 100)).toBe(0)
    expect(swipeDirection(-200, 0, 1500)).toBe(0)
    expect(swipeDirection(-100, 80, 200)).toBe(0)
  })
})
