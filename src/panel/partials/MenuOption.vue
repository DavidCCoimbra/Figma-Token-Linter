<script setup lang="ts">
import type { MenuItem } from '../menuItem'
import PanelIcon from './PanelIcon.vue'

interface Props {
  item: MenuItem<string>
  isChecked: boolean
}

interface Emits {
  'click:option': []
}

const { item, isChecked } = defineProps<Props>()
const emit = defineEmits<Emits>()
</script>

<template>
  <button
    type="button"
    class="option"
    role="menuitemradio"
    tabindex="-1"
    :aria-checked="isChecked"
    :aria-disabled="item.isDisabled"
    :data-testid="item.testId"
    @click="emit('click:option')"
  >
    {{ item.label }}
    <PanelIcon v-if="isChecked" name="check" />
  </button>
</template>

<style scoped>
.option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 28px;
  padding: 0 var(--space-8);
  border-radius: var(--radius-5);
}

.option:hover,
.option:focus-visible {
  background: var(--surface-hover);
}

.option:focus-visible {
  outline: var(--focus-ring);
  outline-offset: -2px;
}

.option[aria-checked='true'] {
  font-weight: var(--font-weight-medium);
  background: var(--surface-selected);
}

.option[aria-disabled='true'] {
  color: var(--text-muted);
  background: none;
}
</style>
