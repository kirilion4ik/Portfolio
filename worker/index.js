import schema from './schema.sql'

const STYLES = ['polumysok', 'plai', 'makiv', 'glianets', 'proiavka', 'dotyk']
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

// ---------- Telegram: a bot writes to the owner about every new request

const setting = async (db, key) => (await db.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first())?.value
const keep = (db, key, value) => value === null
  ? db.prepare('DELETE FROM settings WHERE key = ?').bind(key).run()
  : db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').bind(key, String(value)).run()
async function telegram(env, method, params = {}) {
  const r = await fetch(`${env.TELEGRAM_API || 'https://api.telegram.org'}/bot${env.TELEGRAM_TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(params), signal: AbortSignal.timeout(8000) })
  const data = await r.json()
  // The address holds the token, so only Telegram's own words go to the log.
  if (!data.ok) throw new Error(`telegram ${method}: ${data.description}`)
  return data.result
}
// The owner proves to the bot who they are with a code that only the admin page shows.
const startCode = async (env) => (await sign('telegram', env.ADMIN_PASSWORD)).slice(0, 16)
async function telegramState(env) {
  if (!env.TELEGRAM_TOKEN) return { state: 'no_token' }
  if (await setting(env.DB, 'telegram_chat')) return { state: 'on', failed: !!(await setting(env.DB, 'telegram_failed')) }
  try {
    return { state: 'waiting', link: `https://t.me/${(await telegram(env, 'getMe')).username}?start=${await startCode(env)}` }
  } catch {
    return { state: 'broken' }
  }
}
async function notify(env, text) {
  const chat = env.TELEGRAM_TOKEN && (await setting(env.DB, 'telegram_chat'))
  if (!chat) return
  try {
    await telegram(env, 'sendMessage', { chat_id: chat, text })
    await keep(env.DB, 'telegram_failed', null)
  } catch (e) {
    console.error(e.message)
    await keep(env.DB, 'telegram_failed', 1)
  }
}

// ---------- routes

async function createRequest(request, env, ctx) {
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
  // The request is already saved: a silent Telegram must not break the form.
  ctx.waitUntil(notify(env, [`Нове звернення: ${business}`, `Ім’я: ${name}`, `Контакт: ${contact}`, `Стиль: ${b.style}`, message && `\n${message}`].filter(Boolean).join('\n')))
  return json({ ok: true }, 201)
}

async function route(request, env, ctx, method, path) {
  const db = env.DB
  let m
  if (method === 'POST' && path === '/requests') return createRequest(request, env, ctx)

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
    if (path === '/admin/board' && method === 'GET') return json({ requests: (await db.prepare('SELECT * FROM requests ORDER BY id DESC LIMIT 300').all()).results, telegram: await telegramState(env) })
    if (path === '/admin/telegram' && env.TELEGRAM_TOKEN) {
      if (method === 'POST') {
        await body(request)
        const code = await startCode(env)
        const start = (await telegram(env, 'getUpdates')).findLast((u) => u.message?.chat.type === 'private' && u.message.text === `/start ${code}`)
        if (!start) throw new HttpError(409, 'no_start')
        await telegram(env, 'sendMessage', { chat_id: start.message.chat.id, text: 'Готово. Нові звернення з сайту приходитимуть сюди.' })
        await keep(db, 'telegram_chat', start.message.chat.id)
        await keep(db, 'telegram_failed', null)
        return json(await telegramState(env))
      }
      if (method === 'DELETE') {
        await keep(db, 'telegram_chat', null)
        return json(await telegramState(env))
      }
    }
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
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request)
    try {
      await prepare(env.DB)
      return await route(request, env, ctx, request.method, url.pathname.slice(4))
    } catch (e) {
      if (e instanceof HttpError) return json(e.body, e.status)
      console.error(e)
      return json({ error: 'server_error' }, 500)
    }
  }
}
