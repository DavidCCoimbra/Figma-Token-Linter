import type { CollectionSummary, Finding, UnknownToken } from '../messages'
import { checkColours } from '../rule'
import type { CollectionChoices, TokenKind } from '../rule/types'
import type { CheckedDocument } from './readDocument'

export interface Judgement {
  findings: readonly Finding[]
  collections: readonly CollectionSummary[]
  unknownTokens: readonly UnknownToken[]
  kinds: ReadonlyMap<string, TokenKind>
}

export function judgeDocument(
  { coloursByLayer, tokens, collections }: CheckedDocument,
  choices: CollectionChoices,
): Judgement {
  const colours = [...coloursByLayer.values()].flatMap((layerColours) => layerColours ?? [])
  const { mistakes, kinds, unknownTokenIds } = checkColours({ tokens, choices, uses: colours })
  const coloursById = new Map(colours.map((colour) => [colour.id, colour]))
  const tokensById = new Map(tokens.map((token) => [token.id, token]))
  const collectionNames = new Map(collections.map(({ key, name }) => [key, name]))

  const findings = mistakes.flatMap(({ useId, kind, tokenName }): Finding[] => {
    const colour = coloursById.get(useId)
    if (!colour) return []
    const { id, layerId, layerName, property, words, hex, styleId } = colour
    return [{ id, kind, layerId, layerName, property, words, hex, tokenName, ...(styleId && { styleId }) }]
  })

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

  return {
    findings: [...findings.filter(({ kind }) => kind === 'base'), ...findings.filter(({ kind }) => kind === 'raw')],
    collections: [...summaries.values()],
    unknownTokens: unknownTokenIds.map((id) => {
      const token = tokensById.get(id)
      return {
        id,
        name: token?.name ?? 'Unreadable token',
        collectionName: collectionNames.get(token?.collectionKey ?? '') ?? 'Unknown collection',
        ...(token?.hex && { hex: token.hex }),
      }
    }),
    kinds,
  }
}
