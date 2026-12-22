import type { CollectionChoices, Token, TokenKind } from './types'

const SCALE_STEP = /[/\-_ ]\d{2,4}$/

export function classifyTokens(tokens: readonly Token[], choices: CollectionChoices): Map<string, TokenKind> {
  const targetIds = new Set(tokens.flatMap((token) => token.pointsTo))

  function classify(token: Token): TokenKind {
    const choice = choices[token.collectionKey]
    if (choice === 'base' || choice === 'role') return choice
    if (token.pointsTo.length > 0) return 'role'
    if (targetIds.has(token.id) || SCALE_STEP.test(token.name)) return 'base'
    return 'unknown'
  }

  return new Map(tokens.map((token) => [token.id, classify(token)]))
}
