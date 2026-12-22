<script setup lang="ts" generic="Value extends string">
import { nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import type { MenuItem, MenuVariant } from '../menuItem'
import { nextIndex } from '../nextIndex'
import PanelIcon from './PanelIcon.vue'

interface Props {
  label: string
  hint: string
  items: readonly MenuItem<Value>[]
  value: Value
  variant: MenuVariant
  testId: string
}

interface Emits {
  'click:item': [value: Value]
}

const MENU_GAP = 27

const { label, hint, items, value, variant, testId } = defineProps<Props>()
const emit = defineEmits<Emits>()

const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const menu = useTemplateRef<HTMLDivElement>('menu')
const isOpen = shallowRef(false)
const opensUpwards = shallowRef(false)

function choosableItems() {
  return [...(menu.value?.querySelectorAll<HTMLButtonElement>('button:not([aria-disabled="true"])') ?? [])]
}

async function open() {
  opensUpwards.value = false
  isOpen.value = true
  await nextTick()
  if (!menu.value || !trigger.value) return
  const bottom = trigger.value.getBoundingClientRect().top + MENU_GAP + menu.value.offsetHeight
  opensUpwards.value = bottom > window.innerHeight
  const choosable = choosableItems()
  const checked = choosable.find((item) => item.getAttribute('aria-checked') === 'true')
  ;(checked ?? choosable[0])?.focus()
}

function close() {
  isOpen.value = false
  trigger.value?.focus()
}

function toggle() {
  if (isOpen.value) close()
  else void open()
}

function choose(item: MenuItem<Value>) {
  if (item.isDisabled) return
  close()
  emit('click:item', item.value)
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Tab') {
    close()
    return
  }
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  const choosable = choosableItems()
  const index = choosable.findIndex((item) => item === document.activeElement)
  const next = nextIndex(event.key, index, choosable.length)
  if (next === null) return
  event.preventDefault()
  choosable[next]?.focus()
}

watch(isOpen, (isNowOpen, _wasOpen, onCleanup) => {
  if (!isNowOpen) return
  const closeOutside = ({ target }: PointerEvent) => {
    const isInside = target instanceof Node && (menu.value?.contains(target) || trigger.value?.contains(target))
    if (!isInside) isOpen.value = false
  }
  document.addEventListener('pointerdown', closeOutside)
  onCleanup(() => {
    document.removeEventListener('pointerdown', closeOutside)
  })
})
</script>

<template>
  <div class="menu-button" :class="variant">
    <button
      ref="trigger"
      type="button"
      class="trigger"
      :data-testid="testId"
      :title="hint"
      :aria-label="`${label}, ${hint}`"
      aria-haspopup="menu"
      :aria-expanded="isOpen"
      @click="toggle"
    >
      <span class="label" dir="auto" :title="label">{{ label }}</span>
      <PanelIcon name="chevron" />
    </button>
    <div
      v-if="isOpen"
      ref="menu"
      class="menu"
      :class="{ upwards: opensUpwards }"
      role="menu"
      :aria-label="hint"
      data-testid="menu"
      @keydown="handleKeydown"
    >
      <button
        v-for="item in items"
        :key="item.value"
        type="button"
        class="item"
        role="menuitemradio"
        tabindex="-1"
        :aria-checked="item.value === value"
        :aria-disabled="item.isDisabled"
        :data-testid="item.testId"
        @click="choose(item)"
      >
        {{ item.label }}
        <PanelIcon v-if="item.value === value" name="check" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.menu-button {
  position: relative;
  min-width: 0;
}

.trigger {
  display: flex;
  gap: var(--space-4);
  align-items: center;
  max-width: 100%;
  height: 24px;
  padding: 0 var(--space-6) 0 var(--space-8);
  border-radius: var(--radius-5);
}

.trigger:focus-visible {
  outline: var(--focus-ring);
  outline-offset: -2px;
}

.label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.scope-picker .trigger {
  font-weight: var(--font-weight-semibold);
}

.scope-picker .trigger:hover {
  background: var(--surface-hover);
}

.dropdown .trigger {
  justify-content: space-between;
  width: 88px;
  background: var(--surface-subtle);
}

.menu {
  position: absolute;
  z-index: 1;
  padding: 3px;
  border: var(--border-width-1) solid var(--border-default);
  border-radius: var(--radius-8);
  background: var(--surface-panel);
  box-shadow: var(--shadow-menu);
}

.scope-picker .menu {
  top: 27px;
  left: 0;
  width: 176px;
}

.dropdown .menu {
  top: 23px;
  left: 0;
  width: 96px;
}

.dropdown .upwards {
  top: auto;
  bottom: 23px;
}

.item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 28px;
  padding: 0 var(--space-8);
  border-radius: var(--radius-5);
}

.item:hover,
.item:focus-visible {
  background: var(--surface-hover);
}

.item:focus-visible {
  outline: var(--focus-ring);
  outline-offset: -2px;
}

.item[aria-checked='true'] {
  font-weight: var(--font-weight-medium);
  background: var(--surface-selected);
}

.item[aria-disabled='true'] {
  color: var(--text-muted);
  background: none;
}
</style>
