import { test, expect } from '@playwright/test'

test('verified save, retry, duplicate prevention and another person', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const requests: { name: string; answer: string; responseId: string }[] = []
  let fail = true
  let release: (() => void) | undefined
  await page.route('**/api/rsvp', async route => {
    const data = route.request().postDataJSON()
    requests.push(data)
    await new Promise<void>(resolve => { release = resolve })
    await route.fulfill({ status: fail ? 502 : 200, json: fail ? { ok: false } : { ok: true, responseId: data.responseId, answer: data.answer, timestamp: '2026-12-19 12:00:00' } })
  })
  async function open(name: string) {
    await page.locator('#visitor-name').fill(name)
    await page.locator('#visitor-name').press('Enter')
    await page.locator('.magical-envelope').click()
    await expect(page.locator('.invitation-world')).toHaveAttribute('data-scene', 'COMPLETED')
  }
  await page.goto('/')
  await open('اختبار تسجيل عربي')
  expect(requests).toHaveLength(0)
  await expect(page.locator('.privacy-notice')).toContainText('مع منظمي المؤتمر')
  await page.getByRole('button', {name:'هحضر ⚡',exact:true}).click()
  await expect(page.locator('.submission-loading')).toHaveText('✦ جاري تسجيل ردك...')
  await expect(page.locator('.rsvp-buttons button').first()).toBeDisabled()
  await expect(page.locator('.rsvp-buttons button').last()).toBeDisabled()
  expect(requests).toHaveLength(1)
  await expect(page.locator('.world-celebrating')).toHaveCount(0)
  release!()
  await expect(page.locator('.submission-error')).toContainText('حصلت مشكلة في تسجيل ردك، جرب تاني')
  await expect(page.locator('.world-celebrating')).toHaveCount(0)
  fail = false
  await page.getByRole('button', {name:'إعادة المحاولة',exact:true}).click()
  await expect.poll(() => requests.length).toBe(2)
  release!()
  await expect(page.locator('.rsvp-message')).toContainText('تم تأكيد حضورك')
  expect(requests[0]!.responseId).toBe(requests[1]!.responseId)
  await page.getByRole('button', {name:'مش هقدر 🦉',exact:true}).click()
  await expect.poll(() => requests.length).toBe(3)
  release!()
  await expect(page.locator('.rsvp-message')).toContainText('هنفتقدك')
  expect(requests[2]!.responseId).toBe(requests[0]!.responseId)
  await page.getByRole('button', {name:'تسجيل شخص آخر',exact:true}).click()
  await open('Another Visitor')
  await page.getByRole('button', {name:'هحضر ⚡',exact:true}).click()
  await expect.poll(() => requests.length).toBe(4)
  release!()
  await expect(page.locator('.rsvp-message')).toContainText('Another Visitor')
  expect(requests[3]!.responseId).not.toBe(requests[0]!.responseId)
  expect(requests[3]!.responseId).toMatch(/^[a-f0-9-]{36}$/)
  expect(requests.every(request => !('secret' in request))).toBe(true)
})
