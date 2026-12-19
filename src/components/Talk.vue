<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { TELEGRAM, calm, gsap, locale, t } from '../app.js'

const root = ref(null)
const nick = `@${TELEGRAM.split('/').at(-1)}`
const copied = ref(false)
async function copy() {
  try {
    await navigator.clipboard.writeText(nick)
    copied.value = true
    setTimeout(() => (copied.value = false), 2500)
  } catch {
    getSelection().selectAllChildren(root.value.querySelector('.nick'))
  }
}
let ctx
onMounted(() => {
  if (calm) return
  ctx = gsap.context((self) => {
    gsap.from(self.selector('h2 b'), { yPercent: 22, duration: 1.1, stagger: 0.09, ease: 'expo.out', scrollTrigger: { trigger: root.value, start: 'top 60%', once: true } })
  }, root.value)
})
onBeforeUnmount(() => ctx?.revert())
</script>

<template>
  <section ref="root" class="talk" data-ink="#ffffff">
    <h2 :aria-label="t('talk.title')"><span v-for="w in t('talk.title').split(' ')" :key="w + locale" aria-hidden="true"><b>{{ w }}</b></span></h2>
    <div>
      <p class="lead">{{ t('talk.text') }}</p>
      <div class="reach">
        <a class="btn" :href="TELEGRAM" target="_blank" rel="noopener">{{ t('telegram') }}</a>
        <p><span class="nick">{{ nick }}</span> <button class="link" type="button" @click="copy">{{ t('talk.copy') }}</button> <span role="status">{{ copied ? t('talk.copied') : '' }}</span></p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.talk { --bg: #1c46c4; --ink: #fff; position: relative; z-index: 10; display: grid; gap: clamp(2rem, 5vw, 4rem); align-content: center; min-height: 72svh; padding: calc(var(--bar) + 2rem) var(--edge) clamp(3rem, 6vw, 5rem); background: var(--bg); color: var(--ink); }
h2 { display: flex; flex-wrap: wrap; gap: 0 0.24em; font-size: clamp(3rem, 9.4vw, 9rem); font-weight: 800; letter-spacing: -0.04em; }
h2 span { display: block; overflow: clip; overflow-clip-margin: 0.04em; padding-block: 0.06em 0.14em; }
h2 b { display: block; font-weight: inherit; }
div { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1.6rem 3rem; }
.lead { max-width: 34ch; }
.reach { display: grid; justify-content: start; justify-items: start; gap: 0.6rem; }
.nick { font-size: 1.3rem; font-weight: 650; user-select: all; }
</style>
