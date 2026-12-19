<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { calm, gsap, locale, t } from '../app.js'
import { face, paint } from '../works.js'

const props = defineProps({ work: { type: Object, required: true }, first: Boolean })
const root = ref(null)
const video = ref(null)
let ctx, eye, tilt

// The name arrives the way its site moves: a plate spins, fog clears, a flower opens, a cloth wipes, a print develops, a ball bounces.
const ENTER = {
  polumysok: (q) => gsap.from(q('.name i'), { rotation: -200, scale: 0, duration: 1.1, stagger: 0.06, ease: 'back.out(1.5)' }),
  plai: (q) => gsap.from(q('.name i'), { filter: 'blur(26px)', opacity: 0, x: 70, duration: 2, stagger: 0.12, ease: 'power2.out' }),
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
  if (calm) return
  eye = new IntersectionObserver(([e]) => (e.isIntersecting ? video.value?.play().catch(() => {}) : video.value?.pause()), { threshold: 0.2 })
  eye.observe(video.value)
  ctx = gsap.context((self) => {
    const q = self.selector
    const name = ENTER[props.work.id]?.(q)
    if (name) { name.pause(0); gsap.to({}, { duration: 0.01, scrollTrigger: { trigger: root.value, start: 'top 45%', once: true, onEnter: () => name.play() } }) }
    const st = { trigger: root.value, start: 'top 80%', end: 'top -45%', scrub: 0.6 }
    gsap.timeline({ defaults: { ease: 'power2.out', duration: 1 }, scrollTrigger: st })
      .fromTo(q('.screen'), { rotationX: 62, yPercent: 46, scale: 0.78 }, { rotationX: 0, yPercent: 0, scale: 1 }, 0)
      .fromTo(q('.phone'), { yPercent: 130, rotation: 16 }, { yPercent: 0, rotation: 0, duration: 0.8 }, 0.35)
      .from(q('.tell > *'), { y: 46, opacity: 0, stagger: 0.1, duration: 0.5 }, 0.3)
    // The next work rolls over this one
    gsap.to(q('.stage > *'), { yPercent: -9, scale: 0.95, ease: 'none', scrollTrigger: { trigger: root.value, start: 'bottom 200%', end: 'bottom bottom', scrub: true } })
    tilt = { x: gsap.quickTo(q('.hold')[0], 'rotationX', { duration: 0.9, ease: 'power3' }), y: gsap.quickTo(q('.hold')[0], 'rotationY', { duration: 0.9, ease: 'power3' }) }
  }, root.value)
})
onBeforeUnmount(() => { eye?.disconnect(); ctx?.revert() })
</script>

<template>
  <section :id="work.id" ref="root" class="work" :class="{ first, calm }" :style="paint(work)" :data-ink="work.ink" @pointermove="look">
    <div class="stage">
      <h3 class="name" :style="face(work)" :aria-label="t(`works.${work.id}.name`)"><span aria-hidden="true"><i v-for="(l, n) in t(`works.${work.id}.name`)" :key="n + locale">{{ l === ' ' ? ' ' : l }}</i></span></h3>
      <div class="show">
        <div class="hold">
          <a class="screen" :href="`${work.url}/${locale}`" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">
            <video ref="video" :src="calm ? null : `/works/${work.id}.mp4`" :poster="`/works/${work.id}.webp`" muted loop playsinline preload="none" width="1120" height="700" />
          </a>
          <img class="phone" :src="`/works/${work.id}-phone.webp`" :alt="t('works.phone', { name: t(`works.${work.id}.name`) })" width="585" height="1266" loading="lazy" />
        </div>
      </div>
      <div class="tell">
        <p class="lead">{{ t(`works.${work.id}.text`) }}</p>
        <p>{{ t(`works.${work.id}.made`) }}</p>
        <a class="btn" :href="`${work.url}/${locale}`" target="_blank" rel="noopener">{{ t('works.open') }}<span class="hidden">: {{ t(`works.${work.id}.name`) }}</span></a>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Sections overlap by one screen, so each work slides over the one before it. */
.work { position: relative; height: 290svh; margin-top: -100svh; color: var(--ink); }
.work.first { margin-top: 0; }
.stage { position: sticky; top: 0; display: grid; grid-template-columns: minmax(0, 0.72fr) minmax(0, 1.5fr); grid-template-rows: auto minmax(0, 1fr); gap: 1.4rem clamp(1.5rem, 4vw, 4.5rem); height: 100svh; overflow: hidden; padding: calc(var(--bar) + 0.4rem) var(--edge) 2.4rem; background: var(--bg); }
.name { grid-column: 1 / -1; height: min(13.2vw, 25svh); font-size: min(13.2vw, 25svh); letter-spacing: -0.035em; white-space: nowrap; }
.name span { display: inline-block; font-size: calc(1em * var(--size)); line-height: calc(1em / var(--size)); }
.name i { display: inline-block; font-style: normal; will-change: transform; }
.tell { grid-column: 1; grid-row: 2; display: grid; align-content: end; justify-items: start; gap: 1.1rem; }
.show { grid-column: 2; grid-row: 2; align-self: end; justify-self: end; width: min(100%, calc((75svh - var(--bar) - 5rem) * 1.6)); perspective: 1300px; }
.hold { position: relative; transform-style: preserve-3d; }
.screen { display: block; border-radius: 12px; overflow: hidden; background: #0003; box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.45); transform-origin: 50% 100%; }
video { width: 100%; height: auto; aspect-ratio: 1.6; object-fit: cover; }
.phone { position: absolute; right: 3%; bottom: -3%; width: 19%; height: auto; border: 5px solid #101216; border-radius: 18px; box-shadow: 0 18px 40px -10px rgb(0 0 0 / 0.5); }
.work.calm { height: auto; margin: 0; }
.calm .stage { position: relative; min-height: 100svh; height: auto; }
@media (max-width: 860px) {
  .stage { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto minmax(0, 1fr); gap: 1.2rem; padding-bottom: 1.6rem; }
  .name { height: min(17vw, 17svh); font-size: min(16.4vw, 16.4svh); }
  .show { grid-column: 1; grid-row: 2; justify-self: start; width: min(100%, 48svh); }
  .phone { width: 35%; right: 4%; bottom: -58%; border-width: 3px; border-radius: 12px; }
  .tell { grid-row: 3; gap: 0.9rem; }
}
@media (max-width: 860px) and (max-height: 720px) { .phone { width: 27%; bottom: -8%; } }
/* A phone on its side: words on the left, pictures on the right */
@media (max-height: 560px) and (orientation: landscape) {
  .stage { grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); gap: 0.8rem 2rem; padding-bottom: 1.2rem; }
  .name { height: 14svh; font-size: 14svh; }
  .show { grid-column: 2; grid-row: 2; justify-self: end; width: min(100%, calc((83svh - var(--bar) - 3rem) * 1.6)); }
  .phone { right: 3%; bottom: -3%; width: 19%; }
  .tell { grid-row: 2; gap: 0.5rem; font-size: 0.92rem; }
}
</style>
