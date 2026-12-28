import path from 'path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '../fixtures'

const FIXTURE_60_DAY = path.resolve(__dirname, '../../data/seed/contracts/fixture_1_bad_terms.txt')

/** Step 8: axe-core against each of Round 3's new routes. Zero critical or
 * serious violations - moderate/minor findings on third-party-styled
 * controls (native <select>, <input type="file">) are out of scope for a
 * hackathon demo and not checked here. */
function assertNoCriticalOrSerious(violations: { id: string; impact?: string | null }[]) {
  const bad = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
  expect(bad, `critical/serious axe violations: ${bad.map((v) => v.id).join(', ')}`).toEqual([])
}

test.beforeEach(async ({ page }) => {
  // Stamp and DayCliffBar animate in on mount; axe can scan mid-fade and
  // misread a transiently lower-opacity colour as a contrast failure.
  // Reduced motion (which both components already respect) removes that
  // animation entirely, which doubles as this round's reduced-motion check.
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test('disputes page has no critical or serious accessibility violations', async ({ page }) => {
  await page.goto('/disputes')
  await expect(page.getByText(/Timeline \(\d+ events\)/)).toBeVisible({ timeout: 10_000 })
  const results = await new AxeBuilder({ page }).analyze()
  assertNoCriticalOrSerious(results.violations)
})

test('contract vault page has no critical or serious accessibility violations', async ({ page }) => {
  await page.goto('/contracts')
  await expect(page.getByText(/Contracts on file \(\d+\)/)).toBeVisible({ timeout: 10_000 })
  const results = await new AxeBuilder({ page }).analyze()
  assertNoCriticalOrSerious(results.violations)
})

test('contract card page has no critical or serious accessibility violations', async ({ page }) => {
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
  const results = await new AxeBuilder({ page }).analyze()
  assertNoCriticalOrSerious(results.violations)
})
