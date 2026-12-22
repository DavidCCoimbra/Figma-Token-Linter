import type { BindOutcome, Collection, Host, Layer, LayerColour, PaintTarget } from '../src/host/host'
import type { CollectionChoice, Token } from '../src/rule/types'

export interface FakePaint {
  hex: string
  tokenId?: string
  opacity?: number
  isHidden?: boolean
  isGradient?: boolean
}

export interface FakeText {
  words: string
  paints: FakePaint[]
  styleId?: string
}

export interface FakeLayer {
  id: string
  name?: string
  fills?: FakePaint[]
  strokes?: FakePaint[]
  fillStyleId?: string
  strokeStyleId?: string
  text?: FakeText[]
  children?: FakeLayer[]
  bindOutcome?: BindOutcome
}

export interface FakeToken {
  id: string
  name: string
  collectionKey: string
  value: { hex: string } | { tokenId: string }
  scopes?: string[]
  isRemote?: boolean
  plainHex?: string
}

export interface FakeLibrary {
  name: string
  collections: Collection[]
  tokens: FakeToken[]
  isBroken?: boolean
}

export interface FakeHostOptions {
  layers: FakeLayer[]
  collections?: Collection[]
  tokens?: FakeToken[]
  selectedIds?: string[]
  pageName?: string
  readCostMs?: number
  styles?: Record<string, string>
  libraries?: FakeLibrary[]
  isLibrarySearchHeld?: boolean
}

export interface FakeEdit {
  isEventLost?: boolean
}

export interface FakeHost extends Host {
  librarySearches: () => number
  finishLibrarySearch: () => void
  layerReads: () => number
  writes: () => readonly PaintTarget[]
  shownLayerIds: () => readonly string[]
  heights: () => readonly number[]
  layer: (layerId: string) => FakeLayer
  document: () => readonly FakeLayer[]
  selectByHand: (layerIds: string[]) => void
  openPage: (name: string) => void
  editByHand: (layerId: string, edit: (layer: FakeLayer) => void, options?: FakeEdit) => void
  deleteByHand: (layerId: string, options?: FakeEdit) => void
}

export function toToken(token: FakeToken): Token {
  return {
    id: token.id,
    name: token.name,
    collectionKey: token.collectionKey,
    isRemote: token.isRemote ?? false,
    pointsTo: 'tokenId' in token.value ? [token.value.tokenId] : [],
    scopes: token.scopes ?? ['ALL_SCOPES'],
    ...(token.plainHex && { hex: token.plainHex }),
  }
}

export function flatten(layers: readonly FakeLayer[]): FakeLayer[] {
  return layers.flatMap((layer) => [layer, ...flatten(layer.children ?? [])])
}

function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

function wait(milliseconds: number): void {
  const end = performance.now() + milliseconds
  while (performance.now() < end);
}

function paintColours(paints: readonly FakePaint[], styleId: string | undefined, place: Pick<LayerColour, 'property' | 'range' | 'words'>): LayerColour[] {
  return paints.flatMap((paint, paintIndex) =>
    paint.isHidden || paint.isGradient
      ? []
      : [{ ...place, paintIndex, hex: paint.hex, tokenId: paint.tokenId ?? null, ...(styleId && { styleId }) }],
  )
}

function textColours(segments: readonly FakeText[]): LayerColour[] {
  let start = 0
  return segments.flatMap((segment) => {
    const range = { start, end: start + segment.words.length }
    start = range.end
    const isMixed = segments.length > 1
    return paintColours(segment.paints, segment.styleId, {
      property: 'text',
      range: isMixed ? range : null,
      words: isMixed ? segment.words : null,
    })
  })
}

function targetPaints(layer: FakeLayer, target: PaintTarget): FakePaint[] {
  if (target.property === 'fill') return layer.fills ?? []
  if (target.property === 'stroke') return layer.strokes ?? []
  const segments = layer.text ?? []
  const { range } = target
  if (!range) {
    if (segments.length !== 1) throw new Error('Mixed text needs a range')
    return segments[0]?.paints ?? []
  }
  let start = 0
  for (const segment of segments) {
    const end = start + segment.words.length
    if (start === range.start && end === range.end) return segment.paints
    start = end
  }
  throw new Error('The range is not one text segment')
}

function detachStyle(layer: FakeLayer, { property, range }: PaintTarget): void {
  if (property === 'fill') delete layer.fillStyleId
  else if (property === 'stroke') delete layer.strokeStyleId
  else {
    let start = 0
    for (const segment of layer.text ?? []) {
      if (!range || range.start === start) delete segment.styleId
      start += segment.words.length
    }
  }
}

export function createFakeHost(options: FakeHostOptions): FakeHost {
  const { collections = [], tokens = [], readCostMs = 0, styles = {}, libraries = [], isLibrarySearchHeld = false } = options
  const libraryTokens = libraries.flatMap((library) => library.tokens.map((token) => ({ ...token, isRemote: true })))
  const libraryCollections = libraries.flatMap((library) => library.collections)
  const tokensById = new Map([...libraryTokens, ...tokens].map((token) => [token.id, token]))
  let finishLibrarySearch: () => void = () => undefined
  const librarySearchEnd = isLibrarySearchHeld ? new Promise<void>((resolve) => { finishLibrarySearch = resolve }) : null
  let librarySearches = 0
  const choices: Record<string, CollectionChoice> = {}
  const selectionListeners: (() => void)[] = []
  const layerListeners: ((layerIds: readonly string[]) => void)[] = []
  const writes: PaintTarget[] = []
  const shown: string[] = []
  const heights: number[] = []
  let current = copy(options.layers)
  let steps = [copy(current)]
  let selectedIds = options.selectedIds ?? []
  let reads = 0
  let pageName = options.pageName ?? 'Checkout'

  function find(layerId: string): FakeLayer | undefined {
    return flatten(current).find((layer) => layer.id === layerId)
  }

  function resolve(tokenId: string): string | undefined {
    const value = tokensById.get(tokenId)?.value
    if (!value) return undefined
    return 'hex' in value ? value.hex : resolve(value.tokenId)
  }

  function toLayer(layer: FakeLayer): Layer {
    return {
      id: layer.id,
      name: layer.name ?? layer.id,
      children: () => (layer.children ?? []).map(toLayer),
      colours: () => {
        reads += 1
        wait(readCostMs)
        return [
          ...paintColours(layer.fills ?? [], layer.fillStyleId, { property: 'fill', range: null, words: null }),
          ...paintColours(layer.strokes ?? [], layer.strokeStyleId, { property: 'stroke', range: null, words: null }),
          ...textColours(layer.text ?? []),
        ]
      },
    }
  }

  function announce(layerIds: readonly string[]): void {
    setTimeout(() => {
      for (const listener of layerListeners) listener(layerIds)
    }, 0)
  }

  function changedIds(before: readonly FakeLayer[], after: readonly FakeLayer[]): string[] {
    const describe = (layers: readonly FakeLayer[]) =>
      new Map(flatten(layers).map((layer) => [layer.id, JSON.stringify({ ...layer, children: null })]))
    const old = describe(before)
    const fresh = describe(after)
    const isAddedOrRemoved = (id: string) => old.has(id) !== fresh.has(id)
    const insideAnother = new Set(
      flatten([...before, ...after])
        .filter((layer) => isAddedOrRemoved(layer.id))
        .flatMap((layer) => flatten(layer.children ?? []).map(({ id }) => id)),
    )
    return [...new Set([...old.keys(), ...fresh.keys()])].filter(
      (id) => old.get(id) !== fresh.get(id) && !(isAddedOrRemoved(id) && insideAnother.has(id)),
    )
  }

  function commit(): void {
    steps.push(copy(current))
  }

  function required(layerId: string): FakeLayer {
    const layer = find(layerId)
    if (!layer) throw new Error(`No layer ${layerId}`)
    return layer
  }

  function without(layers: readonly FakeLayer[], layerId: string): FakeLayer[] {
    return layers
      .filter((layer) => layer.id !== layerId)
      .map((layer) => (layer.children ? { ...layer, children: without(layer.children, layerId) } : layer))
  }

  return {
    pageName: () => pageName,
    pageLayers: () => current.map(toLayer),
    selectedLayerIds: () => selectedIds,
    findLayer: async (layerId) => {
      const layer = find(layerId)
      return layer ? toLayer(layer) : null
    },
    readFileTokens: async () => {
      const local = tokens.filter((token) => !token.isRemote)
      const remoteKeys = new Set(tokens.filter((token) => token.isRemote).map((token) => token.collectionKey))
      return {
        collections: collections.filter((collection) => !remoteKeys.has(collection.key)),
        tokens: local.map(toToken),
      }
    },
    readLibraryToken: async (tokenId) => {
      const token = tokensById.get(tokenId)
      const collection = [...collections, ...libraryCollections].find(({ key }) => key === token?.collectionKey)
      return token?.isRemote && collection ? { collection, token: toToken(token) } : null
    },
    readLibraries: async () => {
      librarySearches += 1
      await librarySearchEnd
      const loaded = libraries.filter(({ isBroken }) => !isBroken)
      const keys = new Set(loaded.flatMap((library) => library.collections.map(({ key }) => key)))
      return {
        collections: loaded.flatMap((library) => library.collections.map(({ key, name }) => ({ key, name: `${name} (${library.name})` }))),
        tokens: libraryTokens.filter(({ collectionKey }) => keys.has(collectionKey)).map(toToken),
        isComplete: loaded.length === libraries.length,
      }
    },
    readStyleName: async (styleId) => styles[styleId] ?? null,
    resolveHexes: async (layerId, tokenIds) =>
      new Map(
        tokenIds.flatMap((tokenId): [string, string][] => {
          const hex = find(layerId) && resolve(tokenId)
          return hex ? [[tokenId, hex]] : []
        }),
      ),
    bindToken: async (target, tokenId) => {
      const layer = required(target.layerId)
      if (layer.bindOutcome && layer.bindOutcome !== 'bound') return layer.bindOutcome
      const paint = targetPaints(layer, target)[target.paintIndex]
      const hex = resolve(tokenId)
      if (!paint || !hex) return 'refused'
      paint.tokenId = tokenId
      paint.hex = hex
      detachStyle(layer, target)
      writes.push(target)
      announce([target.layerId])
      return 'bound'
    },
    commitUndo: commit,
    undo: () => {
      const before = current
      const latest = steps[steps.length - 1] ?? []
      if (changedIds(latest, current).length === 0 && steps.length > 1) steps = steps.slice(0, -1)
      current = copy(steps[steps.length - 1] ?? [])
      announce(changedIds(before, current))
    },
    showLayer: async (layerId) => {
      shown.push(layerId)
      selectedIds = [layerId]
      for (const listener of selectionListeners) listener()
    },
    resize: (height) => {
      heights.push(height)
    },
    loadChoices: async (keys) =>
      Object.fromEntries(
        keys.flatMap((key): [string, CollectionChoice][] => {
          const choice = choices[key]
          return choice ? [[key, choice]] : []
        }),
      ),
    saveChoice: async (key, choice) => {
      choices[key] = choice
    },
    onSelectionChange: (listener) => {
      selectionListeners.push(listener)
    },
    onLayersChange: (listener) => {
      layerListeners.push(listener)
    },
    librarySearches: () => librarySearches,
    finishLibrarySearch: () => {
      finishLibrarySearch()
    },
    layerReads: () => reads,
    writes: () => writes,
    shownLayerIds: () => shown,
    heights: () => heights,
    layer: (layerId) => copy(required(layerId)),
    document: () => copy(current),
    selectByHand: (layerIds) => {
      selectedIds = layerIds
      for (const listener of selectionListeners) listener()
    },
    openPage: (name) => {
      pageName = name
      selectedIds = []
      for (const listener of selectionListeners) listener()
    },
    editByHand: (layerId, edit, { isEventLost = false } = {}) => {
      edit(required(layerId))
      commit()
      if (!isEventLost) announce([layerId])
    },
    deleteByHand: (layerId, { isEventLost = false } = {}) => {
      current = without(current, layerId)
      commit()
      if (!isEventLost) announce([layerId])
    },
  }
}
