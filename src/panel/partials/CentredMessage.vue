<script setup lang="ts">
interface Props {
  title: string
}

const { title } = defineProps<Props>()
</script>

<template>
  <section class="centred">
    <h1 class="title" :title="title">{{ title }}</h1>
    <slot />
  </section>
</template>

<style scoped>
.centred {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-8);
  align-items: center;
  justify-content: center;
  min-height: 0;
  text-align: center;
}

.title {
  max-width: 288px;
  overflow: hidden;
  font-weight: var(--font-weight-semibold);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.centred :slotted(p) {
  width: 220px;
  color: var(--text-muted);
}
</style>
