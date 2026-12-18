<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { gsap } from 'gsap'
import WaxSeal from './WaxSeal.vue'

const props = defineProps<{ visitorName: string; opening: boolean; reducedMotion: boolean }>()
const emit = defineEmits<{ open: []; opened: []; paper: [] }>()
const stage = ref<HTMLDivElement>()
const mail = ref<HTMLButtonElement>()
const flap = ref<HTMLDivElement>()
const paper = ref<HTMLDivElement>()
const address = ref<HTMLDivElement>()
const sealCracked = ref(false)
let entrance: gsap.core.Timeline | undefined
let openingTimeline: gsap.core.Timeline | undefined
let addressObserver: ResizeObserver | undefined
let opened = false

function fitAddress() {
  if (!mail.value || !address.value) return
  // The lower half of the envelope grows with wrapped handwriting, including
  // unbroken names. Measure its natural height instead of truncating the name.
  const addressHeight = address.value.offsetHeight
  mail.value.style.minHeight = `${Math.ceil((addressHeight + 24) / .51)}px`
}

function beginOpen() {
  if (openingTimeline || opened || !mail.value) return
  sealCracked.value = true
  entrance?.kill()
  openingTimeline = gsap.timeline({ onComplete: () => { opened = true; emit('opened') } })
  if (props.reducedMotion) {
    openingTimeline.to(mail.value, { opacity: 0, duration: .2 })
    return
  }
  openingTimeline.to(mail.value, { rotation: 0, y: -6, duration: .35, ease: 'power2.out' })
    .to(flap.value!, { rotationX: 178, duration: .75, ease: 'power2.inOut', onStart: () => emit('paper') }, .22)
    .set(flap.value!, { zIndex: 0 }, .65)
    .to(paper.value!, { yPercent: -72, duration: .8, ease: 'power2.inOut' }, .75)
    .to(paper.value!.querySelector('.folded-sheet-inner'), { scaleY: 1.4, rotationX: 0, duration: .55, ease: 'power2.out', transformOrigin: '50% 100%' }, 1.25)
    .to(mail.value, { y: 90, opacity: 0, scale: .93, duration: .55, ease: 'power2.in' }, 1.7)
}

watch(() => props.opening, async opening => { if (opening) { await nextTick(); beginOpen() } })
onMounted(() => {
  fitAddress()
  addressObserver = new ResizeObserver(fitAddress)
  if (address.value) addressObserver.observe(address.value)
  void document.fonts.ready.then(fitAddress)
  if (props.opening) { beginOpen(); return }
  if (!props.reducedMotion) {
    entrance = gsap.timeline()
      .fromTo(mail.value!, { y: -95, rotation: -8, opacity: 0, scale: .87 }, { y: 0, rotation: -2, opacity: 1, scale: 1, duration: .85, ease: 'bounce.out' })
  }
})
onBeforeUnmount(() => { entrance?.kill(); openingTimeline?.kill(); addressObserver?.disconnect() })
</script>

<template>
  <div ref="stage" class="envelope-stage" :class="{ opening }">
    <div class="mail-shadow" aria-hidden="true" />
    <button ref="mail" type="button" class="magical-envelope" :class="{ 'long-name': visitorName.length > 25, 'very-long-name': visitorName.length > 55 }" :disabled="opening" :aria-label="`افتح الجواب المرسل إلى ${visitorName}`" @click="emit('open')">
      <span class="envelope-back" aria-hidden="true" />
      <div ref="paper" class="folded-sheet" aria-hidden="true"><div class="folded-sheet-inner"><span class="paper-border"/><span class="paper-fold"/></div></div>
      <span class="envelope-left-fold" aria-hidden="true" />
      <span class="envelope-right-fold" aria-hidden="true" />
      <span class="envelope-front" aria-hidden="true" />
      <div ref="address" class="mail-address">
        <span class="mail-to">إلى الشماس المدعو</span>
        <bdi class="mail-name" dir="auto">{{ visitorName }}</bdi>
        <span class="mail-postage">بالبومة السريعة</span>
      </div>
      <div ref="flap" class="envelope-flap" aria-hidden="true"><span class="flap-paper"/><span class="flap-edge"/></div>
      <WaxSeal class="envelope-seal" decorative :cracked="sealCracked" />
      <span class="mail-filigree mail-filigree-left" aria-hidden="true">✧</span>
      <span class="mail-filigree mail-filigree-right" aria-hidden="true">✧</span>
    </button>
  </div>
</template>

<style scoped>
.envelope-stage{position:relative;width:min(520px,calc(100vw - 48px));perspective:1100px;margin:65px auto 38px;isolation:isolate;}
.magical-envelope{position:relative;display:block;box-sizing:border-box;width:100%;aspect-ratio:1.48;border:0;border-radius:2px;padding:0;background:none;appearance:none;cursor:pointer;transform-style:preserve-3d;color:#39251a;outline-offset:12px;-webkit-tap-highlight-color:transparent;}
.magical-envelope:disabled{cursor:default;}
.magical-envelope:focus-visible{outline:1px solid #ffd98a;}
.envelope-back,.envelope-front,.envelope-left-fold,.envelope-right-fold,.flap-paper,.folded-sheet-inner{background-image:url('/textures/parchment.svg');background-size:420px;background-color:#d8bd86;}
.envelope-back{position:absolute;inset:0;z-index:0;box-shadow:0 25px 55px #000b,inset 0 0 40px #6c451647;border:1px solid #967647;}
.envelope-left-fold,.envelope-right-fold{position:absolute;inset:0;z-index:2;filter:drop-shadow(1px 0 2px #4c331e55);}
.envelope-left-fold{clip-path:polygon(0 0,57% 51%,0 100%);background-color:#d7bc82;box-shadow:inset 6px 0 16px #8b6b3b30;}
.envelope-right-fold{clip-path:polygon(100% 0,43% 51%,100% 100%);background-color:#cdb07a;box-shadow:inset -6px 0 20px #8b6b3b40;}
.envelope-front{position:absolute;inset:0;z-index:3;clip-path:polygon(0 100%,0 77%,43% 34%,50% 30%,57% 34%,100% 77%,100% 100%);background-color:#e3c996;box-shadow:inset 0 -8px 22px #79532536;}
.envelope-front::after{content:'';position:absolute;inset:7px;border:1px solid #92713d55;clip-path:polygon(0 100%,0 77%,43% 34%,50% 30%,57% 34%,100% 77%,100% 100%);}
.envelope-flap{position:absolute;left:0;right:0;top:0;height:50%;z-index:5;transform-origin:50% 0%;transform-style:preserve-3d;filter:drop-shadow(0 4px 3px #513a2455);}
.flap-paper{position:absolute;inset:0;clip-path:polygon(0 0,100% 0,57% 91%,50% 100%,43% 91%);background-color:#dbc28f;backface-visibility:visible;box-shadow:inset 0 8px 22px #fce9bb44;}
.flap-edge{position:absolute;inset:7px 12px 13px;clip-path:polygon(0 0,100% 0,57% 91%,50% 100%,43% 91%);border-top:1px solid #a286514d;}
.envelope-seal{position:absolute;z-index:7;top:28%;left:50%;--seal-size:80px;transform:translate(-50%,-50%);animation:seal-breathe 3.2s ease-in-out infinite;}
.opening .envelope-seal{animation:none;}
.mail-address{position:absolute;left:7%;right:7%;top:49%;z-index:4;display:flex;align-items:center;flex-direction:column;font-family:'Aref Ruqaa','Amiri',serif;transform:rotate(-1deg);line-height:1.55;}
.mail-to{font-family:'Amiri',serif;font-size:clamp(15px,3.7vw,19px);color:#71502d;}
.mail-name{display:block;max-width:100%;overflow-wrap:anywhere;font-size:clamp(25px,6vw,43px);line-height:1.5;font-weight:700;color:#3d2a1e;text-shadow:.4px .6px 0 #684b2f42;}
.long-name .mail-name{font-size:clamp(20px,5vw,31px);line-height:1.35;}.very-long-name .mail-name{font-size:clamp(17px,4vw,24px);}
.very-long-name{aspect-ratio:1.1;}
.mail-postage{font-size:clamp(14px,3.2vw,16px);color:#725331;margin-top:4px;}
.folded-sheet{position:absolute;inset:5% 6% 8%;z-index:1;transform-style:preserve-3d;}
.folded-sheet-inner{position:absolute;inset:0;background-color:#ead5aa;border:1px solid #b08f5a;box-shadow:0 5px 10px #32200f50,inset 0 0 30px #8b622b38;}
.paper-border{position:absolute;inset:14px;border:1px double #9c783a70;}
.paper-fold{position:absolute;left:0;right:0;top:50%;height:1px;box-shadow:0 1px #fff2cf80;background:#a27a3d45;}
.mail-filigree{position:absolute;z-index:6;bottom:7%;color:#987136;opacity:.65;font:25px Georgia,serif;}
.mail-filigree-left{left:7%;}.mail-filigree-right{right:7%;}
.mail-shadow{position:absolute;left:5%;right:5%;bottom:10%;height:35px;background:#000b;filter:blur(24px);transform:translateY(25px);z-index:-1;}
.envelope-hint{margin:30px 0 0;text-align:center;color:#d4b77b;font:19px/1.8 'Amiri',serif;transition:opacity .2s;}
.opening .envelope-hint{opacity:0;}
@keyframes seal-breathe{0%,100%{filter:drop-shadow(0 4px 4px #250b0c80)}50%{filter:drop-shadow(0 4px 4px #250b0c80) drop-shadow(0 0 8px #cfaa5748)}}
@media(max-width:480px){.envelope-stage{margin-top:45px}.envelope-seal{--seal-size:65px}.mail-address{top:48%}.mail-name{font-size:clamp(25px,6.9vw,35px)}.mail-postage{margin-top:1px}.envelope-hint{font-size:17px;margin-top:24px}.mail-filigree{font-size:20px;bottom:6%;}}
@media(prefers-reduced-motion:reduce){.envelope-seal{animation:none}}
</style>
