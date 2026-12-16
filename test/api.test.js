import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { unstable_startWorker } from 'wrangler'

let worker
// A stand-in for Telegram: remembers what the bot was told to do
const told = []
let updates = []
let down = false
const fake = createServer(async (req, res) => {
  let raw = ''
  for await (const part of req) raw += part
  const method = req.url.split('/').pop()
  told.push({ url: req.url, method, ...JSON.parse(raw || '{}') })
  const result = { getMe: { username: 'test_bot' }, getUpdates: updates, sendMessage: {} }[method]
  res.end(JSON.stringify(down ? { ok: false, description: 'blocked' } : { ok: true, result }))
})
const call = async (path, { method = 'GET', body, cookie, type = 'application/json', ip = '10.0.0.1' } = {}) => {
  const r = await worker.fetch(`http://localhost/api${path}`, {
    method,
    headers: { 'cf-connecting-ip': ip, ...(body && { 'content-type': type }), ...(cookie && { cookie }) },
    body: body && JSON.stringify(body)
  })
  return { status: r.status, data: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }
}
const post = (path, body, more) => call(path, { method: 'POST', body, ...more })
before(async () => {
  await new Promise((go) => fake.listen(0, '127.0.0.1', go))
  worker = await unstable_startWorker({
    config: 'wrangler.jsonc',
    bindings: { ADMIN_PASSWORD: { type: 'plain_text', value: 'test-password' }, TELEGRAM_TOKEN: { type: 'plain_text', value: '1:abc' }, TELEGRAM_API: { type: 'plain_text', value: `http://127.0.0.1:${fake.address().port}` } },
    dev: { persist: false, server: { port: 0 }, inspector: false, logLevel: 'error' }
  })
})
after(async () => {
  await worker.dispose()
  fake.close()
})

const good = { business: 'Кав’ярня', style: 'makiv', name: 'Тест', contact: '@tester', message: 'Привіт', agree: true }

test('a request needs a real contact, a name and consent', async () => {
  const from = { ip: '10.0.0.2' }
  assert.deepEqual(Object.keys((await post('/requests', {}, from)).data.fields).sort(), ['agree', 'business', 'contact', 'name', 'style'])
  for (const contact of ['abc', '12345', '@ab', 'a@b', '<script>']) assert.equal((await post('/requests', { ...good, contact }, from)).data.fields.contact, 'contact')
  assert.equal((await call('/requests', { method: 'POST', body: good, type: 'text/plain' })).status, 415)
  for (const contact of ['+380 44 000 00 01', 'a.b@example.com', 't.me/tester']) assert.equal((await post('/requests', { ...good, contact }, from)).status, 201)
})

test('the sixth request in an hour is refused', async () => {
  const all = []
  for (let i = 0; i < 6; i++) all.push((await post('/requests', good, { ip: '10.0.0.3' })).status)
  assert.deepEqual(all, [201, 201, 201, 201, 201, 429])
})

test('only the owner reads, marks and deletes requests', async () => {
  assert.equal((await call('/admin/board')).status, 401)
  assert.equal((await call('/admin/requests/1', { method: 'DELETE' })).status, 401)
  assert.equal((await call('/admin/board', { cookie: `portfolio_admin=${Date.now() + 1e6}.${'0'.repeat(64)}` })).status, 401)
  assert.equal((await post('/admin/login', { password: 'nope' })).status, 401)
  const { cookie } = await post('/admin/login', { password: 'test-password' })
  const list = async () => (await call('/admin/board', { cookie })).data.requests
  const before = await list()
  const [{ id }] = before
  assert.equal((await call(`/admin/requests/${id}`, { method: 'PATCH', body: { status: 'zzz' }, cookie })).status, 422)
  assert.equal((await call(`/admin/requests/${id}`, { method: 'PATCH', body: { status: 'talking' }, cookie })).status, 200)
  assert.equal((await list())[0].status, 'talking')
  assert.equal((await call(`/admin/requests/${id}`, { method: 'DELETE', cookie })).status, 200)
  assert.equal((await call(`/admin/requests/${id}`, { method: 'DELETE', cookie })).status, 404)
  assert.equal((await list()).length, before.length - 1)
})

test('the bot is linked only by the secret code and reports new requests', async () => {
  const from = { ip: '10.0.0.9' }
  const { cookie } = await post('/admin/login', { password: 'test-password' })
  const link = () => post('/admin/telegram', {}, { cookie })
  const until = async (check) => { for (let i = 0; i < 40 && !(await check()); i++) await new Promise((go) => setTimeout(go, 50)); assert.ok(await check()) }
  assert.equal((await post('/admin/telegram', {})).status, 401)
  const { telegram } = (await call('/admin/board', { cookie })).data
  assert.equal(telegram.state, 'waiting')
  const code = telegram.link.split('start=')[1]
  const message = (id, text) => ({ message: { text, chat: { id, type: 'private' } } })
  updates = [message(666, '/start'), message(667, '/start wrong')]
  assert.equal((await link()).data.error, 'no_start')
  updates.push(message(42, `/start ${code}`))
  assert.equal((await link()).data.state, 'on')
  told.length = 0
  assert.equal((await post('/requests', good, from)).status, 201)
  await until(() => told.some((m) => m.method === 'sendMessage'))
  assert.equal(told[0].chat_id, '42')
  assert.ok(told[0].text.includes(good.business) && told[0].text.includes(good.contact))
  down = true
  assert.equal((await post('/requests', good, from)).status, 201)
  await until(async () => (await call('/admin/board', { cookie })).data.telegram.failed)
  down = false
  assert.equal((await call('/admin/telegram', { method: 'DELETE', cookie })).data.state, 'waiting')
})
