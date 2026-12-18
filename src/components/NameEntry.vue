<script setup lang="ts">
import { nextTick, ref } from 'vue'
import WaxSeal from './WaxSeal.vue'
import { invitation } from '../data/invitation'
defineProps<{ busy: boolean }>()
const emit = defineEmits<{ submit: [name: string] }>()
const name = ref(''), error = ref('')
const input = ref<HTMLInputElement | null>(null)
async function submit() {
  const clean = name.value.trim().replace(/\s+/g, ' ')
  if (!clean) { error.value = 'اكتب اسمك أولًا، دعوتك في انتظارك'; await nextTick(); input.value?.focus(); return }
  error.value = ''; emit('submit', clean)
}
</script>
<template>
  <section class="entry-paper parchment-surface" aria-labelledby="entry-title">
    <div class="paper-border" aria-hidden="true"><i class="corner c-tr"></i><i class="corner c-tl"></i><i class="corner c-br"></i><i class="corner c-bl"></i></div>
    <div class="entry-ornament" aria-hidden="true"><span></span>✦ ⚜ ✦<span></span></div>
    <h1 id="entry-title" class="entry-title coptic" dir="ltr">{{ invitation.title }}</h1>
    <p class="entry-subtitle">{{ invitation.subtitle }}</p>
    <div class="fine-divider" aria-hidden="true"><span></span>✧<span></span></div>
    <h2>هناك دعوة في انتظارك...</h2><p class="entry-prompt">ولكن أولًا، أخبرنا باسمك</p>
    <form @submit.prevent="submit" novalidate>
      <label class="sr-only" for="visitor-name">اكتب اسمك هنا</label>
      <div class="name-input-wrap">
        <svg class="quill-mark" viewBox="0 0 32 40" fill="none" aria-hidden="true"><path d="M5 36C11 20 13 10 26 3C30 15 19 25 10 27M8 29L23 8M13 24L14 14M17 18L25 16" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>
        <input id="visitor-name" ref="input" v-model="name" name="visitorName" type="text" dir="auto" placeholder="اكتب اسمك هنا" autocomplete="given-name" maxlength="100" :disabled="busy" :aria-invalid="!!error" :aria-describedby="error ? 'name-error' : undefined" @input="error = ''" />
      </div>
      <p id="name-error" class="name-error" role="alert">{{ error }}</p>
      <button class="receive-button" type="submit" :disabled="busy"><span>استلم دعوتك</span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none"><path d="M12 3l1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8L12 3zM20 17l.8 2.2L23 20l-2.2.8L20 23l-.8-2.2L17 20l2.2-.8L20 17z" stroke="currentColor" stroke-width=".9"/></svg></button>
    </form>
    <p class="entry-footnote">دعوة خاصة، كُتبت لك وحدك</p><WaxSeal class="entry-seal" decorative />
  </section>
</template>
<style scoped>
.entry-paper{position:relative;width:min(450px,calc(100vw - 42px));padding:32px 45px 39px;text-align:center;isolation:isolate;color:var(--ink);transform:rotate(-.45deg);box-shadow:0 30px 70px #000b,0 4px 7px #0006}
.entry-ornament{display:flex;align-items:center;justify-content:center;gap:15px;color:#a08044;font-size:15px;letter-spacing:5px;margin-bottom:9px;direction:ltr}.entry-ornament span{height:1px;width:43px;background:#a0804455}
.entry-title{font-size:63px;line-height:1.35;font-weight:400;margin:4px 0 0;color:#62232a;text-shadow:0 1px #fff9;letter-spacing:1px}.entry-subtitle{font-size:26px;line-height:1.6;margin:0;color:#6c3926}.fine-divider{margin:13px auto 17px;width:210px;display:flex;align-items:center;gap:14px;color:#91703c;font-size:17px}.fine-divider span{height:1px;flex:1;background:linear-gradient(90deg,transparent,#91703c)}.fine-divider span:last-child{transform:rotate(180deg)}
h2{font-family:'Aref Ruqaa',serif;font-size:29px;font-weight:400;margin:0 0 8px;line-height:1.8}.entry-prompt{font-size:20px;color:#775b40;margin:0 0 14px}.name-input-wrap{position:relative;margin:0 12px}.name-input-wrap input{width:100%;border:0;border-bottom:1px solid #74563d80;background:transparent;border-radius:0;text-align:center;color:#38261a;outline:0;padding:6px 24px 10px;font-family:'Aref Ruqaa',serif;font-size:26px;line-height:1.5;transition:box-shadow .3s,border-color .3s}.name-input-wrap input::placeholder{color:#987b57;font-size:23px;opacity:.85}.name-input-wrap input:focus{border-color:#aa7729;box-shadow:0 4px 9px -6px #bb8520}.quill-mark{position:absolute;left:0;width:24px;height:30px;bottom:8px;color:#987b57;pointer-events:none}.name-error{font-size:15px;min-height:23px;margin:5px 0 3px;color:#7e2530}.receive-button{position:relative;display:flex;gap:15px;align-items:center;justify-content:center;width:100%;min-height:54px;color:#f4dfb0;border:1px solid #4d141c;background:linear-gradient(110deg,#531821,#762735 55%,#59202a);font:23px 'Aref Ruqaa',serif;box-shadow:0 4px 8px #39121c35,inset 0 0 0 3px #c49c5d15;cursor:pointer;transition:filter .3s,transform .3s}.receive-button::before{content:'';position:absolute;inset:4px;border:1px solid #d3b57840;pointer-events:none}.receive-button svg{width:23px;height:23px}.receive-button:hover{filter:brightness(1.17);transform:translateY(-2px)}.receive-button:disabled{cursor:wait}.entry-footnote{font-size:15px;color:#8c714f;margin:17px 0 4px}.entry-seal{position:absolute;left:-27px;bottom:33px;transform:rotate(-17deg);width:64px!important;height:64px!important}
@media(max-width:600px){.entry-paper{padding:30px 30px 31px;width:min(410px,calc(100vw - 46px))}.entry-title{font-size:53px}.entry-subtitle{font-size:24px}h2{font-size:26px}.entry-seal{width:53px!important;height:53px!important;left:-17px;bottom:35px}.entry-prompt{font-size:19px}.entry-footnote{margin-top:14px}.fine-divider{margin:10px auto 13px}}
@media(max-height:740px) and (min-width:601px){.entry-paper{padding-top:22px;padding-bottom:25px}.entry-title{font-size:52px}.entry-prompt{margin-bottom:6px}.fine-divider{margin:7px auto 8px}.entry-footnote{margin-top:10px}}
</style>
