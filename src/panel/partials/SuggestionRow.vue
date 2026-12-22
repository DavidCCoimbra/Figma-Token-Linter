<script setup lang="ts">
import { computed } from 'vue'
import type { Suggestion } from '../../rule/types'
import ColourSwatch from './ColourSwatch.vue'
import PanelIcon from './PanelIcon.vue'
import TokenName from './TokenName.vue'

interface Props {
  suggestion: Suggestion
  isChosen: boolean
  isTabStop: boolean
}

interface Emits {
  'click:suggestion': [tokenId: string]
}

const { suggestion, isChosen, isTabStop } = defineProps<Props>()
const emit = defineEmits<Emits>()

const fullReason = computed(() => {
  const { reason, collectionName } = suggestion
  return collectionName ? `${reason}, in ${collectionName}` : reason
})
</script>

<template>
  <li>
    <button
      type="button"
      class="suggestion"
      data-testid="suggestion"
      :aria-pressed="isChosen"
      :tabindex="isTabStop ? 0 : -1"
      @click="emit('click:suggestion', suggestion.tokenId)"
    >
      <ColourSwatch :hex="suggestion.hex" />
      <TokenName class="name" :name="suggestion.name" />
      <PanelIcon v-if="isChosen" name="check" />
      <span class="reason" :title="fullReason">
        <span class="why">{{ suggestion.reason }}</span>
        <span v-if="suggestion.collectionName" class="collection">, in {{ suggestion.collectionName }}</span>
      </span>
    </button>
  </li>
</template>

<style scoped>
.suggestion {
  display: grid;
  grid-template-rows: 15px 15px;
  grid-template-columns: 14px 244px 14px;
  gap: var(--space-2) var(--space-8);
  align-content: start;
  width: 100%;
  height: 44px;
  padding: var(--space-6) var(--space-16);
}

.suggestion:hover {
  background: var(--surface-hover);
}

.suggestion[aria-pressed='true'] {
  background: var(--surface-selected);
}

.suggestion:focus-visible {
  outline: var(--focus-ring);
  outline-offset: -2px;
}

.name {
  font-weight: var(--font-weight-medium);
}

.reason {
  grid-row: 2;
  grid-column: 2;
  display: flex;
  min-width: 0;
  color: var(--text-muted);
}

.why,
.collection {
  flex: 0 1 auto;
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.why {
  flex-shrink: 9999;
  min-width: 40%;
}
</style>
