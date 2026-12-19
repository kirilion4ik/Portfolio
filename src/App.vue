<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { LOCALES, ScrollTrigger, TELEGRAM, calm, locale, readInk, setMotion, t, top } from './app.js'

const route = useRoute()
const params = computed(() => ({ locale: locale.value }))
// The same page in the other language, with its choices and its place
const there = (l) => ({ name: route.name || 'home', params: { ...route.params, locale: l }, query: route.query, hash: route.hash })
let size
onMounted(() => {
  addEventListener('scroll', readInk, { passive: true })
  let wait
  size = new ResizeObserver(() => {
    clearTimeout(wait)
    wait = setTimeout(() => ScrollTrigger.refresh(), 150)
  })
  size.observe(document.body)
})
onBeforeUnmount(() => {
  removeEventListener('scroll', readInk)
  size.disconnect()
})
</script>

<template>
  <header class="bar" :style="{ color: top }">
    <RouterLink class="brand" :to="{ name: 'home', params }">{{ t('brand') }}</RouterLink>
    <nav :aria-label="t('nav.menu')">
      <RouterLink class="works" :to="{ name: 'home', params, hash: '#works' }">{{ t('nav.works') }}</RouterLink>
      <a :href="TELEGRAM" target="_blank" rel="noopener">{{ t('nav.write') }}</a>
    </nav>
    <div class="langs" role="group" :aria-label="t('nav.language')">
      <RouterLink v-for="l in LOCALES" :key="l" :to="there(l)" replace :lang="l" :hreflang="l">{{ l === 'uk' ? 'Укр' : 'Eng' }}</RouterLink>
    </div>
  </header>
  <main><RouterView /></main>
  <footer class="foot" data-ink="#eceef1">
    <p>{{ t('foot.note') }}</p>
    <div>
      <a href="https://github.com/kirilion4ik" target="_blank" rel="noopener">GitHub</a>
      <button class="link" type="button" @click="setMotion(calm)">{{ t(calm ? 'motion.on' : 'motion.off') }}</button>
    </div>
  </footer>
</template>

<style scoped>
.bar { position: fixed; inset: 0 0 auto; z-index: 50; display: flex; align-items: center; gap: 0.4rem clamp(1rem, 2.4vw, 2.4rem); height: var(--bar); padding: 0 var(--edge); font-weight: 600; transition: color 0.4s; pointer-events: none; view-transition-name: bar; }
.bar > * { pointer-events: auto; }
.brand { margin-right: auto; font-size: 1.2rem; font-weight: 700; letter-spacing: -0.02em; }
nav { display: flex; gap: clamp(1rem, 2.4vw, 2.4rem); }
.bar a { display: inline-flex; align-items: center; min-height: 44px; text-decoration: none; }
.bar a:hover { text-decoration: underline; text-decoration-thickness: 2px; }
.langs a { display: inline-grid; place-items: center; color: inherit; text-decoration: none; min-width: 44px; min-height: 44px; border: 0; background: none; color: inherit; font-weight: 600; }
.langs a[aria-current] { text-decoration: underline; text-underline-offset: 0.35em; text-decoration-thickness: 2px; }
.foot { position: relative; z-index: 20; display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.6rem 3rem; padding: 1.8rem var(--edge); background: #15171c; color: #eceef1; }
.foot p { max-width: 70ch; }
.foot div { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem 2rem; }
.foot a { display: inline-flex; align-items: center; min-height: 44px; }
@media (max-width: 520px) { .bar, nav { gap: 0.8rem; } .bar { font-size: 0.95rem; } .langs a { min-width: 40px; } }
@media (max-width: 359px) { .works { display: none !important; } } /* the first button of the page leads there */
</style>
