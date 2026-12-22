import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { createFakeHost, type FakeLayer } from '../../fakeHost'
import { openSession } from '../../openSession'
import { actionPrimary, anyDocument, collections, green600, highlight, tokens } from '../../samples'

const raw = { hex: 'C02F1D' }

describe('1 scope', () => {
  const layers: FakeLayer[] = [
    { id: 'a', fills: [raw], children: [{ id: 'a1', fills: [raw] }] },
    { id: 'b', fills: [raw] },
    { id: 'c', fills: [raw] },
    { id: 'd', fills: [raw] },
  ]

  it('checks only the selected layers and what is inside them', async () => {
    const { session, results } = openSession(createFakeHost({ layers, selectedIds: ['a', 'c'] }))
    await session.receive({ type: 'check', scope: 'current' })

    expect(results().findings.map(({ layerId }) => layerId)).toEqual(['a', 'a1', 'c'])
    expect(results()).toMatchObject({ scope: { kind: 'selection', layers: 2 }, checkedLayers: 3 })
  })

  it('checks a layer once when its parent is selected too', async () => {
    const { session, results } = openSession(createFakeHost({ layers, selectedIds: ['a1', 'a'] }))
    await session.receive({ type: 'check', scope: 'current' })

    expect(results().findings.map(({ layerId }) => layerId).sort()).toEqual(['a', 'a1'])
  })

  it('checks the whole page when nothing is selected', async () => {
    const { session, results } = openSession(createFakeHost({ layers }))
    await session.receive({ type: 'check', scope: 'current' })

    expect(results().findings.map(({ layerId }) => layerId)).toEqual(['a', 'a1', 'b', 'c', 'd'])
    expect(results()).toMatchObject({ scope: { kind: 'page', name: 'Checkout' }, checkedLayers: 5 })
  })

  it('keeps the scope of the last check when the selection changes', async () => {
    const host = createFakeHost({ layers })
    const { session, results } = openSession(host)
    await session.receive({ type: 'check', scope: 'current' })
    host.selectByHand(['b'])
    await session.receive({ type: 'check', scope: 'current' })

    expect(results().checkedLayers).toBe(5)
  })

  it('changes the scope when the menu asks for the selection', async () => {
    const host = createFakeHost({ layers })
    const { session, results } = openSession(host)
    await session.receive({ type: 'check', scope: 'page' })
    host.selectByHand(['b'])
    await session.receive({ type: 'check', scope: 'selection' })

    expect(results()).toMatchObject({ scope: { kind: 'selection', layers: 1 }, checkedLayers: 1 })
  })

  it('tells the panel how many layers are selected', async () => {
    const host = createFakeHost({ layers })
    const { session, messages } = openSession(host)
    await session.receive({ type: 'open' })
    host.selectByHand(['a', 'b'])

    expect(messages).toEqual([
      { type: 'ready', pageName: 'Checkout', selectedLayers: 0 },
      { type: 'selection', selectedLayers: 2 },
    ])
  })
})

describe('2 raw colours', () => {
  it('lists each solid visible colour once', async () => {
    const layers: FakeLayer[] = [
      { id: 'box', fills: [raw, { hex: 'FFF3D6', isGradient: true }], strokes: [{ hex: 'DDE0E7' }] },
      { id: 'note', text: [{ words: 'Leave by', paints: [{ hex: '6B7280' }] }, { words: '5 pm', paints: [{ hex: '1B1E25' }] }] },
      { id: 'total', text: [{ words: 'Total', paints: [{ hex: '1B1E25' }] }] },
      { id: 'hidden', fills: [{ hex: 'FFF3D6', isHidden: true }] },
    ]
    const { session, results } = openSession(createFakeHost({ layers }))
    await session.receive({ type: 'check', scope: 'current' })

    expect(
      results().findings.map(({ kind, layerId, property, words, hex }) => [kind, layerId, property, words, hex]),
    ).toEqual([
      ['raw', 'box', 'fill', null, 'C02F1D'],
      ['raw', 'box', 'stroke', null, 'DDE0E7'],
      ['raw', 'note', 'text', 'Leave by', '6B7280'],
      ['raw', 'note', 'text', '5 pm', '1B1E25'],
      ['raw', 'total', 'text', null, '1B1E25'],
    ])
    expect(new Set(results().findings.map(({ id }) => id)).size).toBe(5)
  })
})

describe('4 unknown tokens', () => {
  it('counts unknown library tokens only when a checked layer uses them', async () => {
    const library = { key: 'library', name: 'Shared' }
    const used = { id: 'used', name: 'brandAlt', collectionKey: 'library', value: { hex: 'C02F1D' }, isRemote: true }
    const { session, results } = openSession(
      createFakeHost({
        layers: [{ id: 'a', fills: [{ hex: 'C02F1D', tokenId: 'used' }] }],
        collections: [...collections, library],
        tokens: [...tokens, used, { ...used, id: 'unused', name: 'other' }],
      }),
    )
    await session.receive({ type: 'check', scope: 'current' })

    expect(results().findings).toEqual([])
    expect(results().unknownTokens).toEqual(
      expect.arrayContaining([
        { id: highlight.id, name: 'highlight', collectionName: 'Legacy' },
        { id: 'used', name: 'brandAlt', collectionName: 'Shared' },
      ]),
    )
    expect(results().unknownTokens).toHaveLength(2)
  })
})

describe('5 collection choices', () => {
  const layers: FakeLayer[] = [
    { id: 'pay', fills: [{ hex: '0F7A5F', tokenId: green600.id }] },
    { id: 'tip', fills: [{ hex: 'FFE08A', tokenId: highlight.id }] },
    { id: 'link', fills: [{ hex: '0F7A5F', tokenId: actionPrimary.id }] },
  ]

  it('updates the findings and the unknown count at once, without a new check', async () => {
    const host = createFakeHost({ layers, collections, tokens })
    const { session, results } = openSession(host)
    await session.receive({ type: 'check', scope: 'current' })
    const reads = host.layerReads()
    const listed = () => ({
      layers: results().findings.map(({ layerId }) => layerId),
      unknown: results().unknownTokens.length,
      choice: results().collections.find(({ key }) => key === 'legacy')?.choice,
    })

    expect(listed()).toEqual({ layers: ['pay'], unknown: 1, choice: 'auto' })
    await session.receive({ type: 'choose', collectionKey: 'legacy', choice: 'base' })
    expect(listed()).toEqual({ layers: ['pay', 'tip'], unknown: 0, choice: 'base' })
    await session.receive({ type: 'choose', collectionKey: 'legacy', choice: 'role' })
    expect(listed()).toEqual({ layers: ['pay'], unknown: 0, choice: 'role' })
    await session.receive({ type: 'choose', collectionKey: 'legacy', choice: 'auto' })
    expect(listed()).toEqual({ layers: ['pay'], unknown: 1, choice: 'auto' })
    expect(host.layerReads()).toBe(reads)
  })

  it('keeps a choice when the plugin is opened again, without editing the document', async () => {
    const host = createFakeHost({ layers, collections, tokens })
    const first = openSession(host)
    await first.session.receive({ type: 'check', scope: 'current' })
    await first.session.receive({ type: 'choose', collectionKey: 'legacy', choice: 'base' })
    const second = openSession(host)
    await second.session.receive({ type: 'check', scope: 'current' })

    expect(second.results().findings.map(({ layerId }) => layerId)).toEqual(['pay', 'tip'])
    expect(second.results().collections.find(({ key }) => key === 'legacy')).toEqual({
      key: 'legacy',
      name: 'Legacy',
      choice: 'base',
      base: 1,
      role: 0,
      unknown: 0,
    })
    expect(host.writes()).toEqual([])
  })
})

describe('7 no writes', () => {
  it('leaves any document as it was after a check and a choice', async () => {
    await fc.assert(
      fc.asyncProperty(anyDocument, async (options) => {
        const host = createFakeHost(options)
        const before = host.document()
        const { session } = openSession(host)
        await session.receive({ type: 'check', scope: 'current' })
        await session.receive({ type: 'choose', collectionKey: 'palette', choice: 'base' })

        expect(host.writes()).toEqual([])
        expect(host.document()).toEqual(before)
      }),
    )
  })
})

describe('10 a large page', () => {
  const layers: FakeLayer[] = Array.from({ length: 100 }, (_, group) => ({
    id: `group${String(group)}`,
    children: Array.from({ length: 99 }, (_, index) => ({ id: `layer${String(group)}-${String(index)}`, fills: [raw] })),
  }))
  const large = { layers, readCostMs: 0.03 }

  async function longestBlock(work: Promise<void>): Promise<number> {
    const progress = { isDone: false }
    const finished = work.then(() => {
      progress.isDone = true
    })
    let longest = 0
    let last = performance.now()
    while (!progress.isDone) {
      await new Promise((resolve) => setTimeout(resolve, 0))
      const now = performance.now()
      longest = Math.max(longest, now - last)
      last = now
    }
    await finished
    return longest
  }

  it('is checked in short chunks with growing progress', async () => {
    const { session, messages, results } = openSession(createFakeHost(large))

    expect(await longestBlock(session.receive({ type: 'check', scope: 'current' }))).toBeLessThan(50)
    const progress = messages.filter((message) => message.type === 'progress')
    const checked = progress.map((message) => message.checked)
    expect(progress.length).toBeGreaterThan(3)
    expect(checked).toEqual([...checked].sort((a, b) => a - b))
    expect(progress.at(-1)?.total).toBe(10_000)
    expect(results().checkedLayers).toBe(10_000)
    expect(results().findings).toHaveLength(9_900)
  })

  async function cancelHalfway(host: ReturnType<typeof createFakeHost>, { session, messages }: ReturnType<typeof openSession>) {
    const sent = messages.length
    const readsBefore = host.layerReads()
    const check = session.receive({ type: 'check', scope: 'current' })
    while (host.layerReads() - readsBefore < 1_000) await new Promise((resolve) => setTimeout(resolve, 0))
    const started = performance.now()
    await session.receive({ type: 'cancel' })
    await check
    const took = performance.now() - started
    const reads = host.layerReads()
    await new Promise((resolve) => setTimeout(resolve, 60))

    expect(took).toBeLessThan(50)
    expect(reads - readsBefore).toBeLessThan(10_000)
    expect(host.layerReads()).toBe(reads)
    return messages.slice(sent).filter(({ type }) => type !== 'progress')
  }

  it('goes back to Ready when the first check is cancelled', async () => {
    const host = createFakeHost(large)
    const after = await cancelHalfway(host, openSession(host))

    expect(after).toEqual([{ type: 'ready', pageName: 'Checkout', selectedLayers: 0 }])
  })

  it('goes back to the earlier findings when a repeat check is cancelled', async () => {
    const host = createFakeHost(large)
    const open = openSession(host)
    await open.session.receive({ type: 'check', scope: 'current' })
    const earlier = open.results()
    const after = await cancelHalfway(host, open)

    expect(after.map(({ type }) => type)).not.toContain('ready')
    expect(after.filter(({ type }) => type === 'results')).toEqual([{ type: 'results', results: earlier }])
  })
})
