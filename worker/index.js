import schema from './schema.sql'

const STYLES = ['polumysok', 'plai', 'makiv', 'glianets', 'proiavka']
const STATUSES = ['new', 'talking', 'closed']

class HttpError extends Error {
  constructor(status, code, fields) {
    super(code)
    this.status = status
    this.body = { error: code, ...(fields && { fields }) }
  }
}
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } })

// ---------- input

async function body(request) {
  // A cross-site form cannot send this type, so it doubles as the CSRF check.
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new HttpError(415, 'json_only')
  try {
    const data = await request.json()
    if (data && typeof data === 'object') return data
  } catch {}
  throw new HttpError(400, 'bad_request')
}
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

async function limit(db, key, max, seconds) {
  const now = Math.floor(Date.now() / 1000)
  const [, count] = await db.batch([
    db.prepare('DELETE FROM attempts WHERE at < ?').bind(now - 3600),
    db.prepare('SELECT count(*) AS n FROM attempts WHERE key = ? AND at > ?').bind(key, now - seconds)
  ])
  if (count.results[0].n >= max) throw new HttpError(429, 'too_many')
  await db.prepare('INSERT INTO attempts (key, at) VALUES (?, ?)').bind(key, now).run()
}
const ip = (request) => request.headers.get('cf-connecting-ip') || 'local'

// ---------- admin session: a signed expiry, so there is nothing to store

const enc = new TextEncoder()
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
async function sign(value, secret) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(value)))
}
function same(a, b) {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}
async function requireAdmin(request, env) {
  if (!env.ADMIN_PASSWORD) throw new HttpError(503, 'admin_not_configured')
  const [exp, mac] = (request.headers.get('cookie')?.match(/(?:^|;\s*)portfolio_admin=([^;]+)/)?.[1] || '').split('.')
  if (!mac || !(Number(exp) > Date.now()) || !same(mac, await sign(exp, env.ADMIN_PASSWORD))) throw new HttpError(401, 'unauthorized')
}
const cookie = (request, value, age) =>
  `portfolio_admin=${value}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${age}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`

// ---------- routes

async function createRequest(request, env) {
  const b = await body(request)
  const fields = {}
  const [business, name, contact, message] = [text(b.business, 60), text(b.name, 80), text(b.contact, 120), text(b.message, 2000)]
  if (business.length < 2) fields.business = 'required'
  if (name.length < 2) fields.name = 'required'
  // A phone number, an email or a Telegram name
  if (!/^(\+?[\d\s()-]{9,20}|[^\s@]+@[^\s@]+\.[^\s@]+|(@|(https:\/\/)?t\.me\/)\w{4,32})$/.test(contact)) fields.contact = 'contact'
  if (!b.agree) fields.agree = 'required'
  if (!STYLES.includes(b.style)) fields.style = 'required'
  if (Object.keys(fields).length) throw new HttpError(422, 'invalid', fields)
  await limit(env.DB, `request:${ip(request)}`, 5, 3600)
  await env.DB.prepare('INSERT INTO requests (business, style, name, contact, message) VALUES (?, ?, ?, ?, ?)').bind(business, b.style, name, contact, message).run()
  return json({ ok: true }, 201)
}

async function route(request, env, method, path) {
  const db = env.DB
  let m
  if (method === 'POST' && path === '/requests') return createRequest(request, env)

  if (path === '/admin/login' && method === 'POST') {
    if (!env.ADMIN_PASSWORD) throw new HttpError(503, 'admin_not_configured')
    const { password } = await body(request)
    await limit(db, `login:${ip(request)}`, 8, 900)
    if (typeof password !== 'string' || !same(await sign(password, 'compare'), await sign(env.ADMIN_PASSWORD, 'compare'))) throw new HttpError(401, 'wrong_password')
    const exp = String(Date.now() + 12 * 3600e3)
    return json({ ok: true }, 200, { 'set-cookie': cookie(request, `${exp}.${await sign(exp, env.ADMIN_PASSWORD)}`, 12 * 3600) })
  }
  if (path.startsWith('/admin/')) {
    await requireAdmin(request, env)
    if (path === '/admin/logout' && method === 'POST') return json({ ok: true }, 200, { 'set-cookie': cookie(request, '', 0) })
    if (path === '/admin/board' && method === 'GET') return json({ requests: (await db.prepare('SELECT * FROM requests ORDER BY id DESC LIMIT 300').all()).results })
    if ((m = path.match(/^\/admin\/requests\/(\d+)$/))) {
      let r
      if (method === 'PATCH') {
        const { status } = await body(request)
        if (!STATUSES.includes(status)) throw new HttpError(422, 'invalid')
        r = await db.prepare('UPDATE requests SET status = ? WHERE id = ?').bind(status, Number(m[1])).run()
      } else if (method === 'DELETE') r = await db.prepare('DELETE FROM requests WHERE id = ?').bind(Number(m[1])).run()
      if (!r?.meta.changes) throw new HttpError(404, 'not_found')
      return json({ ok: true })
    }
  }
  throw new HttpError(404, 'not_found')
}

// shortcut: the schema is created on the first request, switch to `wrangler d1 migrations` once it has to change on live data
let ready
const prepare = (db) => (ready ||= db.batch(schema.replace(/--.*$/gm, '').split(/;\s*$/m).map((s) => s.trim()).filter(Boolean).map((s) => db.prepare(s)))
  .catch((e) => { ready = null; throw e }))

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request)
    try {
      await prepare(env.DB)
      return await route(request, env, request.method, url.pathname.slice(4))
    } catch (e) {
      if (e instanceof HttpError) return json(e.body, e.status)
      console.error(e)
      return json({ error: 'server_error' }, 500)
    }
  }
}
