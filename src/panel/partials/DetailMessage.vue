<script setup lang="ts">
import type { MessageVariant } from '../messageVariant'

interface Props {
  title: string
  variant?: MessageVariant
}

const { title, variant = 'notice' } = defineProps<Props>()
</script>

<template>
  <div class="message" :class="variant" :role="variant === 'error' ? 'alert' : undefined">
    <p class="title">{{ title }}</p>
    <p class="text"><slot /></p>
  </div>
</template>

<style scoped>
.message {
  display: grid;
  gap: var(--space-6);
  padding: 0 var(--space-16) var(--space-8);
}

.title {
  font-weight: var(--font-weight-medium);
}

.text {
  overflow-wrap: anywhere;
  color: var(--text-muted);
}

.error {
  gap: var(--space-2);
  padding-top: var(--space-10);
}

.error .title {
  color: var(--text-danger);
}
</style>
