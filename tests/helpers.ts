import { expect, test as base, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { invitation } from '../src/data/invitation'

interface Diagnostics { errors: string[]; external: string[]; writes: string[] }

export const test = base.extend<{ diagnostics: Diagnostics }>({
  diagnostics: [async ({ page }, use) => {
    const diagnostics: Diagnostics = { errors: [], external: [], writes: [] }
    page.on('pageerror', (error) => diagnostics.errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') diagnostics.errors.push(message.text())
    })
    await page.route('**/*', (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
        diagnostics.external.push(request.url())
        return route.abort()
      }
      if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method())) diagnostics.writes.push(request.url())
      if (url.pathname === '/api/rsvp') {
        const data = request.postDataJSON()
        return route.fulfill({ json: { ok: true, responseId: data.responseId, answer: data.answer, timestamp: '2026-12-18 21:00:00' } })
      }
      return route.continue()
    })
    await use(diagnostics)
    expect(diagnostics.external, 'All artwork, fonts and code must be served locally').toEqual([])
    expect(diagnostics.writes.every(url => new URL(url).pathname === '/api/rsvp'), 'Only the RSVP proxy receives submissions').toBe(true)
    expect(diagnostics.errors, 'Browser console and page errors').toEqual([])
  }, { auto: true }],
})

export { expect }
export const scene = (page: Page) => page.locator('.invitation-world')
export const waitScene = (page: Page, value: string, timeout = 8_000) =>
  expect(scene(page)).toHaveAttribute('data-scene', value, { timeout })

export async function screenshot(page: Page, name: string) {
  const currentScene = await scene(page).getAttribute('data-scene')
  if (currentScene !== 'WRITING') {
    // Wait for actual finite entrances, including the 1.1s scene arrival and
    // completed-letter RSVP reveal. Infinite candle/flame animations keep moving.
    // The envelope's 0.85s GSAP landing finishes within its scene entrance.
    await page.evaluate(async () => {
      const entrances = document.getAnimations().filter((animation) =>
        animation.playState === 'running'
        && Number.isFinite(animation.effect?.getTiming().iterations ?? Infinity))
      await Promise.all(entrances.map((animation) => animation.finished.catch(() => undefined)))
    })
  }
  const directory = resolve('artifacts/screenshots')
  mkdirSync(directory, { recursive: true })
  await page.screenshot({ path: resolve(directory, `${name}.png`), fullPage: true })
}

export async function start(page: Page) {
  await page.goto('/')
  await waitScene(page, 'NAME_ENTRY')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('#visitor-name')).toBeVisible()
  expect(await page.evaluate(() => document.fonts.check('32px "Noto Sans Coptic"'))).toBe(true)
}

export async function assertNoHorizontalOverflow(page: Page) {
  const sizes = await page.evaluate(() => ({
    viewport: innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }))
  expect(sizes.document, 'Document must fit the viewport').toBeLessThanOrEqual(sizes.viewport)
  expect(sizes.body, 'Body must fit the viewport').toBeLessThanOrEqual(sizes.viewport)
}

export async function assertOriginalContent(page: Page, name: string) {
  const content = page.locator('.ink-permanent')
  await expect(content.locator('.letter-title')).toHaveText(invitation.title)
  await expect(content.locator('.letter-subtitle')).toHaveText(invitation.subtitle)
  await expect(content.locator('.letter-crown')).toHaveText(invitation.decoration)
  await expect(content.locator('[data-visitor-name]')).toHaveText(name)
  await expect(content.locator('.letter-greeting')).toHaveText(`عزيزي الشماس / ه ${name}،`)
  await expect(content.locator('.letter-body')).toHaveText(invitation.body)
  await expect(content.locator('.letter-date')).toHaveText(invitation.dates)
  await expect(content).toContainText(invitation.days)
  await expect(content).toContainText(invitation.location)
  await expect(content).toContainText(invitation.bring)
  await expect(content).toContainText(invitation.closing)
  await expect(content).toContainText(invitation.signature)
  await expect(page.locator('[contenteditable="true"]')).toHaveCount(0)
  await expect(content).toHaveCSS('clip-path', 'none')
}

/** Samples the real rendered mask boundary, independently of GSAP internals. */
export async function sampleWandSynchronization(page: Page, duration = 3_600) {
  return page.evaluate(async (milliseconds) => {
    const samples: { error: number; line: number; x: number; y: number }[] = []
    const end = performance.now() + milliseconds
    while (performance.now() < end) {
      await new Promise((resolve) => setTimeout(resolve, 65))
      const wand = document.querySelector<HTMLElement>('.writing-wand')
      const clip = document.querySelector<SVGClipPathElement>('.ink-mask-defs clipPath[id$="-gold"]')
      if (!wand || !clip || Number(getComputedStyle(wand).opacity) < 0.95) continue
      const point = new DOMMatrix(getComputedStyle(wand).transform)
      const rects = Array.from(clip.querySelectorAll('rect'))
      const index = rects.findLastIndex((rect) => Number(rect.getAttribute('width')) > 1)
      const rect = rects[index]
      if (!rect) continue
      const x = Number(rect.getAttribute('x')), y = Number(rect.getAttribute('y'))
      const width = Number(rect.getAttribute('width')), height = Number(rect.getAttribute('height'))
      // Interline lifts intentionally leave the text while the prior ink dries.
      if (point.f < y || point.f > y + height) continue
      samples.push({ error: Math.min(Math.abs(point.e - x), Math.abs(point.e - x - width)), line: index, x: point.e, y: point.f })
    }
    return samples
  }, duration)
}

export function assertWandSamples(samples: Awaited<ReturnType<typeof sampleWandSynchronization>>) {
  expect(samples.length, 'Enough real writing frames should be sampled').toBeGreaterThan(12)
  const synchronized = samples.filter((sample) => sample.error < 2.5)
  expect(synchronized.length / samples.length, 'The tip must track the actual ink boundary').toBeGreaterThan(0.9)
  expect(new Set(samples.map((sample) => sample.line)).size, 'The wand must travel between measured lines').toBeGreaterThan(1)
}

export async function assertButtonBounds(page: Page) {
  const boxes = await page.locator('.rsvp-buttons button').evaluateAll((buttons) => buttons.map((button) => {
    const rect = button.getBoundingClientRect()
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, viewport: innerWidth }
  }))
  expect(boxes).toHaveLength(2)
  for (const box of boxes) {
    expect(box.left).toBeGreaterThanOrEqual(0)
    expect(box.right).toBeLessThanOrEqual(box.viewport)
  }
  const [a, b] = boxes
  const overlap = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left))
    * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
  expect(overlap, 'RSVP buttons must never overlap').toBe(0)
}
