<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'

const props = defineProps<{ reducedMotion: boolean }>()
const emit = defineEmits<{ delivered: []; dropped: []; sound: [name: string] }>()
const owl = ref<HTMLDivElement>()
const envelope = ref<SVGGElement>()
const shadow = ref<HTMLDivElement>()
let flight: gsap.core.Timeline | undefined
let wings: gsap.core.Tween[] = []

// Each flight feather has its own curvature, shaft, and dark terminal barring.
const feathers = Array.from({ length: 15 }, (_, i) => ({
  angle: -69 + i * 7.4,
  length: 108 + Math.sin(i / 14 * Math.PI) * 68,
  width: 9.6 + Math.sin(i / 14 * Math.PI) * 3,
}))
const coverts = Array.from({ length: 10 }, (_, i) => ({ angle: -58 + i * 10, length: 52 + Math.sin(i / 9 * Math.PI) * 23 }))
const featherPath = (length: number, width: number) => `M0 0C${width} ${-length * .25} ${width * 1.2} ${-length * .75} 0 ${-length}C${-width * .8} ${-length * .78} ${-width} ${-length * .2} 0 0Z`

onMounted(() => {
  if (!owl.value) return
  const scope = owl.value
  gsap.set(scope, { x: 0, y: '-28vh', scale: .12, opacity: 0, rotation: -9 })
  if (props.reducedMotion) {
    flight = gsap.timeline({ onComplete: () => emit('delivered') })
      .to(scope, { opacity: 1, scale: .7, y: 0, rotation: 0, duration: .25 })
      .to(scope, { opacity: 0, duration: .25 })
    return
  }
  wings = [
    // SVG-space shoulder pivots: CSS transformOrigin is relative to the wing's
    // bounding box and offsets the joint when the feather fan is transformed.
    gsap.to(scope.querySelector('.owl-wing-left'), { rotation: 38, scaleY: .56, duration: .42, yoyo: true, repeat: -1, ease: 'sine.inOut', svgOrigin: '220 148', smoothOrigin: false }),
    gsap.to(scope.querySelector('.owl-wing-right'), { rotation: -38, scaleY: .56, duration: .42, yoyo: true, repeat: -1, ease: 'sine.inOut', svgOrigin: '280 148', smoothOrigin: false }),
  ]
  flight = gsap.timeline({ onComplete: () => emit('delivered') })
  flight.to(scope, { opacity: 1, scale: .38, y: '-15vh', rotation: 4, duration: 1.1, ease: 'power1.in' })
    .call(() => emit('sound', 'wing'), [], .65)
    .to(scope, { scale: 1, y: 0, rotation: -3, duration: 1.5, ease: 'power2.out' })
    .call(() => emit('sound', 'owl'), [], 1.6)
    .to(shadow.value!, { opacity: .5, scale: 1, duration: 1.3 }, 1.3)
    .to(scope, { y: 12, rotation: 2, duration: .48, ease: 'sine.inOut' })
    .call(() => { emit('dropped'); emit('sound', 'paper') })
    .to(envelope.value!, { y: 160, rotation: 8, opacity: 0, duration: .62, ease: 'power2.in', transformOrigin: '250px 240px' })
    .to(scope, { x: '70vw', y: '-45vh', scale: .2, rotation: -15, opacity: 0, duration: 1.36, ease: 'power2.in' }, '-=.12')
    .to(shadow.value!, { opacity: 0, duration: .7 }, '<')
})

onBeforeUnmount(() => { flight?.kill(); wings.forEach(tween => tween.kill()) })
</script>

<template>
  <div class="owl-delivery" aria-label="بومة بيضاء تحمل دعوتك" role="img">
    <div ref="shadow" class="owl-ground-shadow" />
    <div ref="owl" class="snowy-owl">
      <svg viewBox="0 0 500 360" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="owl-flight-feather" x1="0" y1="0" x2="6" y2="-170" gradientUnits="userSpaceOnUse"><stop stop-color="#b0ada4"/><stop offset=".27" stop-color="#fffdf3"/><stop offset=".7" stop-color="#e4e5e2"/><stop offset="1" stop-color="#8e9495"/></linearGradient>
          <linearGradient id="owl-covert" x1="0" y1="0" x2="0" y2="-80" gradientUnits="userSpaceOnUse"><stop stop-color="#a9aba7"/><stop offset=".4" stop-color="#fdfbf5"/><stop offset="1" stop-color="#ccd1d2"/></linearGradient>
          <radialGradient id="owl-body"><stop stop-color="#fffef8"/><stop offset=".68" stop-color="#ebece4"/><stop offset="1" stop-color="#979f9e"/></radialGradient>
          <radialGradient id="owl-face"><stop stop-color="#fffdf2"/><stop offset=".7" stop-color="#eeeae0"/><stop offset="1" stop-color="#b3b5af"/></radialGradient>
          <radialGradient id="owl-iris"><stop stop-color="#fff5a5"/><stop offset=".65" stop-color="#d3a23e"/><stop offset="1" stop-color="#5f421a"/></radialGradient>
          <linearGradient id="owl-mail" x1="210" y1="210" x2="290" y2="270" gradientUnits="userSpaceOnUse"><stop stop-color="#eddbb0"/><stop offset="1" stop-color="#b49a64"/></linearGradient>
        </defs>
        <g class="owl-tail" opacity=".9">
          <path v-for="i in 7" :key="i" :d="featherPath(76, 10)" :transform="`translate(${229+i*5} 204) rotate(${165+i*3.7})`" fill="url(#owl-flight-feather)" stroke="#7e837d" stroke-width=".5" />
        </g>
        <g class="owl-wing-left">
          <g transform="translate(220 148) rotate(-62)">
            <ellipse cx="0" cy="-8" rx="13" ry="23" fill="url(#owl-covert)" />
            <g v-for="(feather, i) in feathers" :key="i" :transform="`rotate(${feather.angle})`">
              <path :d="featherPath(feather.length, feather.width)" fill="url(#owl-flight-feather)" stroke="#8e9694" stroke-width=".55" />
              <path :d="`M0 -5L0 ${-feather.length*.95}`" stroke="#7d8885" stroke-width=".6" opacity=".65" />
              <path :d="`M-7 ${-feather.length*.72}Q0 ${-feather.length*.67} 7 ${-feather.length*.72}M-7 ${-feather.length*.83}Q0 ${-feather.length*.78} 7 ${-feather.length*.83}`" stroke="#59615d" stroke-width="2.4" opacity=".3" />
            </g>
            <path v-for="(feather, i) in coverts" :key="`c${i}`" :d="featherPath(feather.length, 10)" :transform="`rotate(${feather.angle})`" fill="url(#owl-covert)" stroke="#b7bcb5" stroke-width=".6" />
          </g>
        </g>
        <g class="owl-wing-right">
          <g transform="translate(280 148) scale(-1 1) rotate(-62)">
            <ellipse cx="0" cy="-8" rx="13" ry="23" fill="url(#owl-covert)" />
            <g v-for="(feather, i) in feathers" :key="i" :transform="`rotate(${feather.angle})`">
              <path :d="featherPath(feather.length, feather.width)" fill="url(#owl-flight-feather)" stroke="#8e9694" stroke-width=".55" />
              <path :d="`M0 -5L0 ${-feather.length*.95}`" stroke="#7d8885" stroke-width=".6" opacity=".65" />
              <path :d="`M-7 ${-feather.length*.72}Q0 ${-feather.length*.67} 7 ${-feather.length*.72}M-7 ${-feather.length*.83}Q0 ${-feather.length*.78} 7 ${-feather.length*.83}`" stroke="#59615d" stroke-width="2.4" opacity=".3" />
            </g>
            <path v-for="(feather, i) in coverts" :key="`c${i}`" :d="featherPath(feather.length, 10)" :transform="`rotate(${feather.angle})`" fill="url(#owl-covert)" stroke="#b7bcb5" stroke-width=".6" />
          </g>
        </g>
        <ellipse cx="250" cy="171" rx="37" ry="58" fill="url(#owl-body)" />
        <g stroke="#727c77" stroke-width="1.7" opacity=".52" stroke-linecap="round">
          <path v-for="i in 6" :key="i" :d="`M${223+i%2*8} ${145+i*11}q4 5 8 0M${257+i%2*6} ${149+i*10}q4 5 8 0`" />
        </g>
        <path d="M218 124Q214 88 233 86Q250 93 268 86Q288 94 282 124Q283 154 250 155Q218 153 218 124Z" fill="url(#owl-face)" stroke="#d1d1c5" stroke-width=".8" />
        <ellipse cx="234" cy="121" rx="17" ry="21" fill="#f9f7ed"/><ellipse cx="266" cy="121" rx="17" ry="21" fill="#f9f7ed"/>
        <path d="M220 110q11-12 24-2M257 108q13-10 24 2" stroke="#7f8881" stroke-width="2" stroke-linecap="round" />
        <circle cx="235" cy="119" r="9" fill="url(#owl-iris)"/><circle cx="265" cy="119" r="9" fill="url(#owl-iris)"/>
        <ellipse cx="236" cy="120" rx="4.1" ry="6" fill="#151914"/><ellipse cx="264" cy="120" rx="4.1" ry="6" fill="#151914"/>
        <circle cx="237" cy="116" r="2.1" fill="#fff"/><circle cx="266" cy="116" r="2.1" fill="#fff"/>
        <path d="M246 130Q250 125 254 130L250 143Z" fill="#45483d"/>
        <path d="M224 139q11 12 20 6M257 145q10 6 21-8" stroke="#a9afa5" stroke-width=".8" />
        <g ref="envelope">
          <path d="M208 220H292V274H208Z" fill="url(#owl-mail)" stroke="#846d43" stroke-width="1"/>
          <path d="M208 220L250 249L292 220M208 274L237 245M292 274L263 245" stroke="#a38c59" stroke-width="1"/>
          <circle cx="250" cy="248" r="8" fill="#6c202a"/><circle cx="250" cy="248" r="5.8" stroke="#a35d55" stroke-width=".8"/>
        </g>
        <path d="M232 211l-3 14m1-5-5 4m10-6 1 7M268 211l3 14m-1-5 5 4m-10-6-1 7" stroke="#7c7c62" stroke-width="2.8" stroke-linecap="round" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.owl-delivery{position:fixed;inset:0;z-index:12;pointer-events:none;display:grid;place-items:center;overflow:hidden;}
.snowy-owl{position:relative;width:min(590px,92vw);will-change:transform,opacity;filter:drop-shadow(0 17px 14px #0007);}
.snowy-owl svg{display:block;width:100%;height:auto;overflow:visible;}
.owl-ground-shadow{position:absolute;left:33%;right:33%;top:70%;height:50px;border-radius:50%;background:#000;filter:blur(20px);opacity:0;transform:scale(.3);}
@media(max-width:600px){.snowy-owl{width:98vw}.owl-ground-shadow{top:67%}}
</style>
