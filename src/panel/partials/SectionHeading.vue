<script setup lang="ts">
import { formatCount } from '../words'

interface Props {
  title: string
  count: number
}

const { title, count } = defineProps<Props>()
</script>

<template>
  <div class="heading">
    <h2 class="title">{{ title }}</h2>
    <span class="count">{{ formatCount(count) }}</span>
  </div>
</template>

<style scoped>
.heading {
  display: flex;
  gap: var(--space-6);
  align-items: center;
  height: 32px;
  padding: 0 var(--space-16);
}

.title {
  font-weight: var(--font-weight-semibold);
}

.count {
  color: var(--text-muted);
}
</style>
