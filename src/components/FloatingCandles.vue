<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'

defineProps<{ celebrated?: boolean }>()
const candlesRoot = ref<HTMLElement | null>(null)
const uid = useId().replace(/:/g, '')
const candles = [
  { x:7, y:28, size:32, delay:-2, duration:8.3, depth:1 },
  { x:17, y:11, size:22, delay:-5, duration:9.7, depth:.65 },
  { x:24, y:46, size:25, delay:-1, duration:10.1, depth:.7 },
  { x:11, y:66, size:38, delay:-7, duration:8.8, depth:.92 },
  { x:32, y:19, size:16, delay:-4, duration:11.3, depth:.5 },
  { x:93, y:31, size:35, delay:-3, duration:9.2, depth:.95 },
  { x:83, y:14, size:25, delay:-6, duration:10.8, depth:.7 },
  { x:77, y:53, size:23, delay:-4, duration:8.8, depth:.7 },
  { x:90, y:69, size:36, delay:-8, duration:9.8, depth:.95 },
  { x:68, y:24, size:15, delay:-2, duration:12, depth:.45 },
]
let frame = 0
let canMove = false
function react(event: PointerEvent) {
  if (!canMove || event.pointerType === 'touch' || frame) return
  const tilt = (event.clientX / window.innerWidth - .5) * 7
  frame = requestAnimationFrame(() => {
    candlesRoot.value?.style.setProperty('--flame-tilt', `${tilt}deg`)
    frame = 0
  })
}
onMounted(() => {
  canMove = !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (canMove) window.addEventListener('pointermove', react, { passive: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', react)
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div ref="candlesRoot" class="floating-candles" :class="{ celebrated }" aria-hidden="true">
    <div v-for="(candle, i) in candles" :key="i" class="floating-candle" :class="{ distant:candle.depth < .6 }" :style="{left:`${candle.x}%`,top:`${candle.y}%`,width:`${candle.size}px`,opacity:candle.depth,animationDelay:`${candle.delay}s`,animationDuration:`${candle.duration}s`}">
      <svg viewBox="0 0 48 150" overflow="visible">
        <defs>
          <linearGradient :id="`${uid}-wax-${i}`"><stop stop-color="#7e6847"/><stop offset=".21" stop-color="#dfd0a6"/><stop offset=".48" stop-color="#fff1c9"/><stop offset=".74" stop-color="#d5bf8f"/><stop offset="1" stop-color="#89744e"/></linearGradient>
          <linearGradient :id="`${uid}-flame-${i}`" x1="0" y1="1" x2=".2" y2="0"><stop stop-color="#e88526"/><stop offset=".4" stop-color="#ffc56d"/><stop offset=".8" stop-color="#fff4ca"/><stop offset="1" stop-color="#fffdf1"/></linearGradient>
          <radialGradient :id="`${uid}-glow-${i}`"><stop stop-color="#ffd88a" stop-opacity=".35"/><stop offset=".3" stop-color="#ffbf62" stop-opacity=".13"/><stop offset="1" stop-color="#ffbd53" stop-opacity="0"/></radialGradient>
        </defs>
        <ellipse class="candle-glow" cx="24" cy="25" rx="71" ry="74" :fill="`url(#${uid}-glow-${i})`"/>
        <path d="M15 54Q22 51 33 54L32 132Q24 138 16 132Z" :fill="`url(#${uid}-wax-${i})`"/>
        <path d="M16 54Q19 57 19 68Q20 76 22 70L23 58Q27 54 28 61L29 79Q31 84 32 77L33 54Z" fill="#efe0b5" opacity=".75"/>
        <ellipse cx="24" cy="54" rx="9" ry="3.5" fill="#e4d4ab"/>
        <ellipse cx="24" cy="54" rx="5" ry="1.7" fill="#ad8c56"/>
        <path d="M24 53Q22 47 24 43" stroke="#34251b" stroke-width="1.6" fill="none"/>
        <g class="candle-flame" :style="{animationDelay:`${candle.delay}s`}">
          <path d="M24 14C27 25 33 31 31 38C30 48 17 48 17 39C16 32 23 25 24 14Z" :fill="`url(#${uid}-flame-${i})`"/>
          <path d="M24 30C29 38 28 44 24 45C19 43 21 37 24 30Z" fill="#fff8e2"/>
        </g>
        <path d="M16 131Q24 135 32 131" fill="none" stroke="#73603f" opacity=".6"/>
      </svg>
    </div>
  </div>
</template>

<style scoped>
.floating-candles{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:1;--flame-tilt:0deg;transition:filter 2s}
.floating-candle{position:absolute;transform:translateX(-50%);animation:candle-float 9s ease-in-out infinite;filter:drop-shadow(2px 10px 7px #0008)}
.floating-candle svg{display:block;width:100%;height:auto}
.distant{filter:blur(.3px)}
.candle-flame{transform-origin:24px 45px;animation:flame-flicker 1.2s ease-in-out infinite alternate;transform:rotate(var(--flame-tilt));transition:transform 1s}
.candle-glow{animation:glow-flicker 3.1s ease-in-out infinite alternate}
.celebrated{filter:brightness(1.4)}
@keyframes candle-float{0%,100%{transform:translate(-50%,0) rotate(-1deg)}50%{transform:translate(-50%,-18px) rotate(1.2deg)}}
@keyframes flame-flicker{0%,100%{transform:rotate(calc(var(--flame-tilt) - 3deg)) scaleX(.92)}40%{transform:rotate(calc(var(--flame-tilt) + 2deg)) scaleY(1.08)}70%{transform:rotate(var(--flame-tilt)) scaleX(1.04)}}
@keyframes glow-flicker{0%{opacity:.72}45%{opacity:.9}65%{opacity:.75}100%{opacity:1}}
@media(max-width:700px){.floating-candle:nth-child(3),.floating-candle:nth-child(5),.floating-candle:nth-child(8),.floating-candle:nth-child(10){display:none}.floating-candle:nth-child(1){left:4%!important}.floating-candle:nth-child(6){left:96%!important}.floating-candle:nth-child(2){top:8%!important}.floating-candle:nth-child(7){top:9%!important}.floating-candle:nth-child(4){left:3%!important;top:75%!important}.floating-candle:nth-child(9){left:98%!important;top:72%!important}}
@media(prefers-reduced-motion:reduce){.floating-candle,.candle-flame,.candle-glow{animation:none}.floating-candles{transition:none}}
</style>
