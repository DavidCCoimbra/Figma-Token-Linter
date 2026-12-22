import type { FileTokens, Host, LibraryTokens } from '../host/host'
import type { CollectionSummary } from '../messages'
import { classifyTokens } from '../rule/classifyTokens'
import type { CollectionChoices } from '../rule/types'
import { summariseCollections } from './summariseCollections'

export interface FoundLibraries extends LibraryTokens {
  savedChoices: CollectionChoices
}

export async function searchLibraries(host: Host, { tokens }: FileTokens): Promise<FoundLibraries> {
  const usedKeys = new Set(tokens.filter(({ isRemote }) => isRemote).map(({ collectionKey }) => collectionKey))
  const found = await host.readLibraries([...usedKeys])
  const savedChoices = await host.loadChoices(found.collections.map(({ key }) => key))
  return { ...found, savedChoices }
}

export function addLibraries(file: FileTokens, found: FileTokens): FileTokens {
  const tokenIds = new Set(file.tokens.map(({ id }) => id))
  const collectionKeys = new Set(file.collections.map(({ key }) => key))
  return {
    collections: [...file.collections, ...found.collections.filter(({ key }) => !collectionKeys.has(key))],
    tokens: [...file.tokens, ...found.tokens.filter(({ id }) => !tokenIds.has(id))],
  }
}

export function summariseLibraries(
  file: FileTokens,
  found: FileTokens,
  choices: CollectionChoices,
): readonly CollectionSummary[] {
  const collectionKeys = new Set(file.collections.map(({ key }) => key))
  const { tokens } = addLibraries(file, found)
  const collections = found.collections.filter(({ key }) => !collectionKeys.has(key))
  return summariseCollections({ collections, tokens }, classifyTokens(tokens, choices), choices)
}
