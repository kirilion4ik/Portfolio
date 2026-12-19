<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { calm, gsap, locale, t } from '../app.js'
import { face, paint } from '../works.js'

const props = defineProps({ work: { type: Object, required: true }, first: Boolean })
const root = ref(null)
const video = ref(null)
let ctx, eye, tilt
// On a phone a case is one short block and its film starts on a tap. The rolling scenes stay for wide screens.
const wide = matchMedia('(min-width: 861px)').matches
const still = calm || !wide
const film = ref(!still)
const playing = ref(false)
async function play() {
  film.value = true
  await nextTick()
  if (!video.value.paused) return video.value.pause()
  document.querySelectorAll('video').forEach((v) => v !== video.value && v.pause())
  video.value.play().catch(() => {})
}

// The name arrives the way its site moves: a plate spins, fog clears, a flower opens, a cloth wipes, a print develops, a ball bounces.
const ENTER = {
  polumysok: (q) => gsap.from(q('.name i'), { rotation: -200, scale: 0, duration: 1.1, stagger: 0.06, ease: 'back.out(1.5)' }),
  plai: (q) => gsap.from(q('.name i'), { filter: 'blur(26px)', x: 70, duration: 2, stagger: 0.12, ease: 'power2.out' }),
  makiv: (q) => gsap.from(q('.name i'), { scaleY: 0, scaleX: 0.5, transformOrigin: '50% 90%', duration: 1.5, stagger: 0.06, ease: 'elastic.out(1, 0.55)' }),
  glianets: (q) => gsap.fromTo(q('.name span'), { clipPath: 'inset(-10% 100% -10% 0)' }, { clipPath: 'inset(-10% -5% -10% 0)', duration: 1.3, ease: 'power3.inOut' }),
  proiavka: (q) => gsap.fromTo(q('.name i'), { opacity: 0, fontVariationSettings: "'wght' 900" }, { opacity: 1, fontVariationSettings: "'wght' 300", duration: 1.8, stagger: { each: 0.09, from: 'random' }, ease: 'power2.inOut' }),
  dotyk: (q) => gsap.from(q('.name i'), { y: '-70svh', rotation: () => gsap.utils.random(-60, 60), duration: 1.5, stagger: 0.07, ease: 'bounce.out' })
}
function look(e) {
  if (!tilt || e.pointerType === 'touch') return
  tilt.x(-9 * (e.clientY / innerHeight - 0.5))
  tilt.y(11 * (e.clientX / innerWidth - 0.5))
}
onMounted(() => {
  eye = new IntersectionObserver(([e]) => (e.isIntersecting ? !still && video.value?.play().catch(() => {}) : video.value?.pause()), { threshold: 0.5 })
  eye.observe(root.value.querySelector('.screen'))
  if (still) return
  ctx = gsap.context((self) => {
    const q = self.selector
    const name = ENTER[props.work.id]?.(q)
    if (name) { name.pause(0); gsap.to({}, { duration: 0.01, scrollTrigger: { trigger: root.value, start: 'top 45%', once: true, onEnter: () => name.play() } }) }
    const st = { trigger: root.value, start: 'top 85%', end: 'top 5%', scrub: 0.4 }
    gsap.timeline({ defaults: { ease: 'power2.out', duration: 1 }, scrollTrigger: st })
      .fromTo(q('.screen'), { rotationX: 62, yPercent: 46, scale: 0.78 }, { rotationX: 0, yPercent: 0, scale: 1 }, 0)
      .fromTo(q('.phone'), { yPercent: 130, rotation: 16 }, { yPercent: 0, rotation: 0, duration: 0.8 }, 0.35)
      .from(q('.tell > *'), { y: 46, stagger: 0.1, duration: 0.4 }, 0.3)
    // The next work rolls over this one
    gsap.to(q('.stage > *'), { yPercent: -9, scale: 0.95, ease: 'none', scrollTrigger: { trigger: root.value, start: 'bottom 200%', end: 'bottom bottom', scrub: true } })
    tilt = { x: gsap.quickTo(q('.hold')[0], 'rotationX', { duration: 0.9, ease: 'power3' }), y: gsap.quickTo(q('.hold')[0], 'rotationY', { duration: 0.9, ease: 'power3' }) }
  }, root.value)
})
onBeforeUnmount(() => { eye?.disconnect(); ctx?.revert() })
</script>

<template>
  <section :id="work.id" ref="root" class="work" :class="{ first, still }" :style="paint(work)" :data-ink="work.ink" @pointermove="look">
    <div class="stage">
      <h3 class="name" :style="face(work)" :aria-label="t(`works.${work.id}.name`)"><span aria-hidden="true"><i v-for="(l, n) in t(`works.${work.id}.name`)" :key="n + locale">{{ l === ' ' ? ' ' : l }}</i></span></h3>
      <div class="show">
        <div class="hold">
          <div class="screen">
            <picture><source media="(max-width: 860px)" :srcset="`/works/${work.id}-use.webp`" width="780" height="584" /><img :src="`/works/${work.id}.webp`" :alt="t('works.shot', { name: t(`works.${work.id}.name`) })" width="1120" height="700" loading="lazy" /></picture>
            <video v-if="film" v-show="playing || !still" ref="video" :src="`/works/${work.id}.mp4`" :poster="still ? null : `/works/${work.id}.webp`" muted loop playsinline preload="none" width="1120" height="700" aria-hidden="true" @play="playing = true" @pause="playing = false" />
          </div>
          <img class="phone" :src="`/works/${work.id}-phone.webp`" :alt="t('works.phone', { name: t(`works.${work.id}.name`) })" width="585" height="1266" loading="lazy" />
        </div>
      </div>
      <div class="tell">
        <dl>
          <div v-for="k in ['task', 'try', 'made']" :key="k"><dt>{{ t(`works.${k}`) }}</dt><dd>{{ t(`works.${work.id}.${k}`) }}</dd></div>
        </dl>
        <div class="acts">
          <a class="btn" :href="`${work.url}/${locale}`" target="_blank" rel="noopener">{{ t('works.open') }}<span class="hidden">: {{ t(`works.${work.id}.name`) }}</span></a>
          <button v-if="still" class="link play" type="button" @click="play">{{ t(playing ? 'works.pause' : 'works.play') }}<span class="hidden">: {{ t(`works.${work.id}.name`) }}</span></button>
          <RouterLink class="all" :to="{ name: 'home', params: { locale }, hash: '#works' }">{{ t('works.all') }}</RouterLink>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Sections overlap by one screen, so each work slides over the one before it. */
.work { position: relative; height: 235svh; margin-top: -100svh; color: var(--ink); }
.work.first { margin-top: 0; }
.stage { position: sticky; top: 0; display: grid; grid-template-columns: minmax(0, 0.72fr) minmax(0, 1.5fr); grid-template-rows: auto minmax(0, 1fr); gap: 1.4rem clamp(1.5rem, 4vw, 4.5rem); height: 100svh; overflow: hidden; padding: calc(var(--bar) + 0.4rem) var(--edge) 2.4rem; background: var(--bg); }
.name { grid-column: 1 / -1; height: min(13.2vw, 25svh); font-size: min(13.2vw, 25svh); letter-spacing: -0.035em; white-space: nowrap; }
.name span { display: inline-block; font-size: calc(1em * var(--size)); line-height: calc(1em / var(--size)); }
.name i { display: inline-block; font-style: normal; will-change: transform; }
.tell { grid-column: 1; grid-row: 2; display: grid; align-content: end; justify-items: start; gap: 1.1rem; }
.show { grid-column: 2; grid-row: 2; align-self: end; justify-self: end; width: min(100%, calc((75svh - var(--bar) - 5rem) * 1.6)); perspective: 1300px; }
.hold { position: relative; transform-style: preserve-3d; }
.screen { display: block; border-radius: 12px; overflow: hidden; background: #0003; box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.45); transform-origin: 50% 100%; }
.screen { position: relative; }
.screen img { width: 100%; height: auto; }
video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.play { min-height: 44px; font-weight: 600; }
dl { display: grid; gap: 0.8rem; max-width: 40rem; }
dt { font-weight: 700; }
dd { line-height: 1.4; }
.acts { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem 1.6rem; }
.all { display: inline-flex; align-items: center; min-height: 44px; font-weight: 600; }
.phone { position: absolute; right: 3%; bottom: -3%; width: 19%; height: auto; border: 5px solid #101216; border-radius: 18px; box-shadow: 0 18px 40px -10px rgb(0 0 0 / 0.5); }
.work.still { height: auto; margin: 0; }
.still .stage { position: relative; min-height: 100svh; height: auto; }
@media (max-width: 860px) {
  .work { scroll-margin-top: 0; }
  .still .stage { min-height: 0; grid-template-columns: minmax(0, 1fr); grid-template-rows: none; gap: 1rem; padding-block: calc(var(--bar) + 0.3rem) 2rem; }
  .name { height: min(13vw, 5rem); font-size: min(12.6vw, 4.8rem); }
  .show { grid-column: 1; grid-row: auto; justify-self: stretch; width: auto; perspective: none; }
  .screen { box-shadow: none; }
  .phone { display: none; }
  .tell { grid-row: auto; }
}
</style>
