import type { FileTokens, Host } from '../host/host'
import type { Scope } from '../messages'
import type { CollectionChoices } from '../rule/types'
import { findLayers, type ScopeTarget } from './findLayers'
import { readColours, type FoundColour } from './readColours'
import { readUsedLibraryTokens } from './readUsedLibraryTokens'
import { runInChunks } from './runInChunks'

export interface CheckedDocument extends FileTokens {
  target: ScopeTarget
  scope: Scope
  checkedLayers: number
  coloursByLayer: ReadonlyMap<string, readonly FoundColour[] | null>
  savedChoices: CollectionChoices
}

interface ReadDocumentOptions {
  host: Host
  target: ScopeTarget
  isStopped: () => boolean
  onProgress: (scope: Scope, checked: number, total: number) => void
}

export async function readDocument({
  host,
  target,
  isStopped,
  onProgress,
}: ReadDocumentOptions): Promise<CheckedDocument | null> {
  async function readLayers() {
    const { scope, layers } = await findLayers({
      host,
      target,
      isStopped,
      onCount: (countedScope, total) => {
        onProgress(countedScope, 0, total)
      },
    })
    const coloursByLayer = new Map<string, readonly FoundColour[]>()
    const waiting = layers.values()
    let checked = 0
    const report = () => {
      onProgress(scope, checked, layers.length)
    }

    if (!isStopped()) report()
    await runInChunks(
      () => {
        const { value: layer } = waiting.next()
        if (!layer) return false
        coloursByLayer.set(layer.id, readColours(layer))
        checked += 1
        return true
      },
      { isStopped, onPause: report },
    )
    return { scope, checkedLayers: checked, coloursByLayer }
  }

  const [file, read] = await Promise.all([host.readFileTokens(), readLayers()])
  if (isStopped()) return null

  const usedTokenIds = new Set([...read.coloursByLayer.values()].flat().flatMap(({ tokenId }) => tokenId ?? []))
  const { collections, tokens } = await readUsedLibraryTokens(host, file, usedTokenIds)
  if (isStopped()) return null

  const savedChoices = await host.loadChoices(collections.map(({ key }) => key))
  return isStopped() ? null : { ...read, target, collections, tokens, savedChoices }
}
