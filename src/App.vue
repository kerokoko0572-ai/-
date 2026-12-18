<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import gsap from 'gsap'
import MagicalBackground from './components/MagicalBackground.vue'
import FloatingCandles from './components/FloatingCandles.vue'
import MagicalParticles from './components/MagicalParticles.vue'
import NameEntry from './components/NameEntry.vue'
import OwlDelivery from './components/OwlDelivery.vue'
import MagicalEnvelope from './components/MagicalEnvelope.vue'
import ParchmentLetter from './components/ParchmentLetter.vue'
import RSVPButtons from './components/RSVPButtons.vue'
import AudioControls from './components/AudioControls.vue'
import { useInvitation } from './composables/useInvitation'
import { useAudio } from './composables/useAudio'
import { invitation } from './data/invitation'

const { scene, visitorName, response, submitting, submissionError, pendingAnswer, submitName, delivered, openEnvelope, finishOpening, finishWriting, answer, replay, changeName, registerAnother } = useInvitation()
const audio = useAudio()
const particles = ref<InstanceType<typeof MagicalParticles> | null>(null)
const letter = ref<InstanceType<typeof ParchmentLetter> | null>(null)
const entry = ref<HTMLElement | null>(null)
const reducedMotion = ref(false)
const skipRequested = ref(false)
const busy = ref(false)
let media: MediaQueryList | undefined
let transition: gsap.core.Timeline | undefined
let intro: ReturnType<typeof setTimeout> | undefined
let lastInkSound = 0
const showLetter = computed(() => ['WRITING', 'COMPLETED', 'RSVP'].includes(scene.value))
const canSkip = computed(() => ['OWL_DELIVERY', 'OPENING', 'WRITING'].includes(scene.value))
const celebrated = computed(() => response.value === 'yes')
const stageLabel = computed(() => ({ INTRO:'دعوة تحمل اسمك', NAME_ENTRY:'دعوة تحمل اسمك', OWL_DELIVERY:'رسالتك في الطريق', ENVELOPE:'وصلت دعوتك', OPENING:'لك وحدك', WRITING:'بعض الرسائل تُكتب بالسحر', COMPLETED:'لك مكان بيننا', RSVP:'لك مكان بيننا' })[scene.value])
function burst(x = innerWidth / 2, y = innerHeight / 2, count = 45) { particles.value?.burst(x, y, count) }
function receive(name: string) {
  if (busy.value || scene.value !== 'NAME_ENTRY') return
  busy.value = true; visitorName.value = name
  void audio.start().then(() => audio.play('sparkle')); burst()
  if (reducedMotion.value || !entry.value) { submitName(name); busy.value = false; return }
  transition = gsap.timeline({ onComplete: () => { submitName(name); busy.value = false } })
  transition.to(entry.value.querySelector('input'), { color: '#c89528', textShadow: '0 0 15px #f5d388', duration: .5 })
    .to(entry.value, { opacity: 0, filter: 'blur(12px)', scale: .95, y: -26, duration: .65, ease: 'power2.in' }, '-=.1')
}
function open() { if (scene.value !== 'ENVELOPE') return; openEnvelope(); audio.play('seal'); burst() }
function completed() { if (scene.value !== 'WRITING') return; finishWriting(); audio.play('sparkle'); burst(innerWidth / 2, innerHeight * .68, 30) }
function skip() {
  audio.play('paper')
  if (scene.value === 'WRITING') { skipRequested.value = true; letter.value?.skip() }
  else if (scene.value === 'OWL_DELIVERY') delivered()
  else if (scene.value === 'OPENING') finishOpening()
}
async function rsvp(value: 'yes' | 'no') { if (!await answer(value)) return; audio.play(value === 'yes' ? 'success' : 'owl'); if (value === 'yes') burst(innerWidth / 2, innerHeight * .6, 95) }
function restart() { skipRequested.value = false; replay(); audio.play('wing'); window.scrollTo({ top: 0, behavior: 'instant' }) }
function rename() { skipRequested.value = false; busy.value = false; changeName(); window.scrollTo({ top: 0, behavior: 'instant' }) }
function anotherPerson() { registerAnother(); if (scene.value === 'NAME_ENTRY') { skipRequested.value = false; busy.value = false; window.scrollTo({ top: 0, behavior: 'instant' }) } }
function writing(position: {x:number;y:number}) {
  particles.value?.spark(position.x, position.y)
  if (performance.now() - lastInkSound > 320) { audio.play('writing'); lastInkSound = performance.now() }
}
function motionChanged(event: MediaQueryListEvent) { reducedMotion.value = event.matches }
onMounted(() => {
  media = matchMedia('(prefers-reduced-motion: reduce)'); reducedMotion.value = media.matches
  media.addEventListener('change', motionChanged)
  intro = setTimeout(() => { if (scene.value === 'INTRO') scene.value = 'NAME_ENTRY' }, reducedMotion.value ? 20 : 650)
})
onBeforeUnmount(() => { clearTimeout(intro); transition?.kill(); media?.removeEventListener('change', motionChanged); audio.dispose() })
</script>

<template>
  <div class="invitation-world" :class="[{ 'world-celebrating': celebrated, 'letter-scene': showLetter }, `scene-${scene.toLowerCase()}`]" :data-scene="scene" dir="rtl">
    <MagicalBackground :celebrated="celebrated" /><FloatingCandles :celebrated="celebrated" />
    <MagicalParticles ref="particles" :reduced-motion="reducedMotion" />
    <header class="world-header">
      <div class="conference-mark" :aria-label="`${invitation.title}، ${invitation.subtitle}`"><span class="mini-crest coptic" aria-hidden="true">Ⲡ</span><span>{{ invitation.subtitle }}<small dir="ltr" class="coptic">{{ invitation.title }}</small></span></div>
      <AudioControls :enabled="audio.enabled.value" @toggle="audio.toggle" />
    </header>
    <main class="scene-stage" :class="{ 'scene-stage-letter': showLetter }">
      <div v-if="scene === 'INTRO'" class="intro-dark" aria-label="تُضاء الشموع" />
      <div v-if="scene === 'NAME_ENTRY'" ref="entry" class="name-scene scene-entrance">
        <p class="above-paper"><span></span> رسالة تحمل اسمك <span></span></p>
        <NameEntry :busy="busy" @submit="receive" /><p class="below-paper">كل رحلة جميلة تبدأ بدعوة</p>
      </div>
      <div v-if="scene === 'OWL_DELIVERY'" class="delivery-scene" aria-live="polite">
        <OwlDelivery :reduced-motion="reducedMotion" @delivered="delivered" @sound="audio.play" />
        <p class="delivery-caption">{{ visitorName }}، رسالتك في الطريق<span>استمع… ثمة أجنحة تقترب</span></p>
      </div>
      <section v-if="scene === 'ENVELOPE' || scene === 'OPENING'" class="envelope-scene scene-entrance" aria-label="دعوتك الشخصية">
        <p class="above-paper"><span></span> بريد البومة <span></span></p>
        <MagicalEnvelope :visitor-name="visitorName" :opening="scene === 'OPENING'" :reduced-motion="reducedMotion" @open="open" @opened="finishOpening" @paper="audio.play('paper')" />
        <p class="envelope-hint" :class="{ 'is-hidden': scene === 'OPENING' }">اضغط على الجواب عشان تفتحه ✨</p>
      </section>
      <div v-if="showLetter" class="letter-wrap scene-entrance">
        <ParchmentLetter ref="letter" :visitor-name="visitorName" :reduced-motion="reducedMotion" :skip-requested="skipRequested" @complete="completed" @writing="writing">
          <RSVPButtons v-if="scene === 'COMPLETED' || scene === 'RSVP'" :visitor-name="visitorName" :response="response" :submitting="submitting" :error="submissionError" :pending-answer="pendingAnswer" @answer="rsvp" />
        </ParchmentLetter>
        <div v-if="scene === 'COMPLETED' || scene === 'RSVP'" class="replay-controls" style="flex-wrap:wrap"><button :disabled="submitting" @click="restart"><span aria-hidden="true">↻</span> إعادة مشاهدة الدعوة</button><span aria-hidden="true">·</span><button :disabled="submitting" @click="rename">تغيير الاسم</button><span aria-hidden="true">·</span><button :disabled="submitting" @click="anotherPerson">تسجيل شخص آخر</button></div>
      </div>
    </main>
    <button v-if="canSkip" class="skip-control" @click="skip">تخطي الحركة <span aria-hidden="true">»</span></button>
    <footer class="world-footer" :class="{ 'footer-flow': showLetter }"><div class="journey-ornament" aria-hidden="true"><span></span>✦<span></span></div><p>{{ stageLabel }}</p></footer>
  </div>
</template>
