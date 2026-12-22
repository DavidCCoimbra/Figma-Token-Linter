<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import type { Suggestion } from '../../rule/types'
import { nextIndex } from '../nextIndex'
import ColourSwatch from './ColourSwatch.vue'
import PanelIcon from './PanelIcon.vue'
import TokenName from './TokenName.vue'

interface Props {
  suggestions: readonly Suggestion[]
  chosenTokenId: string | null
}

interface Emits {
  'click:suggestion': [tokenId: string]
}

const { suggestions, chosenTokenId } = defineProps<Props>()
const emit = defineEmits<Emits>()

const list = useTemplateRef<HTMLUListElement>('list')
const focusedTokenId = shallowRef<string | null>(null)
const tabStopId = computed(() =>
  suggestions.some(({ tokenId }) => tokenId === focusedTokenId.value) ? focusedTokenId.value : chosenTokenId,
)

function handleKeydown(event: KeyboardEvent) {
  if (event.metaKey || event.ctrlKey || event.altKey) return
  const buttons = [...(list.value?.querySelectorAll('button') ?? [])]
  const index = buttons.findIndex((button) => button === document.activeElement)
  const next = nextIndex(event.key, index, buttons.length)
  if (next === null) return
  event.preventDefault()
  buttons[next]?.focus()
}

watch(
  () => chosenTokenId,
  () => {
    focusedTokenId.value = null
  },
)
</script>

<template>
  <ul ref="list" aria-label="Suggested tokens" @keydown="handleKeydown">
    <li v-for="{ tokenId, name, hex, reason, collectionName } in suggestions" :key="tokenId">
      <button
        type="button"
        class="suggestion"
        data-testid="suggestion"
        :aria-pressed="tokenId === chosenTokenId"
        :tabindex="tokenId === tabStopId ? 0 : -1"
        @focus="focusedTokenId = tokenId"
        @click="emit('click:suggestion', tokenId)"
      >
        <ColourSwatch :hex="hex" />
        <TokenName class="name" :name="name" />
        <PanelIcon v-if="tokenId === chosenTokenId" name="check" />
        <span class="reason" :title="collectionName ? `${reason}, in ${collectionName}` : reason">
          <span class="why">{{ reason }}</span>
          <span v-if="collectionName" class="collection">, in {{ collectionName }}</span>
        </span>
      </button>
    </li>
  </ul>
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
