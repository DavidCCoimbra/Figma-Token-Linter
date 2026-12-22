import { classifyTokens } from './classifyTokens'
import { compareFit, meantFor, pointsTo, type Purpose } from './tokenFit'
import type { ColourProperty, Suggestion, SuggestionInput } from './types'

const PURPOSE_LABELS = { fill: 'fills', text: 'text', stroke: 'strokes', effect: 'effects' } as const satisfies Record<Purpose, string>

function describePurpose(purposes: ReadonlySet<Purpose>, property: ColourProperty) {
  if (purposes.size === 0) return ''
  if (purposes.has(property)) return `, meant for ${PURPOSE_LABELS[property]}`
  return `, but meant for ${[...purposes].map((other) => PURPOSE_LABELS[other]).join(' and ')}`
}

export function suggestTokens({ tokens, choices, use, hexByTokenId }: SuggestionInput): readonly Suggestion[] {
  const kinds = classifyTokens(tokens, choices)
  const { property } = use
  const usedToken = tokens.find((token) => token.id === use.tokenId)
  const usedHex = use.hex.toLowerCase()

  return tokens
    .flatMap((token) => {
      const hex = hexByTokenId.get(token.id)
      return kinds.get(token.id) === 'role' && hex?.toLowerCase() === usedHex ? { token, hex } : []
    })
    .sort((a, b) => compareFit(a.token, b.token, { property, usedToken }))
    .map(({ token, hex }) => ({
      tokenId: token.id,
      name: token.name,
      hex,
      reason: pointsTo(token, usedToken)
        ? `Points to ${usedToken.name}${describePurpose(meantFor(token), property)}`
        : 'Same colour on this layer',
    }))
}
