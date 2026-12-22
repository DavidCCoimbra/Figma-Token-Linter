import { describe, expect, it } from 'vitest'
import { nextIndex } from './nextIndex'

describe('nextIndex', () => {
  it('moves by one and stops at both ends', () => {
    expect([nextIndex('ArrowDown', 0, 3), nextIndex('ArrowDown', 2, 3)]).toEqual([1, 2])
    expect([nextIndex('ArrowUp', 2, 3), nextIndex('ArrowUp', 0, 3)]).toEqual([1, 0])
  })

  it('jumps to the ends, and ignores other keys', () => {
    expect([nextIndex('Home', 2, 3), nextIndex('End', 0, 3), nextIndex('Enter', 1, 3)]).toEqual([0, 2, null])
  })
})
