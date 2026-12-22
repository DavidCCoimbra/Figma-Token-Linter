import { classifyTokens } from './classifyTokens'
import type { ColourProperty, Suggestion, SuggestionInput, Token } from './types'

type Purpose = ColourProperty | 'effect'

const PURPOSES_BY_SCOPE: ReadonlyMap<string, readonly Purpose[]> = new Map([
  ['ALL_FILLS', ['fill', 'text']],
  ['FRAME_FILL', ['fill']],
  ['SHAPE_FILL', ['fill']],
  ['TEXT_FILL', ['text']],
  ['STROKE_COLOR', ['stroke']],
  ['EFFECT_COLOR', ['effect']],
])

const PURPOSE_LABELS = { fill: 'fills', text: 'text', stroke: 'strokes', effect: 'effects' } as const satisfies Record<Purpose, string>

const PROPERTY_WORDS: Readonly<Record<ColourProperty, ReadonlySet<string>>> = {
  fill: new Set(['background', 'bg', 'fill', 'surface']),
  text: new Set(['text', 'foreground', 'fg', 'label', 'heading', 'link']),
  stroke: new Set(['border', 'stroke', 'outline', 'divider']),
}

function meantFor(token: Token): ReadonlySet<Purpose> {
  return new Set(token.scopes.flatMap((scope) => PURPOSES_BY_SCOPE.get(scope) ?? []))
}

function rankScope(token: Token, property: ColourProperty) {
  if (meantFor(token).has(property)) return 2
  return token.scopes.includes('ALL_SCOPES') ? 1 : 0
}

function nameFits(name: string, property: ColourProperty) {
  const words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/)
  return words.some((word) => PROPERTY_WORDS[property].has(word))
}

function describePurpose(purposes: ReadonlySet<Purpose>, property: ColourProperty) {
  if (purposes.size === 0) return ''
  if (purposes.has(property)) return `, meant for ${PURPOSE_LABELS[property]}`
  return `, but meant for ${[...purposes].map((other) => PURPOSE_LABELS[other]).join(' and ')}`
}

export function suggestTokens({ tokens, choices, use, hexByTokenId }: SuggestionInput): readonly Suggestion[] {
  const kinds = classifyTokens(tokens, choices)
  const usedToken = tokens.find((token) => token.id === use.tokenId)
  const usedHex = use.hex.toLowerCase()

  return tokens
    .flatMap((token) => {
      const hex = hexByTokenId.get(token.id)
      if (kinds.get(token.id) !== 'role' || hex?.toLowerCase() !== usedHex) return []

      const pointsToUsed = usedToken !== undefined && token.pointsTo.includes(usedToken.id)
      const reason = pointsToUsed
        ? `Points to ${usedToken.name}${describePurpose(meantFor(token), use.property)}`
        : 'Same colour on this layer'

      return {
        suggestion: { tokenId: token.id, name: token.name, hex, reason },
        pointsRank: Number(pointsToUsed),
        scopeRank: rankScope(token, use.property),
        nameRank: Number(nameFits(token.name, use.property)),
      }
    })
    .sort((a, b) => b.pointsRank - a.pointsRank || b.scopeRank - a.scopeRank || b.nameRank - a.nameRank)
    .map(({ suggestion }) => suggestion)
}
