import {
  test, expect, waitScene, start, screenshot, assertNoHorizontalOverflow,
  assertOriginalContent, assertButtonBounds,
} from './helpers'

test('reduced-motion mobile, tablet and narrow layouts support English and 100-character names', async ({ page }) => {
  await start(page)
  await screenshot(page, 'mobile-name-entry')
  await assertNoHorizontalOverflow(page)
  const name = 'Mark Anthony'
  await page.locator('#visitor-name').fill(name)
  await page.locator('#visitor-name').press('Enter')
  await waitScene(page, 'ENVELOPE')
  await expect(page.locator('.mail-name')).toHaveText(name)
  await screenshot(page, 'mobile-personalized-envelope')
  await page.locator('.magical-envelope').click()
  await waitScene(page, 'COMPLETED')
  await expect(page.locator('.writing-wand')).toHaveCount(0)
  await assertOriginalContent(page, name)
  await assertNoHorizontalOverflow(page)
  await assertButtonBounds(page)
  await screenshot(page, 'mobile-completed-invitation')
  await page.getByRole('button', { name: 'هحضر ⚡', exact: true }).click()
  await expect(page.locator('.rsvp-message')).toHaveText(`تم تأكيد حضورك يا ${name}! ✨ منتظرينك`)

  await page.setViewportSize({ width: 320, height: 720 })
  await assertNoHorizontalOverflow(page)
  await assertButtonBounds(page)
  await page.setViewportSize({ width: 768, height: 1024 })
  await assertNoHorizontalOverflow(page)
  await assertButtonBounds(page)
  await screenshot(page, 'tablet-completed-invitation')

  await page.setViewportSize({ width: 320, height: 720 })
  const longNames = [
    { label: 'arabic', value: 'م'.repeat(100) },
    { label: 'english', value: 'Christopher'.repeat(10).slice(0, 100) },
  ]
  for (const longName of longNames) {
    await page.getByRole('button', { name: 'تغيير الاسم', exact: true }).click()
    await waitScene(page, 'NAME_ENTRY')
    await page.locator('#visitor-name').fill(longName.value)
    await page.locator('#visitor-name').press('Enter')
    await waitScene(page, 'ENVELOPE')
    await expect(page.locator('.mail-name')).toHaveText(longName.value)
    await assertNoHorizontalOverflow(page)
    const address = await page.locator('.mail-address').boundingBox()
    const envelope = await page.locator('.magical-envelope').boundingBox()
    expect(address, 'Personalized address should render').not.toBeNull()
    expect(envelope, 'Envelope should render').not.toBeNull()
    expect(address!.y + address!.height, 'Long names should remain on the envelope').toBeLessThanOrEqual(envelope!.y + envelope!.height + 4)
    await page.locator('.magical-envelope').click()
    await waitScene(page, 'COMPLETED')
    await assertOriginalContent(page, longName.value)
    await assertNoHorizontalOverflow(page)
    await assertButtonBounds(page)
    const nameBounds = await page.locator('.ink-permanent [data-visitor-name]').evaluate((element) => {
      const range = document.createRange(); range.selectNodeContents(element)
      return Array.from(range.getClientRects()).map((rect) => ({ left: rect.left, right: rect.right, viewport: innerWidth }))
    })
    for (const bound of nameBounds) {
      expect(bound.left).toBeGreaterThanOrEqual(0)
      expect(bound.right).toBeLessThanOrEqual(bound.viewport)
    }
    await screenshot(page, `mobile-320-long-${longName.label}-name`)
  }
})
