import { computed, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import uk from './locales/uk.json'
import en from './locales/en.json'

export const TELEGRAM = 'https://t.me/Kirilion4ik'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })
export { gsap, ScrollTrigger }

// ---------- language

const texts = { uk, en }
export const LOCALES = ['uk', 'en']
export const locale = ref('uk')
export function t(key, vars = {}) {
  const s = key.split('.').reduce((o, k) => o?.[k], texts[locale.value])
  return typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k]) : s ?? key
}
const tag = computed(() => (locale.value === 'uk' ? 'uk-UA' : 'en-GB'))
// dates are plain YYYY-MM-DD strings
export const day = (date, options = { day: 'numeric', month: 'long' }) =>
  new Intl.DateTimeFormat(tag.value, { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00Z`))


// ---------- api

export async function api(path, { method = 'GET', body } = {}) {
  let res
  let data = null
  try {
    res = await fetch(`/api${path}`, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body) })
    data = await res.json()
  } catch {}
  if (!res?.ok || !data) throw Object.assign(new Error(data?.error || 'network'), { status: res?.status, fields: data?.fields })
  return data
}
export const errorText = (e) => t(`errors.${uk.errors[e.message] ? e.message : 'server_error'}`)

// ---------- motion: always on at first, by the owner's choice; the switch in the footer (or a ?motion=off link) turns it off

const KEY = 'portfolio_motion'
const asked = new URLSearchParams(location.search).get('motion')
if (asked === 'on' || asked === 'off') localStorage.setItem(KEY, asked)
export const calm = localStorage.getItem(KEY) === 'off'
document.documentElement.classList.toggle('calm', calm)
export function setMotion(on) {
  localStorage.setItem(KEY, on ? 'on' : 'off')
  location.href = location.pathname
}

// ---------- the header takes the text colour of whatever section lies under it

export const top = ref('#15171c')
export function readInk() {
  const under = [...document.querySelectorAll('[data-ink]')].filter((el) => el.getBoundingClientRect().top <= 38).at(-1)
  if (under) top.value = under.dataset.ink
}
