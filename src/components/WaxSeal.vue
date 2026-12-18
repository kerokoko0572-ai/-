<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ decorative?: boolean; cracked?: boolean }>()
const id = useId().replaceAll(':', '')
</script>

<template>
  <span class="wax-seal" :class="{ 'is-cracked': cracked }" :role="decorative ? undefined : 'img'" :aria-hidden="decorative ? true : undefined" :aria-label="decorative ? undefined : 'ختم الشمع القبطي'">
    <svg viewBox="0 0 110 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <radialGradient :id="`${id}-wax`" cx=".35" cy=".25" r=".8"><stop stop-color="#a64b50"/><stop offset=".38" stop-color="#7d2734"/><stop offset=".78" stop-color="#5a1725"/><stop offset="1" stop-color="#390d18"/></radialGradient>
        <linearGradient :id="`${id}-rim`" x1=".2" y1="0" x2=".8" y2="1"><stop stop-color="#cc7873"/><stop offset=".4" stop-color="#8b3b43"/><stop offset=".7" stop-color="#45121e"/><stop offset="1" stop-color="#9d4a4e"/></linearGradient>
        <clipPath :id="`${id}-left`"><path d="M0 0H55L51 22L60 36L49 50L56 65L48 79L52 110H0Z"/></clipPath>
        <clipPath :id="`${id}-right`"><path d="M55 0H110V110H52L48 79L56 65L49 50L60 36L51 22Z"/></clipPath>
        <g :id="`${id}-whole`">
          <path d="M53 7C65 4 69 11 78 12S89 22 91 29S102 40 99 51S104 67 96 75S93 90 80 92S68 103 56 100S41 105 31 96S16 94 14 82S5 68 9 56S4 39 14 31S16 17 29 16S40 5 53 7Z" :fill="`url(#${id}-wax)`" stroke="#b46a65" stroke-width=".8"/>
          <circle cx="55" cy="54" r="35" fill="#651e2d" :stroke="`url(#${id}-rim)`" stroke-width="6"/>
          <circle cx="55" cy="54" r="30" fill="none" stroke="#35111c" stroke-width="1.6"/>
          <circle cx="55" cy="54" r="28.4" fill="none" stroke="#ae5d60" stroke-width=".7" opacity=".6"/>
          <path d="M36 78Q55 87 74 78M30 31Q55 12 80 31" stroke="#d18b7c" stroke-width="1" opacity=".4" fill="none"/>
          <text x="55.6" y="70.6" text-anchor="middle" font-family="'Noto Sans Coptic',serif" font-size="43" fill="#35131e">Ⲡ</text>
          <text x="54.6" y="69.2" text-anchor="middle" font-family="'Noto Sans Coptic',serif" font-size="43" fill="#b56862">Ⲡ</text>
          <path d="M16 42Q12 57 17 67M87 26L93 40M33 93L45 97" stroke="#d29080" stroke-width="1.5" stroke-linecap="round" opacity=".4"/>
          <path d="M24 33l4-4m54 44-4 5m-6 10-7 3" stroke="#2a0a14" stroke-width="1.2" opacity=".5"/>
        </g>
      </defs>
      <g class="wax-piece wax-piece-left" :clip-path="`url(#${id}-left)`"><use :href="`#${id}-whole`"/></g>
      <g class="wax-piece wax-piece-right" :clip-path="`url(#${id}-right)`"><use :href="`#${id}-whole`"/></g>
      <path class="wax-fracture" d="M55 9L51 22L60 36L49 50L56 65L48 79L52 99" stroke="#e1b183" stroke-width="1.1" fill="none"/>
    </svg>
  </span>
</template>

<style scoped>
.wax-seal{display:inline-block;width:var(--seal-size,76px);aspect-ratio:1;flex-shrink:0;filter:drop-shadow(1px 5px 4px #250b0c80);}
.wax-seal svg{display:block;width:100%;height:100%;overflow:visible;}
.wax-piece{transform-origin:55px 55px;transition:transform .68s cubic-bezier(.2,.7,.5,1),opacity .68s;}
.wax-fracture{opacity:0;transition:opacity .15s;}
.is-cracked .wax-fracture{opacity:.7;}
.is-cracked .wax-piece-left{transform:translate(-12px,15px) rotate(-19deg);opacity:0;}
.is-cracked .wax-piece-right{transform:translate(15px,19px) rotate(23deg);opacity:0;}
@media(prefers-reduced-motion:reduce){.wax-piece,.wax-fracture{transition-duration:.1s;}}
</style>
