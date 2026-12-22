import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFigmaHost } from './figmaHost'

const mixed = Symbol('mixed')
const green = { r: 15 / 255, g: 122 / 255, b: 95 / 255 }
const alias = (id: string) => ({ type: 'VARIABLE_ALIAS', id })
const solid = (extra: object = {}) => ({ type: 'SOLID', color: green, ...extra })
const boundTo = (id: string) => solid({ boundVariables: { color: alias(id) } })
const gradient = { type: 'GRADIENT_LINEAR', gradientStops: [] }

type StubPaint = { opacity?: number; boundVariables?: object }

function storedPaints(current: unknown, written: StubPaint[]) {
  const bindings = (paints: unknown) => JSON.stringify((paints as StubPaint[]).map(({ boundVariables }) => boundVariables ?? null))
  if (Array.isArray(current) && bindings(current) === bindings(written)) return written
  return written.map((paint) => (paint.boundVariables && paint.opacity !== undefined ? { ...paint, opacity: 1 } : paint))
}

interface StubNode {
  id: string
  type: string
  removed: boolean
  children?: StubNode[]
  parent?: StubNode | null
  [property: string]: unknown
}

function node(id: string, properties: object = {}): StubNode {
  const created: StubNode = { id, name: `Layer ${id}`, type: 'RECTANGLE', removed: false, parent: null, ...properties }
  created.setFillsAsync = async (fills: StubPaint[]) => { created.fills = storedPaints(created.fills, fills) }
  created.setStrokesAsync = async (strokes: StubPaint[]) => { created.strokes = storedPaints(created.strokes, strokes) }
  for (const child of created.children ?? []) child.parent = created
  return created
}

function hideInsideInstance(hidden: StubNode) {
  const { removed, type } = hidden
  const refuse = () => { throw new Error('The node is not visible') }
  for (const property of ['removed', 'type']) Object.defineProperty(hidden, property, { get: refuse, configurable: true })
  return () => { Object.defineProperties(hidden, { removed: { value: removed, writable: true }, type: { value: type, writable: true } }) }
}

function textNode(id: string, segments: { characters: string; fills: unknown[]; fillStyleId?: string }[], properties: object = {}) {
  let start = 0
  const placed = segments.map((segment) => {
    const range = { start, end: start + segment.characters.length }
    start = range.end
    return { ...segment, ...range }
  })
  const setRangeFills = vi.fn()
  const text = node(id, {
    type: 'TEXT',
    characters: segments.map(({ characters }) => characters).join(''),
    fills: segments.length > 1 ? mixed : segments[0]?.fills,
    getStyledTextSegments: () => placed,
    getRangeAllFontNames: () => [{ family: 'Inter', style: 'Regular' }],
    getRangeFills: (from: number, to: number) => placed.find((segment) => segment.start === from && segment.end === to)?.fills ?? mixed,
    getRangeFillStyleId: (from: number, to: number) => placed.find((segment) => segment.start === from && segment.end === to)?.fillStyleId ?? '',
    setRangeFills,
    ...properties,
  })
  return { text, setRangeFills }
}

function page(id: string, children: StubNode[] = []) {
  const listeners = new Set<(event: object) => void>()
  return Object.assign(node(id, { type: 'PAGE', name: `Page ${id}`, children, selection: [] }), {
    listeners,
    on: (_type: string, listener: (event: object) => void) => listeners.add(listener),
    off: (_type: string, listener: (event: object) => void) => listeners.delete(listener),
  })
}

function variable(id: string, properties: object = {}) {
  return {
    id,
    name: id,
    remote: false,
    resolvedType: 'COLOR',
    variableCollectionId: 'collection',
    valuesByMode: { light: green },
    scopes: ['ALL_SCOPES'],
    resolveForConsumer: () => ({ value: green, resolvedType: 'COLOR' }),
    ...properties,
  }
}

interface StubOptions {
  pages?: ReturnType<typeof page>[]
  variables?: ReturnType<typeof variable>[]
  collections?: { id: string; key: string; name: string; defaultModeId?: string }[]
  styles?: { id: string; name: string }[]
  libraries?: StubLibrary[]
}

interface StubLibrary {
  key: string
  name: string
  libraryName: string
  isUnlisted?: boolean
  isBroken?: boolean
  variables: ReturnType<typeof variable>[]
  brokenIds?: string[]
}

function openFigma({
  pages = [page('page')],
  variables = [],
  collections = [{ id: 'collection', key: 'theme-key', name: 'Theme', defaultModeId: 'light' }],
  styles = [],
  libraries = [],
}: StubOptions = {}) {
  const listeners = new Map<string, (() => void)[]>()
  const stored = new Map<string, unknown>()
  const nodes = new Map<string, StubNode>()
  const add = (added: StubNode) => {
    nodes.set(added.id, added)
    added.children?.forEach(add)
  }
  pages.forEach(add)

  const imports = libraries.flatMap(({ variables: published, brokenIds = [] }) => published.filter(({ id }) => !brokenIds.includes(id)))
  const figma = {
    mixed,
    teamLibrary: {
      getAvailableLibraryVariableCollectionsAsync: vi.fn(async () =>
        libraries.filter(({ isUnlisted }) => !isUnlisted).map(({ key, name, libraryName }) => ({ key, name, libraryName })),
      ),
      getVariablesInLibraryCollectionAsync: vi.fn(async (key: string) => {
        const library = libraries.find((found) => found.key === key)
        if (!library || library.isBroken) throw new Error('No access')
        return library.variables.map(({ id, name, resolvedType }) => ({ key: `key-${id}`, name, resolvedType }))
      }),
    },
    skipInvisibleInstanceChildren: false,
    currentPage: pages[0],
    getNodeByIdAsync: (id: string) => nodes.get(id)?.removed ? new Promise(() => undefined) : Promise.resolve(nodes.get(id) ?? null),
    setCurrentPageAsync: vi.fn(async (next: ReturnType<typeof page>) => { figma.currentPage = next }),
    loadFontAsync: vi.fn(async () => undefined),
    getStyleByIdAsync: async (id: string) => styles.find((style) => style.id === id) ?? null,
    commitUndo: vi.fn(),
    triggerUndo: vi.fn(),
    on: (type: string, listener: () => void) => listeners.set(type, [...(listeners.get(type) ?? []), listener]),
    viewport: { scrollAndZoomIntoView: vi.fn() },
    ui: { resize: vi.fn() },
    clientStorage: {
      getAsync: async (key: string) => stored.get(key),
      setAsync: async (key: string, value: unknown) => { stored.set(key, value) },
    },
    variables: {
      getLocalVariablesAsync: async () => variables.filter(({ remote }) => !remote),
      getLocalVariableCollectionsAsync: async () => collections,
      getVariableByIdAsync: async (id: string) => variables.find((found) => found.id === id) ?? null,
      getVariableCollectionByIdAsync: vi.fn(async (id: string) => collections.find((found) => found.id === id) ?? null),
      importVariableByKeyAsync: vi.fn(async (key: string) => {
        const found = imports.find(({ id }) => key === `key-${id}`)
        if (!found) throw new Error('Not published')
        return found
      }),
      setBoundVariableForPaint: (paint: object, field: string, { id }: { id: string }) => ({
        ...paint,
        boundVariables: { [field]: alias(id) },
      }),
    },
  }
  vi.stubGlobal('figma', figma)
  return { figma, host: createFigmaHost(), stored, emit: (type: string) => listeners.get(type)?.forEach((listener) => { listener() }) }
}

const coloursOf = (...layers: StubNode[]) => openFigma({ pages: [page('page', layers)] }).host.pageLayers().map((layer) => layer.colours())

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('reading layers', () => {
  it('skips hidden layers inside instances', () => {
    expect(openFigma().figma.skipInvisibleInstanceChildren).toBe(true)
  })

  it('reads solid, visible fills and strokes with their place among the paints', () => {
    const [colours] = coloursOf(node('a', {
      fills: [gradient, { type: 'IMAGE' }, solid({ visible: false }), solid()],
      strokes: [boundTo('green600')],
    }))

    expect(colours).toEqual([
      { property: 'fill', paintIndex: 3, range: null, words: null, hex: '0F7A5F', tokenId: null },
      { property: 'stroke', paintIndex: 0, range: null, words: null, hex: '0F7A5F', tokenId: 'green600' },
    ])
  })

  it('leaves out the outline Figma draws on a component set, and only that', () => {
    const outline = solid({ color: { r: 151 / 255, g: 71 / 255, b: 1 } })
    const boundOutline = { ...outline, boundVariables: { color: alias('purple') } }
    const [untouched, restyled, styled, frame] = coloursOf(
      node('untouched', { type: 'COMPONENT_SET', fills: [], strokes: [outline] }),
      node('restyled', { type: 'COMPONENT_SET', fills: [outline], strokes: [outline, solid(), boundOutline] }),
      node('styled', { type: 'COMPONENT_SET', fills: [], strokes: [outline], strokeStyleId: 'S:purple' }),
      node('frame', { type: 'FRAME', fills: [], strokes: [outline] }),
    )
    expect(untouched).toEqual([])
    expect(restyled).toMatchObject([
      { property: 'fill', hex: '9747FF' },
      { property: 'stroke', paintIndex: 1, hex: '0F7A5F' },
      { property: 'stroke', paintIndex: 2, tokenId: 'purple' },
    ])
    expect(styled).toMatchObject([{ property: 'stroke', hex: '9747FF', styleId: 'S:purple' }])
    expect(frame).toMatchObject([{ property: 'stroke', hex: '9747FF' }])
  })

  it('gives each colour the style it comes from', () => {
    const { text } = textNode('text', [
      { characters: 'Pay ', fills: [solid()], fillStyleId: 'S:brand' },
      { characters: 'now', fills: [solid()], fillStyleId: '' },
    ])
    const box = node('box', { fills: [solid()], fillStyleId: 'S:brand', strokes: [solid()], strokeStyleId: 'S:line' })
    const styles = coloursOf(box, text).map((colours) => colours.map(({ property, words, styleId }) => [property, words, styleId]))

    expect(styles).toEqual([
      [['fill', null, 'S:brand'], ['stroke', null, 'S:line']],
      [['text', 'Pay ', 'S:brand'], ['text', 'now', undefined]],
    ])
  })

  it('reads the name of a style, or nothing when it is gone', async () => {
    const { host } = openFigma({ styles: [{ id: 'S:brand', name: 'Brand/Green' }] })

    expect(await Promise.all([host.readStyleName('S:brand'), host.readStyleName('S:gone')])).toEqual(['Brand/Green', null])
  })

  it('finds nothing in mixed or missing paints', () => {
    expect(coloursOf(node('vector', { fills: mixed, strokes: [] }), node('group', { type: 'GROUP' }))).toEqual([[], []])
  })

  it('reads each colour of mixed text with its words', () => {
    const { text } = textNode('note', [{ characters: 'Leave by', fills: [solid()] }, { characters: ' 5 pm', fills: [boundTo('link')] }])

    expect(coloursOf(text)[0]).toMatchObject([
      { property: 'text', range: { start: 0, end: 8 }, words: 'Leave by', tokenId: null },
      { property: 'text', range: { start: 8, end: 13 }, words: ' 5 pm', tokenId: 'link' },
    ])
  })

  it('gives no range or words to text in one colour', () => {
    const { text } = textNode('note', [{ characters: 'Pay', fills: [solid()] }])

    expect(coloursOf(text)[0]).toMatchObject([{ property: 'text', range: null, words: null }])
  })

  it('finds nothing in a layer removed after it was listed', () => {
    const frame = node('frame', { type: 'FRAME', fills: [solid()], children: [node('a')] })
    const [layer] = openFigma({ pages: [page('page', [frame])] }).host.pageLayers()
    expect(layer?.children().map(({ id }) => id)).toEqual(['a'])
    frame.removed = true

    expect(layer?.children()).toEqual([])
    expect(layer?.colours()).toEqual([])
  })

  it('finds a layer by id, but not a page or an unknown id', async () => {
    const { host } = openFigma({ pages: [page('page', [node('a')])] })

    expect(await host.findLayer('a')).toMatchObject({ id: 'a', name: 'Layer a' })
    expect(await Promise.all([host.findLayer('page'), host.findLayer('gone')])).toEqual([null, null])
  })
})

describe('reading tokens', () => {
  it('lists the colour collections and what each token points to, in every mode', async () => {
    const { host } = openFigma({
      collections: [{ id: 'collection', key: 'theme-key', name: 'Theme' }, { id: 'sizes', key: 'sizes-key', name: 'Sizes' }],
      variables: [
        variable('role', {
          valuesByMode: {
            light: alias('green600'),
            dark: alias('green400'),
            dim: { color: alias('green600'), opacity: alias('half') },
            plain: { color: green, opacity: alias('half') },
          },
        }),
      ],
    })

    expect(await host.readFileTokens()).toEqual({
      collections: [{ key: 'theme-key', name: 'Theme' }],
      tokens: [
        { id: 'role', name: 'role', collectionKey: 'theme-key', isRemote: false, pointsTo: ['green600', 'green400'], scopes: ['ALL_SCOPES'] },
      ],
    })
  })

  it('reads a library colour token with its collection, and nothing else', async () => {
    const { host } = openFigma({ variables: [variable('shared', { remote: true }), variable('size', { resolvedType: 'FLOAT' })] })

    expect(await host.readLibraryToken('shared')).toMatchObject({
      collection: { key: 'theme-key', name: 'Theme' },
      token: { id: 'shared', isRemote: true, collectionKey: 'theme-key' },
    })
    expect(await Promise.all([host.readLibraryToken('size'), host.readLibraryToken('gone')])).toEqual([null, null])
  })

  it('gives a token its colour when the default mode holds one opaque value', async () => {
    const { host } = openFigma({
      variables: [
        variable('plain', { valuesByMode: { dark: { r: 0, g: 0, b: 0 }, light: green } }),
        variable('faint', { valuesByMode: { light: { ...green, a: 0.5 } } }),
        variable('role', { valuesByMode: { light: alias('plain') } }),
        variable('shared', { remote: true }),
      ],
    })
    const { tokens } = await host.readFileTokens()

    expect(tokens.map(({ id, hex }) => [id, hex])).toEqual([['plain', '0F7A5F'], ['faint', undefined], ['role', undefined]])
    expect((await host.readLibraryToken('shared'))?.token.hex).toBe('0F7A5F')
  })

  it('resolves colours on the layer, and leaves out see-through and unreadable ones', async () => {
    const resolvesTo = (value: object) => ({ resolveForConsumer: () => ({ value, resolvedType: 'COLOR' }) })
    const { host } = openFigma({
      pages: [page('page', [node('a')])],
      variables: [variable('solid', resolvesTo({ ...green, a: 1 })), variable('faint', resolvesTo({ ...green, a: 0.5 }))],
    })

    expect(await host.resolveHexes('a', ['solid', 'faint', 'gone'])).toEqual(new Map([['solid', '0F7A5F']]))
    expect(await host.resolveHexes('gone', ['solid'])).toEqual(new Map())
  })
})

describe('reading libraries', () => {
  const collections = [
    { id: 'brand-id', key: 'brand', name: 'Theme', defaultModeId: 'light' },
    { id: 'kit-id', key: 'kit', name: 'Kit', defaultModeId: 'dark' },
  ]
  const fromBrand = (id: string, properties: object = {}) => variable(id, { remote: true, variableCollectionId: 'brand-id', ...properties })
  const fromKit = (id: string) => variable(id, { remote: true, variableCollectionId: 'kit-id', valuesByMode: { light: { r: 0, g: 0, b: 0 }, dark: green } })
  const brand: StubLibrary = { key: 'brand', name: 'Theme', libraryName: 'Brand kit', variables: [fromBrand('danger'), fromBrand('link')] }
  const kit: StubLibrary = { key: 'kit', name: 'Kit', libraryName: 'Big kit', isUnlisted: true, variables: [fromKit('surface')] }
  const idsOf = ({ tokens }: { tokens: readonly { id: string }[] }) => tokens.map(({ id }) => id)

  it('names each listed collection with its library, and asks for each collection once', async () => {
    const { figma, host } = openFigma({ collections, libraries: [brand] })

    expect(await host.readLibraries(['brand'])).toEqual({
      collections: [{ key: 'brand', name: 'Theme (Brand kit)' }],
      tokens: ['danger', 'link'].map((id) => ({
        id, name: id, collectionKey: 'brand', isRemote: true, pointsTo: [], scopes: ['ALL_SCOPES'], hex: '0F7A5F',
      })),
      isComplete: true,
    })
    expect(figma.teamLibrary.getVariablesInLibraryCollectionAsync).toHaveBeenCalledOnce()
    expect(figma.variables.getVariableCollectionByIdAsync).toHaveBeenCalledOnce()
  })

  it('reads a used collection that Figma does not list, with the colour of its default mode', async () => {
    const { host } = openFigma({ collections, libraries: [kit] })

    expect(await host.readLibraries([])).toEqual({ collections: [], tokens: [], isComplete: true })
    expect(await host.readLibraries(['kit'])).toMatchObject({
      collections: [],
      tokens: [{ id: 'surface', collectionKey: 'kit', hex: '0F7A5F' }],
      isComplete: true,
    })
  })

  it('imports only colours, and leaves out a collection without any', async () => {
    const sizes: StubLibrary = { key: 'sizes', name: 'Sizes', libraryName: 'Brand kit', variables: [variable('gap', { resolvedType: 'FLOAT' })] }
    const { figma, host } = openFigma({ collections, libraries: [sizes, brand] })
    const found = await host.readLibraries([])

    expect(found.collections.map(({ key }) => key)).toEqual(['brand'])
    expect(figma.variables.importVariableByKeyAsync.mock.calls).toEqual([['key-danger'], ['key-link']])
  })

  it('keeps the rest when a collection or a token can not be loaded', async () => {
    const { host } = openFigma({ collections, libraries: [{ ...kit, isBroken: true }, { ...brand, brokenIds: ['link'] }] })
    const oneTokenLess = await host.readLibraries([])
    const noKit = await host.readLibraries(['kit'])

    expect([idsOf(oneTokenLess), oneTokenLess.isComplete]).toEqual([['danger'], false])
    expect([idsOf(noKit), noKit.isComplete]).toEqual([['danger'], false])
  })

  it('keeps the used collections when the list can not be loaded', async () => {
    const { figma, host } = openFigma({ collections, libraries: [kit] })
    figma.teamLibrary.getAvailableLibraryVariableCollectionsAsync.mockRejectedValueOnce(new Error('Offline'))
    const found = await host.readLibraries(['kit'])

    expect([idsOf(found), found.isComplete]).toEqual([['surface'], false])
  })

  it('is not complete when the collection of a token can not be loaded', async () => {
    const { figma, host } = openFigma({ collections, libraries: [brand] })
    figma.variables.getVariableCollectionByIdAsync.mockRejectedValueOnce(new Error('Offline'))

    expect((await host.readLibraries([])).isComplete).toBe(false)
  })

  it('gives a token once when two collections list it', async () => {
    const extended: StubLibrary = { ...brand, key: 'extended', name: 'Extended' }
    const { host } = openFigma({ collections, libraries: [brand, extended] })

    expect(idsOf(await host.readLibraries([]))).toEqual(['danger', 'link'])
  })

  it('goes on without a token that never arrives', async () => {
    vi.useFakeTimers()
    const { figma, host } = openFigma({ collections, libraries: [brand] })
    figma.variables.importVariableByKeyAsync.mockReturnValueOnce(new Promise(() => undefined))
    const reading = host.readLibraries([])
    await vi.advanceTimersByTimeAsync(60_000)
    const found = await reading
    vi.useRealTimers()

    expect([idsOf(found), found.isComplete]).toEqual([['link'], false])
  })
})

describe('finding a layer that was deleted', () => {
  it('answers without asking Figma, which waits for its server', async () => {
    const layer = node('a')
    const { host } = openFigma({ pages: [page('page', [layer])] })
    host.pageLayers()
    layer.removed = true
    expect(await host.findLayer('a')).toBeNull()

    layer.removed = false
    expect((await host.findLayer('a'))?.id).toBe('a')
  })

  it('knows a selected layer and one named in a change', async () => {
    const [selected, added] = [node('selected'), node('added')]
    const only = page('page', [selected, added])
    only.selection = [selected]
    const { host } = openFigma({ pages: [only] })
    host.selectedLayerIds()
    host.onLayersChange(async () => undefined)
    for (const listener of only.listeners) listener({ nodeChanges: [{ type: 'CREATE', id: added.id, node: added }] })
    selected.removed = true
    added.removed = true

    expect(await Promise.all([host.findLayer('selected'), host.findLayer('added')])).toEqual([null, null])
  })
})

describe('a layer hidden inside an instance after it was seen', () => {
  it('counts as gone until it is shown again', async () => {
    const layer = node('a', { fills: [solid()] })
    const only = page('page', [layer])
    const { host } = openFigma({ pages: [only], variables: [variable('role')] })
    const [seen] = host.pageLayers()
    const listener = vi.fn(async () => undefined)
    host.onLayersChange(listener)
    const show = hideInsideInstance(layer)
    for (const report of only.listeners) report({ nodeChanges: [{ type: 'PROPERTY_CHANGE', id: 'a', node: layer }] })

    expect(listener).toHaveBeenCalledWith(['a'])
    expect(await host.findLayer('a')).toBeNull()
    expect([seen?.children(), seen?.colours()]).toEqual([[], []])
    expect(await host.bindToken({ layerId: 'a', property: 'fill', paintIndex: 0, range: null }, 'role')).toBe('refused')
    await host.showLayer('a')
    show()
    expect(await host.findLayer('a')).toMatchObject({ id: 'a' })
  })
})

describe('binding a token', () => {
  const variables = [variable('role')]
  const whole = { paintIndex: 0, range: null }

  it('changes one paint and keeps its opacity and the others', async () => {
    const layer = node('a', { fills: [gradient, solid({ opacity: 0.5 })], strokes: [solid()] })
    const { host } = openFigma({ pages: [page('page', [layer])], variables })

    expect(await host.bindToken({ layerId: 'a', property: 'fill', paintIndex: 1, range: null }, 'role')).toBe('bound')
    expect(layer.fills).toEqual([gradient, { ...boundTo('role'), opacity: 0.5 }])
    expect(layer.strokes).toEqual([solid()])
    expect(await host.bindToken({ layerId: 'a', property: 'stroke', ...whole }, 'role')).toBe('bound')
    expect(layer.strokes).toEqual([boundTo('role')])
  })

  it('keeps the opacity of the other paints that already use a token', async () => {
    const half = { ...boundTo('role'), opacity: 0.5 }
    const layer = node('a', { fills: [solid(), half], strokes: [solid({ opacity: 0.5 })] })
    const { host } = openFigma({ pages: [page('page', [layer])], variables })

    expect(await host.bindToken({ layerId: 'a', property: 'fill', ...whole }, 'role')).toBe('bound')
    expect(layer.fills).toEqual([boundTo('role'), half])
    expect(await host.bindToken({ layerId: 'a', property: 'stroke', ...whole }, 'role')).toBe('bound')
    expect(layer.strokes).toEqual([half])
  })

  it('keeps the opacity of a whole text', async () => {
    const { text, setRangeFills } = textNode('note', [{ characters: 'Pay', fills: [solid({ opacity: 0.5 })] }])
    const { host } = openFigma({ pages: [page('page', [text])], variables })
    let fills: unknown = text.fills
    setRangeFills.mockImplementation((_start: number, _end: number, written: StubPaint[]) => { fills = storedPaints(fills, written) })

    expect(await host.bindToken({ layerId: 'note', property: 'text', ...whole }, 'role')).toBe('bound')
    expect(fills).toEqual([{ ...boundTo('role'), opacity: 0.5 }])
  })

  it('leaves a see-through colour on part of a text alone, because Figma would make it solid', async () => {
    const { text, setRangeFills } = textNode('note', [{ characters: 'Leave by', fills: [solid()] }, { characters: ' 5 pm', fills: [solid({ opacity: 0.5 })] }])
    const { host } = openFigma({ pages: [page('page', [text])], variables })

    expect(await host.bindToken({ layerId: 'note', property: 'text', paintIndex: 0, range: { start: 8, end: 13 } }, 'role')).toBe('opacity')
    expect(setRangeFills).not.toHaveBeenCalled()
  })

  it('loads the fonts, then changes only the range of the text', async () => {
    const { text, setRangeFills } = textNode('note', [{ characters: 'Leave by', fills: [solid()] }, { characters: ' 5 pm', fills: [solid()] }])
    const { figma, host } = openFigma({ pages: [page('page', [text])], variables })

    expect(await host.bindToken({ layerId: 'note', property: 'text', paintIndex: 0, range: { start: 8, end: 13 } }, 'role')).toBe('bound')
    expect(setRangeFills.mock.calls).toEqual([[8, 13, [boundTo('role')]]])
    expect(figma.loadFontAsync.mock.invocationCallOrder[0]).toBeLessThan(setRangeFills.mock.invocationCallOrder[0] ?? 0)
  })

  it('writes nothing when a style arrives while it waits', async () => {
    const segment = { characters: 'Pay', fills: [solid()], fillStyleId: '' }
    const { text, setRangeFills } = textNode('note', [segment])
    text.getRangeFillStyleId = () => segment.fillStyleId
    const layer = node('a', { fills: [solid()], strokes: [solid()], fillStyleId: '', strokeStyleId: '' })
    const { figma, host } = openFigma({ pages: [page('page', [text, layer])], variables })
    figma.loadFontAsync.mockImplementation(async () => { segment.fillStyleId = 'S:brand' })
    expect(await host.bindToken({ layerId: 'note', property: 'text', ...whole }, 'role')).toBe('changed')
    expect(setRangeFills).not.toHaveBeenCalled()

    const { getVariableByIdAsync } = figma.variables
    for (const [property, styleId] of [['fill', 'fillStyleId'], ['stroke', 'strokeStyleId']] as const) {
      figma.variables.getVariableByIdAsync = async (id) => {
        layer[styleId] = 'S:brand'
        return getVariableByIdAsync(id)
      }
      expect(await host.bindToken({ layerId: 'a', property, ...whole }, 'role')).toBe('changed')
    }
    expect(layer).toMatchObject({ fills: [solid()], strokes: [solid()] })
  })

  it('writes nothing when the colour changes while it waits', async () => {
    const blue = { ...solid(), color: { r: 0, g: 0, b: 1 } }
    const segment = { characters: 'Pay', fills: [solid()] }
    const { text, setRangeFills } = textNode('note', [segment])
    text.getRangeFills = () => segment.fills
    const layer = node('a', { fills: [solid()] })
    const { figma, host } = openFigma({ pages: [page('page', [text, layer])], variables })
    figma.loadFontAsync.mockImplementation(async () => { segment.fills = [blue] })
    expect(await host.bindToken({ layerId: 'note', property: 'text', ...whole }, 'role')).toBe('changed')
    expect(setRangeFills).not.toHaveBeenCalled()

    const { getVariableByIdAsync } = figma.variables
    figma.variables.getVariableByIdAsync = async (id) => {
      layer.fills = [blue]
      return getVariableByIdAsync(id)
    }
    expect(await host.bindToken({ layerId: 'a', property: 'fill', ...whole }, 'role')).toBe('changed')
    expect(layer.fills).toEqual([blue])
  })

  it('writes nothing and says so when a font can not load', async () => {
    const { text, setRangeFills } = textNode('note', [{ characters: 'Pay', fills: [solid()] }])
    const { figma, host } = openFigma({ pages: [page('page', [text])], variables })
    figma.loadFontAsync.mockRejectedValue(new Error('No font'))

    expect(await host.bindToken({ layerId: 'note', property: 'text', ...whole }, 'role')).toBe('font')
    expect(setRangeFills).not.toHaveBeenCalled()
  })

  it('answers refused for any other failure', async () => {
    const locked = node('locked', { fills: [solid()] })
    locked.setFillsAsync = async () => { throw new Error('Read only') }
    const { host } = openFigma({ pages: [page('page', [locked, node('image', { fills: [gradient] })])], variables })
    const bind = (layerId: string, tokenId: string) => host.bindToken({ layerId, property: 'fill', ...whole }, tokenId)

    expect(await Promise.all([bind('locked', 'role'), bind('image', 'role'), bind('gone', 'role'), bind('locked', 'gone')])).toEqual([
      'refused', 'refused', 'refused', 'refused',
    ])
  })
})

describe('showing a layer', () => {
  it('opens its page, selects it and brings it into view', async () => {
    const layer = node('a')
    const second = page('second', [node('frame', { type: 'FRAME', children: [layer] })])
    const { figma, host } = openFigma({ pages: [page('first'), second] })
    await host.showLayer('a')

    expect(figma.currentPage).toBe(second)
    expect(second.selection).toEqual([layer])
    expect(figma.viewport.scrollAndZoomIntoView).toHaveBeenCalledWith([layer])
  })

  it('stays on the page when the layer is there', async () => {
    const { figma, host } = openFigma({ pages: [page('page', [node('a')])] })
    await host.showLayer('a')

    expect(figma.setCurrentPageAsync).not.toHaveBeenCalled()
    expect(host.selectedLayerIds()).toEqual(['a'])
  })
})

describe('following changes', () => {
  it('reports a new selection and a new page', () => {
    const { host, emit } = openFigma()
    const listener = vi.fn()
    host.onSelectionChange(listener)
    emit('selectionchange')
    emit('currentpagechange')

    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('reports changed layers of the current page only', () => {
    const [first, second] = [page('first'), page('second')]
    const { figma, host, emit } = openFigma({ pages: [first, second] })
    const listener = vi.fn(async () => undefined)
    host.onLayersChange(listener)
    const change = (id: string) => ({ nodeChanges: [{ type: 'DELETE', id, node: { id, removed: true } }] })
    first.listeners.forEach((report) => { report(change('a')) })
    figma.currentPage = second
    emit('currentpagechange')
    second.listeners.forEach((report) => { report(change('b')) })

    expect(first.listeners.size).toBe(0)
    expect(listener.mock.calls).toEqual([[['a']], [['b']]])
  })
})

describe('collection choices', () => {
  it('are kept under the key of the collection, and anything else there is ignored', async () => {
    const { host, stored } = openFigma()
    await host.saveChoice('theme-key', 'base')
    stored.set('other-key', 'nonsense')

    expect(stored.get('theme-key')).toBe('base')
    expect(await host.loadChoices(['theme-key', 'other-key', 'new-key'])).toEqual({ 'theme-key': 'base' })
  })
})
