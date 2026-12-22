<script setup lang="ts">
import { countOf } from '../words'
import CentredMessage from './CentredMessage.vue'

interface Props {
  checkedLayers: number
}

const { checkedLayers } = defineProps<Props>()
</script>

<template>
  <CentredMessage title="No colours to fix">
    <p>Checked {{ countOf(checkedLayers, 'layer') }}.</p>
  </CentredMessage>
</template>
