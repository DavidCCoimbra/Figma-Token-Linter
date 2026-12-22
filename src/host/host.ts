import type { CollectionChoice, CollectionChoices, ColourProperty, Token } from '../rule/types'

export interface TextRange {
  start: number
  end: number
}

export interface LayerColour {
  property: ColourProperty
  paintIndex: number
  range: TextRange | null
  words: string | null
  hex: string
  tokenId: string | null
  styleId?: string
}

export interface Layer {
  id: string
  name: string
  children: () => readonly Layer[]
  colours: () => readonly LayerColour[]
}

export interface Collection {
  key: string
  name: string
}

export interface FileTokens {
  collections: readonly Collection[]
  tokens: readonly Token[]
}

export interface LibraryToken {
  collection: Collection
  token: Token
}

export interface LibraryTokens extends FileTokens {
  isComplete: boolean
}

export interface PaintTarget {
  layerId: string
  property: ColourProperty
  paintIndex: number
  range: TextRange | null
}

export type BindOutcome = 'bound' | 'changed' | 'font' | 'opacity' | 'refused'

export interface Host {
  pageName: () => string
  pageLayers: () => readonly Layer[]
  selectedLayerIds: () => readonly string[]
  findLayer: (layerId: string) => Promise<Layer | null>
  readFileTokens: () => Promise<FileTokens>
  readLibraryToken: (tokenId: string) => Promise<LibraryToken | null>
  readLibraries: (usedCollectionKeys: readonly string[]) => Promise<LibraryTokens>
  readStyleName: (styleId: string) => Promise<string | null>
  resolveHexes: (layerId: string, tokenIds: readonly string[]) => Promise<ReadonlyMap<string, string>>
  bindToken: (target: PaintTarget, tokenId: string) => Promise<BindOutcome>
  commitUndo: () => void
  undo: () => void
  showLayer: (layerId: string) => Promise<void>
  resize: (height: number) => void
  loadChoices: (collectionKeys: readonly string[]) => Promise<CollectionChoices>
  saveChoice: (collectionKey: string, choice: CollectionChoice) => Promise<void>
  onSelectionChange: (listener: () => void) => void
  onLayersChange: (listener: (layerIds: readonly string[]) => Promise<void>) => void
}
