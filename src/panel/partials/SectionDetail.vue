<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
import type { Finding, FindingDetail } from '../../messages'
import { FAILURE_REASONS, PROPERTY_LABELS } from '../words'
import DetailMessage from './DetailMessage.vue'
import NoMatchMessage from './NoMatchMessage.vue'
import SuggestionList from './SuggestionList.vue'
import TokenName from './TokenName.vue'

interface Props {
  finding: Finding
  detail: FindingDetail | null
  chosenTokenId: string | null
  hasColourTokens: boolean
}

interface Emits {
  'click:suggestion': [tokenId: string]
}

const { finding, detail, chosenTokenId, hasColourTokens } = defineProps<Props>()
const emit = defineEmits<Emits>()

const failureMessage = useTemplateRef<InstanceType<typeof DetailMessage>>('failure')

const failure = computed(() => {
  const problem = detail?.problem
  return problem && problem !== 'deleted' ? FAILURE_REASONS[problem] : null
})

const shownSuggestions = computed(() => {
  if (!detail || detail.suggestions.length > 0) return detail?.suggestions ?? []
  return detail.gap?.closest ? [detail.gap.closest] : []
})

const applyNote = computed(() => {
  if (shownSuggestions.value.length === 0) return ''
  return `Apply replaces it ${finding.words ? 'for these words' : 'on this layer'}.`
})

watch(
  [() => detail, failureMessage],
  () => {
    failureMessage.value?.$el.scrollIntoView({ block: 'nearest' })
  },
  { flush: 'post' },
)
</script>

<template>
  <section class="detail" aria-label="Selected finding">
    <header class="head">
      <h2 class="name" dir="auto" :title="finding.layerName">{{ finding.layerName }}</h2>
      <p class="state">
        <span class="property">
          {{ PROPERTY_LABELS[finding.property] }}, {{ detail?.problem === 'deleted' ? 'was' : 'now' }}
        </span>
        <TokenName :name="finding.tokenName ?? finding.hex" />
      </p>
    </header>
    <div class="body" data-testid="suggestions">
      <p v-if="detail?.style" class="style-note" data-testid="style-note">
        <template v-if="detail.style.name">Uses the style <bdi>{{ detail.style.name }}</bdi>.</template>
        <template v-else>Uses a colour style.</template>
        {{ applyNote }}
      </p>
      <DetailMessage v-if="detail?.problem === 'deleted'" title="This layer was deleted">
        It was removed after the check, so there is nothing to fix.
      </DetailMessage>
      <template v-else-if="detail?.suggestions.length === 0">
        <NoMatchMessage v-if="hasColourTokens" :property="finding.property" :gap="detail.gap" />
        <DetailMessage v-else title="No colour tokens to suggest">
          The plugin can't find any colour variables in this file. Add some to this file, then check again.
        </DetailMessage>
      </template>
      <SuggestionList
        v-if="shownSuggestions.length > 0"
        :key="finding.id"
        :suggestions="shownSuggestions"
        :chosen-token-id="chosenTokenId"
        @click:suggestion="(tokenId) => emit('click:suggestion', tokenId)"
      />
      <DetailMessage v-if="failure" ref="failure" variant="error" title="Nothing was changed">{{ failure }}</DetailMessage>
    </div>
  </section>
</template>

<style scoped>
.detail {
  display: flex;
  flex: none;
  flex-direction: column;
  height: 173px;
  border-top: var(--border-width-1) solid var(--border-default);
}

.head {
  display: flex;
  flex: none;
  gap: var(--space-6);
  align-items: center;
  height: 32px;
  padding: 0 var(--space-16);
}

.name {
  overflow: hidden;
  font-weight: var(--font-weight-semibold);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.state {
  display: flex;
  flex: 0 1 auto;
  gap: 3px;
  min-width: 96px;
  color: var(--text-muted);
}

.property {
  flex: none;
}

.style-note {
  padding: 0 var(--space-16) var(--space-8);
  overflow-wrap: anywhere;
}

.body {
  flex: 1;
  min-height: 0;
  overflow: hidden auto;
}
</style>
