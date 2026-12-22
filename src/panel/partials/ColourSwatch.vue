<script setup lang="ts">
interface Props {
  hex: string
}

const { hex } = defineProps<Props>()
</script>

<template>
  <span class="swatch" data-testid="swatch" aria-hidden="true" :style="{ backgroundColor: `#${hex}` }" />
</template>

<style scoped>
.swatch {
  flex: none;
  width: 14px;
  height: 14px;
  border: var(--border-width-1) solid var(--border-swatch);
  border-radius: var(--radius-3);
}
</style>
