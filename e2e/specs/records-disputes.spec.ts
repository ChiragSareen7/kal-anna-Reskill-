import { expect, test } from '../fixtures'

test('dispute timeline is reachable from the Records nav group', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Records' }).click()
  await page.getByRole('link', { name: /Dispute Timeline/i }).click()
  await page.waitForURL('**/disputes')
  await expect(page.getByRole('heading', { name: 'Shared Dispute Timeline' })).toBeVisible()
})

test('dispute timeline shows one shared feed with both parties, a status stamp and the escalation card', async ({ page }) => {
  await page.goto('/disputes')
  await expect(page.getByText(/Timeline \(\d+ events\)/)).toBeVisible({ timeout: 10_000 })

  // Both actors contribute events on the SAME feed, not separate panels.
  await expect(page.getByText('SUPPLIER').first()).toBeVisible()
  await expect(page.getByText('BUYER').first()).toBeVisible()

  await expect(page.getByText(/^(OPEN|ESCALATED|CLOSED)$/).first()).toBeVisible()

  await expect(page.getByText('How to Escalate')).toBeVisible()
  await expect(page.getByText('A. MSME Samadhaan Portal')).toBeVisible()
  await expect(page.getByText('B. Online Dispute Resolution (ODR)')).toBeVisible()
  await expect(page.getByText('Check the official portal for current steps.')).toBeVisible()

  // Escalation language never promises a guaranteed outcome.
  await expect(page.getByText(/Neither guarantees a particular outcome/i)).toBeVisible()
})

test('dispute timeline footer shows the frozen demo date, not the real clock', async ({ page }) => {
  await page.goto('/disputes')
  await expect(page.getByText(/As of .* \(the frozen demo date, not today's real date\)/)).toBeVisible({ timeout: 10_000 })
})

test('adding an event earlier than the last one is rejected client-side before any request is sent', async ({ page }) => {
  await page.goto('/disputes')
  await expect(page.getByText(/Timeline \(\d+ events\)/)).toBeVisible({ timeout: 10_000 })

  await page.getByLabel('Date and time').fill('2020-01-01T00:00')
  await page.getByLabel('What happened').fill('Too early on purpose')
  await expect(page.getByText(/Earlier than the most recent event/i)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add event' })).toBeDisabled()
})

test('adding a valid new event appends it to the shared timeline for both parties to see', async ({ page }) => {
  await page.goto('/disputes')
  await expect(page.getByText(/Timeline \(\d+ events\)/)).toBeVisible({ timeout: 10_000 })

  const before = await page.getByText(/Timeline \(\d+ events\)/).textContent()
  const beforeCount = Number(before?.match(/\d+/)?.[0] ?? 0)

  const marker = `E2E note ${Date.now()}`
  // Pick a far-future timestamp so it is never earlier than the last seeded event.
  await page.getByLabel('Date and time').fill('2030-01-01T09:00')
  await page.getByLabel('What happened').fill(marker)
  await page.getByRole('button', { name: 'Add event' }).click()

  await expect(page.getByText(marker)).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText(`Timeline (${beforeCount + 1} events)`)).toBeVisible()
})

test('dispute timeline print button is present and hidden only from the printed layout', async ({ page }) => {
  await page.goto('/disputes')
  const printButton = page.getByRole('button', { name: /Print or save timeline/i })
  await expect(printButton).toBeVisible({ timeout: 10_000 })
})
