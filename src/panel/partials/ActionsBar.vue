<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { FIX_ACTION_LABELS, type FixAction } from '../fixAction'
import { formatCount } from '../words'
import PanelButton from './PanelButton.vue'

interface Props {
  unclassifiedCount: number
  fixedLayerName: string | null
  action: FixAction | null
}

interface Emits {
  'click:unclassified': []
  'click:action': [action: FixAction]
}

const { unclassifiedCount, fixedLayerName, action } = defineProps<Props>()
const emit = defineEmits<Emits>()

const fixedText = computed(() => (fixedLayerName === null ? '' : `Fixed ${fixedLayerName}`))
const link = useTemplateRef<HTMLButtonElement>('link')

function sendAction({ detail: clickCount }: MouseEvent, chosenAction: FixAction) {
  if (clickCount < 2) emit('click:action', chosenAction)
}

defineExpose({
  focusUnclassified: () => {
    link.value?.focus()
    return link.value !== null
  },
})
</script>

<template>
  <footer class="actions">
    <p class="fixed" role="status" :title="fixedText">{{ fixedText }}</p>
    <button
      v-if="fixedLayerName === null && unclassifiedCount > 0"
      ref="link"
      type="button"
      class="link"
      data-testid="unclassified-link"
      @click="emit('click:unclassified')"
    >
      {{ formatCount(unclassifiedCount) }} not classified
    </button>
    <PanelButton
      v-if="action"
      class="action"
      :data-testid="action === 'remove' ? 'remove-button' : 'apply-button'"
      @click="(event: MouseEvent) => action && sendAction(event, action)"
    >
      {{ FIX_ACTION_LABELS[action] }}
    </PanelButton>
  </footer>
</template>

<style scoped>
.actions {
  display: flex;
  flex: none;
  align-items: center;
  height: 41px;
  padding: 0 var(--space-8);
  border-top: var(--border-width-1) solid var(--border-default);
}

.fixed {
  overflow: hidden;
  color: var(--text-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fixed:not(:empty) {
  padding: 0 var(--space-8);
}

.link {
  height: 24px;
  padding: 0 var(--space-8);
  border-radius: var(--radius-5);
  font-weight: var(--font-weight-medium);
  color: var(--text-accent);
}

.link:hover {
  text-decoration: underline;
}

.link:focus-visible {
  outline: var(--focus-ring);
  outline-offset: -2px;
}

.action {
  margin-left: auto;
}
</style>
