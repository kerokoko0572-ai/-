<script setup lang="ts">
import { ref, watch, useId } from 'vue'
import MagicalWand from './MagicalWand.vue'
import { useWritingAnimation, type InkLine } from '../composables/useWritingAnimation'

const props = defineProps<{ reducedMotion?: boolean; skipRequested?: boolean }>()
const emit = defineEmits<{
  complete: []
  writing: [point: { x: number; y: number; personal: boolean }]
}>()
const content = ref<HTMLElement | null>(null)
const maskId = `ink-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`
const { lines, wand, underline, completed, skip } = useWritingAnimation({
  content,
  reducedMotion: () => !!props.reducedMotion,
  onComplete: () => emit('complete'),
  onWriting: (point) => emit('writing', point),
})

function darkRect(line: InkLine) {
  const width = line.progress >= 1 ? line.width + 2 : Math.max(0, line.width * line.progress - 17)
  return { x: line.direction === 'rtl' ? line.x + line.width - width : line.x - 1, width }
}
function goldRect(line: InkLine) {
  const revealed = line.width * line.progress
  const width = Math.min(30, revealed) * line.glow
  return { x: line.direction === 'rtl' ? line.x + line.width - revealed : line.x + revealed - width, width }
}

watch(() => props.skipRequested, (value) => { if (value) skip() }, { immediate: true })
watch(() => props.reducedMotion, (value) => { if (value) skip() })
defineExpose({ skip })
</script>

<template>
  <div class="ink-writing" :class="{ 'is-complete': completed }" :style="{ '--name-underline': underline }">
    <svg class="ink-mask-defs" width="0" height="0" aria-hidden="true">
      <defs>
        <clipPath :id="`${maskId}-dark`" clipPathUnits="userSpaceOnUse">
          <rect v-for="(line, index) in lines" :key="index" :x="darkRect(line).x" :y="line.y" :width="darkRect(line).width" :height="line.height" />
        </clipPath>
        <clipPath :id="`${maskId}-gold`" clipPathUnits="userSpaceOnUse">
          <rect v-for="(line, index) in lines" :key="index" :x="goldRect(line).x" :y="line.y" :width="goldRect(line).width" :height="line.height" :opacity="line.glow" />
        </clipPath>
      </defs>
    </svg>
    <div ref="content" class="ink-content ink-permanent" :style="{ clipPath: completed ? 'none' : `url(#${maskId}-dark)` }">
      <slot />
    </div>
    <div v-if="!completed" class="ink-content ink-golden" aria-hidden="true" :style="{ clipPath: `url(#${maskId}-gold)` }">
      <slot />
    </div>
    <MagicalWand v-if="!completed" v-bind="wand" />
  </div>
</template>

<style scoped>
.ink-writing{position:relative;isolation:isolate}
.ink-mask-defs{position:absolute;overflow:hidden;pointer-events:none}
.ink-content{display:flow-root;position:relative;color:#302015}
.ink-golden{position:absolute;inset:0;color:#c49937!important;pointer-events:none;filter:drop-shadow(0 0 3px #e9bb58);text-shadow:0 0 5px #f3c97f}
.ink-golden :deep(*){color:inherit!important;border-color:transparent!important}
.ink-permanent :deep([data-visitor-name]){position:relative;text-decoration:none;background-image:linear-gradient(90deg,#a07628,#d7af55,#a07628);background-repeat:no-repeat;background-position:right 96%;background-size:calc(var(--name-underline,0) * 100%) 1px}
</style>
