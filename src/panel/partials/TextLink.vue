<script setup lang="ts">
import { useTemplateRef } from 'vue'

const button = useTemplateRef<HTMLButtonElement>('button')

defineExpose({
  focus: () => {
    button.value?.focus()
  },
})
</script>

<template>
  <button ref="button" type="button" class="link"><slot /></button>
</template>

<style scoped>
.link {
  height: 24px;
  padding: 0 var(--space-8);
  border-radius: var(--radius-5);
  font-weight: var(--font-weight-medium);
  color: var(--text-accent);
}

.link:hover {
  text-decoration: underline;
}

.link:focus-visible {
  outline: var(--focus-ring);
  outline-offset: -2px;
}
</style>
