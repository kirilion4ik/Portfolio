<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import { api, errorText, readInk, t } from '../app.js'
import { WORKS, face, paint, work } from '../works.js'

// The visitor tries their own name on in the look of every work; the choice goes along with the message.
const form = reactive({ business: '', style: 'makiv', name: '', contact: '', message: '', agree: false })
const fields = ref({})
const error = ref('')
const busy = ref(false)
const sent = ref(false)
const el = ref(null)
const look = computed(() => work(form.style))
const shown = computed(() => form.business.trim() || t('write.sample'))
// Long names get smaller so they stay on one or two lines
const fit = computed(() => Math.min(1, 9 / Math.max(...shown.value.split(/\s+/).map((w) => w.length))))
const pick = (id) => { form.style = id; nextTick(readInk) }

async function send() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  fields.value = {}
  try {
    await api('/requests', { method: 'POST', body: { ...form } })
    sent.value = true
    await nextTick()
    el.value?.querySelector('.done').focus()
  } catch (e) {
    error.value = errorText(e)
    fields.value = e.fields || {}
    await nextTick()
    el.value?.querySelector('[aria-invalid=true]')?.focus()
  }
  busy.value = false
}
</script>

<template>
  <section id="write" ref="el" class="write" :style="paint(look)" :data-ink="look.ink">
    <div class="try">
      <h2 class="lead">{{ t('write.title') }}</h2>
      <Transition name="wear" mode="out-in"><p :key="form.style" class="shown" :style="{ ...face(look), '--fit': fit }">{{ shown }}</p></Transition>
      <fieldset>
        <legend>{{ t('write.style') }}</legend>
        <label v-for="w in WORKS" :key="w.id" class="chip" :style="{ ...paint(w), ...face(w) }"><input type="radio" name="style" :value="w.id" :checked="form.style === w.id" @change="pick(w.id)" /><span>{{ t(`works.${w.id}.name`) }}</span></label>
      </fieldset>
    </div>
    <div v-if="sent" class="sheet done" tabindex="-1" role="status"><h3>{{ t('write.done') }}</h3><p>{{ t('write.doneText') }}</p></div>
    <form v-else class="sheet" novalidate @input="fields = {}; error = ''" @submit.prevent="send">
      <label class="field"><span>{{ t('write.business') }}</span><input v-model="form.business" class="input" maxlength="60" autocomplete="organization" :aria-invalid="!!fields.business" /><span v-if="fields.business" class="error">{{ t('fields.business') }}</span></label>
      <label class="field"><span>{{ t('write.name') }}</span><input v-model="form.name" class="input" maxlength="80" autocomplete="name" :aria-invalid="!!fields.name" /><span v-if="fields.name" class="error">{{ t('fields.name') }}</span></label>
      <label class="field"><span>{{ t('write.contact') }}</span><input v-model="form.contact" class="input" maxlength="120" :aria-invalid="!!fields.contact" /><span v-if="fields.contact" class="error">{{ t('fields.contact') }}</span></label>
      <label class="field"><span>{{ t('write.message') }}</span><textarea v-model="form.message" class="input" rows="3" maxlength="2000" /></label>
      <label class="check"><input v-model="form.agree" type="checkbox" :aria-invalid="!!fields.agree" /><span>{{ t('write.agree') }}<span v-if="fields.agree" class="error"><br />{{ t('fields.agree') }}</span></span></label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="btn" type="submit" :disabled="busy">{{ t(busy ? 'write.sending' : 'write.send') }}</button>
    </form>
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
.sheet h3 { font-size: 2rem; line-height: 1.1; letter-spacing: -0.02em; }
textarea { resize: vertical; }
@media (max-width: 860px) { .write { grid-template-columns: minmax(0, 1fr); } .shown { font-size: calc(15vw * var(--size) * var(--fit)); min-height: 2em; } }
</style>
