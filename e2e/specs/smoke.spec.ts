import { expect, test } from '../fixtures'

const MARKETING_ROUTES = ['/', '/suppliers', '/for-cfos']

const APP_ROUTES = [
  '/onboard',
  '/upload',
  '/control-center',
  '/buyer-center',
  '/supplier',
  '/quote',
  '/pre-po',
  '/leaderboard',
  '/cfo',
  '/early-pay',
  '/payout',
  '/badge',
  '/method',
  '/deductions',
  '/compliance',
]

test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  ;(test.info() as any).consoleErrors = errors
})

for (const route of [...MARKETING_ROUTES, ...APP_ROUTES]) {
  test(`route ${route} renders without console errors`, async ({ page }) => {
    await page.goto(route)
    await expect(page.locator('body')).toBeVisible()
    await page.waitForTimeout(400)
  })
}

test('fictional demo data footer is present on landing', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('footer')).toContainText(/fictional demo data/i)
})

test('the Kal Aana flip: upload hero sample moves the score', async ({ page }) => {
  await page.goto('/upload')
  await page.getByRole('button', { name: /reset demo/i }).click()
  // Reset triggers a full page reload to "/" ~600ms after the request
  // completes - wait for that reload to actually land before navigating
  // away again, instead of racing it with a fixed sleep.
  await page.waitForURL('**/', { timeout: 10_000 })

  await page.goto('/upload')
  await page.getByRole('button', { name: /load hero sample/i }).click()
  await expect(page.getByText(/invoices and/i)).toBeVisible({ timeout: 10_000 })
  await page.getByRole('button', { name: /run reconciliation/i }).click()
  await page.waitForURL('**/reconcile', { timeout: 10_000 })
  await expect(page.getByText(/matched/i).first()).toBeVisible()

  await page.goto('/supplier')
  await expect(page.getByText('ESTABLISHED')).toBeVisible({ timeout: 10_000 })
})

test('buyer leaderboard shows multiple buyers ranked', async ({ page }) => {
  await page.goto('/leaderboard')
  await expect(page.getByText('Apex Auto OEM')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('Varun Precision')).toBeVisible()
})

test('control center shows a multi-buyer supplier overview', async ({ page }) => {
  await page.goto('/control-center')
  await expect(page.getByText('Your buyers')).toBeVisible({ timeout: 10_000 })
})

test('buyer center shows a multi-supplier overview with tax figures', async ({ page }) => {
  await page.goto('/buyer-center')
  await expect(page.getByText('Your suppliers')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('Tax deferred (43B(h)/37(2)(g))')).toBeVisible()
})

test('deduction tracker shows a classified shortfall with its explanation', async ({ page }) => {
  await page.goto('/deductions')
  await expect(page.getByText('Unexplained total')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText(/TDS EXPLAINED|CREDIT NOTE EXPLAINED|UNEXPLAINED SHORTFALL|NARRATED DEDUCTION/).first()).toBeVisible()
})

test('compliance calendar shows a status-tagged item and the document vault', async ({ page }) => {
  await page.goto('/compliance')
  await expect(page.getByText(/Document vault/i)).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText(/OVERDUE|DUE SOON|ON TRACK|DONE/).first()).toBeVisible()
})

test('unified top nav dropdowns reach every section', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Supplier' }).click()
  await page.getByRole('link', { name: /Control Center/i }).click()
  await page.waitForURL('**/control-center')

  await page.getByRole('button', { name: 'Buyer CFO' }).click()
  await page.getByRole('link', { name: /Buyer Center/i }).click()
  await page.waitForURL('**/buyer-center')

  await page.getByRole('button', { name: 'Records' }).click()
  await page.getByRole('link', { name: /Deduction Tracker/i }).click()
  await page.waitForURL('**/deductions')

  await page.getByRole('button', { name: 'Records' }).click()
  await page.getByRole('link', { name: /Compliance Calendar/i }).click()
  await page.waitForURL('**/compliance')
})
