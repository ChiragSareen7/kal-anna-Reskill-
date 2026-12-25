import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './specs',
  timeout: 30_000,
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: process.env.KAL_AANA_FRONTEND_URL ?? 'http://localhost:5173',
    screenshot: 'only-on-failure',
  },
})
