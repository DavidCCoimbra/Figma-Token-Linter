<script setup lang="ts">
import type { ButtonVariant } from '../buttonVariant'

interface Props {
  variant?: ButtonVariant
}

const { variant = 'primary' } = defineProps<Props>()
</script>

<template>
  <button type="button" class="button" :class="variant"><slot /></button>
</template>

<style scoped>
.button {
  flex: none;
  height: 24px;
  padding: 0 10px;
  border-radius: 5px;
  font-weight: 500;
}

.button:focus-visible {
  outline: var(--focus-ring);
  outline-offset: 2px;
}

.primary {
  color: var(--text-on-accent);
  background: var(--action-primary);
}

.secondary {
  border: 1px solid var(--border-default);
  background: var(--surface-panel);
}
</style>
