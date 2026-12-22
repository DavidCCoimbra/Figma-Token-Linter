import type { FileTokens } from '../host/host'
import type { Suggestion } from '../rule/types'

export function nameSharedTokens(
  suggestions: readonly Suggestion[],
  { tokens, collections }: FileTokens,
): readonly Suggestion[] {
  const collectionKeys = new Map(tokens.map(({ id, collectionKey }) => [id, collectionKey]))
  const collectionNames = new Map(collections.map(({ key, name }) => [key, name]))
  const counts = new Map<string, number>()
  for (const { name } of suggestions) counts.set(name, (counts.get(name) ?? 0) + 1)

  return suggestions.map((suggestion) => {
    const collectionName = collectionNames.get(collectionKeys.get(suggestion.tokenId) ?? '')
    return collectionName && counts.get(suggestion.name) !== 1 ? { ...suggestion, collectionName } : suggestion
  })
}
