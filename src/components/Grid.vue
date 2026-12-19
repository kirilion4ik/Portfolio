<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ScrollTrigger, calm, gsap, locale, t } from '../app.js'
import { SHOWN, face, paint } from '../works.js'

const root = ref(null)
let ctx
onMounted(() => {
  if (calm) return
  ctx = gsap.context((self) => {
    const cards = self.selector('li')
    ScrollTrigger.batch(cards, { start: 'top 96%', once: true, onEnter: (els) => gsap.from(els, { y: 70, rotation: (i) => (i % 2 ? 2.5 : -2.5), duration: 1, stagger: 0.08, ease: 'expo.out', clearProps: 'transform' }) })
  }, root.value)
})
onBeforeUnmount(() => ctx?.revert())
const to = (id) => ({ name: 'home', params: { locale: locale.value }, hash: `#${id}` })
</script>

<template>
  <section id="works" ref="root" class="grid" data-ink="#15171c">
    <div class="head">
      <h2>{{ t('nav.works') }}</h2>
      <p class="lead">{{ t('grid.text') }}</p>
    </div>
    <ul>
      <li v-for="w in SHOWN" :key="w.id" :style="paint(w)">
        <RouterLink class="shot" :to="to(w.id)" tabindex="-1" aria-hidden="true"><picture><source media="(max-width: 860px)" :srcset="`/works/${w.id}-m.webp`" width="780" height="584" /><img :src="`/works/${w.id}.webp`" alt="" width="1120" height="700" loading="lazy" /></picture></RouterLink>
        <div class="about">
          <h3 :style="face(w)">{{ t(`works.${w.id}.name`) }}</h3>
          <p class="kind">{{ t(`works.${w.id}.kind`) }}</p>
          <div class="go">
            <RouterLink :to="to(w.id)">{{ t('works.case') }}<span class="hidden">: {{ t(`works.${w.id}.name`) }}</span></RouterLink>
            <a :href="`${w.url}/${locale}`" target="_blank" rel="noopener">{{ t('works.open') }}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2h7v7M10 2 2 10" /></svg><span class="hidden">: {{ t(`works.${w.id}.name`) }}</span></a>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.grid { position: relative; padding: calc(var(--bar) + 1.2rem) var(--edge) clamp(3rem, 6vw, 5rem); background: #eceef1; }
.head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.6rem 3rem; margin-bottom: clamp(1.4rem, 2.4vw, 2.2rem); }
ul { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(0.8rem, 1.3vw, 1.2rem); }
li { display: grid; grid-template-rows: auto 1fr; overflow: hidden; border-radius: 12px; background: var(--bg); color: var(--ink); }
.shot { overflow: hidden; }
.shot img { width: 100%; height: auto; aspect-ratio: 2; object-fit: cover; transition: scale 0.9s var(--ease); }
li:hover .shot img { scale: 1.05; }
.about { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; gap: 0.35rem 1rem; padding: 1rem 1.2rem 0.6rem; }
h3 { margin: 0; font-size: calc(1.75rem * var(--size)); line-height: calc(1.9rem / 1); letter-spacing: -0.02em; white-space: nowrap; }
.kind { font-weight: 600; text-align: right; }
.go { grid-column: 1 / -1; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 1.4rem; }
.go a { display: inline-flex; align-items: center; gap: 0.45rem; min-height: 44px; font-weight: 620; }
.go a:hover { text-decoration-thickness: 2.5px; }
svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 2; }
@media (max-width: 1000px) { ul { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 860px) { .shot img { aspect-ratio: 4 / 3; } }
@media (max-width: 640px) {
  .about { grid-template-columns: minmax(0, 1fr); padding: 0.7rem 0.8rem 0.2rem; }
  h3 { font-size: calc(1.3rem * var(--size)); line-height: 1.5rem; }
  .kind { text-align: left; font-size: 0.95rem; }
  .go { flex-direction: column; font-size: 0.95rem; }
}
</style>
