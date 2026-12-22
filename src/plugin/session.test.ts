import { describe, expect, it, vi } from 'vitest'
import { createFakeHost, type FakeHostOptions, type FakeLayer } from '../../tests/fakeHost'
import { openSession } from '../../tests/openSession'
import { actionPrimary, collections, green600, highlight, surfaceSuccess, textLink, tokens } from '../../tests/samples'
import type { Layer } from '../host/host'
import type { ScopeRequest } from '../messages'

const raw = { hex: 'C02F1D' }
const wrong = { hex: '0F7A5F', tokenId: green600.id }
const unsorted = { hex: 'FFE08A', tokenId: highlight.id }
const file = { collections, tokens }

function open(options: FakeHostOptions) {
  const host = createFakeHost(options)
  return { host, ...openSession(host) }
}

type Open = ReturnType<typeof open>

const typesOf = ({ messages }: Pick<Open, 'messages'>) => messages.map(({ type }) => type)
const withoutProgress = ({ messages }: Pick<Open, 'messages'>) => messages.filter(({ type }) => type !== 'progress')
const foundOn = ({ results }: Pick<Open, 'results'>) => results().findings.map(({ layerId }) => layerId)

function slowPage(first: FakeLayer): FakeLayer[] {
  return [first, ...Array.from({ length: 100 }, (_, index) => ({ id: `slow${String(index)}` }))]
}

async function startCheck({ host, session }: Open, scope: ScopeRequest = 'current') {
  const before = host.layerReads()
  const finished = session.receive({ type: 'check', scope })
  while (host.layerReads() === before) await new Promise((resolve) => setTimeout(resolve, 0))
  return { finished }
}

describe('a check', () => {
  it('sends the results, then the suggestions for the first finding', async () => {
    const opened = open({ ...file, layers: [{ id: 'a', fills: [raw] }, { id: 'b', name: 'Pay', fills: [wrong] }] })
    await opened.session.receive({ type: 'check', scope: 'current' })

    expect(typesOf(opened).slice(-2)).toEqual(['results', 'detail'])
    expect(foundOn(opened)).toEqual(['b', 'a'])
    expect(opened.results()).toMatchObject({ selectedId: opened.findingOn('b'), fixedLayerName: null })
    expect(opened.results().findings[0]).toMatchObject({ kind: 'base', layerName: 'Pay', tokenName: 'green/600' })
    expect(opened.detail()).toMatchObject({ findingId: opened.findingOn('b'), problem: null })
    expect(opened.detail().suggestions.map(({ name }) => name)).toEqual(['action/primary', 'text/link', 'surface/success'])
    expect(opened.host.shownLayerIds()).toEqual([])
  })

  it('sends no detail when nothing is wrong', async () => {
    const opened = open({ layers: [{ id: 'a' }] })
    await opened.session.receive({ type: 'check', scope: 'current' })

    expect(withoutProgress(opened).map(({ type }) => type)).toEqual(['results'])
    expect(opened.results()).toMatchObject({ findings: [], selectedId: null })
  })

  it('resolves only role tokens, and only for the selected finding', async () => {
    const { host, session } = open({ ...file, layers: [{ id: 'a', fills: [wrong] }, { id: 'b', fills: [wrong] }] })
    const resolveHexes = vi.spyOn(host, 'resolveHexes')
    await session.receive({ type: 'check', scope: 'current' })

    expect(resolveHexes.mock.calls).toEqual([['a', [actionPrimary.id, textLink.id, surfaceSuccess.id]]])
  })

  it('reads the file tokens once, and each library token once', async () => {
    const library = { key: 'library', name: 'Shared' }
    const shared = { id: 'shared', name: 'blue/500', collectionKey: 'library', value: { hex: 'C02F1D' }, isRemote: true }
    const paint = { hex: 'C02F1D', tokenId: 'shared' }
    const opened = open({
      collections: [...collections, library],
      tokens: [...tokens, shared],
      layers: [{ id: 'a', fills: [paint, wrong], strokes: [paint] }, { id: 'b', fills: [paint] }],
    })
    const readFileTokens = vi.spyOn(opened.host, 'readFileTokens')
    const readLibraryToken = vi.spyOn(opened.host, 'readLibraryToken')
    await opened.session.receive({ type: 'check', scope: 'current' })

    expect(readFileTokens).toHaveBeenCalledOnce()
    expect(readLibraryToken.mock.calls).toEqual([['shared']])
    expect(opened.results().collections).toContainEqual({ ...library, choice: 'auto', base: 1, role: 0, unknown: 0 })
  })

  it('counts a library token that can not be read as not classified', async () => {
    const opened = open({ ...file, layers: [{ id: 'a', fills: [{ hex: 'C02F1D', tokenId: 'gone' }] }] })
    await opened.session.receive({ type: 'check', scope: 'current' })

    expect(opened.results().findings).toEqual([])
    expect(opened.results().unknownTokens.map(({ id }) => id)).toEqual([highlight.id, 'gone'])
  })
})

describe('a check of the selection', () => {
  const layers: FakeLayer[] = [
    { id: 'a', fills: [raw], children: [{ id: 'a1', fills: [raw] }, { id: 'a2', fills: [raw] }] },
    { id: 'b', fills: [raw] },
    { id: 'c', fills: [raw] },
  ]

  it('lists the findings in layer order, whatever the order of the selection', async () => {
    const opened = open({ layers, selectedIds: ['c', 'a2', 'a'] })
    await opened.session.receive({ type: 'check', scope: 'current' })

    expect(foundOn(opened)).toEqual(['a', 'a1', 'a2', 'c'])
  })

  it('leaves out a layer deleted since the last check', async () => {
    const opened = open({ layers, selectedIds: ['b', 'c'] })
    await opened.session.receive({ type: 'check', scope: 'current' })
    opened.host.deleteByHand('b')
    await opened.session.receive({ type: 'check', scope: 'current' })

    expect(opened.results()).toMatchObject({ scope: { kind: 'selection', layers: 1 }, checkedLayers: 1 })
  })
})

describe('a second check while one runs', () => {
  it('replaces the first one', async () => {
    const opened = open({ layers: slowPage({ id: 'a', fills: [raw] }), readCostMs: 1 })
    const first = await startCheck(opened, 'page')
    opened.host.selectByHand(['a'])
    await Promise.all([first.finished, opened.session.receive({ type: 'check', scope: 'selection' })])

    expect(typesOf(opened).filter((type) => type === 'results')).toHaveLength(1)
    expect(opened.results()).toMatchObject({ scope: { kind: 'selection', layers: 1 }, checkedLayers: 1 })
    expect(opened.host.layerReads()).toBeLessThan(100)
  })
})

describe('cancel', () => {
  it('does nothing when no check runs', async () => {
    const opened = open({ layers: [{ id: 'a', fills: [raw] }] })
    await opened.session.receive({ type: 'cancel' })
    await opened.session.receive({ type: 'check', scope: 'current' })
    const sent = opened.messages.length
    await opened.session.receive({ type: 'cancel' })

    expect(typesOf(opened)).not.toContain('ready')
    expect(opened.messages).toHaveLength(sent)
  })

  it('keeps the earlier findings, suggestions and scope', async () => {
    const opened = open({ ...file, layers: slowPage({ id: 'a', fills: [wrong] }), selectedIds: ['a'], readCostMs: 1 })
    await opened.session.receive({ type: 'check', scope: 'current' })
    const earlier = withoutProgress(opened)
    const { finished } = await startCheck(opened, 'page')
    await Promise.all([opened.session.receive({ type: 'cancel' }), finished])

    expect(withoutProgress(opened)).toEqual([...earlier, ...earlier])
    await opened.session.receive({ type: 'check', scope: 'current' })
    expect(opened.results()).toMatchObject({ scope: { kind: 'selection', layers: 1 }, checkedLayers: 1 })
  })

  it('stops while the layers are still being counted', async () => {
    const opened = open({ layers: [] })
    const children = vi.fn(() => {
      const end = performance.now() + 1
      while (performance.now() < end);
      return []
    })
    const page = Array.from({ length: 200 }, (_, index): Layer => ({ id: String(index), name: 'Slow', children, colours: () => [] }))
    vi.spyOn(opened.host, 'pageLayers').mockReturnValue(page)
    const finished = opened.session.receive({ type: 'check', scope: 'page' })
    await new Promise((resolve) => setTimeout(resolve, 0))
    await Promise.all([opened.session.receive({ type: 'cancel' }), finished])

    expect(children.mock.calls.length).toBeLessThan(200)
    expect(withoutProgress(opened)).toEqual([{ type: 'ready', pageName: 'Checkout', selectedLayers: 0 }])
  })
})

describe('a collection choice', () => {
  it('is kept for the first check', async () => {
    const opened = open({ ...file, layers: [{ id: 'a', fills: [unsorted] }] })
    await opened.session.receive({ type: 'choose', collectionKey: 'legacy', choice: 'base' })
    expect(opened.messages).toEqual([])
    await opened.session.receive({ type: 'check', scope: 'current' })

    expect(foundOn(opened)).toEqual(['a'])
  })

  it('keeps the selected finding while it is listed, else selects the first one', async () => {
    const opened = open({ ...file, layers: [{ id: 'a', fills: [unsorted] }, { id: 'b', fills: [wrong] }] })
    await opened.session.receive({ type: 'check', scope: 'current' })
    const selected = opened.findingOn('b')
    await opened.session.receive({ type: 'choose', collectionKey: 'legacy', choice: 'base' })
    expect(foundOn(opened)).toEqual(['a', 'b'])
    expect(opened.results().selectedId).toBe(selected)
    expect(opened.detail().findingId).toBe(selected)
    await opened.session.receive({ type: 'choose', collectionKey: 'palette', choice: 'role' })

    expect(opened.results().selectedId).toBe(opened.findingOn('a'))
    expect(opened.detail().findingId).toBe(opened.findingOn('a'))
  })

  it('made during a check waits for its results', async () => {
    const opened = open({ ...file, layers: slowPage({ id: 'a', fills: [unsorted] }), readCostMs: 1 })
    await opened.session.receive({ type: 'check', scope: 'current' })
    const sent = opened.messages.length
    const { finished } = await startCheck(opened)
    await opened.session.receive({ type: 'choose', collectionKey: 'legacy', choice: 'base' })
    expect(typesOf(opened).slice(sent)).not.toContain('results')
    await finished

    expect(typesOf(opened).slice(sent).filter((type) => type === 'results')).toHaveLength(1)
    expect(foundOn(opened)).toEqual(['a'])
  })

  it('made during a check outlives its cancellation', async () => {
    const opened = open({ ...file, layers: slowPage({ id: 'a', fills: [unsorted] }), readCostMs: 1 })
    await opened.session.receive({ type: 'check', scope: 'current' })
    const { finished } = await startCheck(opened)
    await opened.session.receive({ type: 'choose', collectionKey: 'legacy', choice: 'base' })
    await Promise.all([opened.session.receive({ type: 'cancel' }), finished])

    expect(foundOn(opened)).toEqual(['a'])
    expect(opened.results().collections.find(({ key }) => key === 'legacy')?.choice).toBe('base')
  })

  it('followed by another sends only the latest suggestions', async () => {
    const opened = open({ ...file, layers: [{ id: 'a', fills: [wrong] }] })
    await opened.session.receive({ type: 'check', scope: 'current' })
    const sent = opened.messages.length
    await Promise.all([
      opened.session.receive({ type: 'choose', collectionKey: 'theme', choice: 'base' }),
      opened.session.receive({ type: 'choose', collectionKey: 'theme', choice: 'role' }),
    ])

    expect(typesOf(opened).slice(sent)).toEqual(['results', 'results', 'detail'])
    expect(opened.detail().suggestions).toHaveLength(3)
  })
})

describe('resize', () => {
  it('passes the height to Figma', async () => {
    const { host, session } = open({ layers: [] })
    await session.receive({ type: 'resize', height: 640 })

    expect(host.heights()).toEqual([640])
  })
})
