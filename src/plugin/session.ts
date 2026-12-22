import type { Host } from '../host/host'
import type { Finding, FindingDetail, PanelMessage, PluginMessage, Problem, ScopeRequest } from '../messages'
import { explainGap, suggestTokens } from '../rule'
import type { CollectionChoice, CollectionChoices } from '../rule/types'
import { chooseSelected } from './chooseSelected'
import type { ScopeTarget } from './findLayers'
import { judgeDocument, type Judgement } from './judgeDocument'
import { nameSharedTokens } from './nameSharedTokens'
import { isSameColour, readColours } from './readColours'
import { readDocument, type CheckedDocument } from './readDocument'
import { rereadLayers } from './rereadLayers'

interface SessionOptions {
  host: Host
  send: (message: PluginMessage) => void
}

export interface Session {
  receive: (message: PanelMessage) => Promise<void>
}

type NeedsDetail = boolean

function isSameJudgement(before: Judgement, after: Judgement) {
  const describe = ({ findings, collections, unknownTokens }: Judgement) =>
    JSON.stringify([findings, collections, unknownTokens])
  return describe(before) === describe(after)
}

export function createSession({ host, send }: SessionOptions): Session {
  let checkedDocument: CheckedDocument | null = null
  let shown: Judgement | null = null
  let selectedId: string | null = null
  let fixedLayerName: string | null = null
  let problem: Problem | null = null
  let madeChoices: CollectionChoices = {}
  let sentPageName: string | null = null
  let runningCheck: symbol | null = null
  let latestDetail: symbol | null = null
  let lastTurn: Promise<unknown> = Promise.resolve()
  const watchedLayerIds = new Set<string>()
  const changedDuringCheck = new Set<string>()

  async function inTurn(task: () => Promise<NeedsDetail>) {
    const turn = lastTurn.then(task)
    lastTurn = turn.catch(() => null)
    if (await turn) await sendDetail()
  }

  function sendReady() {
    sentPageName = host.pageName()
    send({ type: 'ready', pageName: sentPageName, selectedLayers: host.selectedLayerIds().length })
  }

  function chooseTarget(request: ScopeRequest): ScopeTarget {
    if (request === 'current' && checkedDocument) return checkedDocument.target
    const layerIds = host.selectedLayerIds()
    if (request === 'page' || (request === 'current' && layerIds.length === 0)) return { kind: 'page' }
    return { kind: 'selection', layerIds: [...layerIds] }
  }

  function choicesFor(document: CheckedDocument): CollectionChoices {
    return { ...document.savedChoices, ...madeChoices }
  }

  function judge(document: CheckedDocument) {
    const judgement = judgeDocument(document, choicesFor(document))
    for (const { layerId } of judgement.findings) watchedLayerIds.add(layerId)
    return judgement
  }

  function findShown(findingId: string | null): Finding | undefined {
    return shown?.findings.find(({ id }) => id === findingId)
  }

  function clearNotices() {
    fixedLayerName = null
    problem = null
  }

  function showResults(document: CheckedDocument) {
    const judgement = judge(document)
    const { findings, collections, unknownTokens } = judgement
    latestDetail = null
    selectedId = chooseSelected(shown?.findings ?? [], findings, selectedId)
    checkedDocument = document
    shown = judgement
    const { scope, checkedLayers } = document
    send({
      type: 'results',
      results: { scope, checkedLayers, findings, selectedId, fixedLayerName, collections, unknownTokens },
    })
  }

  async function sendDetail() {
    const finding = findShown(selectedId)
    if (runningCheck || !checkedDocument || !shown || !finding) return
    const thisDetail = Symbol('detail')
    latestDetail = thisDetail
    const checked = checkedDocument
    const { tokens, coloursByLayer } = checked
    const { kinds } = shown
    const choices = choicesFor(checked)
    const shownProblem = problem
    const use = coloursByLayer.get(finding.layerId)?.find(({ id }) => id === finding.id)
    if (!use) return
    if (shownProblem === 'deleted') {
      send({ type: 'detail', detail: { findingId: finding.id, suggestions: [], problem: shownProblem } })
      return
    }
    const roleIds = tokens.filter(({ id }) => kinds.get(id) === 'role').map(({ id }) => id)
    const [hexByTokenId, style] = await Promise.all([
      host.resolveHexes(use.layerId, roleIds),
      use.styleId ? host.readStyleName(use.styleId).then((name) => ({ name })) : null,
    ])
    if (latestDetail !== thisDetail) return
    const suggestions = nameSharedTokens(suggestTokens({ tokens, choices, use, hexByTokenId }), checked)
    const detail: FindingDetail = { findingId: finding.id, suggestions, problem: shownProblem, ...(style && { style }) }
    if (suggestions.length > 0) {
      send({ type: 'detail', detail })
      return
    }
    const otherIds = tokens.filter(({ id }) => kinds.get(id) !== 'role').map(({ id }) => id)
    const otherHexes = await host.resolveHexes(use.layerId, otherIds)
    if (latestDetail !== thisDetail) return
    const gap = explainGap({
      tokens,
      kinds,
      use,
      hexByTokenId: new Map([...hexByTokenId, ...otherHexes]),
      collectionNames: new Map(checked.collections.map(({ key, name }) => [key, name])),
    })
    send({ type: 'detail', detail: { ...detail, gap } })
  }

  async function check(request: ScopeRequest) {
    const thisCheck = Symbol('check')
    const isStopped = () => runningCheck !== thisCheck
    runningCheck = thisCheck
    latestDetail = null
    changedDuringCheck.clear()
    clearNotices()
    try {
      const document = await readDocument({
        host,
        target: chooseTarget(request),
        isStopped,
        onProgress: (scope, checked, total) => {
          send({ type: 'progress', scope, checked, total })
        },
      })
      if (document) await inTurn(() => finishCheck(document, isStopped))
    } catch (error) {
      if (!isStopped()) await cancel()
      throw error
    }
  }

  async function finishCheck(readOnce: CheckedDocument, isStopped: () => boolean): Promise<NeedsDetail> {
    let document = readOnce
    while (!isStopped() && changedDuringCheck.size > 0) {
      const changedIds = new Set(changedDuringCheck)
      changedDuringCheck.clear()
      judge(document)
      const watchedIds = new Set([...watchedLayerIds, ...changedIds])
      document = await rereadLayers({ host, document, changedIds, watchedIds })
    }
    if (isStopped()) return false
    runningCheck = null
    selectedId = null
    showResults(document)
    return true
  }

  async function cancel() {
    if (!runningCheck) return
    runningCheck = null
    if (!checkedDocument) {
      sendReady()
      return
    }
    await inTurn(async () => {
      if (runningCheck || !checkedDocument) return false
      showResults(checkedDocument)
      return true
    })
  }

  async function select(findingId: string): Promise<NeedsDetail> {
    const finding = findShown(findingId)
    if (runningCheck || !finding) return false
    selectedId = findingId
    clearNotices()
    if (await host.findLayer(finding.layerId)) await host.showLayer(finding.layerId)
    else problem = 'deleted'
    return true
  }

  async function showReread(document: CheckedDocument, layerId: string): Promise<NeedsDetail> {
    checkedDocument = await rereadLayers({
      host,
      document,
      changedIds: new Set([layerId]),
      watchedIds: watchedLayerIds,
    })
    if (runningCheck) return false
    showResults(checkedDocument)
    return true
  }

  async function apply(findingId: string, tokenId: string): Promise<NeedsDetail> {
    const document = checkedDocument
    const finding = findShown(findingId)
    if (runningCheck || !document || !finding) return false
    const { layerId } = finding
    selectedId = findingId
    clearNotices()

    const layer = await host.findLayer(layerId)
    if (!layer) {
      problem = 'deleted'
      return true
    }
    const found = document.coloursByLayer.get(layerId)?.find(({ id }) => id === findingId)
    const current = readColours(layer).find(({ id }) => id === findingId)
    if (!found || !current || !isSameColour(found, current)) return showReread(document, layerId)

    const { property, paintIndex, range } = current
    const outcome = await host.bindToken({ layerId, property, paintIndex, range }, tokenId)
    if (outcome === 'changed') return showReread(document, layerId)
    if (outcome !== 'bound') {
      problem = outcome
      return true
    }
    host.commitUndo()
    if (runningCheck) changedDuringCheck.add(layerId)
    else fixedLayerName = layer.name

    const isShown = await showReread(document, layerId)
    const next = findShown(selectedId)
    if (isShown && next) await host.showLayer(next.layerId)
    return isShown
  }

  async function remove(findingId: string): Promise<NeedsDetail> {
    const finding = findShown(findingId)
    if (runningCheck || !checkedDocument || !finding) return false
    clearNotices()
    return showReread(checkedDocument, finding.layerId)
  }

  async function followChanges(changedIds: ReadonlySet<string>): Promise<NeedsDetail> {
    if (!checkedDocument) return false
    const document = await rereadLayers({ host, document: checkedDocument, changedIds, watchedIds: watchedLayerIds })
    if (document === checkedDocument) return false
    checkedDocument = document
    if (runningCheck || !shown || isSameJudgement(shown, judge(document))) return false
    clearNotices()
    showResults(document)
    return true
  }

  async function choose(collectionKey: string, choice: CollectionChoice) {
    madeChoices = { ...madeChoices, [collectionKey]: choice }
    const saved = host.saveChoice(collectionKey, choice)
    if (!runningCheck && checkedDocument) {
      clearNotices()
      showResults(checkedDocument)
      await sendDetail()
    }
    await saved
  }

  host.onSelectionChange(() => {
    const isWaiting = sentPageName !== null && !shown && !runningCheck
    if (isWaiting && host.pageName() !== sentPageName) sendReady()
    else send({ type: 'selection', selectedLayers: host.selectedLayerIds().length })
  })

  host.onLayersChange(async (layerIds) => {
    if (runningCheck) for (const layerId of layerIds) changedDuringCheck.add(layerId)
    await inTurn(() => followChanges(new Set(layerIds)))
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
        case 'select':
          await inTurn(() => select(message.findingId))
          break
        case 'apply':
          await inTurn(() => apply(message.findingId, message.tokenId))
          break
        case 'remove':
          await inTurn(() => remove(message.findingId))
          break
        case 'choose':
          await choose(message.collectionKey, message.choice)
          break
        case 'undo':
          await inTurn(async () => {
            fixedLayerName = null
            host.undo()
            return false
          })
          break
        case 'resize':
          host.resize(message.height)
          break
      }
    },
  }
}
