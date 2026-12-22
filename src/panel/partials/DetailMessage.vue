<script setup lang="ts">
import type { MessageVariant } from '../messageVariant'

interface Props {
  title: string
  text: string
  variant?: MessageVariant
}

const { title, text, variant = 'notice' } = defineProps<Props>()
</script>

<template>
  <div class="message" :class="variant" :role="variant === 'error' ? 'alert' : undefined">
    <p class="title">{{ title }}</p>
    <p class="text">{{ text }}</p>
  </div>
</template>

<style scoped>
.message {
  display: grid;
  gap: 6px;
  padding: 0 16px 8px;
}

.title {
  font-weight: 500;
}

.text {
  color: var(--text-muted);
}

.error {
  gap: 2px;
  padding-top: 10px;
}

.error .title {
  color: var(--text-danger);
}
</style>
