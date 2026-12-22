import { describe, expect, it, vi } from 'vitest'
import { createFakeHost, type FakeHostOptions, type FakeLayer } from '../../tests/fakeHost'
import { openSession } from '../../tests/openSession'
import { actionPrimary, collections, green600, green700, highlight, surfaceSuccess, textLink, tokens } from '../../tests/samples'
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

const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

async function openChecked(options: FakeHostOptions) {
  const opened = open({ ...file, ...options })
  await opened.session.receive({ type: 'check', scope: 'current' })
  return opened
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

  it('names the collection only of suggested tokens that share a name', async () => {
    const twin = { ...actionPrimary, id: 'twin', collectionKey: 'campaign' }
    const opened = await openChecked({
      layers: [{ id: 'a', fills: [wrong] }],
      collections: [...collections, { key: 'campaign', name: 'Campaign' }],
      tokens: [...tokens, twin],
    })
    const theme = collections.find(({ key }) => key === actionPrimary.collectionKey)?.name

    expect(opened.detail().suggestions.map(({ name, collectionName }) => [name, collectionName])).toEqual([
      ['action/primary', theme],
      ['action/primary', 'Campaign'],
      ['text/link', undefined],
      ['surface/success', undefined],
    ])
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

describe('a colour with no suggestion', () => {
  const lone = { layers: [{ id: 'a', fills: [{ hex: 'FFE08A' }] }] }

  it('is explained with the tokens that are not roles, resolved only then', async () => {
    const { host, session, detail } = open({ ...file, ...lone })
    const resolveHexes = vi.spyOn(host, 'resolveHexes')
    await session.receive({ type: 'check', scope: 'current' })

    expect(resolveHexes.mock.calls).toEqual([
      ['a', [actionPrimary.id, textLink.id, surfaceSuccess.id]],
      ['a', [green600.id, green700.id, highlight.id]],
    ])
    expect(detail().gap).toEqual({ owner: { name: 'highlight', kind: 'unknown', collectionName: 'Legacy' }, closest: null })
  })

  it('says which collection a close token is in when another role token has its name', async () => {
    const notices = ['theme', 'legacy'].map((collectionKey) => ({
      id: `notice-${collectionKey}`,
      name: 'surface/notice',
      collectionKey,
      value: { tokenId: 'amber' },
    }))
    const amber = { id: 'amber', name: 'amber/50', collectionKey: 'palette', value: { hex: 'FFE18C' } }
    const { detail } = await openChecked({ ...lone, tokens: [amber, ...notices] })

    expect(detail().gap?.closest).toMatchObject({ tokenId: 'notice-theme', collectionName: 'Theme' })
  })

  it('keeps its explanation next to the reason a fix failed', async () => {
    const amber = { id: 'amber', name: 'amber/50', collectionKey: 'palette', value: { hex: 'FFE18C' } }
    const notice = { id: 'notice', name: 'surface/notice', collectionKey: 'theme', value: { tokenId: amber.id } }
    const { session, detail, findingOn } = await openChecked({
      layers: [{ id: 'a', fills: [{ hex: 'FFE08A' }], bindOutcome: 'opacity' }],
      tokens: [amber, notice],
    })
    await session.receive({ type: 'apply', findingId: findingOn('a'), tokenId: notice.id })

    expect(detail()).toMatchObject({ problem: 'opacity', gap: { closest: { tokenId: notice.id } } })
  })

  it('sends no late explanation once another finding is selected', async () => {
    const { host, session, messages, findingOn } = await openChecked({
      layers: [...lone.layers, { id: 'b', fills: [{ hex: '0F7A5F' }] }],
    })
    const { resolveHexes } = host
    host.resolveHexes = async (layerId, tokenIds) => {
      if (tokenIds.includes(highlight.id)) await settle()
      return resolveHexes(layerId, tokenIds)
    }
    const before = messages.length
    await Promise.all(['a', 'b'].map((layerId) => session.receive({ type: 'select', findingId: findingOn(layerId) })))

    const details = messages.slice(before).filter((message) => message.type === 'detail')
    expect(details.map(({ detail }) => detail.findingId)).toEqual([findingOn('b')])
  })

  it('has no explanation when its layer was deleted', async () => {
    const { host, session, detail, findingOn } = await openChecked(lone)
    host.deleteByHand('a', { isEventLost: true })
    await session.receive({ type: 'select', findingId: findingOn('a') })

    expect(detail()).toEqual({ findingId: findingOn('a'), suggestions: [], problem: 'deleted' })
  })
})

describe('not classified tokens', () => {
  it('carry their colour when they hold one', async () => {
    const opened = await openChecked({
      layers: [{ id: 'a', fills: [{ hex: 'C02F1D', tokenId: 'gone' }] }],
      tokens: [{ ...highlight, plainHex: 'FFE08A' }],
    })

    expect(opened.results().unknownTokens).toEqual([
      { id: highlight.id, name: 'highlight', collectionName: 'Legacy', hex: 'FFE08A' },
      { id: 'gone', name: 'Unreadable token', collectionName: 'Unknown collection' },
    ])
  })
})

describe('opening another page', () => {
  it('sends Ready with its name when no results are shown', async () => {
    const opened = open({ layers: [] })
    await opened.session.receive({ type: 'open' })
    opened.host.openPage('Basket')
    opened.host.selectByHand(['a'])

    expect(opened.messages.slice(1)).toEqual([
      { type: 'ready', pageName: 'Basket', selectedLayers: 0 },
      { type: 'selection', selectedLayers: 1 },
    ])
  })

  it('leaves a running check and its results on screen', async () => {
    const opened = open({ ...file, layers: slowPage({ id: 'a', fills: [raw] }), readCostMs: 1 })
    await opened.session.receive({ type: 'open' })
    const { finished } = await startCheck(opened)
    opened.host.openPage('Basket')
    await finished
    opened.host.openPage('Account')

    expect(typesOf(opened).filter((type) => type === 'ready')).toHaveLength(1)
    expect(typesOf(opened).filter((type) => type === 'selection')).toHaveLength(2)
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

describe('select', () => {
  it('sends only the suggestions, and ignores a finding that is not listed', async () => {
    const opened = await openChecked({ layers: [{ id: 'a', fills: [wrong] }, { id: 'b', fills: [wrong] }] })
    const sent = opened.messages.length
    await opened.session.receive({ type: 'select', findingId: opened.findingOn('b') })
    await opened.session.receive({ type: 'select', findingId: 'gone' })

    expect(typesOf(opened).slice(sent)).toEqual(['selection', 'detail'])
    expect(opened.host.shownLayerIds()).toEqual(['b'])
  })
})

describe('a listed layer deleted without an event', () => {
  it('is called deleted when it is selected, and can be removed', async () => {
    const { host, session, detail, findingOn, results } = await openChecked({ layers: [{ id: 'a', fills: [wrong] }, { id: 'b', fills: [wrong] }] })
    const findingId = findingOn('b')
    host.deleteByHand('b', { isEventLost: true })
    await session.receive({ type: 'select', findingId })
    expect(detail()).toEqual({ findingId, suggestions: [], problem: 'deleted' })
    await session.receive({ type: 'remove', findingId })

    expect(results().findings.map(({ layerId }) => layerId)).toEqual(['a'])
  })
})

describe('a layer change that leaves the colours alone', () => {
  it('reads no choices again and sends nothing', async () => {
    const { host, messages } = await openChecked({ layers: [{ id: 'a', fills: [wrong] }] })
    const loadChoices = vi.spyOn(host, 'loadChoices')
    const sent = messages.length
    host.editByHand('a', (layer) => { layer.children = [] })
    await settle()

    expect(loadChoices).not.toHaveBeenCalled()
    expect(messages).toHaveLength(sent)
  })
})

describe('apply', () => {
  it('shows the new colour instead of writing over it when it changed meanwhile', async () => {
    const { host, session, findingOn, results } = await openChecked({ layers: [{ id: 'a', fills: [wrong] }] })
    vi.spyOn(host, 'bindToken').mockImplementation(async () => {
      host.editByHand('a', (layer) => { layer.fills = [raw] }, { isEventLost: true })
      return 'changed'
    })
    await session.receive({ type: 'apply', findingId: findingOn('a'), tokenId: actionPrimary.id })

    expect(results()).toMatchObject({ fixedLayerName: null, findings: [{ layerId: 'a', kind: 'raw', hex: raw.hex }] })
  })

  it('sends no late suggestions for a finding that is already fixed', async () => {
    const { host, session, messages, findingOn } = await openChecked({ layers: [{ id: 'a', fills: [wrong] }, { id: 'b', fills: [wrong] }] })
    const [first, second] = [findingOn('a'), findingOn('b')]
    const { resolveHexes, showLayer } = host
    host.showLayer = async (layerId) => {
      await settle()
      await settle()
      await showLayer(layerId)
    }
    host.resolveHexes = async (...asked) => {
      await settle()
      return resolveHexes(...asked)
    }
    const sent = messages.length
    await Promise.all([
      session.receive({ type: 'choose', collectionKey: 'legacy', choice: 'auto' }),
      session.receive({ type: 'apply', findingId: first, tokenId: actionPrimary.id }),
    ])

    const details = messages.slice(sent).flatMap((message) => (message.type === 'detail' ? [message.detail.findingId] : []))
    expect(details).toEqual([second])
  })

  const layers: FakeLayer[] = ['a', 'b', 'c'].map((id) => ({ id, fills: [wrong] }))
  const applyTo = ({ session, findingOn }: Open, layerId: string) =>
    session.receive({ type: 'apply', findingId: findingOn(layerId), tokenId: actionPrimary.id })

  it('is not disturbed by the change event it causes', async () => {
    const opened = await openChecked({ layers })
    await applyTo(opened, 'a')
    const sent = opened.messages.length
    await settle()

    expect(opened.messages).toHaveLength(sent)
    expect(opened.results()).toMatchObject({ selectedId: opened.findingOn('b'), fixedLayerName: 'a' })
  })

  it('writes once when it is asked twice', async () => {
    const opened = await openChecked({ layers })
    const commitUndo = vi.spyOn(opened.host, 'commitUndo')
    await Promise.all([applyTo(opened, 'a'), applyTo(opened, 'a')])

    expect(opened.host.writes()).toHaveLength(1)
    expect(commitUndo).toHaveBeenCalledOnce()
  })

  it('commits its undo step before it selects the next layer', async () => {
    const opened = await openChecked({ layers })
    const commitUndo = vi.spyOn(opened.host, 'commitUndo')
    const showLayer = vi.spyOn(opened.host, 'showLayer')
    await applyTo(opened, 'a')

    expect(commitUndo.mock.invocationCallOrder[0]).toBeLessThan(showLayer.mock.invocationCallOrder[0] ?? 0)
  })

  it('goes back to the first finding after the last one', async () => {
    const opened = await openChecked({ layers })
    await opened.session.receive({ type: 'select', findingId: opened.findingOn('c') })
    await applyTo(opened, 'c')

    expect(opened.results().selectedId).toBe(opened.findingOn('a'))
    expect(opened.host.shownLayerIds().at(-1)).toBe('a')
  })

  it('forgets the fixed layer after the next action', async () => {
    const opened = await openChecked({ layers })
    await applyTo(opened, 'a')
    await opened.session.receive({ type: 'choose', collectionKey: 'legacy', choice: 'role' })

    expect(opened.results().fixedLayerName).toBeNull()
  })

  it('does not write or commit when the layer was deleted', async () => {
    const opened = await openChecked({ layers })
    const commitUndo = vi.spyOn(opened.host, 'commitUndo')
    opened.host.deleteByHand('a', { isEventLost: true })
    await applyTo(opened, 'a')

    expect(opened.detail()).toMatchObject({ suggestions: [], problem: 'deleted' })
    expect(commitUndo).not.toHaveBeenCalled()
  })

  it('reaches a check that starts while it is writing', async () => {
    const opened = await openChecked({ layers })
    const bindToken = opened.host.bindToken
    let checked: Promise<void> | null = null
    vi.spyOn(opened.host, 'bindToken').mockImplementationOnce(async (target, tokenId) => {
      checked = opened.session.receive({ type: 'check', scope: 'page' })
      await settle()
      return bindToken(target, tokenId)
    })
    await applyTo(opened, 'a')
    await checked

    expect(opened.host.writes()).toHaveLength(1)
    expect(foundOn(opened)).toEqual(['b', 'c'])
  })
})

describe('a change in the document', () => {
  it('updates a listed layer and keeps the selected finding', async () => {
    const opened = await openChecked({ layers: [{ id: 'a', fills: [wrong] }, { id: 'b', fills: [wrong] }] })
    await opened.session.receive({ type: 'select', findingId: opened.findingOn('b') })
    opened.host.editByHand('a', (layer) => { layer.fills = [raw] })
    await vi.waitFor(() => { expect(foundOn(opened)).toEqual(['b', 'a']) })

    expect(opened.results().selectedId).toBe(opened.findingOn('b'))
  })

  it('reads again only a layer that has, or had, a finding', async () => {
    const opened = await openChecked({ layers: [{ id: 'a', fills: [wrong] }, { id: 'fine', fills: [{ hex: '0F7A5F', tokenId: actionPrimary.id }] }] })
    const reads = opened.host.layerReads()
    opened.host.editByHand('fine', (layer) => { layer.fills = [raw] })
    await settle()
    expect(opened.host.layerReads()).toBe(reads)

    opened.host.editByHand('a', (layer) => { layer.fills = [{ hex: '0F7A5F', tokenId: actionPrimary.id }] })
    await vi.waitFor(() => { expect(foundOn(opened)).toEqual([]) })
    opened.host.editByHand('a', (layer) => { layer.fills = [raw] })
    await vi.waitFor(() => { expect(foundOn(opened)).toEqual(['a']) })
    expect(opened.host.layerReads()).toBe(reads + 2)
  })

  it('lists a fixed finding again after an undo, even when a check ran in between', async () => {
    const opened = await openChecked({ layers: [{ id: 'a', fills: [wrong] }, { id: 'b', fills: [wrong] }] })
    await opened.session.receive({ type: 'apply', findingId: opened.findingOn('a'), tokenId: actionPrimary.id })
    await opened.session.receive({ type: 'check', scope: 'current' })
    expect(foundOn(opened)).toEqual(['b'])
    await opened.session.receive({ type: 'undo' })

    await vi.waitFor(() => { expect(foundOn(opened)).toEqual(['a', 'b']) })
    expect(opened.results()).toMatchObject({ selectedId: opened.findingOn('b'), fixedLayerName: null })
  })

  it('removes the findings inside a deleted layer, and lists them again when it is back', async () => {
    const opened = await openChecked({
      layers: [{ id: 'frame', children: [{ id: 'inner', children: [{ id: 'a', fills: [wrong] }] }] }, { id: 'b', fills: [wrong] }],
    })
    opened.host.deleteByHand('frame')
    await vi.waitFor(() => { expect(foundOn(opened)).toEqual(['b']) })
    await opened.session.receive({ type: 'undo' })

    await vi.waitFor(() => { expect(foundOn(opened)).toEqual(['a', 'b']) })
  })

  it('reads a library token that was not used before', async () => {
    const library = { key: 'library', name: 'Shared' }
    const shared = { id: 'shared', name: 'blue/500', collectionKey: 'library', value: { hex: 'C02F1D' }, isRemote: true }
    const opened = await openChecked({
      collections: [...collections, library],
      tokens: [...tokens, shared],
      layers: [{ id: 'a', fills: [raw] }],
    })
    opened.host.editByHand('a', (layer) => { layer.fills = [{ hex: 'C02F1D', tokenId: 'shared' }] })

    await vi.waitFor(() => { expect(opened.results().findings).toMatchObject([{ kind: 'base', tokenName: 'blue/500' }]) })
  })

  it('made during a check is in its results', async () => {
    const opened = open({ ...file, layers: slowPage({ id: 'a', fills: [wrong] }), readCostMs: 1 })
    const { finished } = await startCheck(opened)
    opened.host.editByHand('a', (layer) => { layer.fills = [raw] })
    await finished

    expect(typesOf(opened).filter((type) => type === 'results')).toHaveLength(1)
    expect(opened.results().findings).toMatchObject([{ layerId: 'a', kind: 'raw' }])
  })

  it('made during a cancelled check is in the earlier results', async () => {
    const opened = await openChecked({ layers: slowPage({ id: 'a', fills: [wrong] }), readCostMs: 1 })
    const sent = opened.messages.length
    const { finished } = await startCheck(opened)
    opened.host.editByHand('a', (layer) => { layer.fills = [raw] })
    await settle()
    expect(typesOf(opened).slice(sent)).not.toContain('results')
    await Promise.all([opened.session.receive({ type: 'cancel' }), finished])

    expect(opened.results().findings).toMatchObject([{ layerId: 'a', kind: 'raw' }])
  })
})

describe('a colour that comes from a style', () => {
  const styles = { brand: 'Brand/Green' }

  it('is sent with the name of its style, or without one when it can not be read', async () => {
    const opened = await openChecked({
      layers: [{ id: 'a', fills: [raw], fillStyleId: 'brand' }, { id: 'b', fills: [raw], fillStyleId: 'gone' }, { id: 'c', fills: [raw] }],
      styles,
    })
    const named = opened.detail().style
    await opened.session.receive({ type: 'select', findingId: opened.findingOn('b') })
    const unnamed = opened.detail().style
    await opened.session.receive({ type: 'select', findingId: opened.findingOn('c') })

    expect([named, unnamed, opened.detail().style]).toEqual([{ name: 'Brand/Green' }, { name: null }, undefined])
  })

  it('loses the style in the panel when it is removed in Figma', async () => {
    const opened = await openChecked({ layers: [{ id: 'a', fills: [raw], fillStyleId: 'brand' }], styles })
    opened.host.editByHand('a', (layer) => { delete layer.fillStyleId })
    await settle()

    expect(opened.detail()).toMatchObject({ findingId: opened.findingOn('a') })
    expect(opened.detail().style).toBeUndefined()
  })

  it('is not replaced when a style was added after the check and Figma did not say so', async () => {
    const opened = await openChecked({ layers: [{ id: 'a', fills: [wrong] }], styles })
    opened.host.editByHand('a', (layer) => { layer.fillStyleId = 'brand' }, { isEventLost: true })
    await opened.session.receive({ type: 'apply', findingId: opened.findingOn('a'), tokenId: actionPrimary.id })

    expect(opened.host.writes()).toEqual([])
    expect(opened.detail().style).toEqual({ name: 'Brand/Green' })
  })

  it('has its style back after an undo', async () => {
    const opened = await openChecked({ layers: [{ id: 'a', fills: [wrong], fillStyleId: 'brand' }], styles })
    await opened.session.receive({ type: 'apply', findingId: opened.findingOn('a'), tokenId: actionPrimary.id })
    expect(foundOn(opened)).toEqual([])
    await opened.session.receive({ type: 'undo' })
    await settle()

    expect(foundOn(opened)).toEqual(['a'])
    expect(opened.detail().style).toEqual({ name: 'Brand/Green' })
  })
})

describe('a check that fails', () => {
  const failure = new Error('Figma failed')

  it('goes back to Ready the first time, and passes the error on', async () => {
    const opened = open({ ...file, layers: [{ id: 'a', fills: [wrong] }] })
    vi.spyOn(opened.host, 'readFileTokens').mockRejectedValueOnce(failure)

    await expect(opened.session.receive({ type: 'check', scope: 'current' })).rejects.toBe(failure)
    expect(opened.messages.at(-1)).toMatchObject({ type: 'ready' })
    await opened.session.receive({ type: 'check', scope: 'current' })
    expect(foundOn(opened)).toEqual(['a'])
  })

  it('goes back to the earlier findings on a repeat check', async () => {
    const opened = await openChecked({ layers: [{ id: 'a', fills: [wrong] }] })
    const earlier = opened.results()
    vi.spyOn(opened.host, 'pageLayers').mockImplementationOnce(() => { throw failure })
    const sent = opened.messages.length

    await expect(opened.session.receive({ type: 'check', scope: 'page' })).rejects.toBe(failure)
    expect(typesOf(opened).slice(sent)).toEqual(['results', 'detail'])
    expect(opened.results()).toEqual(earlier)
  })
})

describe('resize', () => {
  it('passes the height to Figma', async () => {
    const { host, session } = open({ layers: [] })
    await session.receive({ type: 'resize', height: 640 })

    expect(host.heights()).toEqual([640])
  })
})
