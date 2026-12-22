<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import type { PageScope, Scope, SelectionScope } from '../../messages'
import type { MenuItem } from '../menuItem'
import { countOf, describeScope } from '../words'
import IconButton from './IconButton.vue'
import MenuButton from './MenuButton.vue'

type ScopeKind = (PageScope | SelectionScope)['kind']

interface Props {
  scope: Scope
  findingCount: number
  selectedLayers: number
}

interface Emits {
  'click:scope': [kind: ScopeKind]
  'click:collections': []
  'click:check-again': []
}

const { scope, findingCount, selectedLayers } = defineProps<Props>()
const emit = defineEmits<Emits>()

const collectionsButton = useTemplateRef<InstanceType<typeof IconButton>>('collections-button')

const items = computed((): MenuItem<ScopeKind>[] => [
  { value: 'page', label: 'This page', testId: 'scope-page' },
  {
    value: 'selection',
    label: selectedLayers === 0 ? 'Current selection' : `Current selection, ${countOf(selectedLayers, 'layer')}`,
    testId: 'scope-selection',
    isDisabled: selectedLayers === 0,
  },
])

defineExpose({
  focusCollections: () => {
    collectionsButton.value?.focus()
  },
})
</script>

<template>
  <header class="scope-bar">
    <MenuButton
      :label="describeScope(scope)"
      hint="Choose what to check"
      :items="items"
      :value="scope.kind"
      variant="scope-picker"
      test-id="scope-button"
      @click:item="(kind) => emit('click:scope', kind)"
    />
    <span class="count" role="status">{{ findingCount === 0 ? 'No findings' : countOf(findingCount, 'finding') }}</span>
    <IconButton
      ref="collections-button"
      icon="sliders"
      label="Token collections"
      data-testid="collections-button"
      @click="emit('click:collections')"
    />
    <IconButton icon="refresh" label="Check again" data-testid="check-again-button" @click="emit('click:check-again')" />
  </header>
</template>

<style scoped>
.scope-bar {
  display: flex;
  flex: none;
  gap: var(--space-4);
  align-items: center;
  height: 41px;
  padding: 0 var(--space-8);
  border-bottom: var(--border-width-1) solid var(--border-default);
}

.count {
  flex: 1 0 auto;
  color: var(--text-muted);
}
</style>
