import { expect, test } from '../fixtures'

test('deduction tracker is reachable from the Records nav group', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Records' }).click()
  await page.getByRole('link', { name: /Deduction Tracker/i }).click()
  await page.waitForURL('**/deductions')
  await expect(page.getByRole('heading', { name: 'Deduction Tracker' })).toBeVisible()
})

test('deduction tracker shows totals, a per-buyer breakdown and a classified row table', async ({ page }) => {
  await page.goto('/deductions')
  await expect(page.getByText('Total deducted')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('Unexplained total')).toBeVisible()
  await expect(page.getByText('Unexplained Shortfall by Buyer')).toBeVisible()
  await expect(page.getByText(/Every flagged invoice \(\d+\)/)).toBeVisible()
  await expect(page.getByText(/TDS EXPLAINED|CREDIT NOTE EXPLAINED|UNEXPLAINED SHORTFALL|NARRATED DEDUCTION/).first()).toBeVisible()
})

test('deduction tracker switches supplier and reloads the table', async ({ page }) => {
  await page.goto('/deductions')
  await expect(page.getByText('Total deducted')).toBeVisible({ timeout: 10_000 })
  const select = page.locator('select').first()
  const options = await select.locator('option').allTextContents()
  test.skip(options.length < 2, 'only one supplier seeded')
  await select.selectOption({ index: 1 })
  await expect(page.getByText('Total deducted')).toBeVisible({ timeout: 10_000 })
})

test('deduction export CSV link points at the backend export endpoint', async ({ page }) => {
  await page.goto('/deductions')
  await expect(page.getByText('Total deducted')).toBeVisible({ timeout: 10_000 })
  const href = await page.getByRole('link', { name: /Export CSV/i }).getAttribute('href')
  expect(href).toContain('/api/')
  expect(href).toContain('deductions')
})
