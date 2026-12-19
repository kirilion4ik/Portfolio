import { expect, test } from '@playwright/test'
import { SITES } from '../tools/sites.mjs'
import { DEMOS, PORTS, at, ready, wide } from './sites.js'

for (const id of Object.keys(PORTS)) {
  const parts = id === 'restaurant' ? 4 : id === 'makiv' ? 2 : 1
  for (let part = 0; part < parts; part++) test(`${id}: pages fit, survive a reload and switch language in place (${part + 1}/${parts})`, async ({ page }) => {
    test.setTimeout(90_000)
    const errors = []
    page.on('pageerror', (e) => errors.push(`${page.url()} ${e.message}`))
    const get = async (path) => (await page.request.get(at(id, `/api${path}`))).json()
    const all = await SITES[id].pages(get)
    const paths = all.filter((p, i) => !p.startsWith('/dish/') || i === all.findIndex((x) => x.startsWith('/dish/')))
    for (const path of paths.filter((_, i) => i % parts === part)) {
      const url = at(id, `/uk${path}?keep=1`)
      await page.goto(url)
      await expect(page.locator('h1').first()).toBeVisible()
      await page.waitForTimeout(250)
      expect.soft(await wide(page), `${path} is wider than the screen`).toBeLessThanOrEqual(0)
      const address = page.url()
      await page.reload()
      await expect(page.locator('h1').first()).toBeVisible()
      expect.soft(page.url()).toBe(address)
      await ready(page)
      const burger = page.locator('.header__burger')
      if (await burger.isVisible()) await burger.click()
      await page.locator('header a[hreflang=en]').click()
      // the account asks a guest to sign in first
      await expect.soft(page, path).toHaveURL((u) => u.pathname === (path.startsWith('/account') ? '/en/login' : `/en${path}`))
      await expect.soft(page.locator('html')).toHaveAttribute('lang', 'en')
    }
    expect(errors).toEqual([])
  })
  test(`${id}: unknown address says so`, async ({ page }) => {
    expect((await page.goto(at(id, '/uk/no-such-page'))).status()).toBe(404)
    await expect(page.locator('main a').first()).toBeVisible()
  })
  test(`${id}: a lost script shows a retry, not a blank page`, async ({ page }) => {
    let lost = true
    await page.route(/\/assets\/(?!index)[^/]*View[^/]*\.js/, (r) => (lost ? r.abort() : r.continue()))
    await page.goto(at(id, '/uk'))
    await expect(page.locator('.broken')).toBeVisible()
    expect((await page.locator('#app').innerText()).length).toBeGreaterThan(60)
    lost = false
    await page.locator('.broken button').click()
    await expect(page.locator('.broken')).toHaveCount(0)
    await expect(page.locator('h1').first()).toBeVisible()
  })
  test(`${id}: a style file lost once is asked for again`, async ({ page }) => {
    const lost = new Set()
    await page.route(/\/assets\/(?!index)[^/]*\.css(\?|$)/, (r) => (r.request().url().includes('?again') ? r.continue() : (lost.add(r.request().url()), r.abort())))
    await page.goto(at(id, '/uk'))
    await page.waitForFunction(() => document.querySelector('#app').__vue_app__)
    await expect(page.locator('h1').first()).toBeVisible()
    await expect(page.locator('.broken')).toHaveCount(0)
    expect(lost.size).toBeGreaterThan(0)
  })
  test(`${id}: text twice as large still fits`, async ({ page }) => {
    await page.goto(at(id, id === 'proiavka' ? '/uk/booking' : '/uk'))
    await page.addStyleTag({ content: 'html{font-size:200%!important}' })
    await page.waitForTimeout(500)
    expect(await wide(page)).toBeLessThanOrEqual(0)
  })
  test(`${id}: the system setting turns motion off, the switch turns it on`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(at(id, '/uk'))
    await expect(page.locator('html')).toHaveClass(/calm/)
    await page.getByRole('button', { name: /^Увімкнути анімаці/ }).first().click()
    await expect(page.locator('html')).not.toHaveClass(/calm/)
  })
}
for (const id of DEMOS) test(`${id}: leads back to its case in the portfolio`, async ({ page }) => {
  await page.goto(at(id, '/uk'))
  await expect(page.locator(`footer a[href*="kirilion"][href$="#${id === 'restaurant' ? 'polumysok' : id}"]`)).toHaveCount(1)
})
