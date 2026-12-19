<script setup>
import { nextTick, onMounted } from 'vue'
import { readInk, t } from '../app.js'
import { SHOWN } from '../works.js'
import Hero from '../components/Hero.vue'
import Work from '../components/Work.vue'
import Grid from '../components/Grid.vue'
import Talk from '../components/Talk.vue'

onMounted(() => nextTick(readInk))
</script>

<template>
  <Hero />
  <div id="works">
    <Grid />
    <Work v-for="(w, i) in SHOWN" :key="w.id" :work="w" :first="!i" />
  </div>
  <Talk />
</template>
