import type { ColourProperty, Token } from './types'

export type Purpose = ColourProperty | 'effect'

interface FitTarget {
  property: ColourProperty
  usedToken: Token | undefined
}

const PURPOSES_BY_SCOPE: ReadonlyMap<string, readonly Purpose[]> = new Map([
  ['ALL_FILLS', ['fill', 'text']],
  ['FRAME_FILL', ['fill']],
  ['SHAPE_FILL', ['fill']],
  ['TEXT_FILL', ['text']],
  ['STROKE_COLOR', ['stroke']],
  ['EFFECT_COLOR', ['effect']],
])

const PROPERTY_WORDS: Readonly<Record<ColourProperty, ReadonlySet<string>>> = {
  fill: new Set(['background', 'bg', 'fill', 'surface']),
  text: new Set(['text', 'foreground', 'fg', 'label', 'heading', 'link']),
  stroke: new Set(['border', 'stroke', 'outline', 'divider']),
}

export function meantFor(token: Token): ReadonlySet<Purpose> {
  return new Set(token.scopes.flatMap((scope) => PURPOSES_BY_SCOPE.get(scope) ?? []))
}

export function pointsTo(token: Token, target: Token | undefined): target is Token {
  return target !== undefined && token.pointsTo.includes(target.id)
}

function rankScope(token: Token, property: ColourProperty) {
  if (meantFor(token).has(property)) return 2
  return token.scopes.includes('ALL_SCOPES') ? 1 : 0
}

function nameFits(name: string, property: ColourProperty) {
  const words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/)
  return words.some((word) => PROPERTY_WORDS[property].has(word))
}

export function compareFit(a: Token, b: Token, { property, usedToken }: FitTarget): number {
  return (
    Number(pointsTo(b, usedToken)) - Number(pointsTo(a, usedToken)) ||
    rankScope(b, property) - rankScope(a, property) ||
    Number(nameFits(b.name, property)) - Number(nameFits(a.name, property))
  )
}
