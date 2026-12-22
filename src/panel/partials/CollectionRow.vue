<script setup lang="ts">
import type { CollectionSummary } from '../../messages'
import type { CollectionChoice } from '../../rule/types'
import type { MenuItem } from '../menuItem'
import { CHOICE_LABELS, describeCollection } from '../words'
import MenuButton from './MenuButton.vue'

interface Props {
  collection: CollectionSummary
}

interface Emits {
  'click:choice': [choice: CollectionChoice]
}

const { collection } = defineProps<Props>()
const emit = defineEmits<Emits>()

const ITEMS = [
  { value: 'auto', label: CHOICE_LABELS.auto, testId: 'choice-auto' },
  { value: 'base', label: CHOICE_LABELS.base, testId: 'choice-base' },
  { value: 'role', label: CHOICE_LABELS.role, testId: 'choice-role' },
] as const satisfies readonly MenuItem<CollectionChoice>[]
</script>

<template>
  <li class="collection">
    <div class="about">
      <p class="name" :title="collection.name">{{ collection.name }}</p>
      <p class="summary">{{ describeCollection(collection) }}</p>
    </div>
    <MenuButton
      :label="CHOICE_LABELS[collection.choice]"
      :hint="`Kind of tokens in ${collection.name}`"
      :items="ITEMS"
      :value="collection.choice"
      variant="dropdown"
      test-id="collection-choice"
      @click:item="(choice) => emit('click:choice', choice)"
    />
  </li>
</template>

<style scoped>
.collection {
  display: grid;
  grid-template-columns: 192px 88px;
  gap: var(--space-8);
  align-items: center;
  height: 44px;
  padding: 0 var(--space-16);
}

.about {
  display: grid;
  gap: var(--space-1);
  min-width: 0;
}

.name,
.summary {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.name {
  font-weight: var(--font-weight-medium);
}

.summary {
  color: var(--text-muted);
}
</style>
