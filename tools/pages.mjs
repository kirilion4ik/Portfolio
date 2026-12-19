// Saves every page of a built site as HTML: the visitor sees the right page before the scripts arrive, and so do search, link previews and ChatGPT.
//   node tools/pages.mjs <site> [-new]     run after `vite build`, before `wrangler deploy` ("-new": addresses of the copy)
// Also writes sitemap.xml, robots.txt, a 404 page in each language and an empty page for private addresses.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { unstable_startWorker } from 'wrangler'
import { SITES } from './sites.mjs'

const [id, copy = ''] = process.argv.slice(2)
const site = SITES[id]
if (!site) throw new Error(`Which site? ${Object.keys(SITES).join(', ')}`)
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..', site.folder === '..' ? '.' : id)
const dist = join(root, site.dist || 'dist')
const origin = `https://${site.host}${copy}.kirilion4ik0608.workers.dev`
const empty = readFileSync(join(dist, 'index.html'), 'utf8')
// Written in one go at the end: the local Worker restarts on every change in the folder and would drop requests.
const files = new Map()
const save = (file, text) => files.set(file, text)

const worker = await unstable_startWorker({ config: join(root, 'wrangler.jsonc'), dev: { persist: false, server: { port: 0 }, inspector: false, logLevel: 'error' } })
const local = new URL(await worker.url).origin.replace('127.0.0.1', 'localhost')
const get = async (path) => (await fetch(`${local}/api${path}`)).json()
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu'] }) // the 3D plate is slow without the video card
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'uk-UA' })
  await context.addInitScript((key) => localStorage.setItem(`${key}_motion`, 'off'), site.key || id)
  await context.route((url) => url.origin === local && !/\.\w+$|^\/(api|uploads)\//.test(url.pathname), (r) => (r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: empty }) : r.continue()))
  const pages = await site.pages(get)
  const hidden = new Set()

  async function take(lang, path, file) {
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(`${local}/${lang}${path}`, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => document.querySelector('main')?.innerText.trim().length > 20 && document.querySelector('[data-head]'), null, { timeout: 15_000 }).catch(async () => { throw new Error(`${lang}${path} did not open: ${errors[0] || await page.evaluate(() => document.body.innerText.slice(0, 200))}`) })
    const { html, noindex } = await page.evaluate(() => {
      // What depends on the day or on the visitor must not be shown from a saved copy.
      document.querySelectorAll('[data-live]').forEach((el) => { el.innerHTML = `<p role="status">${el.dataset.live}</p>` })
      document.documentElement.classList.remove('calm')
      return { html: `<!doctype html>\n${document.documentElement.outerHTML}\n`, noindex: !!document.querySelector('meta[name=robots][content=noindex]') }
    })
    if (errors.length) throw new Error(`${lang}${path}: ${errors[0]}`)
    if (noindex) hidden.add(path)
    save(file, html.replaceAll(`="${local}/assets/`, '="/assets/').replaceAll(local, origin))
    await page.close()
  }
  const jobs = ['uk', 'en'].flatMap((l) => [...pages.map((p) => [l, p, `${l}${p}.html`]), [l, '/nothing-here', `${l}/404.html`]])
  await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) await take(...jobs.shift()) }))

  save('404.html', files.get('uk/404.html'))
  for (const [l, wait] of [['uk', 'Завантажуємо…'], ['en', 'Loading…']]) {
    save(`${l}/shell.html`, empty.replace('<html lang="uk"', `<html lang="${l}"`).replace('</head>', '<meta data-head name="robots" content="noindex"></head>').replace(/<div id="app">[\s\S]*?<\/div>/, `<div id="app"><p role="status" style="padding:40vh 20px;text-align:center">${wait}</p></div>`))
  }
  const open = pages.filter((p) => !hidden.has(p))
  const at = (l, p) => `${origin}/${l}${p}`
  save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${open.flatMap((p) => ['uk', 'en'].map((l) => `<url><loc>${at(l, p)}</loc>${[['uk', 'uk'], ['en', 'en'], ['x-default', 'uk']].map(([h, x]) => `<xhtml:link rel="alternate" hreflang="${h}" href="${at(x, p)}"/>`).join('')}</url>`)).join('\n')}\n</urlset>\n`)
  save('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`)
  console.log(`${id}: ${pages.length} pages in 2 languages, ${open.length} of them in the sitemap`)
  for (const [file, text] of files) { mkdirSync(dirname(join(dist, file)), { recursive: true }); writeFileSync(join(dist, file), text) }
} finally {
  await browser.close()
  await worker.dispose()
}
process.exit(0)
