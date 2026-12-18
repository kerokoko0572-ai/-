import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { invitation } from '../src/data/invitation.ts'
mkdirSync('artifacts/writing-review', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  await Promise.all([320,375,390,430,768,1440].map(async width => {
    const page = await browser.newPage({ viewport: { width, height: 1000 } })
    const errors = []; page.on('pageerror', e => errors.push(e.message))
    await page.goto('http://localhost:5173/')
    await page.locator('#visitor-name').fill('كيرلس باسم')
    await page.locator('#visitor-name').press('Enter')
    await page.locator('[data-scene="OWL_DELIVERY"]').waitFor()
    await page.locator('.skip-control').click()
    await page.locator('.magical-envelope').click()
    await page.locator('[data-scene="WRITING"]').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const sampling = page.evaluate(async () => {
      const samples = []; const end = performance.now() + 22000
      while (performance.now() < end && document.querySelector('.writing-wand')) {
        const wand = document.querySelector('.writing-wand')
        const matrix = new DOMMatrix(getComputedStyle(wand).transform)
        const rects = [...document.querySelectorAll('clipPath[id$="-gold"] rect')]
        const active = rects.findLast(r => +r.getAttribute('width') > 0)
        if (active) {
          const x = +active.getAttribute('x'), y = +active.getAttribute('y'), w = +active.getAttribute('width'), h = +active.getAttribute('height')
          if (matrix.f >= y && matrix.f <= y+h) samples.push(Math.min(Math.abs(matrix.e-x),Math.abs(matrix.e-x-w)))
        }
        await new Promise(r => setTimeout(r, 45))
      }
      return samples
    })
    for (let frame = 1; frame <= 4; frame++) {
      await page.waitForTimeout(4000)
      if (width === 1440) await page.screenshot({path:`artifacts/writing-review/1440-sequence-${frame}.png`,fullPage:true})
      if (width === 430 && frame === 2) {
        await page.setViewportSize({width:768,height:1000})
        await page.waitForTimeout(250)
        await page.setViewportSize({width,height:1000})
      }
    }
    await page.screenshot({path:`artifacts/writing-review/${width}-writing.png`,fullPage:true})
    await page.locator('[data-scene="COMPLETED"]').waitFor({timeout:30000})
    const samples = await sampling
    assert.ok(samples.length > 50)
    assert.ok(samples.filter(e => e < 2.5).length / samples.length > .85, `${width}: wand boundary`)
    assert.deepEqual(await page.locator('.ink-permanent .letter-body').allTextContents(), invitation.body)
    const layout = await page.evaluate(() => {
      const paper = document.querySelector('.parchment-letter').getBoundingClientRect()
      return { overflow: document.documentElement.scrollWidth > innerWidth, paragraphs: [...document.querySelectorAll('.ink-permanent .letter-body')].map(p => {
        const r = p.getBoundingClientRect(), s = getComputedStyle(p)
        return {right:r.right,bottom:r.bottom,align:s.textAlign,margin:parseFloat(s.marginBottom),paperBottom:paper.bottom}
      }) }
    })
    assert.equal(layout.overflow,false)
    for (const p of layout.paragraphs) { assert.equal(p.align,'right'); assert.ok(p.margin >=20); assert.ok(p.bottom < p.paperBottom) }
    assert.equal(new Set(layout.paragraphs.map(p=>p.right)).size,1)
    assert.deepEqual(errors,[])
    await page.screenshot({path:`artifacts/writing-review/${width}-completed.png`,fullPage:true})
    console.log(`${width}px: complete animation, wand alignment, exact paragraphs and layout passed (${samples.length} frames)`)
    await page.close()
  }))
} finally { await browser.close() }
