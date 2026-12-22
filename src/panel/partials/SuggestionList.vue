<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import type { Suggestion } from '../../rule/types'
import { nextIndex } from '../nextIndex'
import SuggestionRow from './SuggestionRow.vue'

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
const tabStopId = computed(() => {
  const isListed = suggestions.some(({ tokenId }) => tokenId === focusedTokenId.value)
  return isListed ? focusedTokenId.value : (chosenTokenId ?? suggestions[0]?.tokenId)
})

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
    <SuggestionRow
      v-for="suggestion in suggestions"
      :key="suggestion.tokenId"
      :suggestion="suggestion"
      :is-chosen="suggestion.tokenId === chosenTokenId"
      :is-tab-stop="suggestion.tokenId === tabStopId"
      @focusin="focusedTokenId = suggestion.tokenId"
      @click:suggestion="(tokenId) => emit('click:suggestion', tokenId)"
    />
  </ul>
</template>
