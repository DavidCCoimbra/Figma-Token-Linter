<script setup lang="ts">
import { computed } from 'vue'
import { splitTokenName } from '../splitTokenName'

interface Props {
  name: string
}

const { name } = defineProps<Props>()
const parts = computed(() => splitTokenName(name))
const hasLongHead = computed(() => parts.value.head.length > 3)
</script>

<template>
  <span class="token-name" :title="name">
    <span class="full">{{ name }}</span>
    <span class="shown" :class="{ 'long-head': hasLongHead }" aria-hidden="true" :data-head="parts.head" :data-tail="parts.tail" />
  </span>
</template>

<style scoped>
.token-name {
  position: relative;
  display: block;
  min-width: 0;
}

.full {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.shown {
  display: flex;
}

.shown::before,
.shown::after {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: pre;
}

.shown::before {
  flex: 0 9999 auto;
  content: attr(data-head);
}

.long-head::before {
  min-width: 1.2em;
}

.shown::after {
  flex: 0 1 auto;
  content: attr(data-tail);
}
</style>
