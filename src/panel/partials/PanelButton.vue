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
  padding: 0 var(--space-10);
  border-radius: var(--radius-5);
  font-weight: var(--font-weight-medium);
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
  border: var(--border-width-1) solid var(--border-default);
  background: var(--surface-panel);
}
</style>
