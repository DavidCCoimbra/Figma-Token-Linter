import type { Host } from '../host/host'
import type { PanelMessage, PluginMessage, ScopeRequest } from '../messages'
import { suggestTokens } from '../rule'
import type { CollectionChoice, CollectionChoices } from '../rule/types'
import type { ScopeTarget } from './findLayers'
import { judgeDocument } from './judgeDocument'
import { readDocument, type CheckedDocument } from './readDocument'

interface SessionOptions {
  host: Host
  send: (message: PluginMessage) => void
}

export interface Session {
  receive: (message: PanelMessage) => Promise<void>
}

export function createSession({ host, send }: SessionOptions): Session {
  let checkedDocument: CheckedDocument | null = null
  let selectedId: string | null = null
  let madeChoices: CollectionChoices = {}
  let runningCheck: symbol | null = null
  let latestResults: symbol | null = null

  function sendReady() {
    send({ type: 'ready', pageName: host.pageName(), selectedLayers: host.selectedLayerIds().length })
  }

  function chooseTarget(request: ScopeRequest): ScopeTarget {
    if (request === 'current' && checkedDocument) return checkedDocument.target
    const layerIds = host.selectedLayerIds()
    if (request === 'page' || (request === 'current' && layerIds.length === 0)) return { kind: 'page' }
    return { kind: 'selection', layerIds: [...layerIds] }
  }

  async function sendResults(document: CheckedDocument) {
    const results = Symbol('results')
    latestResults = results
    const choices = { ...document.savedChoices, ...madeChoices }
    const { findings, collections, unknownTokens, kinds } = judgeDocument(document, choices)
    const selected = findings.find(({ id }) => id === selectedId) ?? findings[0]
    selectedId = selected?.id ?? null
    send({
      type: 'results',
      results: {
        scope: document.scope,
        checkedLayers: document.checkedLayers,
        findings,
        selectedId,
        fixedLayerName: null,
        collections,
        unknownTokens,
      },
    })

    const use = document.colours.find(({ id }) => id === selectedId)
    if (!use) return
    const { tokens } = document
    const roleIds = tokens.filter(({ id }) => kinds.get(id) === 'role').map(({ id }) => id)
    const hexByTokenId = await host.resolveHexes(use.layerId, roleIds)
    if (latestResults !== results) return
    const suggestions = suggestTokens({ tokens, choices, use, hexByTokenId })
    send({ type: 'detail', detail: { findingId: use.id, suggestions, problem: null } })
  }

  async function check(request: ScopeRequest) {
    const thisCheck = Symbol('check')
    runningCheck = thisCheck
    latestResults = null
    const document = await readDocument({
      host,
      target: chooseTarget(request),
      isStopped: () => runningCheck !== thisCheck,
      onProgress: (scope, checked, total) => {
        send({ type: 'progress', scope, checked, total })
      },
    })
    if (!document) return
    runningCheck = null
    checkedDocument = document
    selectedId = null
    await sendResults(document)
  }

  async function cancel() {
    if (!runningCheck) return
    runningCheck = null
    if (checkedDocument) await sendResults(checkedDocument)
    else sendReady()
  }

  async function choose(collectionKey: string, choice: CollectionChoice) {
    madeChoices = { ...madeChoices, [collectionKey]: choice }
    const shownDocument = runningCheck ? null : checkedDocument
    await Promise.all([host.saveChoice(collectionKey, choice), shownDocument && sendResults(shownDocument)])
  }

  host.onSelectionChange(() => {
    send({ type: 'selection', selectedLayers: host.selectedLayerIds().length })
  })

  return {
    receive: async (message) => {
      switch (message.type) {
        case 'open':
          sendReady()
          break
        case 'check':
          await check(message.scope)
          break
        case 'cancel':
          await cancel()
          break
        case 'choose':
          await choose(message.collectionKey, message.choice)
          break
        case 'resize':
          host.resize(message.height)
          break
      }
    },
  }
}
