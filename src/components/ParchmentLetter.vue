<script setup lang="ts">
import { ref } from 'vue'
import InkWriting from './InkWriting.vue'
import { invitation } from '../data/invitation'

defineProps<{ visitorName: string; reducedMotion?: boolean; skipRequested?: boolean }>()
const emit = defineEmits<{
  complete: []
  writing: [point: { x: number; y: number; personal: boolean }]
}>()
const ink = ref<InstanceType<typeof InkWriting> | null>(null)
defineExpose({ skip: () => ink.value?.skip() })
</script>

<template>
  <article class="parchment-letter" dir="rtl" aria-label="دعوتك الشخصية لمؤتمر الشمامسة">
    <span class="letter-corner top-right" aria-hidden="true"></span>
    <span class="letter-corner top-left" aria-hidden="true"></span>
    <span class="letter-corner bottom-right" aria-hidden="true"></span>
    <span class="letter-corner bottom-left" aria-hidden="true"></span>
    <InkWriting ref="ink" :reduced-motion="reducedMotion" :skip-requested="skipRequested" @complete="emit('complete')" @writing="emit('writing', $event)">
      <header class="letter-heading">
        <p class="letter-crown" data-ink-block data-ink-direction="ltr">{{ invitation.decoration }}</p>
        <h1 class="letter-title" data-ink-block data-ink-direction="ltr" dir="ltr" lang="cop">{{ invitation.title }}</h1>
        <p class="letter-subtitle" data-ink-block>{{ invitation.subtitle }}</p>
      </header>
      <p class="letter-greeting" data-ink-block>عزيزي الشماس / ه <bdi class="letter-name" data-visitor-name>{{ visitorName }}</bdi>،</p>
      <p v-for="(paragraph, index) in invitation.body" :key="index" class="letter-body" data-ink-block data-ink-paragraph>{{ paragraph }}</p>
      <div class="letter-event">
        <p data-ink-block>📅 <strong>الميعاد:</strong> {{ invitation.days }}</p>
        <p class="letter-date" data-ink-block>{{ invitation.dates }}</p>
        <p data-ink-block>🏰 <strong>المكان:</strong> {{ invitation.location }}</p>
        <p data-ink-block>🕯️ <strong>تعالى بـ:</strong> {{ invitation.bring }}</p>
      </div>
      <footer class="letter-signature">
        <p data-ink-block>{{ invitation.closing }}</p>
        <p data-ink-block><strong>{{ invitation.signature }}</strong></p>
      </footer>
      <p class="letter-finial" data-ink-block data-ink-direction="ltr" aria-hidden="true">────── ❦ ──────</p>
    </InkWriting>
    <div class="letter-response"><slot /></div>
  </article>
</template>

<style scoped>
.parchment-letter{position:relative;width:min(680px,calc(100vw - 36px));margin:0 auto;padding:35px 56px 30px;background-color:#e9d3a5;background-image:url('/textures/parchment.svg'),radial-gradient(ellipse at 45% 25%,#fff1c571,transparent 70%),linear-gradient(90deg,#71471924,transparent 8%,transparent 92%,#7147192c);color:#302015;box-shadow:0 35px 80px #000b,0 4px 7px #0005,inset 0 0 38px #9d72343b;isolation:isolate;font-family:'Amiri',serif;text-align:right;border:1px solid #c0a16c}
.parchment-letter::before{content:'';position:absolute;inset:14px;border:1px solid #97713f66;pointer-events:none;z-index:-1}
.parchment-letter::after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,transparent 49.5%,#77501d0c 49.8%,#fff3ce33 50%,transparent 50.3%);pointer-events:none;z-index:-1}
.letter-heading{text-align:center;margin-bottom:21px}
.letter-heading p,.letter-heading h1{margin:0}
.letter-crown{font-size:19px!important;letter-spacing:9px;color:#99703a;direction:ltr;line-height:1.5!important}
.letter-title{font-family:'Noto Sans Coptic',serif;font-size:43px;font-weight:400;letter-spacing:3px;line-height:1.5;color:#5f2829}
.letter-subtitle{font-family:'Aref Ruqaa',serif;font-size:22px;color:#6a302b;line-height:1.5!important}
.letter-greeting,.letter-body,.letter-event p,.letter-signature p{font-size:20px;line-height:1.9;margin:0}
.letter-greeting{margin-bottom:12px;overflow-wrap:anywhere}
.letter-name{font-family:'Aref Ruqaa','Amiri',serif;font-size:1.2em;font-weight:700;overflow-wrap:anywhere;unicode-bidi:isolate}
.letter-body{direction:rtl;text-align:right;margin-bottom:22px}
.letter-body:has(+ .letter-body){margin-bottom:1lh}
.letter-event{padding:13px 0 14px;margin:0 0 17px;border-block:1px solid #85643444}
.letter-event p{font-size:18px;line-height:1.85}
.letter-date{padding-inline-start:26px;unicode-bidi:plaintext}
.letter-signature{text-align:center}
.letter-signature p{font-size:18px;line-height:1.65}
.letter-finial{text-align:center;color:#9d7841;font-size:16px;letter-spacing:1px;line-height:1.6;margin:13px 0 0;direction:ltr}
.letter-response{position:relative}
.letter-response:empty{display:none}
.letter-corner{position:absolute;width:29px;height:29px;border-color:#8c6635a0;border-style:solid;pointer-events:none}
.top-right{top:10px;right:10px;border-width:2px 2px 0 0}.top-left{top:10px;left:10px;border-width:2px 0 0 2px}.bottom-right{bottom:10px;right:10px;border-width:0 2px 2px 0}.bottom-left{bottom:10px;left:10px;border-width:0 0 2px 2px}
@media(max-width:600px){.parchment-letter{padding:28px 26px 27px}.parchment-letter::before{inset:10px}.letter-heading{margin-bottom:19px}.letter-title{font-size:35px}.letter-subtitle{font-size:20px}.letter-crown{font-size:16px!important}.letter-greeting,.letter-body{font-size:18px;line-height:1.95}.letter-event p{font-size:16.5px;line-height:1.9}.letter-signature p{font-size:17px}.letter-body{margin-bottom:22px}.letter-event{margin-bottom:14px}.letter-corner{width:22px;height:22px}.top-right{right:7px;top:7px}.top-left{left:7px;top:7px}.bottom-right{right:7px;bottom:7px}.bottom-left{left:7px;bottom:7px}}
@media(max-width:360px){.parchment-letter{padding-inline:23px}.letter-body,.letter-greeting{font-size:17px}.letter-event p{font-size:16px}}
</style>


