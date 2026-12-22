<script setup lang="ts">
import { computed } from 'vue'
import type { Scope } from '../../messages'
import { countOf } from '../words'
import CentredMessage from './CentredMessage.vue'

interface Props {
  scope: Scope
  checkedLayers: number
}

const { scope, checkedLayers } = defineProps<Props>()
const isSelectionGone = computed(() => scope.kind === 'selection' && scope.layers === 0)
</script>

<template>
  <CentredMessage v-if="isSelectionGone" title="The checked layers are gone">
    <p>They were deleted after the last check. Choose what to check from the menu at the top.</p>
  </CentredMessage>
  <CentredMessage v-else title="No colours to fix">
    <p>Checked {{ countOf(checkedLayers, 'layer') }}.</p>
  </CentredMessage>
</template>
