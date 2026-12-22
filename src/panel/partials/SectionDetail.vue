<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
import type { Finding, FindingDetail } from '../../messages'
import { FAILURE_REASONS, PROPERTY_LABELS } from '../words'
import DetailMessage from './DetailMessage.vue'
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

const notice = computed(() => {
  if (!detail) return null
  if (detail.problem === 'deleted') {
    return { title: 'This layer was deleted', text: 'It was removed after the check, so there is nothing to fix.' }
  }
  if (detail.suggestions.length > 0) return null
  if (!hasColourTokens) {
    return {
      title: 'No colour tokens to suggest',
      text: "The plugin can't find any colour variables in this file. Add some to this file, then check again.",
    }
  }
  const panel = finding.property === 'stroke' ? 'Stroke' : 'Fill'
  return {
    title: 'No role token has this colour',
    text: `Choose one yourself in Figma's ${panel} panel, or add a token for it and check again.`,
  }
})

const applyNote = computed(() => {
  if (!detail || detail.suggestions.length === 0) return ''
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
      <DetailMessage v-if="notice" :title="notice.title" :text="notice.text" />
      <SuggestionList
        v-if="detail && detail.suggestions.length > 0"
        :key="finding.id"
        :suggestions="detail.suggestions"
        :chosen-token-id="chosenTokenId"
        @click:suggestion="(tokenId) => emit('click:suggestion', tokenId)"
      />
      <DetailMessage v-if="failure" ref="failure" variant="error" title="Nothing was changed" :text="failure" />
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
