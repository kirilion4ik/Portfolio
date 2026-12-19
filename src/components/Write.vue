<script setup>
import { computed, nextTick, ref } from 'vue'
import { TELEGRAM, readInk, t } from '../app.js'
import { WORKS, face, paint, work } from '../works.js'

// The visitor tries their own name on in the look of every work; the choice goes along with the message.
const form = ref({ business: '', style: 'makiv' })
const look = computed(() => work(form.value.style))
const shown = computed(() => form.value.business.trim() || t('write.sample'))
// Long names get smaller so they stay on one or two lines
const fit = computed(() => Math.min(1, 9 / Math.max(...shown.value.split(/\s+/).map((w) => w.length))))
const pick = (id) => { form.value.style = id; nextTick(readInk) }
</script>

<template>
  <section id="write" class="write" :style="paint(look)" :data-ink="look.ink">
    <div class="try">
      <h2 class="lead">{{ t('write.title') }}</h2>
      <Transition name="wear" mode="out-in"><p :key="form.style" class="shown" :style="{ ...face(look), '--fit': fit }">{{ shown }}</p></Transition>
      <fieldset>
        <legend>{{ t('write.style') }}</legend>
        <label v-for="w in WORKS" :key="w.id" class="chip" :style="{ ...paint(w), ...face(w) }"><input type="radio" name="style" :value="w.id" :checked="form.style === w.id" @change="pick(w.id)" /><span>{{ t(`works.${w.id}.name`) }}</span></label>
      </fieldset>
    </div>
    <div class="sheet">
      <label class="field"><span>{{ t('write.business') }}</span><input v-model="form.business" class="input" maxlength="60" autocomplete="organization" /></label>
      <p>{{ t('write.text') }}</p>
      <a class="btn" :href="TELEGRAM" target="_blank" rel="noopener">{{ t('write.telegram') }}</a>
      <p class="nick">@Kirilion4ik</p>
    </div>
  </section>
</template>

<style scoped>
.write { position: relative; z-index: 10; display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); gap: 2.4rem clamp(2rem, 5vw, 5rem); align-items: stretch; min-height: 100svh; padding: calc(var(--bar) + 1.4rem) var(--edge) clamp(2rem, 4vw, 3.4rem); background: var(--bg); color: var(--ink); transition: background-color 0.6s, color 0.6s; }
.try { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 1.6rem; }
.try h2 { max-width: 34rem; font-weight: 560; letter-spacing: -0.01em; line-height: 1.35; }
.shown { align-self: center; min-width: 0; font-size: calc(9.2vw * var(--size) * var(--fit)); line-height: 0.98; letter-spacing: -0.03em; overflow-wrap: anywhere; }
.wear-enter-active { transition: translate 0.55s var(--ease), opacity 0.3s; }
.wear-leave-active { transition: translate 0.2s ease-in, opacity 0.2s; }
.wear-enter-from { translate: 0 0.35em; opacity: 0; }
.wear-leave-to { translate: 0 -0.2em; opacity: 0; }
fieldset { display: flex; flex-wrap: wrap; gap: 0.5rem; }
legend { margin-bottom: 0.7rem; }
.chip { position: relative; }
.chip input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.chip span { display: flex; align-items: center; height: 52px; padding: 0 1.1rem; border: 3px solid var(--bg); border-radius: 6px; background: var(--bg); color: var(--ink); font-size: calc(1.25rem * (0.4 + 0.6 * var(--size))); box-shadow: 0 0 0 1px rgb(0 0 0 / 0.18); transition: box-shadow 0.3s; }
.chip input:checked + span { box-shadow: 0 0 0 4px #fff, 0 0 0 7px #15171c; }
.chip input:focus-visible + span { outline: 3px solid #15171c; outline-offset: 9px; }
.sheet { align-self: center; display: grid; gap: 1rem; padding: clamp(1.2rem, 2.4vw, 2.2rem); border-radius: 12px; background: #eceef1; color: #15171c; --bg: #eceef1; --ink: #15171c; }
.sheet .btn { text-align: center; }
.nick { text-align: center; font-weight: 600; user-select: all; }
@media (max-width: 860px) { .write { grid-template-columns: minmax(0, 1fr); } .shown { font-size: calc(15vw * var(--size) * var(--fit)); min-height: 2em; } }
</style>
