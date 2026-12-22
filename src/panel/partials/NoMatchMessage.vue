<script setup lang="ts">
import { computed } from 'vue'
import type { ColourProperty, Gap } from '../../rule/types'
import { FAILED_LIBRARIES_NOTE, NO_MATCH_TITLE } from '../words'
import DetailMessage from './DetailMessage.vue'

interface Props {
  property: ColourProperty
  gap?: Gap | undefined
  hasFailedLibraries?: boolean
}

const { property, gap, hasFailedLibraries = false } = defineProps<Props>()

const owner = computed(() => gap?.owner ?? null)
const closest = computed(() => gap?.closest ?? null)
</script>

<template>
  <DetailMessage :title="NO_MATCH_TITLE">
    <template v-if="owner?.kind === 'unknown'">
      <bdi>{{ owner.name }}</bdi> in <bdi>{{ owner.collectionName }}</bdi> has it, but isn't classified.
    </template>
    <template v-else-if="owner"><bdi>{{ owner.name }}</bdi> has it, but it's a base token.</template>
    {{ ' ' }}
    <template v-if="closest">
      <bdi>{{ closest.name }}</bdi> is very close, but applying it changes the colour. Select it to use it anyway.
    </template>
    <template v-else-if="owner?.kind === 'unknown'">
      If <bdi>{{ owner.collectionName }}</bdi> holds role tokens, set it to Role in Token collections.
    </template>
    <template v-else-if="owner">Add a role token that points to it, then check again.</template>
    <template v-else>
      Choose one yourself in Figma's {{ property === 'stroke' ? 'Stroke' : 'Fill' }} panel, or add a token for it and check again.
    </template>
    <template v-if="hasFailedLibraries">{{ ` ${FAILED_LIBRARIES_NOTE}` }}</template>
  </DetailMessage>
</template>
