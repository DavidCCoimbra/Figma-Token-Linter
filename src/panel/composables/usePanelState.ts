import { computed, readonly, shallowRef, type ComputedRef, type ShallowRef } from 'vue'
import type { Finding, FindingDetail, PluginMessage, Results, Scope } from '../../messages'
import type { Suggestion } from '../../rule/types'

export type Stage =
  | { status: 'opening' }
  | { status: 'ready' }
  | { status: 'checking'; scope: Scope; checked: number; total: number }
  | { status: 'results'; results: Results }

export interface UsePanelStateReturn {
  stage: Readonly<ShallowRef<Stage>>
  selectedLayers: Readonly<ShallowRef<number>>
  selectedFinding: ComputedRef<Finding | null>
  detail: ComputedRef<FindingDetail | null>
  chosenSuggestion: ComputedRef<Suggestion | null>
  receive: (message: PluginMessage) => void
  chooseSuggestion: (tokenId: string) => void
  forgetFix: () => void
}

export function usePanelState(): UsePanelStateReturn {
  const stage = shallowRef<Stage>({ status: 'opening' })
  const selectedLayers = shallowRef(0)
  const latestDetail = shallowRef<FindingDetail | null>(null)
  const chosenTokenId = shallowRef<string | null>(null)

  const results = computed(() => (stage.value.status === 'results' ? stage.value.results : null))
  const selectedFinding = computed(
    () => results.value?.findings.find(({ id }) => id === results.value?.selectedId) ?? null,
  )
  const detail = computed(() =>
    latestDetail.value?.findingId === selectedFinding.value?.id ? latestDetail.value : null,
  )
  const chosenSuggestion = computed(() => {
    const suggestions = detail.value?.suggestions ?? []
    const closest = detail.value?.gap?.closest
    if (closest) return closest.tokenId === chosenTokenId.value ? closest : null
    return suggestions.find(({ tokenId }) => tokenId === chosenTokenId.value) ?? suggestions[0] ?? null
  })

  function changeResults(changes: Partial<Results>) {
    if (results.value) stage.value = { status: 'results', results: { ...results.value, ...changes } }
  }

  function forgetFix() {
    if (results.value?.fixedLayerName) changeResults({ fixedLayerName: null })
  }

  function showResults(shown: Results) {
    const findingId = latestDetail.value?.findingId
    const hexIn = (listed: Results | null) => listed?.findings.find(({ id }) => id === findingId)?.hex
    if (latestDetail.value?.gap?.closest && hexIn(shown) !== hexIn(results.value)) chosenTokenId.value = null
    stage.value = { status: 'results', results: shown }
  }

  function showDetail(shown: FindingDetail) {
    const isSameFinding = shown.findingId === latestDetail.value?.findingId
    const isSameOffer = shown.gap?.closest?.reason === latestDetail.value?.gap?.closest?.reason
    if (!isSameFinding || !isSameOffer) chosenTokenId.value = null
    latestDetail.value = shown
    if (shown.findingId !== results.value?.selectedId) changeResults({ selectedId: shown.findingId, fixedLayerName: null })
    else if (shown.problem) forgetFix()
  }

  function receive(message: PluginMessage) {
    switch (message.type) {
      case 'ready':
        selectedLayers.value = message.selectedLayers
        stage.value = { status: 'ready' }
        break
      case 'selection':
        selectedLayers.value = message.selectedLayers
        break
      case 'progress': {
        const { scope, checked, total } = message
        latestDetail.value = null
        stage.value = { status: 'checking', scope, checked, total }
        break
      }
      case 'results':
        showResults(message.results)
        break
      case 'detail':
        showDetail(message.detail)
        break
      case 'collections':
        changeResults({
          collections: message.collections,
          ...(message.unknownTokens && { unknownTokens: message.unknownTokens }),
        })
        break
    }
  }

  function chooseSuggestion(tokenId: string) {
    chosenTokenId.value = tokenId
  }

  return {
    stage: readonly(stage),
    selectedLayers: readonly(selectedLayers),
    selectedFinding,
    detail,
    chosenSuggestion,
    receive,
    chooseSuggestion,
    forgetFix,
  }
}
