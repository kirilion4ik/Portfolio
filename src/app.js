import { ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import uk from './locales/uk.json'
import en from './locales/en.json'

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

// ---------- the only way to get in touch

export const TELEGRAM = 'https://t.me/Kirilion4ik'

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
