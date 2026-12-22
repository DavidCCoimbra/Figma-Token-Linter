import type { Collection, FileTokens, Host } from '../host/host'

export async function readUsedLibraryTokens(
  host: Host,
  file: FileTokens,
  usedTokenIds: ReadonlySet<string>,
): Promise<FileTokens> {
  const fileTokenIds = new Set(file.tokens.map((token) => token.id))
  const libraryTokenIds = [...usedTokenIds].filter((tokenId) => !fileTokenIds.has(tokenId))
  const answers = await Promise.all(libraryTokenIds.map((tokenId) => host.readLibraryToken(tokenId)))
  const found = answers.filter((answer) => answer !== null)
  const collections = new Map<string, Collection>(
    [...file.collections, ...found.map(({ collection }) => collection)].map((collection) => [collection.key, collection]),
  )

  return {
    collections: [...collections.values()],
    tokens: [...file.tokens, ...found.map(({ token }) => token)],
  }
}
