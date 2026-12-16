<script setup>
import { RouterLink } from 'vue-router'
import { locale, t } from '../app.js'
import { WORKS, face } from '../works.js'
</script>

<template>
  <section class="page lost" data-ink="#15171c">
    <h1 aria-label="404"><span v-for="(n, i) in '404'" :key="i" aria-hidden="true" :style="{ ...face(WORKS[i * 2]), color: ['#b8780a', '#2f6f9c', '#d41c23'][i] }">{{ n }}</span></h1>
    <p class="lead">{{ t('lost.text') }}</p>
    <RouterLink class="btn" :to="{ name: 'home', params: { locale } }">{{ t('lost.home') }}</RouterLink>
  </section>
</template>

<style scoped>
.lost { display: grid; align-content: center; justify-items: start; gap: 1.4rem; min-height: 100svh; }
h1 { display: flex; font-size: clamp(8rem, 30vw, 28rem); line-height: 0.85; }
</style>
