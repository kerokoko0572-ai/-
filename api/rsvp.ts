import type { IncomingMessage, ServerResponse } from 'node:http'

export const config = { maxDuration: 30 }
type Request = IncomingMessage & { body?: unknown }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export default async function handler(req: Request, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  const send = (status: number, data: unknown) => { res.statusCode = status; res.end(JSON.stringify(data)) }
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(405, { ok: false, error: 'METHOD_NOT_ALLOWED' }) }
  if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { ok: false, error: 'JSON_REQUIRED' })
  if (req.headers.origin) {
    try { if (new URL(req.headers.origin).host !== req.headers.host) return send(403, { ok: false, error: 'ORIGIN_REJECTED' }) }
    catch { return send(403, { ok: false, error: 'ORIGIN_REJECTED' }) }
  }
  let data: Record<string, unknown>
  try {
    if (Number(req.headers['content-length'] || 0) > 4096 || JSON.stringify(req.body ?? '').length > 4096) throw new Error()
    data = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error()
  } catch { return send(400, { ok: false, error: 'INVALID_BODY' }) }
  const name = typeof data.name === 'string' ? data.name.trim().replace(/\s+/g, ' ') : ''
  const { answer, responseId } = data
  if (!name || name.length > 100 || /[\u0000-\u001f\u007f]/.test(name) || (answer !== 'yes' && answer !== 'no')
    || typeof responseId !== 'string' || !UUID.test(responseId)) return send(400, { ok: false, error: 'INVALID_RESPONSE' })
  const url = process.env.APPS_SCRIPT_URL
  const secret = process.env.APPS_SCRIPT_SECRET
  if (!url || !secret || secret.length < 32 || !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)) return send(503, { ok: false, error: 'NOT_CONFIGURED' })
  try {
    const result = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, answer, responseId, secret }),
      signal: AbortSignal.timeout(20_000), redirect: 'follow',
    })
    if (!result.ok) throw new Error()
    const saved = await result.json()
    if (saved.ok !== true || saved.responseId !== responseId || saved.answer !== answer
      || typeof saved.timestamp !== 'string' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(saved.timestamp)) throw new Error()
    return send(200, { ok: true, responseId, answer, timestamp: saved.timestamp })
  } catch { return send(502, { ok: false, error: 'SHEETS_UNAVAILABLE' }) }
}
