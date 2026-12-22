<script setup lang="ts">
import { computed } from 'vue'
import { formatCount } from '../words'
import CentredMessage from './CentredMessage.vue'
import PanelButton from './PanelButton.vue'

interface Props {
  selectedLayers: number
}

interface Emits {
  'click:check': []
}

const { selectedLayers } = defineProps<Props>()
const emit = defineEmits<Emits>()

const scopeText = computed(() => {
  if (selectedLayers === 0) return 'Nothing is selected, so this checks the whole page.'
  if (selectedLayers === 1) return 'Checks the layer you selected and everything inside it.'
  return `Checks the ${formatCount(selectedLayers)} layers you selected and everything inside them.`
})
</script>

<template>
  <CentredMessage title="Check colours for tokens">
    <p>{{ scopeText }} Nothing changes until you apply a fix.</p>
    <PanelButton data-testid="check-button" @click="emit('click:check')">
      {{ selectedLayers === 0 ? 'Check page' : 'Check selection' }}
    </PanelButton>
  </CentredMessage>
</template>
