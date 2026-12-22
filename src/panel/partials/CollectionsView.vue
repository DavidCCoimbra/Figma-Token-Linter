<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import type { CollectionSummary, UnknownToken } from '../../messages'
import type { CollectionChoice } from '../../rule/types'
import BackBar from './BackBar.vue'
import CollectionRow from './CollectionRow.vue'
import SectionHeading from './SectionHeading.vue'
import UnknownTokenRow from './UnknownTokenRow.vue'

interface Props {
  collections: readonly CollectionSummary[]
  unknownTokens: readonly UnknownToken[]
}

interface Emits {
  'click:back': []
  'click:choice': [collectionKey: string, choice: CollectionChoice]
}

const { collections, unknownTokens } = defineProps<Props>()
const emit = defineEmits<Emits>()

const backBar = useTemplateRef<InstanceType<typeof BackBar>>('back-bar')

onMounted(() => {
  backBar.value?.focus()
})
</script>

<template>
  <BackBar ref="back-bar" title="Token collections" @click:back="emit('click:back')" />
  <div class="content" role="region" aria-label="Token collections" tabindex="0">
    <p class="intro">
      Base tokens name a colour. Role tokens say what it is for. Auto decides token by token; choose Base or Role to decide for a
      whole collection. Findings update straight away.
    </p>
    <SectionHeading title="Collections" :count="collections.length" />
    <ul>
      <CollectionRow
        v-for="collection in collections"
        :key="collection.key"
        :collection="collection"
        @click:choice="(choice) => emit('click:choice', collection.key, choice)"
      />
    </ul>
    <section v-if="unknownTokens.length > 0" class="unknown">
      <SectionHeading title="Not classified" :count="unknownTokens.length" />
      <ul>
        <UnknownTokenRow v-for="token in unknownTokens" :key="token.id" :token="token" />
      </ul>
    </section>
  </div>
</template>

<style scoped>
.content {
  flex: 1;
  min-height: 0;
  overflow: hidden auto;
}

.content:focus-visible {
  outline: var(--focus-ring);
  outline-offset: -2px;
}

.intro {
  padding: var(--space-12) var(--space-16) var(--space-4);
  color: var(--text-muted);
}

.unknown {
  border-top: var(--border-width-1) solid var(--border-default);
}
</style>
