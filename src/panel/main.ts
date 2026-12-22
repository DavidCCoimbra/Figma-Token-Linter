import type { Finding, FindingDetail, PanelMessage, PluginMessage, Problem, Results, Scope } from '../messages'

const PROBLEMS = {
  deleted: 'This layer was deleted.',
  font: 'The font of this text could not be loaded.',
  opacity: 'The opacity of this colour can not be kept.',
  refused: 'Figma did not accept the change.',
} as const satisfies Record<Problem, string>

const main = document.querySelector('main')
let selectedLayers = 0
let results: Results | null = null
let detail: FindingDetail | null = null

function send(pluginMessage: PanelMessage) {
  parent.postMessage({ pluginMessage }, '*')
}

function text(words: string) {
  const paragraph = document.createElement('p')
  paragraph.textContent = words
  return paragraph
}

function button(label: string, message: PanelMessage) {
  const element = document.createElement('button')
  element.textContent = label
  element.addEventListener('click', () => {
    send(message)
  })
  return element
}

function list(rows: readonly HTMLElement[]) {
  const element = document.createElement('ol')
  for (const row of rows) {
    const item = document.createElement('li')
    item.append(row)
    element.append(item)
  }
  return element
}

function show(...elements: HTMLElement[]) {
  main?.replaceChildren(...elements)
}

function describeScope(scope: Scope) {
  return scope.kind === 'page' ? scope.name : `${String(scope.layers)} selected layers`
}

function checkButtons() {
  const selection = button(`Check selection (${String(selectedLayers)})`, { type: 'check', scope: 'selection' })
  selection.id = 'check-selection'
  selection.disabled = selectedLayers === 0
  return [button('Check', { type: 'check', scope: 'current' }), button('Check page', { type: 'check', scope: 'page' }), selection]
}

function findingRow({ id, layerName, property, words, hex, tokenName }: Finding) {
  const label = [layerName, words, property, `#${hex}`, tokenName ?? 'no token'].filter((part) => part !== null).join(' · ')
  const row = button(label, { type: 'select', findingId: id })
  row.setAttribute('aria-current', String(id === results?.selectedId))
  return row
}

function detailRows({ findingId, suggestions, problem }: FindingDetail) {
  const applies = suggestions.map(({ tokenId, name, reason }) =>
    button(`Apply ${name} (${reason})`, { type: 'apply', findingId, tokenId }),
  )
  return [
    ...(problem ? [text(PROBLEMS[problem])] : []),
    ...(problem === 'deleted' ? [button('Remove from list', { type: 'remove', findingId })] : []),
    ...(problem !== 'deleted' && suggestions.length === 0 ? [text('No role token has this colour.')] : []),
    list(applies),
  ]
}

function showResults() {
  if (!results) return
  const { scope, checkedLayers, findings, fixedLayerName, unknownTokens } = results
  const scrolled = main?.querySelector('ol')?.scrollTop ?? 0
  const rows = list(findings.map(findingRow))
  show(
    ...checkButtons(),
    text(`${describeScope(scope)}: ${String(findings.length)} findings in ${String(checkedLayers)} layers`),
    text(`${String(unknownTokens.length)} tokens not classified`),
    ...(fixedLayerName ? [text(`Fixed ${fixedLayerName}`)] : []),
    rows,
    ...(detail && detail.findingId === results.selectedId ? detailRows(detail) : []),
  )
  rows.scrollTop = scrolled
}

function receive(message: PluginMessage) {
  switch (message.type) {
    case 'ready':
      selectedLayers = message.selectedLayers
      show(...checkButtons(), text(`Page: ${message.pageName}`))
      break
    case 'selection':
      selectedLayers = message.selectedLayers
      document.querySelector('#check-selection')?.replaceWith(checkButtons()[2] ?? '')
      break
    case 'progress':
      show(
        button('Cancel', { type: 'cancel' }),
        text(`${describeScope(message.scope)}: ${String(message.checked)} of ${String(message.total)} layers`),
      )
      break
    case 'results':
      results = message.results
      showResults()
      break
    case 'detail':
      detail = message.detail
      if (results && results.selectedId !== detail.findingId) {
        results = { ...results, selectedId: detail.findingId, fixedLayerName: null }
      }
      showResults()
      break
  }
}

window.addEventListener('message', (event: MessageEvent<{ pluginMessage?: PluginMessage }>) => {
  if (event.data.pluginMessage) receive(event.data.pluginMessage)
})

document.addEventListener('keydown', (event) => {
  const isUndo = event.key.toLowerCase() === 'z' && !event.shiftKey && (event.metaKey || event.ctrlKey)
  if (!isUndo || event.target instanceof HTMLInputElement) return
  event.preventDefault()
  send({ type: 'undo' })
})

send({ type: 'open' })
