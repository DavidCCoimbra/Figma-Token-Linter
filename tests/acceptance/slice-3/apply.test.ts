import * as fc from 'fast-check'
import { describe, expect, it, vi } from 'vitest'
import { createFakeHost, type FakeHostOptions, type FakeLayer } from '../../fakeHost'
import { openSession } from '../../openSession'
import { actionPrimary, anyDocument, collections, green600, surfaceSuccess, textLink, tokens } from '../../samples'

const wrong = { hex: '0F7A5F', tokenId: green600.id }
const file = { collections, tokens }

async function openChecked(options: FakeHostOptions) {
  const host = createFakeHost(options)
  const open = openSession(host)
  await open.session.receive({ type: 'check', scope: 'current' })
  return { host, ...open }
}

describe('1 scope kept', () => {
  it('checks the page again after a click on a finding', async () => {
    const layers = [{ id: 'a', fills: [wrong] }, { id: 'b', fills: [wrong] }]
    const { session, findingOn, results } = await openChecked({ ...file, layers })
    await session.receive({ type: 'select', findingId: findingOn('b') })
    await session.receive({ type: 'check', scope: 'current' })

    expect(results()).toMatchObject({ scope: { kind: 'page', name: 'Checkout' }, checkedLayers: 2 })
  })
})

describe('7 no writes', () => {
  it('leaves any document as it was after a check, a click and a choice', async () => {
    await fc.assert(
      fc.asyncProperty(anyDocument, async (options) => {
        const { host, session, results } = await openChecked(options)
        const before = host.document()
        for (const { id } of results().findings) await session.receive({ type: 'select', findingId: id })
        await session.receive({ type: 'choose', collectionKey: 'theme', choice: 'role' })

        expect(host.writes()).toEqual([])
        expect(host.document()).toEqual(before)
      }),
    )
  })
})

describe('8 what Apply writes', () => {
  it('changes only the chosen paint and keeps its opacity', async () => {
    const half = { ...wrong, opacity: 0.5 }
    const stroke = { hex: 'DDE0E7' }
    const layers: FakeLayer[] = [
      { id: 'card', name: 'Card', fills: [{ hex: 'FFF3D6', isGradient: true }, half], strokes: [stroke] },
    ]
    const { host, session, findingOn } = await openChecked({ ...file, layers })
    await session.receive({ type: 'apply', findingId: findingOn('card'), tokenId: actionPrimary.id })

    expect(host.writes()).toHaveLength(1)
    expect(host.layer('card')).toMatchObject({
      fills: [{ hex: 'FFF3D6', isGradient: true }, { tokenId: actionPrimary.id, opacity: 0.5 }],
      strokes: [stroke],
    })
    expect(host.layer('card').strokes?.[0]).not.toHaveProperty('tokenId')
  })

  it('changes only the chosen colour in mixed text', async () => {
    const other = { hex: '1B1E25' }
    const layers: FakeLayer[] = [{ id: 'note', text: [{ words: 'Leave by', paints: [other] }, { words: ' 5 pm', paints: [wrong] }] }]
    const { host, session, results } = await openChecked({ ...file, layers })
    const finding = results().findings.find(({ words }) => words === ' 5 pm')
    await session.receive({ type: 'apply', findingId: finding?.id ?? '', tokenId: textLink.id })

    expect(host.layer('note').text).toEqual([
      { words: 'Leave by', paints: [other] },
      { words: ' 5 pm', paints: [{ hex: '0F7A5F', tokenId: textLink.id }] },
    ])
  })

  it('changes a stroke', async () => {
    const { host, session, findingOn } = await openChecked({ ...file, layers: [{ id: 'line', strokes: [wrong] }] })
    await session.receive({ type: 'apply', findingId: findingOn('line'), tokenId: surfaceSuccess.id })

    expect(host.layer('line').strokes).toEqual([{ hex: '0F7A5F', tokenId: surfaceSuccess.id }])
  })

  it('moves on to the next finding, in the panel and in Figma', async () => {
    const layers = ['a', 'b', 'c'].map((id): FakeLayer => ({ id, name: `Layer ${id}`, fills: [wrong] }))
    const { host, session, findingOn, results, detail } = await openChecked({ ...file, layers })
    const next = findingOn('b')
    await session.receive({ type: 'apply', findingId: findingOn('a'), tokenId: actionPrimary.id })

    expect(results()).toMatchObject({ selectedId: next, fixedLayerName: 'Layer a' })
    expect(results().findings.map(({ layerId }) => layerId)).toEqual(['b', 'c'])
    expect(detail().findingId).toBe(next)
    expect(host.shownLayerIds().at(-1)).toBe('b')
  })
})

describe('8 when Apply fails', () => {
  const layers: FakeLayer[] = [{ id: 'a', fills: [wrong] }, { id: 'b', fills: [wrong] }]

  it('says the layer was deleted, and removes the finding when asked', async () => {
    const { host, session, findingOn, detail, results } = await openChecked({ ...file, layers })
    const findingId = findingOn('a')
    host.deleteByHand('a', { isEventLost: true })
    await session.receive({ type: 'apply', findingId, tokenId: actionPrimary.id })

    expect(detail()).toMatchObject({ findingId, problem: 'deleted' })
    expect(host.writes()).toEqual([])
    await session.receive({ type: 'remove', findingId })
    expect(results().findings.map(({ layerId }) => layerId)).toEqual(['b'])
  })

  it('checks the layer again when its colour has changed', async () => {
    const { host, session, findingOn, results } = await openChecked({ ...file, layers })
    host.editByHand('a', (layer) => { layer.fills = [{ hex: 'C02F1D' }] }, { isEventLost: true })
    await session.receive({ type: 'apply', findingId: findingOn('a'), tokenId: actionPrimary.id })

    expect(host.writes()).toEqual([])
    expect(host.layer('a').fills).toEqual([{ hex: 'C02F1D' }])
    expect(results().findings.find(({ layerId }) => layerId === 'a')).toMatchObject({ kind: 'raw', hex: 'C02F1D', tokenName: null })
    expect(results().fixedLayerName).toBeNull()
  })

  it.each(['font', 'refused'] as const)('gives the reason for a %s failure and keeps the finding', async (bindOutcome) => {
    const { host, session, findingOn, detail, results } = await openChecked({
      ...file,
      layers: [{ id: 'a', text: [{ words: 'Pay', paints: [wrong] }], bindOutcome }],
    })
    const findingId = findingOn('a')
    await session.receive({ type: 'apply', findingId, tokenId: textLink.id })

    expect(detail()).toMatchObject({ findingId, problem: bindOutcome })
    expect(host.writes()).toEqual([])
    expect(results().findings).toHaveLength(1)
  })
})

describe('8 undo', () => {
  it('reverts one Apply at a time and lists the finding again', async () => {
    const layers: FakeLayer[] = [{ id: 'a', fills: [wrong] }, { id: 'b', fills: [wrong] }]
    const { host, session, findingOn, results } = await openChecked({ ...file, layers })
    const [first, second] = [findingOn('a'), findingOn('b')]
    await session.receive({ type: 'apply', findingId: first, tokenId: actionPrimary.id })
    await session.receive({ type: 'apply', findingId: second, tokenId: actionPrimary.id })
    expect(results().findings).toEqual([])
    await session.receive({ type: 'undo' })

    await vi.waitFor(() => { expect(results().findings.map(({ layerId }) => layerId)).toEqual(['b']) })
    expect(host.layer('a').fills).toEqual([{ hex: '0F7A5F', tokenId: actionPrimary.id }])
    expect(host.layer('b').fills).toEqual([wrong])
  })
})

describe('9 select', () => {
  it('selects the layer, brings it into view and sends its suggestions', async () => {
    const layers: FakeLayer[] = [{ id: 'frame', children: [{ id: 'a', fills: [wrong] }, { id: 'b', fills: [wrong] }] }]
    const { host, session, findingOn, detail } = await openChecked({ ...file, layers })
    const findingId = findingOn('b')
    await session.receive({ type: 'select', findingId })

    expect(host.shownLayerIds()).toEqual(['b'])
    expect(host.selectedLayerIds()).toEqual(['b'])
    expect(detail()).toMatchObject({ findingId, problem: null })
    expect(detail().suggestions[0]?.name).toBe('action/primary')
  })
})
