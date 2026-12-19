import { expect, test } from '@playwright/test'
import { SITES } from '../tools/sites.mjs'
import { PORTS, at } from './sites.js'

// What the server sends, before any script runs.
for (const id of Object.keys(PORTS)) {
  test(`${id}: every address answers with its own page`, async ({ request }) => {
    const get = async (path) => (await request.get(at(id, `/api${path}`))).json()
    const paths = await SITES[id].pages(get)
    const titles = { uk: new Map(), en: new Map() }
    for (const path of paths) for (const l of ['uk', 'en']) {
      const res = await request.get(at(id, `/${l}${path}`))
      const html = await res.text(), where = `/${l}${path}`
      const tag = (re) => html.match(re)?.[1]
      expect.soft(res.status(), where).toBe(200)
      expect.soft(tag(/<html[^>]*lang="(\w+)"/), where).toBe(l)
      const title = tag(/<title>([^<]+)/)
      if (/name="robots" content="noindex"/.test(html)) continue
      expect.soft(titles[l].get(title), `${where} has the title of another page`).toBeUndefined()
      titles[l].set(title, path)
      expect.soft(html, where).toMatch(/<h1[\s>]/)
      expect.soft(tag(/rel="canonical" href="https:\/\/[^/]+([^"]*)"/), where).toBe(where)
      for (const x of ['uk', 'en', 'x-default']) expect.soft(html, where).toContain(`hreflang="${x}"`)
      for (const p of ['title', 'description', 'url', 'image']) expect.soft(html, where).toContain(`property="og:${p}"`)
      expect.soft(tag(/property="og:image" content="[^"]*\/([^"/]+)"/), where).toBe(`og-${l}.jpg`)
    }
    for (const l of ['uk', 'en']) {
      const res = await request.get(at(id, `/${l}/no-such-page`))
      expect(res.status()).toBe(404)
      expect(await res.text()).toContain(`lang="${l}"`)
      expect((await request.get(at(id, `/og-${l}.jpg`))).headers()['content-type']).toBe('image/jpeg')
    }
    const map = await request.get(at(id, '/sitemap.xml'))
    expect(map.headers()['content-type']).toContain('xml')
    expect(await map.text()).toContain('hreflang="en"')
    expect((await request.get(at(id, '/'), { maxRedirects: 0, headers: { 'accept-language': 'en' } })).status()).toBe(302)
  })
}
test('glianets, proiavka, dotyk: the raw page does not show someone else’s choice', async ({ request }) => {
  for (const [id, path] of [['proiavka', '/uk/booking?shoot=move'], ['dotyk', '/uk/play?s=x']]) expect(await (await request.get(at(id, path))).text()).toContain('role="status"')
})
