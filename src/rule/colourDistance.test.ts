import { describe, expect, it } from 'vitest'
import { colourDistance } from './colourDistance'

describe('colourDistance', () => {
  it.each([
    ['FFFFFF', 'FAFAFA', 1.7],
    ['FFFFFF', 'F5F5F5', 3.5],
    ['C02F1D', 'C62828', 6.4],
    ['000000', '010101', 0.3],
    ['000000', '020202', 0.5],
    ['000000', 'FFFFFF', 100],
  ])('puts %s and %s %d apart, in either order', (hex, otherHex, distance) => {
    expect(colourDistance(hex, otherHex)).toBeCloseTo(distance, 1)
    expect(colourDistance(otherHex, hex)).toBeCloseTo(distance, 1)
  })

  it('is zero for the same colour in any letter case', () => {
    expect(colourDistance('0F7A5F', '0f7a5f')).toBe(0)
  })
})
