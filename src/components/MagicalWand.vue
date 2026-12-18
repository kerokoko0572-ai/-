<script setup lang="ts">
defineProps<{ x: number; y: number; rotation: number; opacity: number; personal: boolean }>()
</script>

<template>
  <div class="writing-wand" aria-hidden="true" :class="{ personal }" :style="{
    transform: `translate3d(${x}px, ${y}px, 0) rotate(${rotation}deg)`,
    opacity,
  }">
    <span class="wand-light"></span>
    <svg class="wand-art" viewBox="0 0 240 160" fill="none">
      <defs>
        <linearGradient id="wand-wood" x1="34" y1="148" x2="180" y2="4" gradientUnits="userSpaceOnUse">
          <stop stop-color="#292019"/><stop offset=".35" stop-color="#62432b"/>
          <stop offset=".52" stop-color="#b08a55"/><stop offset=".62" stop-color="#593923"/><stop offset="1" stop-color="#201611"/>
        </linearGradient>
        <linearGradient id="wand-gold" x1="182" y1="36" x2="200" y2="53" gradientUnits="userSpaceOnUse">
          <stop stop-color="#574023"/><stop offset=".4" stop-color="#d4b779"/><stop offset=".6" stop-color="#f2dba1"/><stop offset="1" stop-color="#7a572d"/>
        </linearGradient>
      </defs>
      <path d="M3 157 169 43 193 15Q205 0 214 8Q228 19 212 34L182 58 3 157Z" fill="url(#wand-wood)" stroke="#160f0b" stroke-width="1.1"/>
      <path d="m7 153 169-111m-25 23 25-17m-39 29 47-29M189 20q12-8 17-4m-24 16q15-13 25-9M177 42q15-15 27-12" stroke="#cda570" stroke-opacity=".48" stroke-width=".8"/>
      <path d="m31 139 131-89M160 56l25-22m5-13q5 6 3 10m4-17q6 5 4 11m6-12 4 5" stroke="#160f0b" stroke-opacity=".7" stroke-width=".8"/>
      <path d="m170 43 6-7 13 16-7 6-12-15Z" fill="url(#wand-gold)" stroke="#3b2b1b"/>
      <path d="m178 37 9 10m-13-7 10 12" stroke="#f0d79b" stroke-opacity=".7" stroke-width=".8"/>
      <path d="M195 17q-5 17 13 14M190 23q-5 17 12 13M185 29q-5 17 12 13" stroke="#17100c" stroke-width="2.1"/>
      <path d="M196 16q-3 15 13 13M191 22q-3 15 13 13M186 28q-3 15 13 13" stroke="#9b7647" stroke-opacity=".75" stroke-width=".8"/>
      <circle cx="3" cy="157" r="2.4" fill="#ffe6a4"/>
    </svg>
    <span class="wand-tip"></span>
  </div>
</template>

<style scoped>
.writing-wand{--wand-width:195px;position:absolute;left:0;top:0;width:0;height:0;z-index:8;pointer-events:none;will-change:transform,opacity;transform-origin:0 0}
.wand-art{position:absolute;width:var(--wand-width);height:auto;left:calc(var(--wand-width) * -.0125);top:calc(var(--wand-width) * -.654167);overflow:visible;filter:drop-shadow(5px 12px 4px #29180e44)}
.wand-light{position:absolute;width:95px;height:95px;left:-47.5px;top:-47.5px;border-radius:50%;background:radial-gradient(circle,#efc46544,transparent 69%);mix-blend-mode:multiply}
.wand-tip{position:absolute;width:5px;height:5px;left:-2.5px;top:-2.5px;border-radius:50%;background:#fff1bb;box-shadow:0 0 5px 2px #f5c86a,0 0 15px #f6c25b99}
.personal .wand-tip{box-shadow:0 0 7px 3px #fff1b4,0 0 25px 8px #f5c86a77}
@media(max-width:600px){.writing-wand{--wand-width:118px}.wand-light{width:65px;height:65px;left:-32.5px;top:-32.5px}}
@media(prefers-reduced-motion:reduce){.writing-wand{display:none}}
</style>
