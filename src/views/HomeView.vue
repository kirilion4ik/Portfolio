<script setup>
import { nextTick, onMounted } from 'vue'
import { readInk, t } from '../app.js'
import { WORKS } from '../works.js'
import Hero from '../components/Hero.vue'
import Work from '../components/Work.vue'
import Write from '../components/Write.vue'

onMounted(() => nextTick(readInk))
</script>

<template>
  <Hero />
  <div id="works">
    <h2 class="hidden">{{ t('nav.works') }}</h2>
    <Work v-for="(w, i) in WORKS" :key="w.id" :work="w" :first="!i" />
  </div>
  <Write />
</template>
