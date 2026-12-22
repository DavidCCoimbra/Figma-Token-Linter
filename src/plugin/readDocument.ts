import type { FileTokens, Host, Layer, LayerColour } from '../host/host'
import type { Scope } from '../messages'
import type { CollectionChoices } from '../rule/types'
import { findLayers, type ScopeTarget } from './findLayers'
import { readUsedLibraryTokens } from './readUsedLibraryTokens'
import { runInChunks } from './runInChunks'

export interface FoundColour extends LayerColour {
  id: string
  layerId: string
  layerName: string
}

export interface CheckedDocument extends FileTokens {
  target: ScopeTarget
  scope: Scope
  checkedLayers: number
  colours: readonly FoundColour[]
  savedChoices: CollectionChoices
}

interface ReadDocumentOptions {
  host: Host
  target: ScopeTarget
  isStopped: () => boolean
  onProgress: (scope: Scope, checked: number, total: number) => void
}

function readColours(layer: Layer): FoundColour[] {
  return layer.colours().map((colour) => ({
    ...colour,
    id: [layer.id, colour.property, colour.range?.start ?? 'all', colour.paintIndex].join('/'),
    layerId: layer.id,
    layerName: layer.name,
  }))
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
    const colours: FoundColour[] = []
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
        colours.push(...readColours(layer))
        checked += 1
        return true
      },
      { isStopped, onPause: report },
    )
    return { scope, checkedLayers: checked, colours }
  }

  const [file, read] = await Promise.all([host.readFileTokens(), readLayers()])
  if (isStopped()) return null

  const usedTokenIds = new Set(read.colours.flatMap(({ tokenId }) => tokenId ?? []))
  const { collections, tokens } = await readUsedLibraryTokens(host, file, usedTokenIds)
  if (isStopped()) return null

  const savedChoices = await host.loadChoices(collections.map(({ key }) => key))
  return isStopped() ? null : { ...read, target, collections, tokens, savedChoices }
}
