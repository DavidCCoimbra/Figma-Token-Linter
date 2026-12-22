<script setup lang="ts">
import { computed } from 'vue'
import { ICONS, type IconName } from '../icons'

interface Props {
  name: IconName
}

const { name } = defineProps<Props>()
const icon = computed(() => ICONS[name])
</script>

<template>
  <svg
    class="icon"
    :data-icon="name"
    :width="icon.size"
    :height="icon.size"
    :viewBox="icon.viewBox"
    :stroke-width="icon.strokeWidth"
    aria-hidden="true"
  >
    <path :d="icon.path" />
  </svg>
</template>

<style scoped>
.icon {
  display: block;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
