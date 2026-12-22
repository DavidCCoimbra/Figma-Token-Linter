import type { CollectionChoice, ColourProperty, Gap, MistakeKind, Suggestion } from './rule/types'

export interface PageScope {
  kind: 'page'
  name: string
}

export interface SelectionScope {
  kind: 'selection'
  layers: number
}

export type Scope = PageScope | SelectionScope

export type ScopeRequest = 'current' | 'page' | 'selection'

export type Problem = 'deleted' | 'font' | 'opacity' | 'refused'

export interface Finding {
  id: string
  kind: MistakeKind
  layerId: string
  layerName: string
  property: ColourProperty
  words: string | null
  hex: string
  tokenName: string | null
  styleId?: string
}

export interface CollectionSummary {
  key: string
  name: string
  choice: CollectionChoice
  base: number
  role: number
  unknown: number
}

export interface UnknownToken {
  id: string
  name: string
  collectionName: string
  hex?: string
}

export interface Results {
  scope: Scope
  checkedLayers: number
  findings: readonly Finding[]
  selectedId: string | null
  fixedLayerName: string | null
  collections: readonly CollectionSummary[]
  unknownTokens: readonly UnknownToken[]
}

export interface ColourStyle {
  name: string | null
}

export type LibrarySearchState = 'running' | 'failed'

export interface FindingDetail {
  findingId: string
  suggestions: readonly Suggestion[]
  problem: Problem | null
  style?: ColourStyle
  gap?: Gap | undefined
  librarySearch?: LibrarySearchState
}

export type PluginMessage =
  | { type: 'ready'; pageName: string; selectedLayers: number }
  | { type: 'selection'; selectedLayers: number }
  | { type: 'progress'; scope: Scope; checked: number; total: number }
  | { type: 'results'; results: Results }
  | { type: 'detail'; detail: FindingDetail }
  | { type: 'collections'; collections: readonly CollectionSummary[]; unknownTokens?: readonly UnknownToken[] }

export type PanelMessage =
  | { type: 'open' }
  | { type: 'check'; scope: ScopeRequest }
  | { type: 'cancel' }
  | { type: 'select'; findingId: string }
  | { type: 'apply'; findingId: string; tokenId: string }
  | { type: 'remove'; findingId: string }
  | { type: 'choose'; collectionKey: string; choice: CollectionChoice }
  | { type: 'undo' }
  | { type: 'resize'; height: number }
