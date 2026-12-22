import { describe, expect, it } from 'vitest'
import { checkColours } from '.'
import type { CollectionChoices, ColourUse, Token } from './types'

function token(id: string, changes: Partial<Token> = {}): Token {
  return { id, name: id, collectionKey: 'theme', isRemote: false, pointsTo: [], scopes: ['ALL_SCOPES'], ...changes }
}

function use(id: string, tokenId: string | null): ColourUse {
  return { id, property: 'fill', hex: '0F7A5F', tokenId }
}

function kindOf(subject: Token, others: Token[] = [], choices: CollectionChoices = {}) {
  return checkColours({ tokens: [subject, ...others], choices, uses: [] }).kinds.get(subject.id)
}

const pointer = token('pointer', { collectionKey: 'other', pointsTo: ['subject'] })
const alias = { pointsTo: ['target'] }
const scaled = { name: 'action/500' }

describe('each step of the token rule', () => {
  it.each([
    ['1 a Base choice', kindOf(token('subject'), [], { theme: 'base' }), 'base'],
    ['1 a Role choice', kindOf(token('subject'), [], { theme: 'role' }), 'role'],
    ['2 points to another token', kindOf(token('subject', alias)), 'role'],
    ['3 another token points to it', kindOf(token('subject'), [pointer]), 'base'],
    ['4 the name ends in a scale step', kindOf(token('subject', scaled)), 'base'],
    ['5 nothing matches', kindOf(token('subject')), 'unknown'],
    ['5 an Auto choice decides nothing', kindOf(token('subject'), [], { theme: 'auto' }), 'unknown'],
    ['5 a choice for another collection', kindOf(token('subject'), [], { other: 'base' }), 'unknown'],
  ])('%s', (_step, kind, expected) => {
    expect(kind).toBe(expected)
  })
})

describe('two steps that both match', () => {
  it.each([
    ['1 before 2', kindOf(token('subject', alias), [], { theme: 'base' }), 'base'],
    ['1 before 3', kindOf(token('subject'), [pointer], { theme: 'role' }), 'role'],
    ['1 before 4', kindOf(token('subject', scaled), [], { theme: 'role' }), 'role'],
    ['2 before 3', kindOf(token('subject', alias), [pointer]), 'role'],
    ['2 before 4', kindOf(token('subject', { ...alias, ...scaled })), 'role'],
    ['3 and 4 agree', kindOf(token('subject', scaled), [pointer]), 'base'],
  ])('%s', (_pair, kind, expected) => {
    expect(kind).toBe(expected)
  })
})

describe('mistakes', () => {
  it('keep the order of the uses', () => {
    const { mistakes } = checkColours({
      tokens: [token('blue', { name: 'blue/500' }), token('role', { pointsTo: ['blue'] })],
      choices: {},
      uses: [use('first', null), use('second', 'blue'), use('third', 'role'), use('fourth', null)],
    })

    expect(mistakes).toEqual([
      { useId: 'first', kind: 'raw', tokenName: null },
      { useId: 'second', kind: 'base', tokenName: 'blue/500' },
      { useId: 'fourth', kind: 'raw', tokenName: null },
    ])
  })
})

describe('unknown tokens', () => {
  it('counts a token that could not be read once, and does not list it', () => {
    const result = checkColours({ tokens: [], choices: {}, uses: [use('first', 'gone'), use('second', 'gone')] })

    expect(result.mistakes).toEqual([])
    expect(result.unknownTokenIds).toEqual(['gone'])
  })

  it('counts a file token always, and a library token only when a layer uses it', () => {
    const tokens = [token('local'), token('used', { isRemote: true }), token('unused', { isRemote: true })]
    const { unknownTokenIds } = checkColours({ tokens, choices: {}, uses: [use('first', 'used'), use('second', 'local')] })

    expect(unknownTokenIds).toEqual(['local', 'used'])
  })
})
