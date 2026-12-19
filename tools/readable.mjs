// Writes the text of the pages into the built HTML, for readers that run no scripts (ChatGPT, link previews, search).
// node tools/readable.mjs <dist folder> <origin of the same site, already running>, then deploy that folder again.
// Visitors with scripts never see this text: it is hidden at once and Vue replaces it.
import { execFile } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'

const [dist, origin] = process.argv.slice(2)
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const MAX = 30 // pages of one site
const PRIVATE = /admin|login|register|account|cart|checkout|order/

async function dump(path) {
  const profile = mkdtempSync(join(tmpdir(), 'readable-'))
  try {
    const { stdout } = await promisify(execFile)(CHROME, ['--headless', '--disable-gpu', '--force-prefers-reduced-motion', '--window-size=1366,768', `--user-data-dir=${profile}`, '--virtual-time-budget=8000', '--dump-dom', `${origin}${path}?motion=off`], { maxBuffer: 5e7, timeout: 45000 })
    return stdout
  } finally {
    try { rmSync(profile, { recursive: true, force: true }) } catch { /* Chrome may hold the folder for a moment */ }
  }
}

function clean(dom) {
  const start = dom.indexOf('<div id="app"')
  return dom.slice(dom.indexOf('>', start) + 1, dom.lastIndexOf('</body>'))
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg|canvas|video|noscript|iframe)\b[\s\S]*?<\/\1>/g, '')
    .replace(/<(input|source|link)\b[^>]*>/g, '')
    .replace(/<\/?[ib]\b[^>]*>/g, '')
    .replace(/<\/?(div|span|form|fieldset|picture|label|button|select|option)\b[^>]*>/g, ' ')
    .replace(/<([a-z][a-z0-9]*)((?:\s+[^\s=>]+(?:="[^"]*")?)*)\s*\/?>/g, (_, tag, attrs) => `<${tag}${[...attrs.matchAll(/\s(href|src|alt)="([^"]*)"/g)].map((m) => m[0]).join('')}>`)
    .replace(/<img(?![^>]*\balt="[^"]+")[^>]*>/g, '')
    .replace(/\s+/g, ' ')
}

const html = readFileSync(join(dist, 'index.html'), 'utf8').replace(/<div id="app">[\s\S]*<\/div>(?=\s*(<script|<\/body>))/, '<div id="app"></div>')
const pages = new Map()
async function take(path) {
  const dom = await dump(path)
  const text = clean(dom)
  if (text.replace(/<[^>]*>/g, '').trim().length < 200) throw new Error(`${path}: no text`)
  pages.set(path, { dom, text })
}

const homes = ['/uk', '/en']
await Promise.all(homes.map(take))
const links = [...new Set(homes.flatMap((p) => [...pages.get(p).text.matchAll(/href="(\/[^"?#]+)/g)].map((m) => m[1])))].filter((p) => !pages.has(p) && /^\/(uk|en)\//.test(p) && !PRIVATE.test(p)).slice(0, MAX)
for (let i = 0; i < links.length; i += 5) await Promise.all(links.slice(i, i + 5).map((p) => take(p).catch((e) => console.log('skipped', p, e.message.slice(0, 80)))))

const old = html.match(/property="og:image" content="(https:\/\/[^/"]+)/)?.[1]
for (const [path, { dom, text }] of pages) {
  const title = dom.match(/<title>([^<]*)/)[1]
  const about = dom.match(/<meta name="description" content="([^"]*)"/)?.[1]
  let page = html
    .replace(/<html lang="[^"]*"/, `<html lang="${path.slice(1, 3)}"`)
    .replace(/<title>[^<]*/, () => `<title>${title}`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + (about || ''))
    .replace('<div id="app"></div>', () => `<div id="app"><div id="text">${text}</div><script>document.getElementById('text').hidden = true</script></div>`)
  if (old) page = page.replaceAll(old, origin)
  for (const f of path === '/uk' ? ['uk.html', 'index.html'] : [`${path.slice(1)}.html`]) {
    mkdirSync(dirname(join(dist, f)), { recursive: true })
    writeFileSync(join(dist, f), page)
  }
}
writeFileSync(join(dist, 'robots.txt'), 'User-agent: *\nAllow: /\n')
console.log(origin, pages.size, 'pages:', [...pages.keys()].join(' '))
