import type { Host, Layer } from '../host/host'
import { readColours, type FoundColour } from './readColours'
import type { CheckedDocument } from './readDocument'
import { readUsedLibraryTokens } from './readUsedLibraryTokens'

interface RereadLayersOptions {
  host: Host
  document: CheckedDocument
  changedIds: ReadonlySet<string>
  watchedIds: ReadonlySet<string>
}

export async function rereadLayers({
  host,
  document,
  changedIds,
  watchedIds,
}: RereadLayersOptions): Promise<CheckedDocument> {
  function findLayers(layerIds: Iterable<string>) {
    return Promise.all([...layerIds].map(async (id): Promise<[string, Layer | null]> => [id, await host.findLayer(id)]))
  }

  const changed = await findLayers(changedIds)
  const isAnyGone = changed.some(([, layer]) => layer === null)
  const isListedGone = (id: string) => document.coloursByLayer.get(id) === null
  const watched = [...watchedIds].filter((id) => document.coloursByLayer.has(id))
  const related = await findLayers(watched.filter((id) => !changedIds.has(id) && (isAnyGone || isListedGone(id))))
  const reread = [
    ...changed.filter(([id]) => watchedIds.has(id) && document.coloursByLayer.has(id)),
    ...related.filter(([id, layer]) => (layer === null) !== isListedGone(id)),
  ].map(([id, layer]): [string, readonly FoundColour[] | null] => [id, layer && readColours(layer)])
  const updates = reread.filter(([id, colours]) => JSON.stringify(colours) !== JSON.stringify(document.coloursByLayer.get(id)))
  if (updates.length === 0) return document

  const coloursByLayer = new Map(document.coloursByLayer)
  for (const [id, colours] of updates) coloursByLayer.set(id, colours)

  const usedTokenIds = new Set([...coloursByLayer.values()].flatMap((colours) => colours ?? []).flatMap(({ tokenId }) => tokenId ?? []))
  const tokens = document.tokens.filter(({ id, isRemote }) => !isRemote || usedTokenIds.has(id))
  const file = await readUsedLibraryTokens(host, { collections: document.collections, tokens }, usedTokenIds)
  const savedChoices = await host.loadChoices(file.collections.map(({ key }) => key))
  return { ...document, ...file, coloursByLayer, savedChoices }
}
