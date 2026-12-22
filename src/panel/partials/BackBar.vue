<script setup lang="ts">
import { useTemplateRef } from 'vue'
import IconButton from './IconButton.vue'

interface Props {
  title: string
}

interface Emits {
  'click:back': []
}

const { title } = defineProps<Props>()
const emit = defineEmits<Emits>()

const backButton = useTemplateRef<InstanceType<typeof IconButton>>('back')

defineExpose({
  focus: () => {
    backButton.value?.focus()
  },
})
</script>

<template>
  <header class="back-bar">
    <IconButton ref="back" icon="arrow" label="Back to findings" data-testid="collections-back-button" @click="emit('click:back')" />
    <h1 class="title">{{ title }}</h1>
  </header>
</template>

<style scoped>
.back-bar {
  display: flex;
  flex: none;
  gap: var(--space-4);
  align-items: center;
  height: 41px;
  padding: 0 var(--space-8);
  border-bottom: var(--border-width-1) solid var(--border-default);
}

.title {
  font-weight: var(--font-weight-semibold);
}
</style>
