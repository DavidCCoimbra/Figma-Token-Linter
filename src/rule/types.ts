export type TokenKind = 'base' | 'role' | 'unknown'

export type CollectionChoice = 'auto' | 'base' | 'role'

export type CollectionChoices = Readonly<Record<string, CollectionChoice>>

export type ColourProperty = 'fill' | 'stroke' | 'text'

export type MistakeKind = 'raw' | 'base'

export interface Token {
  id: string
  name: string
  collectionKey: string
  isRemote: boolean
  pointsTo: readonly string[]
  scopes: readonly string[]
  hex?: string
}

export interface ColourUse {
  id: string
  property: ColourProperty
  hex: string
  tokenId: string | null
}

export interface RuleInput {
  tokens: readonly Token[]
  choices: CollectionChoices
  uses: readonly ColourUse[]
}

export interface Mistake {
  useId: string
  kind: MistakeKind
  tokenName: string | null
}

export interface RuleResult {
  mistakes: readonly Mistake[]
  kinds: ReadonlyMap<string, TokenKind>
  unknownTokenIds: readonly string[]
}

export interface SuggestionInput {
  tokens: readonly Token[]
  choices: CollectionChoices
  use: ColourUse
  hexByTokenId: ReadonlyMap<string, string>
}

export interface Suggestion {
  tokenId: string
  name: string
  hex: string
  reason: string
  collectionName?: string
}

export interface GapInput {
  tokens: readonly Token[]
  kinds: ReadonlyMap<string, TokenKind>
  use: ColourUse
  hexByTokenId: ReadonlyMap<string, string>
  collectionNames: ReadonlyMap<string, string>
}

export type GapOwnerKind = Exclude<TokenKind, 'role'>

export interface GapOwner {
  name: string
  kind: GapOwnerKind
  collectionName: string
}

export interface Gap {
  owner: GapOwner | null
  closest: Suggestion | null
}
