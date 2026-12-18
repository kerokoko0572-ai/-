<script setup lang="ts">
import { ref, toRef } from 'vue'
import { useMagicParticles } from '../composables/useMagicParticles'

const props = defineProps<{ reducedMotion: boolean }>()
const canvas = ref<HTMLCanvasElement | null>(null)
const { burst, spark } = useMagicParticles(canvas, toRef(props, 'reducedMotion'))
defineExpose({ burst, spark })
</script>

<template>
  <canvas ref="canvas" class="magical-particles" aria-hidden="true"></canvas>
</template>

<style scoped>
.magical-particles{position:fixed;inset:0;width:100%;height:100%;z-index:12;pointer-events:none;contain:strict}
</style>
