import { defineConfig } from '@playwright/test'
import { SITES } from './tools/sites.mjs'
import { PORTS } from './e2e/sites.js'

// Checks the built sites (`npm run build` + `node tools/pages.mjs <site>` in each first), each on its own local Worker with its own empty database.
const phone = (width, height) => ({ viewport: { width, height }, isMobile: true, hasTouch: true })
export default defineConfig({
  testDir: 'e2e',
  outputDir: '.e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 40_000,
  reporter: 'list',
  use: { channel: 'chrome', launchOptions: { args: ['--use-angle=d3d11', '--enable-gpu'] }, locale: 'uk-UA', trace: 'retain-on-failure' },
  projects: [
    { name: '320', use: phone(320, 568), testIgnore: 'html.spec.js' },
    { name: '390', use: phone(390, 844) },
    { name: 'desktop', use: { viewport: { width: 1366, height: 768 } }, testMatch: 'portfolio.spec.js' }
  ],
  webServer: Object.entries(PORTS).map(([id, port]) => ({
    command: `npx wrangler dev -c ${SITES[id].folder === '..' ? '..' : id === 'portfolio' ? '.' : `../${id}`}/wrangler.jsonc --port ${port} --inspector-port ${port + 2300} --persist-to .wrangler/e2e-${id} --log-level error`,
    url: `http://localhost:${port}/uk`,
    reuseExistingServer: true,
    timeout: 90_000
  }))
})
