import { ref } from 'vue'
import { rsvpService, startAnotherRegistration, type RSVPAnswer } from '../services/rsvp'
export type Scene = 'INTRO' | 'NAME_ENTRY' | 'OWL_DELIVERY' | 'ENVELOPE' | 'OPENING' | 'WRITING' | 'COMPLETED' | 'RSVP'
export function useInvitation() {
  const scene = ref<Scene>('INTRO'), visitorName = ref(''), response = ref<RSVPAnswer | null>(null)
  const submitting = ref(false), submissionError = ref(''), pendingAnswer = ref<RSVPAnswer | null>(null)
  function submitName(name: string) {
    const clean = name.trim().replace(/\s+/g, ' ')
    if (!clean || scene.value !== 'NAME_ENTRY') return
    visitorName.value = clean; response.value = null; submissionError.value = ''; pendingAnswer.value = null; scene.value = 'OWL_DELIVERY'
  }
  function delivered() { if (scene.value === 'OWL_DELIVERY') scene.value = 'ENVELOPE' }
  function openEnvelope() { if (scene.value === 'ENVELOPE') scene.value = 'OPENING' }
  function finishOpening() { if (scene.value === 'OPENING') scene.value = 'WRITING' }
  function finishWriting() { if (scene.value === 'WRITING') scene.value = 'COMPLETED' }
  async function answer(value: RSVPAnswer) {
    if (submitting.value || !['COMPLETED', 'RSVP'].includes(scene.value) || (response.value === value && !submissionError.value)) return false
    submitting.value = true; submissionError.value = ''; pendingAnswer.value = value
    try {
      await rsvpService.submit({ name: visitorName.value, answer: value })
      response.value = value; scene.value = 'RSVP'; return true
    } catch { submissionError.value = 'حصلت مشكلة في تسجيل ردك، جرب تاني'; return false }
    finally { submitting.value = false }
  }
  function replay() { if (!visitorName.value || submitting.value) return; response.value = null; submissionError.value = ''; scene.value = 'OWL_DELIVERY' }
  function changeName() { if (submitting.value) return; response.value = null; submissionError.value = ''; visitorName.value = ''; scene.value = 'NAME_ENTRY' }
  function registerAnother() {
    if (submitting.value) return
    try { startAnotherRegistration(); changeName() }
    catch { submissionError.value = 'تعذر بدء تسجيل جديد، اسمح بتخزين بيانات الموقع وحاول تاني' }
  }
  return { scene, visitorName, response, submitting, submissionError, pendingAnswer, submitName, delivered, openEnvelope, finishOpening, finishWriting, answer, replay, changeName, registerAnother }
}
