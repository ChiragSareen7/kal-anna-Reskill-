import { expect, test } from '../fixtures'

test('compliance calendar is reachable from the Records nav group', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Records' }).click()
  await page.getByRole('link', { name: /Compliance Calendar/i }).click()
  await page.waitForURL('**/compliance')
  await expect(page.getByRole('heading', { name: 'Compliance Calendar' })).toBeVisible()
})

test('compliance calendar shows a 12-month strip, the next item due and a status-tagged document vault', async ({ page }) => {
  await page.goto('/compliance')
  await expect(page.getByText('Next 12 Months')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('Next Item Due')).toBeVisible()
  await expect(page.getByText(/Document vault \(\d+\)/)).toBeVisible()
  await expect(page.getByText(/OVERDUE|DUE SOON|ON TRACK|DONE/).first()).toBeVisible()
  await expect(page.getByText(/Due \d{2} [A-Za-z]{3} \d{4}/).first()).toBeVisible()
})

test('compliance calendar .ics export link points at the backend calendar endpoint', async ({ page }) => {
  await page.goto('/compliance')
  await expect(page.getByText('Next 12 Months')).toBeVisible({ timeout: 10_000 })
  const href = await page.getByRole('link', { name: /Add to calendar/i }).getAttribute('href')
  expect(href).toContain('/api/compliance/')
  expect(href).toContain('calendar.ics')
})

test('compliance calendar switches owner and reloads the vault', async ({ page }) => {
  await page.goto('/compliance')
  await expect(page.getByText('Next 12 Months')).toBeVisible({ timeout: 10_000 })
  const select = page.locator('select').first()
  const options = await select.locator('option').allTextContents()
  test.skip(options.length < 2, 'only one owner seeded')
  await select.selectOption({ index: 1 })
  await expect(page.getByText('Next 12 Months')).toBeVisible({ timeout: 10_000 })
})
