import { classifyTokens } from './classifyTokens'
import type { Mistake, RuleInput, RuleResult } from './types'

export function checkColours({ tokens, choices, uses }: RuleInput): RuleResult {
  const kinds = classifyTokens(tokens, choices)
  const names = new Map(tokens.map((token) => [token.id, token.name]))
  const unknownTokenIds = new Set(
    tokens.filter((token) => !token.isRemote && kinds.get(token.id) === 'unknown').map((token) => token.id),
  )
  const mistakes: Mistake[] = []

  for (const { id, tokenId } of uses) {
    if (tokenId === null) {
      mistakes.push({ useId: id, kind: 'raw', tokenName: null })
      continue
    }
    const kind = kinds.get(tokenId) ?? 'unknown'
    if (kind === 'base') mistakes.push({ useId: id, kind, tokenName: names.get(tokenId) ?? null })
    if (kind === 'unknown') unknownTokenIds.add(tokenId)
  }

  return { mistakes, kinds, unknownTokenIds: [...unknownTokenIds] }
}
