import type { FileTokens, Host } from '../host/host'
import type { CollectionSummary, Finding, FindingDetail, PanelMessage, PluginMessage, Problem, ScopeRequest } from '../messages'
import { explainGap, suggestTokens } from '../rule'
import { classifyTokens } from '../rule/classifyTokens'
import type { CollectionChoice, CollectionChoices } from '../rule/types'
import { chooseSelected } from './chooseSelected'
import type { ScopeTarget } from './findLayers'
import { judgeDocument, type Judgement } from './judgeDocument'
import { nameSharedTokens } from './nameSharedTokens'
import { isSameColour, readColours } from './readColours'
import { readDocument, type CheckedDocument } from './readDocument'
import { rereadLayers } from './rereadLayers'
import { addLibraries, keepNames, nameCollections, searchLibraries, summariseLibraries, withoutCollections, type FoundLibraries } from './searchLibraries'

interface SessionOptions {
  host: Host
  send: (message: PluginMessage) => void
}

export interface Session {
  receive: (message: PanelMessage) => Promise<void>
}

type NeedsDetail = boolean

interface LibrarySearch {
  answer: Promise<FoundLibraries>
  isOver: boolean
}

interface DescribeOptions {
  finding: Finding
  document: CheckedDocument
  judgement: Judgement
  shownProblem: Problem | null
  isStale: () => boolean
}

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
  let librarySearch: LibrarySearch | null = null
  let libraries: FoundLibraries | null = null
  let isSearchShown = false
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
    return { ...libraries?.savedChoices, ...document.savedChoices, ...madeChoices }
  }

  function withLibraryNames(document: CheckedDocument) {
    return nameCollections(document, libraries?.namedCollections ?? [])
  }

  function judge(document: CheckedDocument) {
    const judgement = judgeDocument(withLibraryNames(document), choicesFor(document))
    for (const { layerId } of judgement.findings) watchedLayerIds.add(layerId)
    return judgement
  }

  function listCollections(document: CheckedDocument, { collections }: Judgement): readonly CollectionSummary[] {
    if (!libraries) return collections
    const found = summariseLibraries(document, libraries, choicesFor(document))
    return [...withoutCollections(collections, libraries.collections), ...found]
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
    const { findings, unknownTokens } = judgement
    const collections = listCollections(document, judgement)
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

  function showDetail(detail: FindingDetail) {
    isSearchShown = detail.librarySearch === 'running'
    send({ type: 'detail', detail })
  }

  function startSearch(document: CheckedDocument): LibrarySearch {
    const search: LibrarySearch = {
      isOver: false,
      answer: searchLibraries(host, document)
        .then((found) => {
          search.isOver = true
          if (librarySearch === search) keepLibraries(found)
          return found
        })
        .catch((error: unknown) => {
          if (librarySearch === search) librarySearch = null
          throw error
        }),
    }
    return search
  }

  function keepLibraries(found: FoundLibraries) {
    libraries = found.isComplete ? found : keepNames(found, libraries?.namedCollections ?? [])
    if (runningCheck || !checkedDocument || !shown) return
    shown = { ...judge(checkedDocument), findings: shown.findings }
    send({
      type: 'collections',
      collections: listCollections(checkedDocument, shown),
      unknownTokens: shown.unknownTokens,
    })
  }

  async function sendDetail() {
    const finding = findShown(selectedId)
    if (runningCheck || !checkedDocument || !shown || !finding) return
    const thisDetail = Symbol('detail')
    latestDetail = thisDetail
    const isStale = () => latestDetail !== thisDetail
    const shownProblem = problem
    try {
      await describeFinding({ finding, document: checkedDocument, judgement: shown, shownProblem, isStale })
    } catch (error) {
      if (!isStale() && (isSearchShown || librarySearch))
        showDetail({ findingId: finding.id, suggestions: [], problem: shownProblem, librarySearch: 'failed' })
      throw error
    }
  }

  async function describeFinding({ finding, document, judgement, shownProblem, isStale }: DescribeOptions) {
    const { tokens, coloursByLayer } = document
    const use = coloursByLayer.get(finding.layerId)?.find(({ id }) => id === finding.id)
    if (!use) return
    if (shownProblem === 'deleted') {
      showDetail({ findingId: finding.id, suggestions: [], problem: shownProblem })
      return
    }
    const roleIds = tokens.filter(({ id }) => judgement.kinds.get(id) === 'role').map(({ id }) => id)
    const [roleHexes, style] = await Promise.all([
      host.resolveHexes(use.layerId, roleIds),
      use.styleId ? host.readStyleName(use.styleId).then((name) => ({ name })) : null,
    ])
    if (isStale()) return
    const suggestFrom = (file: FileTokens, hexes: ReadonlyMap<string, string>) =>
      nameSharedTokens(suggestTokens({ tokens: file.tokens, choices: choicesFor(document), use, hexByTokenId: hexes }), file)
    const suggestions = suggestFrom(withLibraryNames(document), roleHexes)
    const detail: FindingDetail = { findingId: finding.id, suggestions, problem: shownProblem, ...(style && { style }) }
    if (suggestions.length > 0) {
      showDetail(detail)
      return
    }

    librarySearch ??= startSearch(document)
    if (!librarySearch.isOver) showDetail({ ...detail, librarySearch: 'running' })
    const found = await librarySearch.answer
    if (isStale()) return
    const all = addLibraries(withLibraryNames(document), found)
    const hexByTokenId = await host.resolveHexes(use.layerId, all.tokens.map(({ id }) => id))
    if (isStale()) return
    const librarySuggestions = suggestFrom(all, hexByTokenId)
    if (librarySuggestions.length > 0) {
      showDetail({ ...detail, suggestions: librarySuggestions })
      return
    }
    const gap = explainGap({
      tokens: all.tokens,
      kinds: classifyTokens(all.tokens, choicesFor(document)),
      use,
      hexByTokenId,
      collectionNames: new Map(all.collections.map(({ key, name }) => [key, name])),
    })
    showDetail({ ...detail, gap, ...(!found.isComplete && { librarySearch: 'failed' }) })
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
    librarySearch = null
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
