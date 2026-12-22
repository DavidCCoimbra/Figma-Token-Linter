import { describe, expect, it } from 'vitest'
import { makeFinding } from '../../tests/panelSamples'
import { listItems } from './listItems'

describe('listItems', () => {
  it('puts base tokens first, each kind under its heading', () => {
    const items = listItems([makeFinding('raw', { kind: 'raw' }), makeFinding('a'), makeFinding('b')])

    expect(items.map(({ type, key, count }) => [type, key, count])).toEqual([
      ['heading', 'base', 2],
      ['finding', 'a', 2],
      ['finding', 'b', 2],
      ['heading', 'raw', 1],
      ['finding', 'raw', 1],
    ])
  })

  it('leaves out the heading of a kind without findings', () => {
    expect(listItems([makeFinding('a')]).filter(({ type }) => type === 'heading')).toHaveLength(1)
  })
})
