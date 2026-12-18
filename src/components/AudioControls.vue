<script setup lang="ts">
defineProps<{ enabled: boolean }>()
defineEmits<{ toggle: [] }>()
</script>
<template>
  <button class="audio-control" :aria-label="enabled ? 'إيقاف الصوت' : 'تشغيل الصوت'" :aria-pressed="enabled" @click="$emit('toggle')">
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><template v-if="enabled"><path d="M15 8q4 4 0 8M18 5q7 7 0 14" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></template><path v-else d="M16 9l5 6m0-6l-5 6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg><span>{{ enabled ? 'الصوت مفعّل' : 'تشغيل الصوت' }}</span>
  </button>
</template>
<style scoped>.audio-control{display:flex;align-items:center;gap:9px;background:transparent;border:1px solid #c5a05a38;border-radius:2px;color:#c9b895;padding:7px 12px;cursor:pointer;font-family:'Amiri',serif;font-size:15px;line-height:1.5;transition:border-color .3s,background .3s}.audio-control svg{width:18px;height:18px}.audio-control:hover{background:#c5a05a10;border-color:#c5a05a88}@media(max-width:600px){.audio-control{padding:8px 10px}.audio-control span{display:none}.audio-control svg{width:20px;height:20px}}</style>
