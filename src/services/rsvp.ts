export type RSVPAnswer = 'yes' | 'no'
export interface RSVPResponse { name: string; answer: RSVPAnswer }
export interface RSVPReceipt { ok: true; responseId: string; answer: RSVPAnswer; timestamp: string }
export const RESPONSE_ID_KEY = 'pa-jom-response-id'
export function startAnotherRegistration(): void {
  // Persist the new identity before returning to the name screen.
  localStorage.setItem(RESPONSE_ID_KEY, crypto.randomUUID())
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export function getResponseId(): string {
  const existing = localStorage.getItem(RESPONSE_ID_KEY)
  if (existing && UUID.test(existing)) return existing
  const id = crypto.randomUUID()
  localStorage.setItem(RESPONSE_ID_KEY, id)
  return id
}
export const rsvpService = {
  async submit(response: RSVPResponse): Promise<RSVPReceipt> {
    const responseId = getResponseId()
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 25_000)
    try {
      const result = await fetch('/api/rsvp', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...response, responseId }), signal: controller.signal,
      })
      const data = await result.json()
      if (!result.ok || data.ok !== true || data.responseId !== responseId || data.answer !== response.answer
        || typeof data.timestamp !== 'string' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(data.timestamp)) throw new Error('Submission not confirmed')
      return data
    } finally { clearTimeout(timer) }
  },
}
