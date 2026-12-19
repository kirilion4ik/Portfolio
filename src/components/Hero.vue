<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Wake from './Wake.vue'
import { TELEGRAM, calm, gsap, locale, readInk, t } from '../app.js'
import { RouterLink } from 'vue-router'
import { WORKS, face, paint } from '../works.js'

// One sentence, six typefaces: every part belongs to a work. The screen stays blue, and the part under the pointer repaints it in the colours of its work.
const on = ref(3)
const held = ref(false)
const look = computed(() => WORKS[held.value ? on.value : 3])
const root = ref(null)
const deck = ref(null)
const lines = [[0, 1], [2, 3], [4, 5]]
let timer, ctx, eye
let seen = true
// The first picture comes first; the others wait until the page is ready.
const rest = ref(false)
const next = () => { if (seen && rest.value && !held.value && !document.hidden) on.value = (on.value + 1) % WORKS.length }
function hold(i) { held.value = true; on.value = i }
const free = () => (held.value = false)
watch(look, () => nextTick(readInk))

let spin
function turn(e) {
  if (calm || e.pointerType === 'touch') return
  spin?.x(-14 * (e.clientY / innerHeight - 0.5))
  spin?.y(-14 + 26 * (e.clientX / innerWidth - 0.5))
}
onMounted(() => {
  if (calm) return
  const load = () => setTimeout(() => (rest.value = true), 600)
  document.readyState === 'complete' ? load() : addEventListener('load', load, { once: true })
  eye = new IntersectionObserver(([x]) => (seen = x.isIntersecting))
  eye.observe(root.value)
  ctx = gsap.context((self) => {
    const q = self.selector
    gsap.from(q('.part b'), { yPercent: 22, duration: 1.2, stagger: 0.1, ease: 'expo.out' })
    gsap.from(q('.deck'), { y: 60, duration: 1.2, ease: 'expo.out' })
    gsap.set(deck.value, { rotationY: -14, rotationX: 4 })
    spin = { x: gsap.quickTo(deck.value, 'rotationX', { duration: 0.8, ease: 'power3' }), y: gsap.quickTo(deck.value, 'rotationY', { duration: 0.8, ease: 'power3' }) }
  }, root.value)
  timer = setInterval(next, 2200)
})
onBeforeUnmount(() => { eye?.disconnect(); clearInterval(timer); ctx?.revert() })
</script>

<template>
  <section ref="root" class="hero" :style="paint(look)" :data-ink="look.ink" @pointermove="turn">
    <h1 :style="{ '--w': locale === 'en' ? 0.86 : 1 }" :aria-label="t('hero.parts').join(' ')">
      <span v-for="(l, n) in lines" :key="n" class="line">
        <RouterLink v-for="i in l" :key="i" :to="{ name: 'home', params: { locale }, hash: `#${WORKS[i].id}` }" class="part" :class="{ on: on === i }" :style="face(WORKS[i])" :aria-label="t('hero.go', { name: t(`works.${WORKS[i].id}.name`) })" @pointerenter="hold(i)" @pointerleave="free" @focus="hold(i)" @blur="free"><b>{{ t('hero.parts')[i] }}</b></RouterLink>
      </span>
    </h1>
    <div class="low">
      <div>
        <p class="offer">{{ t('hero.offer') }}</p>
        <p class="lead">{{ t('hero.text') }}</p>
        <div class="acts">
          <RouterLink class="btn" :to="{ name: 'home', params: { locale }, hash: '#works' }">{{ t('hero.button') }}</RouterLink>
          <a class="btn btn--quiet" :href="TELEGRAM" target="_blank" rel="noopener">{{ t('telegram') }}</a>
        </div>
        <p class="note">{{ t('hero.note') }}</p>
        <Wake />
      </div>
      <div class="scene" aria-hidden="true">
        <div ref="deck" class="deck"><template v-for="(w, i) in WORKS" :key="w.id"><picture v-if="i === 3 || rest" :class="{ on: on === i }"><source media="(max-width: 860px)" :srcset="`/works/${w.id}-m.webp`" width="780" height="584" /><img :src="`/works/${w.id}.webp`" alt="" width="1120" height="700" :fetchpriority="i === 3 ? 'high' : 'low'" /></picture></template></div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero { position: relative; display: flex; flex-direction: column; min-height: 100svh; overflow: hidden; padding: calc(var(--bar) + 0.6rem) var(--edge) 0; background: var(--bg); color: var(--ink); transition: background-color 0.7s, color 0.7s; }
h1 { display: grid; font-size: calc(var(--w) * min(9vw, 13.2svh)); letter-spacing: -0.035em; }
.line { display: flex; align-items: baseline; gap: 0.26em; height: 1.15em; white-space: nowrap; }
/* The condensed face of the second line sits high on its baseline */
.line:nth-child(2) { translate: 0 0.1em; }
.part { display: block; color: inherit; text-decoration: none; overflow: clip; overflow-clip-margin: 0.12em; background: none; font-size: calc(1em * var(--size)); line-height: calc(1.15em / var(--size)); letter-spacing: inherit; transition: opacity 0.5s; }
.part:not(.on) { opacity: 0.72; }
.part:hover b { text-decoration: underline; text-decoration-thickness: 0.05em; text-underline-offset: 0.12em; }
.part b { display: block; font-weight: inherit; transition: translate 0.7s var(--ease); }
.part.on b { translate: 0 -0.05em; }
.low { flex: 1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 2rem clamp(2rem, 6vw, 7rem); align-items: end; }
.low > div:first-child { display: grid; justify-items: start; gap: 1.1rem; max-width: 36rem; padding-bottom: clamp(1.2rem, 4svh, 2.6rem); }
.offer { font-size: clamp(1.5rem, 2.6vw, 2.4rem); font-weight: 680; line-height: 1.1; letter-spacing: -0.02em; }
.acts { display: flex; flex-wrap: wrap; gap: 0.7rem; }
/* The picture runs off the bottom edge instead of pushing the section taller */
.scene { align-self: start; height: 0; margin-top: 1.6rem; perspective: 1100px; }
.deck { position: relative; aspect-ratio: 1.6; margin-bottom: -5%; }
.deck img { width: 100%; height: 100%; object-fit: cover; }
.deck picture { position: absolute; inset: 0; overflow: hidden; border-radius: 10px 10px 0 0; clip-path: inset(0 0 100% 0 round 10px); transition: clip-path 0.9s var(--ease), z-index 0s 0.9s; }
.deck picture.on { z-index: 1; clip-path: inset(0 0 0 0 round 10px); transition: clip-path 0.9s var(--ease); }
@media (max-width: 860px) {
  h1 { font-size: calc(var(--w) * min(11.6vw, 9.6svh)); }
  .hero { min-height: 0; }
  .low { flex: none; grid-template-columns: minmax(0, 1fr); gap: 1.4rem; margin-top: 1.3rem; }
  .low > div:first-child { gap: 0.9rem; }
  .deck { aspect-ratio: 4 / 3; margin: 0; }
  .btn { flex: 1 1 auto; padding-inline: 1.1rem; }
  .scene { height: auto; margin: 0; }
  .low > div:first-child { padding: 0; }
}
</style>
