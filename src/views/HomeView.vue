<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { locale, readInk, t } from '../app.js'
import { WORKS, face, paint } from '../works.js'
import Hero from '../components/Hero.vue'
import Work from '../components/Work.vue'
import Write from '../components/Write.vue'

// What a client can ask for, shown only where a live site already does it
const CAN = ['order', 'booking', 'price', 'admin', 'langs']
const doing = (c) => (c === 'admin' || c === 'langs' ? WORKS : WORKS.filter((w) => w.can.includes(c)))
const open = ref(null)
onMounted(() => nextTick(readInk))
</script>

<template>
  <Hero />
  <div id="works">
    <h2 class="hidden">{{ t('nav.works') }}</h2>
    <Work v-for="(w, i) in WORKS" :key="w.id" :work="w" :first="!i" />
  </div>
  <section class="can" data-ink="#15171c">
    <h2>{{ t('can.title') }}</h2>
    <ul>
      <li v-for="c in CAN" :key="c" :class="{ open: open === c }" @pointerenter="open = c" @pointerleave="open = null">
        <div><h3>{{ t(`can.${c}.name`) }}</h3><p>{{ t(`can.${c}.text`) }}</p></div>
        <p class="where"><a v-for="w in doing(c)" :key="w.id" :href="`${w.url}/${locale}`" target="_blank" rel="noopener" :style="{ ...paint(w), ...face(w) }">{{ t(`works.${w.id}.name`) }}</a></p>
      </li>
    </ul>
  </section>
  <Write />
</template>

<style scoped>
.can { position: relative; z-index: 10; padding: clamp(4rem, 9vw, 8rem) var(--edge); background: #eceef1; color: #15171c; }
.can > h2 { max-width: 16ch; margin-bottom: clamp(2rem, 5vw, 4rem); }
.can li { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0.9rem 3rem; align-items: center; padding: 1.5rem 0; border-top: 2px solid #15171c; }
.can h3 { font-size: clamp(1.5rem, 2.5vw, 2.3rem); font-weight: 600; line-height: 1.12; letter-spacing: -0.02em; transition: translate 0.6s var(--ease); }
.can li.open h3 { translate: 0.5em 0; }
.can li > div p { margin-top: 0.3rem; max-width: 46ch; }
.where { display: flex; flex-wrap: wrap; gap: 0.45rem; }
.where a { display: inline-flex; align-items: center; height: 48px; padding: 0 1rem; border-radius: 6px; background: var(--bg); color: var(--ink); font-size: calc(1.15rem * (0.4 + 0.6 * var(--size))); text-decoration: none; transition: translate 0.5s var(--ease); }
.where a:hover, .where a:focus-visible { translate: 0 -5px; text-decoration: underline; }
.where a:focus-visible { outline-color: #15171c; }
@media (max-width: 860px) { .can li { grid-template-columns: minmax(0, 1fr); } }
</style>
