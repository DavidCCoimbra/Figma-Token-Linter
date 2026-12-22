import type { Host, Layer } from '../host/host'
import type { Scope } from '../messages'
import { runInChunks } from './runInChunks'
import { walkLayers } from './walkLayers'

export type ScopeTarget = { kind: 'page' } | { kind: 'selection'; layerIds: readonly string[] }

export interface ScopeLayers {
  scope: Scope
  layers: readonly Layer[]
}

interface FindLayersOptions {
  host: Host
  target: ScopeTarget
  isStopped: () => boolean
  onCount: (scope: Scope, total: number) => void
}

export async function findLayers({ host, target, isStopped, onCount }: FindLayersOptions): Promise<ScopeLayers> {
  const roots = target.kind === 'page' ? host.pageLayers() : await findSelected(target.layerIds)
  const scope: Scope =
    target.kind === 'page' ? { kind: 'page', name: host.pageName() } : { kind: 'selection', layers: roots.length }
  const layers: Layer[] = []
  const chunkOptions = {
    isStopped,
    onPause: () => {
      onCount(scope, layers.length)
    },
  }

  async function findSelected(layerIds: readonly string[]) {
    const found = await Promise.all(layerIds.map((layerId) => host.findLayer(layerId)))
    return found.filter((layer) => layer !== null)
  }

  async function sortByPage(selected: readonly Layer[]) {
    const unplaced = new Map(selected.map((layer) => [layer.id, layer]))
    const placed: Layer[] = []
    const pageWalk = walkLayers(host.pageLayers())
    await runInChunks(() => {
      const { value: layer } = pageWalk.next()
      if (!layer) return false
      if (unplaced.delete(layer.id)) placed.push(layer)
      return unplaced.size > 0
    }, chunkOptions)
    return [...placed, ...unplaced.values()]
  }

  const needsSorting = target.kind === 'selection' && roots.length > 1
  const walk = walkLayers(needsSorting ? await sortByPage(roots) : roots)
  await runInChunks(() => {
    const { value: layer } = walk.next()
    if (layer) layers.push(layer)
    return layer !== undefined
  }, chunkOptions)

  return { scope, layers }
}
