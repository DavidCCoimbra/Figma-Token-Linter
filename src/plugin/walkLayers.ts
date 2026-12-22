import type { Layer } from '../host/host'

export function* walkLayers(roots: readonly Layer[]): Generator<Layer, void> {
  const seenIds = new Set<string>()
  const stack = [...roots].reverse()

  for (let layer = stack.pop(); layer; layer = stack.pop()) {
    if (seenIds.has(layer.id)) continue
    seenIds.add(layer.id)
    yield layer
    for (const child of [...layer.children()].reverse()) stack.push(child)
  }
}
