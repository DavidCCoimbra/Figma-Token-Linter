<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from 'vue'

interface Emits {
  resize: [height: number]
}

interface Drag {
  startY: number
  startHeight: number
}

const MIN_HEIGHT = 360
const KEY_STEP = 20

const emit = defineEmits<Emits>()

const height = shallowRef(window.innerHeight)
const maxHeight = window.screen.availHeight
let drag: Drag | null = null

function resizeTo(wanted: number) {
  const next = Math.round(Math.min(Math.max(wanted, MIN_HEIGHT), Math.max(maxHeight, MIN_HEIGHT)))
  if (next !== height.value) emit('resize', next)
  height.value = next
}

function startDrag(event: PointerEvent) {
  if (event.currentTarget instanceof HTMLElement) event.currentTarget.setPointerCapture(event.pointerId)
  drag = { startY: event.clientY, startHeight: window.innerHeight }
}

function moveDrag({ clientY }: PointerEvent) {
  if (drag) resizeTo(drag.startHeight + clientY - drag.startY)
}

function endDrag() {
  drag = null
}

function handleKeydown(event: KeyboardEvent) {
  const step = { ArrowDown: KEY_STEP, ArrowUp: -KEY_STEP }[event.key]
  if (step === undefined) return
  event.preventDefault()
  resizeTo(height.value + step)
}

function followWindow() {
  height.value = window.innerHeight
}

onMounted(() => {
  window.addEventListener('resize', followWindow)
})
onUnmounted(() => {
  window.removeEventListener('resize', followWindow)
})
</script>

<template>
  <div
    class="handle"
    role="separator"
    tabindex="0"
    aria-orientation="horizontal"
    aria-label="Panel height"
    :aria-valuenow="height"
    :aria-valuemin="MIN_HEIGHT"
    :aria-valuemax="maxHeight"
    data-testid="resize-handle"
    @pointerdown="startDrag"
    @pointermove="moveDrag"
    @lostpointercapture="endDrag"
    @keydown="handleKeydown"
  />
</template>

<style scoped>
.handle {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 6px;
  cursor: ns-resize;
  touch-action: none;
}

.handle:focus-visible {
  outline: var(--focus-ring);
  outline-offset: -2px;
}
</style>
