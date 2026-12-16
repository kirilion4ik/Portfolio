import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { unstable_startWorker } from 'wrangler'

let worker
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
  worker = await unstable_startWorker({
    config: 'wrangler.jsonc',
    bindings: { ADMIN_PASSWORD: { type: 'plain_text', value: 'test-password' } },
    dev: { persist: false, server: { port: 0 }, inspector: false, logLevel: 'error' }
  })
})
after(() => worker.dispose())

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
