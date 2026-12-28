import { test as base, expect } from '@playwright/test'

/** Every spec in this suite imports `test`/`expect` from here instead of
 * directly from @playwright/test. It blocks any request that isn't to
 * localhost/127.0.0.1 (the dev frontend and backend) before the page can
 * make it - the practical equivalent of running the whole suite with the
 * machine's network disabled, proving the app has no real dependency on
 * the outside world (Google Fonts included - it just falls back to a
 * system font, which no test asserts against). */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('**/*', (route) => {
      const hostname = new URL(route.request().url()).hostname
      if (hostname === 'localhost' || hostname === '127.0.0.1') return route.continue()
      return route.abort('internetdisconnected')
    })
    await use(page)
  },
})

export { expect }
