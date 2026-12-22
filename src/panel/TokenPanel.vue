<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue'
import type { PluginMessage } from '../messages'
import { usePanelState } from './composables/usePanelState'
import { usePluginMessages } from './composables/usePluginMessages'
import { useUndoShortcut } from './composables/useUndoShortcut'
import { chooseFixAction, type FixAction } from './fixAction'
import ActionsBar from './partials/ActionsBar.vue'
import CheckingView from './partials/CheckingView.vue'
import CollectionsView from './partials/CollectionsView.vue'
import FindingsList from './partials/FindingsList.vue'
import NothingToFix from './partials/NothingToFix.vue'
import ReadyView from './partials/ReadyView.vue'
import ResizeHandle from './partials/ResizeHandle.vue'
import ScopeBar from './partials/ScopeBar.vue'
import SectionDetail from './partials/SectionDetail.vue'

type CollectionsOpener = 'scope-bar' | 'actions-bar'

const { stage, selectedLayers, selectedFinding, detail, chosenSuggestion, receive, chooseSuggestion, forgetFix } = usePanelState()
const { send } = usePluginMessages(handleMessage)
useUndoShortcut(() => {
  send({ type: 'undo' })
})

const panel = useTemplateRef<HTMLElement>('panel')
const findingsList = useTemplateRef<InstanceType<typeof FindingsList>>('findings-list')
const scopeBar = useTemplateRef<InstanceType<typeof ScopeBar>>('scope-bar')
const actionsBar = useTemplateRef<InstanceType<typeof ActionsBar>>('actions-bar')
const collectionsOpener = shallowRef<CollectionsOpener | null>(null)
let fixStartedFrom: Element | null = null

const action = computed(() => chooseFixAction(detail.value, chosenSuggestion.value))
const isActionsBarShown = computed(() => {
  if (stage.value.status !== 'results') return false
  const { collections, findings, unknownTokens, fixedLayerName } = stage.value.results
  const hasRoomKept = findings.length > 0 && collections.length > 0
  return hasRoomKept || action.value !== null || unknownTokens.length > 0 || fixedLayerName !== null
})

async function handleMessage(message: PluginMessage) {
  const isFixOver = message.type === 'results' || (message.type === 'detail' && message.detail.problem !== null)
  const button = isFixOver ? fixStartedFrom : null
  const isFocusWaiting = button !== null && [button, document.body].includes(document.activeElement ?? document.body)
  const focused = document.activeElement
  if (isFixOver) fixStartedFrom = null
  receive(message)
  await nextTick()
  const isNextWaiting = isFocusWaiting && message.type === 'results'
  const isFocusLost = document.hasFocus() && document.activeElement === document.body && !focused?.isConnected
  if (isNextWaiting || isFocusLost) await focusFindings()
}

async function focusFindings() {
  if (findingsList.value) await findingsList.value.focusSelected()
  else panel.value?.focus()
}

function select(findingId: string) {
  forgetFix()
  send({ type: 'select', findingId })
}

function fix(chosenAction: FixAction) {
  const findingId = selectedFinding.value?.id
  const tokenId = chosenSuggestion.value?.tokenId
  if (!findingId) return
  if (chosenAction === 'remove') send({ type: 'remove', findingId })
  else if (tokenId) send({ type: 'apply', findingId, tokenId })
  fixStartedFrom = document.activeElement
  forgetFix()
}

async function closeCollections() {
  const opener = collectionsOpener.value
  collectionsOpener.value = null
  await nextTick()
  if (opener === 'actions-bar' && actionsBar.value?.focusUnclassified()) return
  scopeBar.value?.focusCollections()
}
</script>

<template>
  <main ref="panel" class="panel" data-testid="panel" tabindex="-1">
    <ReadyView
      v-if="stage.status === 'ready'"
      :selected-layers="selectedLayers"
      @click:check="send({ type: 'check', scope: 'current' })"
    />
    <CheckingView
      v-else-if="stage.status === 'checking'"
      :scope="stage.scope"
      :checked="stage.checked"
      :total="stage.total"
      @click:cancel="send({ type: 'cancel' })"
    />
    <CollectionsView
      v-else-if="stage.status === 'results' && collectionsOpener"
      :collections="stage.results.collections"
      :unknown-tokens="stage.results.unknownTokens"
      @click:back="closeCollections"
      @click:choice="(collectionKey, choice) => send({ type: 'choose', collectionKey, choice })"
    />
    <template v-else-if="stage.status === 'results'">
      <ScopeBar
        ref="scope-bar"
        :scope="stage.results.scope"
        :finding-count="stage.results.findings.length"
        :selected-layers="selectedLayers"
        @click:scope="(scope) => send({ type: 'check', scope })"
        @click:collections="collectionsOpener = 'scope-bar'"
        @click:check-again="send({ type: 'check', scope: 'current' })"
      />
      <FindingsList
        v-if="stage.results.findings.length > 0"
        ref="findings-list"
        :findings="stage.results.findings"
        :selected-id="stage.results.selectedId"
        @click:finding="select"
      />
      <NothingToFix v-else :scope="stage.results.scope" :checked-layers="stage.results.checkedLayers" />
      <SectionDetail
        v-if="selectedFinding"
        :finding="selectedFinding"
        :detail="detail"
        :chosen-token-id="chosenSuggestion?.tokenId ?? null"
        :has-colour-tokens="stage.results.collections.length > 0"
        @click:suggestion="chooseSuggestion"
      />
      <ActionsBar
        v-if="isActionsBarShown"
        ref="actions-bar"
        :unclassified-count="stage.results.unknownTokens.length"
        :fixed-layer-name="stage.results.fixedLayerName"
        :action="action"
        @click:unclassified="collectionsOpener = 'actions-bar'"
        @click:action="fix"
      />
    </template>
    <ResizeHandle @resize="(height) => send({ type: 'resize', height })" />
  </main>
</template>

<style scoped>
.panel {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.panel:focus {
  outline: none;
}
</style>
