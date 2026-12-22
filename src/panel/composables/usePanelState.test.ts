import { describe, expect, it } from 'vitest'
import { legacyCollection, makeDetail, makeFinding, makeResults, makeSuggestion } from '../../../tests/panelSamples'
import type { FindingDetail, Results } from '../../messages'
import { usePanelState } from './usePanelState'

function openResults(changes: Partial<Results> = {}, detail: FindingDetail = makeDetail('a')) {
  const state = usePanelState()
  state.receive({ type: 'results', results: makeResults(changes) })
  state.receive({ type: 'detail', detail })
  const results = () => (state.stage.value.status === 'results' ? state.stage.value.results : null)
  return { ...state, results }
}

describe('usePanelState', () => {
  it('goes from opening to ready, checking and results', () => {
    const { stage, selectedLayers, receive } = usePanelState()
    expect(stage.value.status).toBe('opening')
    receive({ type: 'ready', pageName: 'Checkout', selectedLayers: 2 })
    expect([stage.value.status, selectedLayers.value]).toEqual(['ready', 2])
    receive({ type: 'progress', scope: { kind: 'page', name: 'Checkout' }, checked: 1, total: 2 })
    expect(stage.value).toMatchObject({ status: 'checking', checked: 1, total: 2 })
    receive({ type: 'results', results: makeResults() })
    expect(stage.value.status).toBe('results')
  })

  it('follows the selection count without changing the stage', () => {
    const { results, selectedLayers, receive } = openResults()
    receive({ type: 'selection', selectedLayers: 5 })

    expect(selectedLayers.value).toBe(5)
    expect(results()).not.toBeNull()
  })

  it('takes the selection from a detail, and forgets the fixed layer', () => {
    const { results, selectedFinding, receive } = openResults({ fixedLayerName: 'Pay button' })
    expect(results()?.fixedLayerName).toBe('Pay button')
    receive({ type: 'detail', detail: makeDetail('b') })

    expect(selectedFinding.value?.id).toBe('b')
    expect(results()?.fixedLayerName).toBeNull()
  })

  it('takes new collections without changing the rest', () => {
    const { results, detail, receive } = openResults({ fixedLayerName: 'Pay button' })
    const before = [results(), detail.value]
    const found = { ...legacyCollection, key: 'brand', name: 'Theme (Brand kit)' }
    receive({ type: 'collections', collections: [legacyCollection, found] })

    expect([results(), detail.value]).toEqual([{ ...before[0], collections: [legacyCollection, found] }, before[1]])
  })

  it('takes the not classified tokens that come with collections', () => {
    const { results, receive } = openResults()
    const token = { id: 'danger', name: 'danger', collectionName: 'Colours (Brand kit)' }
    receive({ type: 'collections', collections: [legacyCollection], unknownTokens: [token] })

    expect(results()?.unknownTokens).toEqual([token])
  })

  it('ignores collections that arrive during a check', () => {
    const { stage, receive } = openResults()
    receive({ type: 'progress', scope: { kind: 'page', name: 'Checkout' }, checked: 1, total: 2 })
    receive({ type: 'collections', collections: [legacyCollection] })

    expect(stage.value.status).toBe('checking')
  })

  it('forgets the fixed layer when the next fix fails', () => {
    const { results, receive } = openResults({ fixedLayerName: 'Pay button' })
    receive({ type: 'detail', detail: makeDetail('a', { problem: 'font' }) })

    expect(results()?.fixedLayerName).toBeNull()
  })

  it('has no detail until the one for the selected finding arrives', () => {
    const { detail, chosenSuggestion, receive } = openResults()
    receive({ type: 'results', results: makeResults({ selectedId: 'b' }) })

    expect([detail.value, chosenSuggestion.value]).toEqual([null, null])
  })

  it('chooses the first suggestion, and keeps the choice of the user for that finding only', () => {
    const { chosenSuggestion, chooseSuggestion, receive } = openResults()
    expect(chosenSuggestion.value?.tokenId).toBe('action/primary')
    chooseSuggestion('text/link')
    receive({ type: 'detail', detail: makeDetail('a', { problem: 'font' }) })
    expect(chosenSuggestion.value?.tokenId).toBe('text/link')
    receive({ type: 'detail', detail: makeDetail('b') })
    expect(chosenSuggestion.value?.tokenId).toBe('action/primary')
  })
})

describe('a close token', () => {
  const closest = makeSuggestion('surface/notice', { hex: 'FFF4D9', reason: 'FFF4D9 instead of FFF3D6' })
  const close = makeDetail('a', { suggestions: [], gap: { owner: null, closest } })
  const listed = [makeFinding('a', { hex: 'FFF3D6' }), makeFinding('b')]

  function openChosen() {
    const state = openResults({ findings: listed }, close)
    state.chooseSuggestion(closest.tokenId)
    return state
  }

  it('is chosen only after a click', () => {
    const { chosenSuggestion, chooseSuggestion } = openResults({ findings: listed }, close)
    expect(chosenSuggestion.value).toBeNull()
    chooseSuggestion(closest.tokenId)

    expect(chosenSuggestion.value).toEqual(closest)
  })

  it('stays chosen after a failed fix, and when other findings change', () => {
    const { chosenSuggestion, receive } = openChosen()
    receive({ type: 'detail', detail: { ...close, problem: 'refused' } })
    expect(chosenSuggestion.value).toEqual(closest)
    receive({ type: 'results', results: makeResults({ findings: listed.slice(0, 1) }) })
    receive({ type: 'detail', detail: close })

    expect(chosenSuggestion.value).toEqual(closest)
  })

  it.each([
    ['left the results', [makeFinding('b')]],
    ['changed colour', [makeFinding('a', { hex: 'C02F1D' }), makeFinding('b')]],
  ])('is not chosen again after its finding %s and came back', (_, findings) => {
    const { chosenSuggestion, receive } = openChosen()
    receive({ type: 'results', results: makeResults({ findings }) })
    receive({ type: 'results', results: makeResults({ findings: listed }) })
    receive({ type: 'detail', detail: close })

    expect(chosenSuggestion.value).toBeNull()
  })

  it('is not chosen because it was picked while it had the same colour', () => {
    const exact = { ...closest, hex: 'FFF3D6', reason: 'Same colour on this layer' }
    const { chosenSuggestion, chooseSuggestion, receive } = openResults({ findings: listed }, makeDetail('a', { suggestions: [exact] }))
    chooseSuggestion(exact.tokenId)
    receive({ type: 'detail', detail: close })

    expect(chosenSuggestion.value).toBeNull()
  })
})
