import fs from 'fs'
import path from 'path'
import { expect, test } from '../fixtures'

const FIXTURE_60_DAY = path.resolve(__dirname, '../../data/seed/contracts/fixture_1_bad_terms.txt')

test('contract vault is reachable from the Records nav group', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Records' }).click()
  await page.getByRole('link', { name: /Contract Vault/i }).click()
  await page.waitForURL('**/contracts')
  await expect(page.getByRole('heading', { name: 'Contract Vault' })).toBeVisible()
})

test('uploading the 60-day fixture raises the statutory-cap flag with its source sentence and the legal disclaimer', async ({ page }) => {
  await page.goto('/contracts')
  const counter = page.getByText(/Contracts on file \(\d+\)/)
  await expect(counter).toBeVisible({ timeout: 10_000 })
  // The heading shows "(0)" as a loading placeholder before the real count
  // arrives - wait for the owner/contracts fetches to actually settle so
  // "before" reflects the true count, not the placeholder.
  await page.waitForLoadState('networkidle')

  const before = await counter.textContent()
  const beforeCount = Number(before?.match(/\d+/)?.[0] ?? 0)

  await page.locator('input[type="file"]').setInputFiles(FIXTURE_60_DAY)
  await expect(page.getByText(`Contracts on file (${beforeCount + 1})`)).toBeVisible({ timeout: 10_000 })

  // The new contract is the most recently uploaded - open it.
  await page.locator('tbody tr').first().click()
  await page.waitForURL('**/contracts/**')

  // The required "not legal advice" disclaimer, present on every contract card.
  await expect(page.getByText('Parsed by rules. Check the original document. This is not legal advice.')).toBeVisible({
    timeout: 10_000,
  })

  // The 60-day payment term above the 45-day MSMED cap is flagged.
  const flagCard = page.locator('div', { hasText: 'Above the 45-day limit in the MSMED Act' }).last()
  await expect(flagCard).toBeVisible()

  // Clicking "View source" on that specific flag shows the exact sentence it came from.
  await flagCard.getByRole('button', { name: /View source/i }).click()
  await expect(flagCard.getByText('Buyer shall pay Supplier within 60 days from the date of invoice.')).toBeVisible()
})

test('uploading an unsupported file type is rejected client-side with a readable message, before any upload', async ({ page }) => {
  await page.goto('/contracts')
  const counter = page.getByText(/Contracts on file \(\d+\)/)
  await expect(counter).toBeVisible({ timeout: 10_000 })
  await page.waitForLoadState('networkidle')
  const before = await counter.textContent()

  const tmpFile = path.resolve(__dirname, 'tmp-bad-ext.exe')
  fs.writeFileSync(tmpFile, 'not a contract')
  try {
    await page.locator('input[type="file"]').setInputFiles(tmpFile)
    await expect(page.getByText('Only .txt, .md and .pdf files are accepted.')).toBeVisible()
    // The contract count must not have changed - nothing was sent to the server.
    await expect(counter).toHaveText(before ?? '')
  } finally {
    fs.unlinkSync(tmpFile)
  }
})
