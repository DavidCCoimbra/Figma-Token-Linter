<script setup lang="ts">
import type { UnknownToken } from '../../messages'
import ColourSwatch from './ColourSwatch.vue'
import TokenName from './TokenName.vue'

interface Props {
  token: UnknownToken
}

const { token } = defineProps<Props>()
</script>

<template>
  <li class="token" data-testid="unknown-token">
    <ColourSwatch v-if="token.hex" :hex="token.hex" />
    <TokenName class="name" :name="token.name" />
    <span class="collection" :title="token.collectionName">{{ token.collectionName }}</span>
  </li>
</template>

<style scoped>
.token {
  display: grid;
  grid-template-columns: 14px minmax(0, 1fr) fit-content(40%);
  gap: var(--space-8);
  align-items: center;
  height: 28px;
  padding: 0 var(--space-16);
  content-visibility: auto;
}

.name {
  grid-column: 2;
}

.collection {
  overflow: hidden;
  color: var(--text-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
