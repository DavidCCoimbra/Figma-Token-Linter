import type { CollectionChoice, Token } from '../rule/types'
import type { BindOutcome, Host, Layer, LayerColour, LibraryTokens, PaintTarget, TextRange } from './host'
import { reportProblem } from './reportProblem'
import { createSeenNodes, isReachable, type SeenNodes } from './seenNodes'

export const PANEL_WIDTH = 320
const COMPONENT_SET_OUTLINE = '9747FF'
const LIBRARY_TIMEOUT_MS = 60_000

declare function setTimeout(callback: () => void, milliseconds: number): number
declare function clearTimeout(timer: number): void

type Mixed = typeof figma.mixed
type AnyTextNode = TextNode | TextPathNode
type ColourPlace = Pick<LayerColour, 'property' | 'range' | 'words'>

function toHex({ r, g, b }: RGB) {
  return [r, g, b]
    .map((channel) =>
      Math.round(channel * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
    .toUpperCase()
}

function isText(node: SceneNode): node is AnyTextNode {
  return node.type === 'TEXT' || node.type === 'TEXT_PATH'
}

function isChoice(value: unknown): value is CollectionChoice {
  return value === 'auto' || value === 'base' || value === 'role'
}

function readPaints(paints: readonly Paint[] | Mixed, styleId: string | Mixed, place: ColourPlace): LayerColour[] {
  if (paints === figma.mixed) return []
  return paints.flatMap((paint, paintIndex) =>
    paint.type === 'SOLID' && paint.visible !== false
      ? [
          {
            ...place,
            paintIndex,
            hex: toHex(paint.color),
            tokenId: paint.boundVariables?.color?.id ?? null,
            ...(typeof styleId === 'string' && styleId && { styleId }),
          },
        ]
      : [],
  )
}

function readFills(node: SceneNode): LayerColour[] {
  if (isText(node)) {
    const segments = node.getStyledTextSegments(['fills', 'fillStyleId'])
    const isMixed = segments.length > 1
    return segments.flatMap(({ fills, fillStyleId, characters, start, end }) =>
      readPaints(fills, fillStyleId, {
        property: 'text',
        range: isMixed ? { start, end } : null,
        words: isMixed ? characters : null,
      }),
    )
  }
  return 'fills' in node ? readPaints(node.fills, node.fillStyleId, { property: 'fill', range: null, words: null }) : []
}

function isDefaultOutline({ hex, tokenId, styleId }: LayerColour) {
  return hex === COMPONENT_SET_OUTLINE && tokenId === null && !styleId
}

function readStrokes(node: SceneNode): LayerColour[] {
  if (!('strokes' in node)) return []
  const strokes = readPaints(node.strokes, node.strokeStyleId, { property: 'stroke', range: null, words: null })
  return node.type === 'COMPONENT_SET' ? strokes.filter((stroke) => !isDefaultOutline(stroke)) : strokes
}

function toLayer(node: SceneNode, nodes: SeenNodes): Layer {
  nodes.remember(node.id, node)
  return {
    id: node.id,
    name: node.name,
    children: () => (isReachable(node) && 'children' in node ? node.children.map((child) => toLayer(child, nodes)) : []),
    colours: () => (isReachable(node) ? [...readFills(node), ...readStrokes(node)] : []),
  }
}

function findPage(node: SceneNode): PageNode | null {
  let parent = node.parent
  while (parent && parent.type !== 'PAGE') parent = parent.parent
  return parent
}

function pointedColourIds(value: VariableValue): string[] {
  if (typeof value !== 'object') return []
  if ('type' in value && value.type === 'VARIABLE_ALIAS') return [value.id]
  return 'color' in value && 'id' in value.color ? [value.color.id] : []
}

function opaqueHex(value: VariableValue | undefined): string | null {
  if (typeof value !== 'object' || !('r' in value)) return null
  return 'a' in value && value.a < 1 ? null : toHex(value)
}

function toToken(variable: Variable, collection: VariableCollection | undefined): Token {
  const hex = collection && opaqueHex(variable.valuesByMode[collection.defaultModeId])
  return {
    id: variable.id,
    name: variable.name,
    collectionKey: collection?.key ?? '',
    isRemote: variable.remote,
    pointsTo: [...new Set(Object.values(variable.valuesByMode).flatMap(pointedColourIds))],
    scopes: [...variable.scopes],
    ...(hex && { hex }),
  }
}

async function settle<T>(requests: readonly Promise<T>[]) {
  let timer = 0
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('Figma took too long to answer'))
    }, LIBRARY_TIMEOUT_MS)
  })
  const answers = await Promise.allSettled(requests.map((request) => Promise.race([request, timeout])))
  clearTimeout(timer)
  const found = answers.flatMap((answer) => (answer.status === 'fulfilled' ? [answer.value] : []))
  return { found, isComplete: found.length === requests.length }
}

async function readLibraries(usedCollectionKeys: readonly string[]): Promise<LibraryTokens> {
  const { teamLibrary, variables } = figma
  const listing = await settle([teamLibrary.getAvailableLibraryVariableCollectionsAsync()])
  const listed = listing.found.flat()
  const collectionKeys = new Set([...listed.map(({ key }) => key), ...usedCollectionKeys])
  const contents = await settle([...collectionKeys].map((key) => teamLibrary.getVariablesInLibraryCollectionAsync(key)))
  const colours = contents.found.flat().filter(({ resolvedType }) => resolvedType === 'COLOR')
  const colourKeys = new Set(colours.map(({ key }) => key))
  const imported = await settle([...colourKeys].map((key) => variables.importVariableByKeyAsync(key)))
  const collectionIds = new Set(imported.found.map(({ variableCollectionId }) => variableCollectionId))
  const owners = await settle([...collectionIds].map((id) => variables.getVariableCollectionByIdAsync(id)))
  const ownersById = new Map(owners.found.flatMap((owner) => (owner ? [[owner.id, owner]] : [])))
  const tokens = imported.found.map((variable) => toToken(variable, ownersById.get(variable.variableCollectionId)))
  const filledKeys = new Set(tokens.map(({ collectionKey }) => collectionKey))
  return {
    collections: listed
      .filter(({ key }) => filledKeys.has(key))
      .map(({ key, name, libraryName }) => ({ key, name: `${name} (${libraryName})` })),
    tokens,
    isComplete: [listing, contents, imported, owners].every(({ isComplete }) => isComplete),
  }
}

function withToken(paints: readonly Paint[] | Mixed, paintIndex: number, variable: Variable): Paint[] {
  const paint = paints === figma.mixed ? undefined : paints[paintIndex]
  if (paints === figma.mixed || paint?.type !== 'SOLID') throw new Error('This paint is not one solid colour')
  const bound = figma.variables.setBoundVariableForPaint(paint, 'color', variable)
  return paints.map((other, index) => (index === paintIndex ? bound : other))
}

function isSeeThrough({ opacity = 1 }: Paint) {
  return opacity < 1
}

async function write(paints: Paint[], set: (paints: Paint[]) => void | Promise<void>) {
  await set(paints)
  if (paints.some(isSeeThrough)) await set(paints)
}

async function loadFonts(node: AnyTextNode, { start, end }: TextRange) {
  try {
    await Promise.all(node.getRangeAllFontNames(start, end).map((font) => figma.loadFontAsync(font)))
    return true
  } catch {
    return false
  }
}

async function writePaint(node: SceneNode, { property, paintIndex }: PaintTarget, variable: Variable) {
  if (property === 'fill' && 'fills' in node) {
    await write(withToken(node.fills, paintIndex, variable), (paints) => node.setFillsAsync(paints))
  } else if (property === 'stroke' && 'strokes' in node) {
    await write(withToken(node.strokes, paintIndex, variable), (paints) => node.setStrokesAsync(paints))
  } else throw new Error(`This layer has no ${property}`)
}

function describePaints(node: SceneNode, { property, range }: PaintTarget) {
  if (property === 'text' && isText(node)) {
    const { characters } = node
    const start = range?.start ?? 0
    const end = range?.end ?? characters.length
    return JSON.stringify([characters, node.getRangeFills(start, end), node.getRangeFillStyleId(start, end)])
  }
  if (property === 'stroke') return JSON.stringify('strokes' in node && [node.strokes, node.strokeStyleId])
  return JSON.stringify('fills' in node && [node.fills, node.fillStyleId])
}

async function bindToken(nodes: SeenNodes, target: PaintTarget, tokenId: string): Promise<BindOutcome> {
  try {
    const node = await nodes.find(target.layerId)
    if (!node) return 'refused'
    const checked = describePaints(node, target)
    const variable = await figma.variables.getVariableByIdAsync(tokenId)
    if (!variable) return 'refused'
    if (target.property !== 'text' || !isText(node)) {
      if (describePaints(node, target) !== checked) return 'changed'
      await writePaint(node, target, variable)
      return 'bound'
    }
    const range = target.range ?? { start: 0, end: node.characters.length }
    if (!(await loadFonts(node, range))) return 'font'
    if (describePaints(node, target) !== checked) return 'changed'
    const fills = withToken(node.getRangeFills(range.start, range.end), target.paintIndex, variable)
    const isWholeText = range.start === 0 && range.end === node.characters.length
    if (!isWholeText && fills.some(isSeeThrough)) return 'opacity'
    await write(fills, (paints) => {
      node.setRangeFills(range.start, range.end, paints)
    })
    return 'bound'
  } catch {
    return 'refused'
  }
}

export function createFigmaHost(): Host {
  figma.skipInvisibleInstanceChildren = true
  const nodes = createSeenNodes()

  return {
    pageName: () => figma.currentPage.name,
    pageLayers: () => figma.currentPage.children.map((node) => toLayer(node, nodes)),
    selectedLayerIds: () =>
      figma.currentPage.selection.filter(isReachable).map((node) => {
        nodes.remember(node.id, node)
        return node.id
      }),
    findLayer: async (layerId) => {
      const node = await nodes.find(layerId)
      return node && toLayer(node, nodes)
    },
    readFileTokens: async () => {
      const [collections, variables] = await Promise.all([
        figma.variables.getLocalVariableCollectionsAsync(),
        figma.variables.getLocalVariablesAsync('COLOR'),
      ])
      const usedIds = new Set(variables.map(({ variableCollectionId }) => variableCollectionId))
      const collectionsById = new Map(collections.map((collection) => [collection.id, collection]))
      return {
        collections: collections.filter(({ id }) => usedIds.has(id)).map(({ key, name }) => ({ key, name })),
        tokens: variables.map((variable) => toToken(variable, collectionsById.get(variable.variableCollectionId))),
      }
    },
    readLibraryToken: async (tokenId) => {
      const variable = await figma.variables.getVariableByIdAsync(tokenId)
      if (variable?.resolvedType !== 'COLOR') return null
      const collection = await figma.variables.getVariableCollectionByIdAsync(variable.variableCollectionId)
      if (!collection) return null
      const { key, name } = collection
      return { collection: { key, name }, token: toToken(variable, collection) }
    },
    readLibraries,
    readStyleName: async (styleId) => (await figma.getStyleByIdAsync(styleId))?.name ?? null,
    resolveHexes: async (layerId, tokenIds) => {
      const [variables, node] = await Promise.all([
        Promise.all(tokenIds.map((tokenId) => figma.variables.getVariableByIdAsync(tokenId))),
        nodes.find(layerId),
      ])
      if (!node) return new Map()
      return new Map(
        variables.flatMap((variable): [string, string][] => {
          const hex = variable && opaqueHex(variable.resolveForConsumer(node).value)
          return hex ? [[variable.id, hex]] : []
        }),
      )
    },
    bindToken: (target, tokenId) => bindToken(nodes, target, tokenId),
    commitUndo: () => {
      figma.commitUndo()
    },
    undo: () => {
      figma.triggerUndo()
    },
    showLayer: async (layerId) => {
      const node = await nodes.find(layerId)
      const page = node && findPage(node)
      if (!page) return
      if (page.id !== figma.currentPage.id) await figma.setCurrentPageAsync(page)
      page.selection = [node]
      figma.viewport.scrollAndZoomIntoView([node])
    },
    resize: (height) => {
      figma.ui.resize(PANEL_WIDTH, height)
    },
    loadChoices: async (collectionKeys) => {
      const saved = await Promise.all(
        collectionKeys.map(async (key): Promise<[string, unknown]> => [key, await figma.clientStorage.getAsync(key)]),
      )
      return Object.fromEntries(
        saved.flatMap(([key, choice]): [string, CollectionChoice][] => (isChoice(choice) ? [[key, choice]] : [])),
      )
    },
    saveChoice: (collectionKey, choice) => figma.clientStorage.setAsync(collectionKey, choice),
    onSelectionChange: (listener) => {
      figma.on('selectionchange', listener)
      figma.on('currentpagechange', listener)
    },
    onLayersChange: (listener) => {
      const report = ({ nodeChanges }: NodeChangeEvent) => {
        for (const { id, node } of nodeChanges) nodes.remember(id, node)
        listener(nodeChanges.map(({ id }) => id)).catch(reportProblem)
      }
      let page = figma.currentPage
      page.on('nodechange', report)
      figma.on('currentpagechange', () => {
        page.off('nodechange', report)
        page = figma.currentPage
        page.on('nodechange', report)
      })
    },
  }
}
