import { describe, expect, it } from 'vitest'
import { explainGap } from '.'
import { classifyTokens } from './classifyTokens'
import type { CollectionChoices, ColourUse, Token } from './types'

interface Sample extends Token {
  shown: string
}

interface Options {
  use?: Partial<ColourUse>
  choices?: CollectionChoices
}

const collectionNames = new Map([['palette', 'Palette'], ['theme', 'Theme'], ['legacy', 'Legacy']])

function token(name: string, shown: string, changes: Partial<Token> = {}): Sample {
  return { id: name, name, shown, collectionKey: 'palette', isRemote: false, pointsTo: [], scopes: ['ALL_SCOPES'], ...changes }
}

const role = (name: string, shown: string, changes: Partial<Token> = {}) =>
  token(name, shown, { collectionKey: 'theme', pointsTo: ['elsewhere'], ...changes })

function explain(tokens: Sample[], { use = {}, choices = {} }: Options = {}) {
  return explainGap({
    tokens,
    kinds: classifyTokens(tokens, choices),
    use: { id: 'use', property: 'fill', hex: 'FFF3D6', tokenId: null, ...use },
    hexByTokenId: new Map(tokens.map(({ id, shown }) => [id, shown])),
    collectionNames,
  })
}

describe('the owner', () => {
  const amber = token('amber/100', 'FFF3D6')
  const sand = token('sand/100', 'FFF3D6')
  const highlight = token('highlight', 'FFF3D6', { collectionKey: 'legacy' })

  it('is a token that is not classified before the token in use', () => {
    expect(explain([amber, highlight], { use: { tokenId: amber.id } }).owner).toEqual({
      name: 'highlight',
      kind: 'unknown',
      collectionName: 'Legacy',
    })
  })

  it('is the token in use before another base token', () => {
    expect(explain([sand, amber], { use: { tokenId: amber.id } }).owner?.name).toBe('amber/100')
  })

  it('is the first base token for a raw colour', () => {
    expect(explain([sand, amber]).owner).toEqual({ name: 'sand/100', kind: 'base', collectionName: 'Palette' })
  })

  it('matches the colour in any letter case', () => {
    expect(explain([token('amber/100', 'fff3d6')]).owner?.name).toBe('amber/100')
  })

  it('follows the choice for a collection', () => {
    expect(explain([highlight], { choices: { legacy: 'base' } }).owner?.kind).toBe('base')
  })

  it('is missing when only a different colour or a role token is there', () => {
    expect(explain([token('amber/50', 'FFF4D9'), role('surface/notice', 'FFF3D6')]).owner).toBeNull()
  })
})

describe('the closest token', () => {
  const closestName = (tokens: Sample[], options?: Options) => explain(tokens, options).closest?.name

  it('says both colours', () => {
    expect(explain([role('surface/notice', 'FFF4D9')]).closest).toEqual({
      tokenId: 'surface/notice',
      name: 'surface/notice',
      hex: 'FFF4D9',
      reason: 'FFF4D9 instead of FFF3D6',
    })
  })

  it('puts the smallest distance before a better fit', () => {
    const further = role('surface/next', 'FFF5DC', { scopes: ['FRAME_FILL'] })

    expect(closestName([further, role('notice', 'FFF4D9')])).toBe('notice')
  })

  it.each([
    ['points to the token in use', role('best', 'FFF4D9', { pointsTo: ['amber/100'] }), role('surface/other', 'FFF4D9', { scopes: ['FRAME_FILL'] })],
    ['has a fitting scope', role('best', 'FFF4D9', { scopes: ['FRAME_FILL'] }), role('surface/other', 'FFF4D9')],
    ['has a fitting name', role('surface/best', 'FFF4D9'), role('other', 'FFF4D9')],
    ['comes first', role('best', 'FFF4D9'), role('other', 'FFF4D9')],
  ])('is, at the same distance, the one that %s', (reason, best, other) => {
    const amber = token('amber/100', 'FFF3D6')
    const tokens = reason === 'comes first' ? [amber, best, other] : [amber, other, best]

    expect(closestName(tokens, { use: { tokenId: amber.id } })).toBe(best.name)
  })

  it.each<[string[], ColourUse['property'], boolean]>([
    [['ALL_SCOPES'], 'stroke', true],
    [['ALL_FILLS'], 'text', true],
    [['TEXT_FILL', 'STROKE_COLOR'], 'stroke', true],
    [[], 'fill', true],
    [['TEXT_FILL'], 'fill', false],
    [['ALL_FILLS'], 'stroke', false],
    [['EFFECT_COLOR'], 'fill', false],
  ])('with scopes %j on a %s: %s', (scopes, property, isOffered) => {
    expect(explain([role('notice', 'FFF4D9', { scopes })], { use: { property } }).closest !== null).toBe(isOffered)
  })

  it.each([
    ['FFFFFF', 'FAFAFA', true],
    ['FFFFFF', 'F9F9F9', true],
    ['FFFFFF', 'F8F8F8', false],
    ['000000', '020202', true],
    ['C02F1D', 'C62828', false],
  ])('for %s and %s: %s', (hex, shown, isOffered) => {
    expect(explain([role('notice', shown)], { use: { hex } }).closest !== null).toBe(isOffered)
  })

  it('leaves out base and not classified tokens', () => {
    expect(explain([token('amber/50', 'FFF4D9'), token('highlight', 'FFF4D9')]).closest).toBeNull()
  })
})
