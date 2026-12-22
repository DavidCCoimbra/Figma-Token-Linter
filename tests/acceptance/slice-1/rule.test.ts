import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { checkColours, suggestTokens } from '../../../src/rule'
import type { CollectionChoice, ColourUse } from '../../../src/rule/types'
import { toToken } from '../../fakeHost'
import { actionPrimary, anyTokens, green600, highlight, surfaceSuccess, textLink, tokens } from '../../samples'

function use(id: string, tokenId: string | null, hex = '0F7A5F'): ColourUse {
  return { id, property: 'fill', hex, tokenId }
}

const anyUses = (tokenIds: readonly string[]) =>
  fc
    .array(fc.option(fc.constantFrom(...tokenIds, 'none'), { nil: 'none' }), { maxLength: 12 })
    .map((picks) => picks.map((tokenId, index) => use(`use${String(index)}`, tokenId === 'none' ? null : tokenId)))

const anyFile = anyTokens.chain((generated) =>
  anyUses(generated.map((token) => token.id)).map((uses) => ({ tokens: generated.map(toToken), uses })),
)

describe('3 base tokens', () => {
  it('lists a colour bound to a base token and leaves a role token alone', () => {
    const { mistakes } = checkColours({
      tokens: tokens.map(toToken),
      choices: {},
      uses: [use('wrong', green600.id), use('right', actionPrimary.id)],
    })

    expect(mistakes).toEqual([{ useId: 'wrong', kind: 'base', tokenName: 'green/600' }])
  })

  it('lists a colour with no token as raw', () => {
    const { mistakes } = checkColours({ tokens: tokens.map(toToken), choices: {}, uses: [use('plain', null)] })

    expect(mistakes).toEqual([{ useId: 'plain', kind: 'raw', tokenName: null }])
  })
})

describe('4 unknown tokens', () => {
  it.each([
    ['blue/50', 'base'],
    ['blue-500', 'base'],
    ['blue_500', 'base'],
    ['blue 1000', 'base'],
    ['surface/1', 'unknown'],
    ['blue/50000', 'unknown'],
    ['blue500', 'unknown'],
    ['blue/500/hover', 'unknown'],
    ['highlight', 'unknown'],
  ])('reads a raw token named %s as %s', (name, kind) => {
    const { kinds } = checkColours({ tokens: [toToken({ ...highlight, name })], choices: {}, uses: [] })

    expect(kinds.get(highlight.id)).toBe(kind)
  })

  it('reads a token as a role when it points to another, even with a scale step in its name', () => {
    const scaled = { ...actionPrimary, name: 'action/500' }
    const component = { ...textLink, value: { tokenId: scaled.id } }
    const { kinds } = checkColours({ tokens: [green600, scaled, component].map(toToken), choices: {}, uses: [] })

    expect(Object.fromEntries(kinds)).toEqual({ [green600.id]: 'base', [scaled.id]: 'role', [component.id]: 'role' })
  })

  it('reads a raw token as base when another token points to it', () => {
    const { kinds } = checkColours({
      tokens: [highlight, { ...actionPrimary, value: { tokenId: highlight.id } }].map(toToken),
      choices: {},
      uses: [],
    })

    expect(kinds.get(highlight.id)).toBe('base')
  })

  it('counts a token it cannot classify and does not list it', () => {
    const result = checkColours({ tokens: tokens.map(toToken), choices: {}, uses: [use('odd', highlight.id)] })

    expect(result.mistakes).toEqual([])
    expect(result.unknownTokenIds).toEqual([highlight.id])
  })

  it('never lists an unknown token, whatever the file holds', async () => {
    await fc.assert(
      fc.property(anyFile, ({ tokens: generated, uses }) => {
        const { mistakes, kinds, unknownTokenIds } = checkColours({ tokens: generated, choices: {}, uses })
        const usedIds = new Set(uses.map((candidate) => candidate.tokenId))
        const expected = generated.filter(
          (token) => kinds.get(token.id) === 'unknown' && (!token.isRemote || usedIds.has(token.id)),
        )
        const byUse = new Map(uses.map((candidate) => [candidate.id, candidate]))

        expect([...unknownTokenIds].sort()).toEqual(expected.map((token) => token.id).sort())
        expect(kinds.size).toBe(generated.length)
        for (const { useId, kind } of mistakes) {
          const tokenId = byUse.get(useId)?.tokenId ?? null
          if (kind === 'raw') expect(tokenId).toBeNull()
          else expect(kinds.get(tokenId ?? '')).toBe('base')
        }
        expect(mistakes).toHaveLength(
          uses.filter(({ tokenId }) => tokenId === null || kinds.get(tokenId) === 'base').length,
        )
      }),
    )
  })
})

describe('5 a choice for a collection', () => {
  it('wins over the rule for every token in it, and Auto brings the first result back', async () => {
    await fc.assert(
      fc.property(
        anyFile,
        fc.constantFrom<CollectionChoice>('base', 'role'),
        fc.constantFrom('palette', 'theme', 'legacy', 'library-palette'),
        ({ tokens: generated, uses }, choice, key) => {
          const before = checkColours({ tokens: generated, choices: {}, uses })
          const chosen = checkColours({ tokens: generated, choices: { [key]: choice }, uses })
          const back = checkColours({ tokens: generated, choices: { [key]: 'auto' }, uses })

          for (const token of generated) {
            expect(chosen.kinds.get(token.id)).toBe(token.collectionKey === key ? choice : before.kinds.get(token.id))
          }
          expect(back).toEqual(before)
        },
      ),
    )
  })
})

describe('6 suggestions', () => {
  const hexByTokenId = new Map(tokens.map((token) => [token.id, token.id === highlight.id ? 'FFE08A' : '0F7A5F']))
  const rules = { tokens: tokens.map(toToken), choices: {}, hexByTokenId }

  it('puts the role token that points to the base token first, with its reason', () => {
    const suggestions = suggestTokens({
      ...rules,
      tokens: [surfaceSuccess, textLink, actionPrimary, green600, highlight].map(toToken),
      use: use('wrong', green600.id),
    })

    expect(suggestions.map(({ name, reason }) => ({ name, reason }))).toEqual([
      { name: 'action/primary', reason: 'Points to green/600, meant for fills' },
      { name: 'text/link', reason: 'Points to green/600, but meant for text' },
      { name: 'surface/success', reason: 'Same colour on this layer' },
    ])
  })

  it('ranks by the property the colour is on', () => {
    const [first] = suggestTokens({ ...rules, use: { ...use('wrong', green600.id), property: 'text' } })

    expect(first).toMatchObject({ name: 'text/link', reason: 'Points to green/600, meant for text' })
  })

  it('leaves out role tokens that have another colour on this layer', () => {
    const suggestions = suggestTokens({
      ...rules,
      hexByTokenId: new Map([...hexByTokenId, [actionPrimary.id, 'C02F1D']]),
      use: use('wrong', green600.id),
    })

    expect(suggestions.map(({ name }) => name)).toEqual(['text/link', 'surface/success'])
  })

  it('suggests nothing when no role token has the colour', () => {
    expect(suggestTokens({ ...rules, use: use('plain', null, 'FFF3D6') })).toEqual([])
  })
})
