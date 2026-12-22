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
  border: 1px solid rgb(128 128 128 / 45%);
  border-radius: 3px;
}
</style>
