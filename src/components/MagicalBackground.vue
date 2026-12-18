<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'

defineProps<{ celebrated?: boolean }>()
const scenery = ref<HTMLElement | null>(null)
let frame = 0
let nextX = 0
let nextY = 0
let canMove = false

function move(event: PointerEvent) {
  if (!canMove || event.pointerType === 'touch') return
  nextX = (event.clientX / window.innerWidth - .5) * -12
  nextY = (event.clientY / window.innerHeight - .5) * -7
  if (frame) return
  frame = requestAnimationFrame(() => {
    scenery.value?.style.setProperty('--scene-x', `${nextX}px`)
    scenery.value?.style.setProperty('--scene-y', `${nextY}px`)
    frame = 0
  })
}
onMounted(() => {
  canMove = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches
  if (canMove) window.addEventListener('pointermove', move, { passive: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', move)
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div ref="scenery" class="magical-background" :class="{ celebrated }" aria-hidden="true">
    <div class="castle-image"></div>
    <div class="moonbeam"></div>
    <div class="candlelight"></div>
    <svg class="distant-owl" viewBox="0 0 100 35"><path d="M50 16Q28-7 0 4Q25 8 35 22L47 24L50 33L53 24L65 22Q75 8 100 4Q72-7 50 16Z" /></svg>
    <div class="scene-vignette"></div>
  </div>
</template>

<style scoped>
.magical-background{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:0;background:#080e1c;--scene-x:0px;--scene-y:0px}
.castle-image{position:absolute;inset:-12px;background-image:url('/art/moonlit-hall.jpg');background-size:cover;background-position:center bottom;transform:translate3d(var(--scene-x),var(--scene-y),0) scale(1.025);transition:transform 1.2s ease-out;filter:brightness(.89)}
.scene-vignette{position:absolute;inset:0;box-shadow:inset 0 0 160px 35px #02050aa8;background:linear-gradient(180deg,#02050a18 0%,transparent 55%,#02050a38 100%)}
.moonbeam{position:absolute;left:34%;top:9%;width:36%;height:69%;background:linear-gradient(155deg,#aec6df05,transparent 75%);clip-path:polygon(42% 0,50% 0,100% 100%,0 100%);mix-blend-mode:screen;animation:moon-breath 12s ease-in-out infinite alternate}
.candlelight{position:absolute;inset:0;background:radial-gradient(ellipse at 14% 88%,#e99b2220,transparent 34%),radial-gradient(ellipse at 85% 87%,#dba35414,transparent 30%);opacity:.65;transition:opacity 2s}
.celebrated .candlelight{opacity:1.5}
.distant-owl{position:absolute;left:48%;top:22%;width:25px;fill:#02060bcc;opacity:0;animation:owl-pass 47s 12s infinite;transform-origin:center}
@keyframes moon-breath{to{opacity:.35;transform:translateX(15px)}}
@keyframes owl-pass{0%,88%,100%{opacity:0;transform:translate(-100px,5px) scale(.4)}90%{opacity:.75}94%{opacity:.75;transform:translate(95px,-15px) scale(.55)}96%{opacity:0;transform:translate(130px,-22px) scale(.3)}}
@media(max-width:600px){.castle-image{background-position:50% bottom;filter:brightness(.77)}.scene-vignette{box-shadow:inset 0 0 80px 10px #02050a80}.moonbeam{left:12%;width:80%}}
@media(prefers-reduced-motion:reduce){.castle-image{transform:none;transition:none}.moonbeam,.distant-owl{animation:none}.distant-owl{display:none}}
</style>
