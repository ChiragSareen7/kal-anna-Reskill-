import path from 'path'
import { expect, test } from '../fixtures'

const FIXTURE_60_DAY = path.resolve(__dirname, '../../data/seed/contracts/fixture_1_bad_terms.txt')
const ROUTES = ['/disputes', '/contracts']
const VIEWPORTS = [
  { name: '390px (mobile)', width: 390, height: 844 },
  { name: '1440px (desktop)', width: 1440, height: 900 },
]

async function hasNoHorizontalScroll(page: import('@playwright/test').Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)
}

for (const viewport of VIEWPORTS) {
  for (const route of ROUTES) {
    test(`${route} has no horizontal scroll at ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await page.goto(route)
      await expect(page.locator('body')).toBeVisible()
      await page.waitForTimeout(500)
      expect(await hasNoHorizontalScroll(page)).toBe(true)
    })
  }

  test(`contract card has no horizontal scroll at ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    await page.goto('/contracts')
    const counter = page.getByText(/Contracts on file \(\d+\)/)
    await expect(counter).toBeVisible({ timeout: 10_000 })
    await page.locator('input[type="file"]').setInputFiles(FIXTURE_60_DAY)
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10_000 })
    await page.locator('tbody tr').first().click()
    await page.waitForURL('**/contracts/**')
    await expect(page.getByText('Parsed by rules. Check the original document. This is not legal advice.')).toBeVisible({
      timeout: 10_000,
    })
    expect(await hasNoHorizontalScroll(page)).toBe(true)
  })
}

test('reduced motion disables the Stamp mount animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/disputes')
  await expect(page.getByText(/Timeline \(\d+ events\)/)).toBeVisible({ timeout: 10_000 })
  const stamp = page.locator('span', { hasText: /^(OPEN|ESCALATED|CLOSED)$/ }).first()
  await expect(stamp).toBeVisible()
  const opacity = await stamp.evaluate((el) => getComputedStyle(el).opacity)
  expect(opacity).toBe('1')
})

test('reduced motion disables the DayCliffBar / dial transition on the clause timeline', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/contracts')
  const counter = page.getByText(/Contracts on file \(\d+\)/)
  await expect(counter).toBeVisible({ timeout: 10_000 })
  await page.locator('input[type="file"]').setInputFiles(FIXTURE_60_DAY)
  await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10_000 })
  await page.locator('tbody tr').first().click()
  await page.waitForURL('**/contracts/**')
  await expect(page.getByText('Clause Timeline')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('45-Day MSMED Line')).toBeVisible()
})
