<script setup lang="ts">
import { defaultRangeExtractor, useVirtualizer, type Range } from '@tanstack/vue-virtual'
import { computed, nextTick, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import type { Finding } from '../../messages'
import { listItems, type FindingItem, type HeadingItem } from '../listItems'
import { nextIndex } from '../nextIndex'
import { KIND_LABELS } from '../words'
import FindingRow from './FindingRow.vue'
import SectionHeading from './SectionHeading.vue'

interface Props {
  findings: readonly Finding[]
  selectedId: string | null
}

interface Emits {
  'click:finding': [id: string]
}

interface Placed<Item> {
  item: Item
  top: string
}

interface VisibleSection {
  heading: Placed<HeadingItem> | null
  rows: Placed<FindingItem>[]
}

const ROW_HEIGHT = 28
const HEADING_HEIGHT = 32

const { findings, selectedId } = defineProps<Props>()
const emit = defineEmits<Emits>()

const scroller = useTemplateRef<HTMLDivElement>('scroller')
const focusedId = shallowRef<string | null>(null)

const items = computed(() => listItems(findings))
const indexById = computed(() => new Map(items.value.map(({ key }, index) => [key, index])))
const orderedIds = computed(() => items.value.filter(({ type }) => type === 'finding').map(({ key }) => key))
const tabStopId = computed(
  () => [focusedId.value, selectedId].find((id) => id !== null && indexById.value.has(id)) ?? orderedIds.value[0] ?? null,
)
const tabStopIndex = computed(() => (tabStopId.value === null ? -1 : (indexById.value.get(tabStopId.value) ?? -1)))
const itemKey = computed(() => {
  const listed = items.value
  return (index: number) => listed[index]?.key ?? index
})

const virtualizer = useVirtualizer(
  computed(() => {
    const pinned = tabStopIndex.value
    return {
      count: items.value.length,
      getScrollElement: () => scroller.value,
      estimateSize: (index: number) => (items.value[index]?.type === 'heading' ? HEADING_HEIGHT : ROW_HEIGHT),
      getItemKey: itemKey.value,
      overscan: 5,
      scrollPaddingStart: HEADING_HEIGHT,
      rangeExtractor: (range: Range) =>
        [...new Set([...defaultRangeExtractor(range), ...(pinned === -1 ? [] : [pinned])])].sort((a, b) => a - b),
    }
  }),
)

const visibleSections = computed(() => {
  const sections = new Map<Finding['kind'], VisibleSection>()
  for (const { index, start } of virtualizer.value.getVirtualItems()) {
    const item = items.value[index]
    if (!item) continue
    const section = sections.get(item.kind) ?? { heading: null, rows: [] }
    const top = `${String(start)}px`
    if (item.type === 'heading') section.heading = { item, top }
    else section.rows.push({ item, top })
    sections.set(item.kind, section)
  }
  return [...sections].map(([kind, section]) => ({ kind, ...section }))
})

function hasFocus() {
  return scroller.value?.contains(document.activeElement) ?? false
}

function showTabStop() {
  if (tabStopIndex.value !== -1) virtualizer.value.scrollToIndex(tabStopIndex.value, { align: 'auto' })
}

async function focusTabStop() {
  await nextTick()
  scroller.value?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus({ preventScroll: true })
  showTabStop()
}

async function focusSelected() {
  focusedId.value = selectedId
  await focusTabStop()
}

function handleKeydown(event: KeyboardEvent) {
  if (event.metaKey || event.ctrlKey || event.altKey) return
  const next = nextIndex(event.key, orderedIds.value.indexOf(tabStopId.value ?? ''), orderedIds.value.length)
  if (next === null) return
  event.preventDefault()
  focusedId.value = orderedIds.value[next] ?? null
  void focusTabStop()
}

watch(
  () => findings,
  async () => {
    if (!hasFocus()) return
    await nextTick()
    if (!hasFocus()) await focusTabStop()
  },
)

watch(
  () => selectedId,
  () => {
    if (hasFocus()) return
    focusedId.value = null
    showTabStop()
  },
  { flush: 'post' },
)

onMounted(async () => {
  await nextTick()
  showTabStop()
})

defineExpose({ focusSelected })
</script>

<template>
  <div ref="scroller" class="findings" data-testid="findings-list" @keydown="handleKeydown">
    <div class="canvas" :style="{ height: `${String(virtualizer.getTotalSize())}px` }">
      <section v-for="{ kind, heading, rows } in visibleSections" :key="kind" :aria-label="KIND_LABELS[kind]">
        <SectionHeading
          v-if="heading"
          class="placed"
          :style="{ top: heading.top }"
          :title="KIND_LABELS[kind]"
          :count="heading.item.count"
        />
        <ul>
          <FindingRow
            v-for="{ item, top } in rows"
            :key="item.key"
            class="placed"
            :style="{ top }"
            :finding="item.finding"
            :is-selected="item.key === selectedId"
            :is-tab-stop="item.key === tabStopId"
            :aria-posinset="item.position"
            :aria-setsize="item.count"
            @focusin="focusedId = item.key"
            @click:finding="(id) => emit('click:finding', id)"
          />
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.findings {
  flex: 1;
  min-height: 0;
  overflow: hidden auto;
}

.canvas {
  position: relative;
}

.placed {
  position: absolute;
  left: 0;
  width: 100%;
}
</style>
