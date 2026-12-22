import type { CollectionSummary, Finding, FindingDetail, Results } from '../src/messages'
import type { Suggestion } from '../src/rule/types'

export function makeFinding(id: string, changes: Partial<Finding> = {}): Finding {
  return { id, kind: 'base', layerId: `layer-${id}`, layerName: `Layer ${id}`, property: 'fill', words: null, hex: '0F7A5F', tokenName: 'green/600', ...changes }
}

export function makeSuggestion(name: string, changes: Partial<Suggestion> = {}): Suggestion {
  return { tokenId: name, name, hex: '0F7A5F', reason: `Reason for ${name}`, ...changes }
}

export const suggestions = ['action/primary', 'text/link', 'surface/success'].map((name) => makeSuggestion(name))

export const legacyCollection: CollectionSummary = { key: 'legacy', name: 'Legacy', choice: 'auto', base: 3, role: 1, unknown: 2 }

export function makeDetail(findingId: string, changes: Partial<FindingDetail> = {}): FindingDetail {
  return { findingId, suggestions, problem: null, ...changes }
}

export function makeResults(changes: Partial<Results> = {}): Results {
  const findings = changes.findings ?? ['a', 'b', 'c'].map((id) => makeFinding(id))
  return {
    scope: { kind: 'page', name: 'Checkout' },
    checkedLayers: 12,
    findings,
    selectedId: findings[0]?.id ?? null,
    fixedLayerName: null,
    collections: [legacyCollection],
    unknownTokens: [{ id: 'highlight', name: 'highlight', collectionName: 'Legacy' }],
    ...changes,
  }
}

export function makeManyFindings(count: number): Finding[] {
  return Array.from({ length: count }, (_, index) => makeFinding(`f${String(index)}`, { kind: index < count / 2 ? 'base' : 'raw' }))
}
