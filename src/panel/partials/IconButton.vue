<script setup lang="ts">
import { useTemplateRef } from 'vue'
import type { IconName } from '../icons'
import PanelIcon from './PanelIcon.vue'

interface Props {
  icon: IconName
  label: string
}

const { icon, label } = defineProps<Props>()
const button = useTemplateRef<HTMLButtonElement>('button')

defineExpose({
  focus: () => {
    button.value?.focus()
  },
})
</script>

<template>
  <button ref="button" type="button" class="icon-button" :aria-label="label" :title="label">
    <PanelIcon :name="icon" />
  </button>
</template>

<style scoped>
.icon-button {
  display: grid;
  flex: none;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-5);
}

.icon-button:hover {
  background: var(--surface-hover);
}

.icon-button:focus-visible {
  outline: var(--focus-ring);
  outline-offset: -2px;
}
</style>
