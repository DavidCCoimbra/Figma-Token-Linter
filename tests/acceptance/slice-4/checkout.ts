import type { CollectionSummary, Finding, FindingDetail, PluginMessage, Results } from '../../../src/messages'
import type { Suggestion } from '../../../src/rule/types'

function finding(id: string, layerName: string, rest: Omit<Finding, 'id' | 'layerId' | 'layerName' | 'words'> & { words?: string }): Finding {
  return { id, layerId: `layer-${id}`, layerName, words: null, ...rest }
}

export const pay = finding('pay', 'Pay button', { kind: 'base', property: 'fill', hex: '0F7A5F', tokenName: 'green/600' })
export const help = finding('help', 'Help link', { kind: 'base', property: 'text', hex: '0F7A5F', tokenName: 'green/600' })
export const error = finding('error', 'Error message', { kind: 'base', property: 'text', hex: 'C02F1D', tokenName: 'red/600' })
export const total = finding('total', 'Order total', { kind: 'raw', property: 'text', hex: '1B1E25', tokenName: null })
export const leaveBy = finding('leave', 'Delivery note', { kind: 'raw', property: 'text', hex: '6B7280', tokenName: null, words: 'Leave by' })
export const fivePm = finding('five', 'Delivery note', { kind: 'raw', property: 'text', hex: '1B1E25', tokenName: null, words: '5 pm' })
export const divider = finding('divider', 'Divider', { kind: 'raw', property: 'stroke', hex: 'DDE0E7', tokenName: null })
export const banner = finding('banner', 'Promo banner', { kind: 'raw', property: 'fill', hex: 'FFF3D6', tokenName: null })

export const rawFindings = [total, leaveBy, fivePm, divider, banner]
export const allFindings = [pay, help, error, ...rawFindings]

export const collections: CollectionSummary[] = [
  { key: 'palette', name: 'Palette', choice: 'auto', base: 24, role: 0, unknown: 0 },
  { key: 'theme', name: 'Theme', choice: 'auto', base: 0, role: 18, unknown: 0 },
  { key: 'legacy', name: 'Legacy', choice: 'auto', base: 3, role: 1, unknown: 2 },
]

export const checkout: Results = {
  scope: { kind: 'page', name: 'Checkout' },
  checkedLayers: 1480,
  findings: allFindings,
  selectedId: pay.id,
  fixedLayerName: null,
  collections,
  unknownTokens: [
    { id: 'highlight', name: 'highlight', collectionName: 'Legacy' },
    { id: 'brandAlt', name: 'brandAlt', collectionName: 'Legacy' },
  ],
}

function suggestion(name: string, reason: string, hex = '0F7A5F'): Suggestion {
  return { tokenId: name, name, reason, hex }
}

export const paySuggestions = [
  suggestion('action/primary', 'Points to green/600, meant for fills'),
  suggestion('text/link', 'Points to green/600, but meant for text'),
  suggestion('surface/success', 'Same colour on this layer'),
]

export const helpSuggestions = [
  suggestion('text/link', 'Points to green/600, meant for text'),
  suggestion('action/primary', 'Points to green/600, but meant for fills'),
  suggestion('surface/success', 'Same colour on this layer'),
]

export const errorSuggestions = [suggestion('text/danger', 'Points to red/600, meant for text', 'C02F1D')]

export function results(changes: Partial<Results> = {}): PluginMessage {
  return { type: 'results', results: { ...checkout, ...changes } }
}

export function detail(findingId: string, suggestions: readonly Suggestion[], problem: FindingDetail['problem'] = null): PluginMessage {
  return { type: 'detail', detail: { findingId, suggestions, problem } }
}

export function ready(selectedLayers = 0): PluginMessage {
  return { type: 'ready', pageName: 'Checkout', selectedLayers }
}

export const findingsOnScreen = [results(), detail(pay.id, paySuggestions)]
