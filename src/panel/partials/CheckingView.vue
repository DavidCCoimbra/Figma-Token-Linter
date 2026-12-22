<script setup lang="ts">
import { computed } from 'vue'
import type { Scope } from '../../messages'
import { countOf, describeScope, formatCount } from '../words'
import CentredMessage from './CentredMessage.vue'
import PanelButton from './PanelButton.vue'

interface Props {
  scope: Scope
  checked: number
  total: number
}

interface Emits {
  'click:cancel': []
}

const { scope, checked, total } = defineProps<Props>()
const emit = defineEmits<Emits>()

const title = computed(() => `Checking ${describeScope(scope)}`)
</script>

<template>
  <CentredMessage :title="title">
    <progress class="progress" data-testid="progress" :aria-label="title" :value="checked" :max="Math.max(total, 1)" />
    <p>{{ formatCount(checked) }} of {{ countOf(total, 'layer') }}</p>
    <PanelButton variant="secondary" data-testid="cancel-button" @click="emit('click:cancel')">Cancel</PanelButton>
  </CentredMessage>
</template>

<style scoped>
.progress {
  display: block;
  width: 240px;
  height: 4px;
  overflow: hidden;
  border: 0;
  border-radius: var(--radius-2);
  appearance: none;
  background: var(--border-default);
}

.progress::-webkit-progress-bar {
  background: var(--border-default);
}

.progress::-webkit-progress-value {
  border-radius: var(--radius-2);
  background: var(--text-accent);
}

@media (prefers-reduced-motion: no-preference) {
  .progress::-webkit-progress-value {
    transition: inline-size 100ms linear;
  }
}
</style>
