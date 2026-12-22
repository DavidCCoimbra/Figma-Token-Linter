import { describe, expect, it } from 'vitest'
import { suggestTokens } from '.'
import type { ColourProperty, ColourUse, Token } from './types'

const green: Token = {
  id: 'green',
  name: 'green/600',
  collectionKey: 'palette',
  isRemote: false,
  pointsTo: [],
  scopes: ['ALL_SCOPES'],
}

function role(name: string, scopes: string[] = ['ALL_SCOPES'], pointsTo = ['green']): Token {
  return { id: name, name, collectionKey: 'theme', isRemote: false, pointsTo, scopes }
}

function suggest(roles: Token[], changes: Partial<ColourUse> = {}, hex = '0F7A5F') {
  const tokens = [green, ...roles]
  return suggestTokens({
    tokens,
    choices: {},
    use: { id: 'use', property: 'fill', hex: '0F7A5F', tokenId: 'green', ...changes },
    hexByTokenId: new Map(tokens.map(({ id }) => [id, hex])),
  })
}

const names = (suggestions: ReturnType<typeof suggest>) => suggestions.map(({ name }) => name)

describe('the reason', () => {
  it.each<[string[], ColourProperty, string]>([
    [['FRAME_FILL'], 'fill', 'Points to green/600, meant for fills'],
    [['SHAPE_FILL'], 'fill', 'Points to green/600, meant for fills'],
    [['TEXT_FILL'], 'text', 'Points to green/600, meant for text'],
    [['STROKE_COLOR'], 'stroke', 'Points to green/600, meant for strokes'],
    [['ALL_FILLS'], 'fill', 'Points to green/600, meant for fills'],
    [['ALL_FILLS'], 'text', 'Points to green/600, meant for text'],
    [['TEXT_FILL'], 'fill', 'Points to green/600, but meant for text'],
    [['FRAME_FILL', 'SHAPE_FILL'], 'text', 'Points to green/600, but meant for fills'],
    [['ALL_FILLS'], 'stroke', 'Points to green/600, but meant for fills and text'],
    [['ALL_SCOPES'], 'fill', 'Points to green/600'],
    [['EFFECT_COLOR'], 'fill', 'Points to green/600, but meant for effects'],
    [[], 'fill', 'Points to green/600'],
  ])('for scopes %j on a %s', (scopes, property, reason) => {
    expect(suggest([role('action', scopes)], { property })[0]?.reason).toBe(reason)
  })

  it('is the shared colour when the token points elsewhere', () => {
    expect(suggest([role('action', ['FRAME_FILL'], ['other'])])[0]?.reason).toBe('Same colour on this layer')
  })

  it('is the shared colour when the use has no token', () => {
    expect(suggest([role('action')], { tokenId: null })[0]?.reason).toBe('Same colour on this layer')
  })
})

describe('the order', () => {
  it('puts pointing to the token in use before a fitting scope', () => {
    expect(names(suggest([role('fits', ['FRAME_FILL'], ['other']), role('points', ['TEXT_FILL'])]))).toEqual([
      'points',
      'fits',
    ])
  })

  it('puts a fitting scope before a fitting name', () => {
    expect(names(suggest([role('surface/success'), role('action', ['FRAME_FILL'])]))).toEqual([
      'action',
      'surface/success',
    ])
  })

  it('puts a scope that says nothing before one meant for something else', () => {
    expect(names(suggest([role('link', ['TEXT_FILL']), role('action')]))).toEqual(['action', 'link'])
  })

  it.each([[['EFFECT_COLOR']], [[]]])('puts scopes %j, which leave the property out, after a token for everything', (scopes) => {
    expect(names(suggest([role('shadow', scopes), role('action')]))).toEqual(['action', 'shadow'])
  })

  it.each<[ColourProperty, string]>([
    ['fill', 'success/background'],
    ['text', 'success-text'],
    ['stroke', 'successBorder'],
  ])('puts a name that fits a %s first when the scopes say the same', (property, name) => {
    expect(names(suggest([role('action'), role(name)], { property }))).toEqual([name, 'action'])
  })

  it('reads whole words in a name', () => {
    expect(names(suggest([role('action'), role('context/primary')], { property: 'text' }))).toEqual([
      'action',
      'context/primary',
    ])
  })

  it('keeps the input order for ties', () => {
    expect(names(suggest([role('second'), role('first')]))).toEqual(['second', 'first'])
  })
})

describe('the candidates', () => {
  it('match the colour in any letter case', () => {
    expect(names(suggest([role('action')], {}, '0f7a5f'))).toEqual(['action'])
  })

  it('leave out base tokens, unknown tokens and tokens with no colour on this layer', () => {
    const tokens = [green, { ...green, id: 'highlight', name: 'highlight' }, role('action'), role('unresolved')]
    const suggestions = suggestTokens({
      tokens,
      choices: {},
      use: { id: 'use', property: 'fill', hex: '0F7A5F', tokenId: null },
      hexByTokenId: new Map(['green', 'highlight', 'action'].map((id) => [id, '0F7A5F'])),
    })

    expect(names(suggestions)).toEqual(['action'])
  })

  it('follow the choice for a collection', () => {
    const use: ColourUse = { id: 'use', property: 'fill', hex: '0F7A5F', tokenId: null }
    const rules = { tokens: [green, role('action')], use, hexByTokenId: new Map([['green', '0F7A5F'], ['action', '0F7A5F']]) }

    expect(names(suggestTokens({ ...rules, choices: { palette: 'role', theme: 'base' } }))).toEqual(['green/600'])
  })
})
