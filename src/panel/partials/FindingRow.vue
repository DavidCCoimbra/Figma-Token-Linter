<script setup lang="ts">
import type { Finding } from '../../messages'
import { PROPERTY_LABELS, quote } from '../words'
import ColourSwatch from './ColourSwatch.vue'
import PanelIcon from './PanelIcon.vue'
import TokenName from './TokenName.vue'

interface Props {
  finding: Finding
  isSelected: boolean
  isTabStop: boolean
}

interface Emits {
  'click:finding': [id: string]
}

const { finding, isSelected, isTabStop } = defineProps<Props>()
const emit = defineEmits<Emits>()
</script>

<template>
  <li>
    <button
      type="button"
      class="row"
      data-testid="finding-row"
      :aria-current="isSelected"
      :tabindex="isTabStop ? 0 : -1"
      @click="emit('click:finding', finding.id)"
    >
      <PanelIcon :name="finding.property" />
      <span class="layer">
        <span class="name" dir="auto" :title="finding.layerName">{{ finding.layerName }}</span>
        <span v-if="finding.words === null" class="property">{{ PROPERTY_LABELS[finding.property] }}</span>
        <span v-else class="words" dir="auto" :title="finding.words">{{ quote(finding.words) }}</span>
      </span>
      <ColourSwatch :hex="finding.hex" />
      <TokenName class="token" :name="finding.tokenName ?? finding.hex" />
    </button>
  </li>
</template>

<style scoped>
.row {
  display: grid;
  grid-template-columns: 22px 186px 20px 60px;
  align-items: center;
  width: 100%;
  height: 28px;
  padding-left: var(--space-16);
}

.row:hover {
  background: var(--surface-hover);
}

.row[aria-current='true'] {
  background: var(--surface-selected);
}

.row:focus-visible {
  outline: var(--focus-ring);
  outline-offset: -2px;
}

.layer {
  display: flex;
  gap: var(--space-6);
  padding-right: var(--space-8);
  min-width: 0;
}

.name,
.words {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row[aria-current='true'] .name {
  font-weight: var(--font-weight-semibold);
}

.property,
.words,
.token {
  color: var(--text-muted);
}

.property {
  flex: none;
}
</style>
