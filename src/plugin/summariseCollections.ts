import type { FileTokens } from '../host/host'
import type { CollectionSummary } from '../messages'
import type { CollectionChoices, TokenKind } from '../rule/types'

export function summariseCollections(
  { collections, tokens }: FileTokens,
  kinds: ReadonlyMap<string, TokenKind>,
  choices: CollectionChoices,
): readonly CollectionSummary[] {
  const summaries = new Map(
    collections.map(({ key, name }): [string, CollectionSummary] => [
      key,
      { key, name, choice: choices[key] ?? 'auto', base: 0, role: 0, unknown: 0 },
    ]),
  )
  for (const { id, collectionKey } of tokens) {
    const summary = summaries.get(collectionKey)
    if (summary) summary[kinds.get(id) ?? 'unknown'] += 1
  }
  return [...summaries.values()]
}
