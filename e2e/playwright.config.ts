import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './specs',
  timeout: 30_000,
  fullyParallel: false,
  // Multiple specs mutate the one shared demo.db (resets, uploads, new
  // dispute events) - run them one at a time so they never race each other.
  workers: 1,
  retries: 0,
  use: {
    baseURL: process.env.KAL_AANA_FRONTEND_URL ?? 'http://localhost:5173',
    screenshot: 'only-on-failure',
  },
})
