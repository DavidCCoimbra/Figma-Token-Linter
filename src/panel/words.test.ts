import { describe, expect, it } from 'vitest'
import { legacyCollection } from '../../tests/panelSamples'
import { countOf, describeCollection, describeScope, formatCount, quote } from './words'

describe('words', () => {
  it('writes counts with separators and the right plural', () => {
    expect(formatCount(1480)).toBe('1,480')
    expect([0, 1, 1480].map((count) => countOf(count, 'layer'))).toEqual(['0 layers', '1 layer', '1,480 layers'])
  })

  it('names the scope', () => {
    expect(describeScope({ kind: 'page', name: 'Checkout' })).toBe('Checkout')
    expect(describeScope({ kind: 'selection', layers: 1 })).toBe('1 selected layer')
    expect(describeScope({ kind: 'selection', layers: 3 })).toBe('3 selected layers')
  })

  it('describes a collection by what it holds, and says when the user set it', () => {
    expect(describeCollection(legacyCollection)).toBe('3 base, 1 role, 2 not classified')
    expect(describeCollection({ ...legacyCollection, choice: 'role', base: 0, role: 6, unknown: 0 })).toBe('6 role, set by you')
  })

  it('quotes words without the spaces around them', () => {
    expect(quote(' 5 pm')).toBe('“5 pm”')
  })
})
