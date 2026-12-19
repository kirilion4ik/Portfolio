import { expect, test } from '@playwright/test'
import { WORKS } from '../src/works.js'
import { at, wide } from './sites.js'

const near = async (page, id) => expect.poll(() => page.evaluate((x) => Math.abs(document.getElementById(x).getBoundingClientRect().top), id), { timeout: 6000 }).toBeLessThan(130)
const y = (page) => page.evaluate(() => Math.round(scrollY))

test('the offer, both buttons and the demo note are on the first screen', async ({ page }) => {
  await page.goto(at('portfolio', '/uk'))
  for (const what of [page.locator('.offer'), page.locator('.hero .acts a').nth(0), page.locator('.hero .acts a').nth(1), page.locator('.note')]) {
    await expect(what).toBeVisible()
    expect((await what.boundingBox()).y).toBeLessThan(page.viewportSize().height)
  }
  expect(await wide(page)).toBeLessThanOrEqual(0)
})
test('case links are real addresses: back, forward and reload keep the place', async ({ page }) => {
  await page.goto(at('portfolio', '/uk'))
  await page.locator('.hero .acts a').first().click()
  await expect(page).toHaveURL(/#works$/)
  await near(page, 'works')
  await page.waitForTimeout(900)
  const link = page.locator('#works a[href$="#glianets"]:not([tabindex])')
  await link.scrollIntoViewIfNeeded()
  await page.waitForTimeout(600)
  const list = await y(page)
  await link.click()
  await expect(page).toHaveURL(/#glianets$/)
  await near(page, 'glianets')
  expect(await page.evaluate(() => document.activeElement.closest('#glianets') !== null)).toBe(true)
  await page.waitForTimeout(900)
  await page.goBack()
  await expect(page).toHaveURL(/#works$/)
  await expect.poll(async () => Math.abs((await y(page)) - list), { timeout: 6000 }).toBeLessThan(60)
  await page.goForward()
  await near(page, 'glianets')
  await page.reload()
  await expect(page).toHaveURL(/#glianets$/)
  await near(page, 'glianets')
  await page.locator('#glianets a[href$="#works"]').click()
  await near(page, 'works')
})
test('every case opens by its own address and leads on', async ({ page }) => {
  for (const w of WORKS) {
    await page.goto('about:blank')
    await page.goto(at('portfolio', `/en#${w.id}`))
    await near(page, w.id)
    await expect(page.locator(`#${w.id} a.btn`)).toHaveAttribute('href', /^https:\/\/.+\/en$/)
    await expect(page.locator(`#${w.id} dt`)).toHaveCount(3)
  }
})
test('Telegram is the only contact and the nick can be read', async ({ page }) => {
  await page.goto(at('portfolio', '/uk'))
  await expect(page.locator('a[href="https://t.me/Kirilion4ik"]')).toHaveCount(3)
  await expect(page.locator('.nick')).toHaveText('@Kirilion4ik')
  await expect(page.locator('form')).toHaveCount(0)
})
test('the keyboard reaches the works', async ({ page, isMobile }) => {
  test.skip(isMobile)
  await page.goto(at('portfolio', '/uk'))
  await page.locator('.hero .acts a').first().focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#works$/)
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => document.activeElement.closest('#works') !== null)).toBe(true)
})
test('on a phone films wait for a tap and play one at a time', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await page.goto(at('portfolio', '/uk'))
  await expect(page.locator('video')).toHaveCount(0)
  await page.locator('#plai .play').click()
  await expect.poll(() => page.evaluate(() => document.querySelector('#plai video')?.paused)).toBe(false)
  await page.locator('#makiv .play').click()
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('video')].filter((v) => !v.paused).length)).toBe(1)
})
