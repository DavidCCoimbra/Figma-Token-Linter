import type { Layer, LayerColour } from '../host/host'

export interface FoundColour extends LayerColour {
  id: string
  layerId: string
  layerName: string
}

export function readColours(layer: Layer): FoundColour[] {
  return layer.colours().map((colour) => ({
    ...colour,
    id: [layer.id, colour.property, colour.range?.start ?? 'all', colour.paintIndex].join('/'),
    layerId: layer.id,
    layerName: layer.name,
  }))
}

export function isSameColour(found: FoundColour, current: FoundColour): boolean {
  return (
    found.hex === current.hex &&
    found.tokenId === current.tokenId &&
    found.styleId === current.styleId &&
    found.words === current.words
  )
}
