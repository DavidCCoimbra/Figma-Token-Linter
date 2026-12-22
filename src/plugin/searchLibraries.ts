import type { Collection, FileTokens, Host, LibraryTokens } from '../host/host'
import type { CollectionSummary } from '../messages'
import { classifyTokens } from '../rule/classifyTokens'
import type { CollectionChoices } from '../rule/types'
import { summariseCollections } from './summariseCollections'

export interface FoundLibraries extends LibraryTokens {
  namedCollections: readonly Collection[]
  savedChoices: CollectionChoices
}

export async function searchLibraries(host: Host, file: FileTokens): Promise<FoundLibraries> {
  const usedKeys = new Set(file.tokens.filter(({ isRemote }) => isRemote).map(({ collectionKey }) => collectionKey))
  const found = await host.readLibraries([...usedKeys])
  const savedChoices = await host.loadChoices(found.collections.map(({ key }) => key))
  return { ...found, collections: withoutCollections(found.collections, file.collections), namedCollections: found.collections, savedChoices }
}

export function withoutCollections<T extends { key: string }>(collections: readonly T[], others: readonly Collection[]): readonly T[] {
  const otherKeys = new Set(others.map(({ key }) => key))
  return collections.filter(({ key }) => !otherKeys.has(key))
}

export function keepNames(found: FoundLibraries, earlier: readonly Collection[]): FoundLibraries {
  return { ...found, namedCollections: [...withoutCollections(earlier, found.namedCollections), ...found.namedCollections] }
}

export function nameCollections<T extends FileTokens>(file: T, namedCollections: readonly Collection[]): T {
  const names = new Map(namedCollections.map(({ key, name }) => [key, name]))
  return { ...file, collections: file.collections.map(({ key, name }) => ({ key, name: names.get(key) ?? name })) }
}

export function addLibraries(file: FileTokens, found: FileTokens): FileTokens {
  const tokenIds = new Set(file.tokens.map(({ id }) => id))
  return {
    collections: [...withoutCollections(file.collections, found.collections), ...found.collections],
    tokens: [...file.tokens, ...found.tokens.filter(({ id }) => !tokenIds.has(id))],
  }
}

export function summariseLibraries(
  file: FileTokens,
  found: FileTokens,
  choices: CollectionChoices,
): readonly CollectionSummary[] {
  const { tokens } = addLibraries(file, found)
  return summariseCollections({ collections: found.collections, tokens }, classifyTokens(tokens, choices), choices)
}
