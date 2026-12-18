import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const source = readFileSync(new URL('../../google-apps-script/Code.gs', import.meta.url), 'utf8')
function harness() {
  const rows = []; let locked = false, released = 0, flushes = 0
  const range = (row, col, count = 1) => ({
    setValues(values) { assert.ok(locked); values.forEach((v, i) => { rows[row - 1 + i] ||= []; v.forEach((value, j) => rows[row - 1 + i][col - 1 + j] = value) }); return this },
    getValues() { return rows.slice(row - 1, row - 1 + count).map(r => r.slice(col - 1, col + 3)) },
    setNumberFormat() { return this },
    createTextFinder(id) { return { matchEntireCell() { return this }, matchCase() { return this }, useRegularExpression() { return this }, findNext() { const index = rows.findIndex((r, i) => i > 0 && r[3]?.toLowerCase() === id.toLowerCase()); return index < 0 ? null : { getRow: () => index + 1 } } } },
  })
  const sheet = { getLastRow: () => rows.length, getRange: range }
  const context = vm.createContext({
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: text => ({ text, setMimeType() { return this } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: key => key === 'SPREADSHEET_ID' ? 'test' : 's'.repeat(64) }) },
    Utilities: { DigestAlgorithm: { SHA_256: 'sha256' }, computeDigest: (_, text) => [...createHash('sha256').update(text).digest()], formatDate: (date, zone, pattern) => { assert.equal(zone, 'Africa/Cairo'); assert.equal(pattern, 'yyyy-MM-dd HH:mm:ss'); return '2026-12-18 21:00:00' } },
    LockService: { getScriptLock: () => ({ tryLock() { locked = true; return true }, releaseLock() { locked = false; released++ } }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: name => name === 'Responses' ? sheet : {} }), flush: () => flushes++ },
  })
  vm.runInContext(source, context)
  rows.push(Array.from(context.RESPONSE_HEADERS))
  const post = data => JSON.parse(context.doPost({ postData: { contents: JSON.stringify({ secret: 's'.repeat(64), ...data }) } }).text)
  return { context, rows, post, released: () => released, flushes: () => flushes }
}
test('Apps Script authenticates, validates, sanitizes, inserts and updates under lock', () => {
  const h = harness(), data = { name: '=IMPORTXML("evil")', answer: 'yes', responseId: 'a1234567-1234-4234-8234-123456789abc' }
  assert.equal(h.post({ ...data, secret: 'wrong' }).ok, false)
  assert.equal(h.post({ ...data, name: '   ' }).ok, false)
  assert.equal(h.post({ ...data, answer: 'maybe' }).ok, false)
  assert.equal(h.post({ ...data, responseId: 'bad' }).ok, false)
  const receipt = h.post(data)
  assert.equal(receipt.ok, true); assert.equal(h.rows.length, 2)
  assert.equal(h.rows[1][0], "'" + data.name); assert.equal(h.rows[1][1], 'هحضر')
  assert.equal(h.rows[1][2], '2026-12-18 21:00:00')
  assert.equal(h.post({ ...data, name: 'كيرلس باسم', answer: 'no' }).ok, true)
  assert.equal(h.rows.length, 2); assert.equal(h.rows[1][1], 'مش هقدر')
  assert.equal(h.released(), 2); assert.equal(h.flushes(), 2)
  for (const name of ['+1', '-1', '@SUM(A1)']) assert.ok(h.context.safeName(name).startsWith("'"))
  assert.equal(h.context.safeName('كيرلس'), 'كيرلس')
})
test('Apps Script releases lock after write failure and reports contention', () => {
  const h = harness(), data = { name: 'Mark', answer: 'yes', responseId: 'a1234567-1234-4234-8234-123456789abc' }
  h.context.SpreadsheetApp.flush = () => { throw new Error('write failed') }
  assert.equal(h.post(data).ok, false); assert.equal(h.released(), 1)
  h.context.LockService.getScriptLock = () => ({ tryLock: () => false })
  assert.equal(h.post(data).error, 'BUSY')
})
test('dashboard contains live formulas and a chart bound to summary cells', () => {
  const h = harness(); const formulas = [], chartRanges = []; let chartInserted = false
  const range = key => new Proxy({}, { get: (_, method) => (...args) => { if (method === 'setFormulas') formulas.push(...args[0].flat()); return range(key) } })
  const builder = new Proxy({}, { get: (_, method) => (...args) => { if (method === 'addRange') chartRanges.push(args[0]); return builder } })
  const sheet = { getRange: range, setColumnWidths() {}, getCharts: () => [], newChart: () => builder, insertChart() { chartInserted = true } }
  h.context.Charts = { ChartType: { PIE: 'pie' } }
  h.context.configureDashboard({ getSheetByName: () => sheet })
  assert.ok(formulas.includes('=COUNTA(Responses!D2:D)'))
  assert.ok(formulas.includes('=COUNTIF(Responses!B2:B,"هحضر")'))
  assert.ok(formulas.includes('=COUNTIF(Responses!B2:B,"مش هقدر")'))
  assert.ok(formulas.includes('=IFERROR(B3/B2,0)'))
  assert.equal(chartRanges.length, 1); assert.ok(chartInserted)
})

