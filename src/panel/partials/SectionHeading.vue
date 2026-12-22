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
  gap: 7px;
  align-items: center;
  height: 32px;
  padding: 0 16px;
}

.title {
  font-weight: 600;
}

.count {
  color: var(--text-muted);
}
</style>
