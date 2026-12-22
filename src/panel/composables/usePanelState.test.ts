import { describe, expect, it } from 'vitest'
import { makeDetail, makeResults } from '../../../tests/panelSamples'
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
