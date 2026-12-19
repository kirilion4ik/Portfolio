<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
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
let timer, ctx
const next = () => { if (!held.value && !document.hidden) on.value = (on.value + 1) % WORKS.length }
function hold(i) { held.value = true; on.value = i }
const free = () => (held.value = false)
const jump = (i) => document.getElementById(WORKS[i].id).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })
watch(look, () => nextTick(readInk))

let spin
function turn(e) {
  if (calm || e.pointerType === 'touch') return
  spin?.x(-14 * (e.clientY / innerHeight - 0.5))
  spin?.y(-14 + 26 * (e.clientX / innerWidth - 0.5))
}
onMounted(() => {
  if (calm) return
  ctx = gsap.context((self) => {
    const q = self.selector
    gsap.from(q('.part b'), { yPercent: 115, duration: 1.2, stagger: 0.1, ease: 'expo.out' })
    gsap.from(q('.low > div, .deck'), { y: 90, opacity: 0, duration: 1.2, stagger: 0.12, delay: 0.5, ease: 'expo.out' })
    gsap.set(deck.value, { rotationY: -14, rotationX: 4 })
    spin = { x: gsap.quickTo(deck.value, 'rotationX', { duration: 0.8, ease: 'power3' }), y: gsap.quickTo(deck.value, 'rotationY', { duration: 0.8, ease: 'power3' }) }
  }, root.value)
  timer = setInterval(next, 2200)
})
onBeforeUnmount(() => { clearInterval(timer); ctx?.revert() })
</script>

<template>
  <section ref="root" class="hero" :style="paint(look)" :data-ink="look.ink" @pointermove="turn">
    <h1 :style="{ '--w': locale === 'en' ? 0.86 : 1 }" :aria-label="t('hero.parts').join(' ')">
      <span v-for="(l, n) in lines" :key="n" class="line">
        <button v-for="i in l" :key="i" type="button" class="part" :class="{ on: on === i }" :style="face(WORKS[i])" :aria-label="t('hero.go', { name: t(`works.${WORKS[i].id}.name`) })" @pointerenter="hold(i)" @pointerleave="free" @focus="hold(i)" @blur="free" @click="jump(i)"><b>{{ t('hero.parts')[i] }}</b></button>
      </span>
    </h1>
    <div class="low">
      <div>
        <p class="lead">{{ t('hero.text') }}</p>
        <div class="acts">
          <RouterLink class="btn" :to="{ name: 'home', params: { locale }, hash: '#works' }">{{ t('hero.button') }}</RouterLink>
          <a class="btn btn--quiet" :href="TELEGRAM" target="_blank" rel="noopener">{{ t('telegram') }}</a>
        </div>
        <p class="note">{{ t('hero.note') }}</p>
      </div>
      <div class="scene" aria-hidden="true">
        <div ref="deck" class="deck"><img v-for="(w, i) in WORKS" :key="w.id" :class="{ on: on === i }" :src="`/works/${w.id}.webp`" alt="" /></div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero { position: relative; display: flex; flex-direction: column; justify-content: space-between; min-height: 100svh; overflow: hidden; padding: calc(var(--bar) + 0.6rem) var(--edge) 0; background: var(--bg); color: var(--ink); transition: background-color 0.7s, color 0.7s; }
h1 { display: grid; font-size: calc(var(--w) * min(9vw, 13.2svh)); letter-spacing: -0.035em; }
.line { display: flex; align-items: baseline; gap: 0.26em; height: 1.15em; white-space: nowrap; }
/* The condensed face of the second line sits high on its baseline */
.line:nth-child(2) { translate: 0 0.1em; }
.part { display: block; padding: 0; border: 0; overflow: clip; overflow-clip-margin: 0.12em; background: none; font-size: calc(1em * var(--size)); line-height: calc(1.15em / var(--size)); letter-spacing: inherit; transition: opacity 0.5s; }
.part:not(.on) { opacity: 0.72; }
.part:hover b { text-decoration: underline; text-decoration-thickness: 0.05em; text-underline-offset: 0.12em; }
.part b { display: block; font-weight: inherit; transition: translate 0.7s var(--ease); }
.part.on b { translate: 0 -0.05em; }
.low { flex: 1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 2rem clamp(2rem, 6vw, 7rem); align-items: end; }
.low > div:first-child { display: grid; justify-items: start; gap: 1.1rem; max-width: 36rem; padding-bottom: clamp(1.2rem, 4svh, 2.6rem); }
.acts { display: flex; flex-wrap: wrap; gap: 0.7rem; }
/* The picture runs off the bottom edge instead of pushing the section taller */
.scene { align-self: start; height: 0; margin-top: 1.6rem; perspective: 1100px; }
.deck { position: relative; aspect-ratio: 1.6; margin-bottom: -5%; }
.deck img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: 10px 10px 0 0; clip-path: inset(0 0 100% 0 round 10px); transition: clip-path 0.9s var(--ease), z-index 0s 0.9s; }
.deck img.on { z-index: 1; clip-path: inset(0 0 0 0 round 10px); transition: clip-path 0.9s var(--ease); }
@media (max-width: 860px) {
  h1 { font-size: calc(var(--w) * min(11.6vw, 9.6svh)); }
  .low { grid-template-columns: minmax(0, 1fr); grid-template-rows: 1fr auto; gap: 1.4rem; }
  .scene { height: auto; margin: 0; }
  .low > div:first-child { padding: 0; }
}
</style>
