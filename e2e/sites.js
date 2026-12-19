export const PORTS = { portfolio: 7101, glianets: 7102, plai: 7103, restaurant: 7104, makiv: 7105, proiavka: 7106, dotyk: 7107 }
export const at = (id, path = '') => `http://localhost:${PORTS[id]}${path}`
export const DEMOS = Object.keys(PORTS).filter((id) => id !== 'portfolio')
export const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
// The saved page is on the screen before the app takes over; clicks count from then on.
export const ready = (page) => page.waitForFunction(() => document.querySelector('#app').__vue_app__)
// Nothing is sent: the first try loses the connection, the second gets a made-up answer.
export async function mockPost(page, body) {
  const sent = []
  await page.route('**/api/**', (route) => {
    if (route.request().method() !== 'POST') return route.fallback()
    sent.push(route.request().postDataJSON())
    return sent.length === 1 ? route.abort() : route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(body) })
  })
  return sent
}
