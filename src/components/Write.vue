<script setup>
import { TELEGRAM, calm, t } from '../app.js'
</script>

<template>
  <section id="write" class="write" :class="{ calm }" data-ink="#ffffff">
    <h2>{{ t('write.title') }}</h2>
    <p class="lead">{{ t('write.text') }}</p>
    <a class="btn" :href="TELEGRAM" target="_blank" rel="noopener">{{ t('write.telegram') }}</a>
    <p class="nick">@Kirilion4ik</p>
  </section>
</template>

<style scoped>
/* Slides over the last work the way the works slide over each other */
.write { --bg: #1c46c4; --ink: #fff; position: relative; z-index: 10; display: grid; align-content: center; justify-items: start; gap: 1.6rem; min-height: 100svh; margin-top: -100svh; padding: calc(var(--bar) + 1.4rem) var(--edge) clamp(2rem, 4vw, 3.4rem); background: var(--bg); color: var(--ink); }
.write.calm { margin-top: 0; }
h2 { max-width: 12ch; font-size: clamp(2.8rem, 10vw, 9rem); font-weight: 800; }
.lead { max-width: 34ch; }
.nick { font-weight: 600; user-select: all; }
@media (max-width: 520px) { .btn { justify-self: stretch; } .nick { justify-self: center; } }
</style>
