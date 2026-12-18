import { test } from 'node:test'
import assert from 'node:assert/strict'
import handler from '../../api/rsvp.ts'
const id = 'a1234567-1234-4234-8234-123456789abc'
const body = { name: 'كيرلس باسم', answer: 'yes', responseId: id }
async function invoke(changes = {}) {
  let status, data; const headers = {}
  const response = { setHeader(k, v) { headers[k] = v }, set statusCode(v) { status = v }, end(v) { data = JSON.parse(v) } }
  await handler({ method: 'POST', headers: { 'content-type': 'application/json', host: 'example.test', origin: 'https://example.test' }, body, ...changes }, response)
  return { status, data, headers }
}
test('proxy validates, protects secret, verifies receipts and fails closed', async () => {
  process.env.APPS_SCRIPT_URL = 'https://script.google.com/macros/s/test/exec'
  process.env.APPS_SCRIPT_SECRET = 'a'.repeat(64)
  const original = globalThis.fetch; let sent
  globalThis.fetch = async (url, options) => { sent = JSON.parse(options.body); return Response.json({ ok: true, responseId: id, answer: 'yes', timestamp: '2026-12-18 21:00:00' }) }
  try {
    assert.equal((await invoke()).status, 200)
    assert.equal(sent.secret, process.env.APPS_SCRIPT_SECRET)
    assert.equal(sent.name, body.name)
    assert.equal((await invoke()).data.secret, undefined)
    assert.equal((await invoke({ method: 'GET' })).status, 405)
    for (const change of [{ name: ' ' }, { name: 'a'.repeat(101) }, { answer: 'maybe' }, { answer: ['yes'] }, { responseId: '=1' }]) assert.equal((await invoke({ body: { ...body, ...change } })).status, 400)
    assert.equal((await invoke({ body: '{broken' })).status, 400)
    assert.equal((await invoke({ headers: { 'content-type': 'application/json', origin: 'https://evil.test', host: 'example.test' } })).status, 403)
    delete process.env.APPS_SCRIPT_SECRET
    assert.equal((await invoke()).status, 503)
    process.env.APPS_SCRIPT_SECRET = 'a'.repeat(64)
    for (const receipt of [{ ok: false }, { ok: true, responseId: 'wrong' }, { ok: true, responseId: id, answer: 'no' }, { ok: true, responseId: id, answer: 'yes', timestamp: 'invalid' }]) {
      globalThis.fetch = async () => Response.json(receipt)
      assert.equal((await invoke()).status, 502)
    }
    globalThis.fetch = async () => { throw new Error('timeout') }
    assert.equal((await invoke()).status, 502)
    globalThis.fetch = async () => new Response('<html>login</html>')
    assert.equal((await invoke()).status, 502)
  } finally { globalThis.fetch = original; delete process.env.APPS_SCRIPT_URL; delete process.env.APPS_SCRIPT_SECRET }
})
