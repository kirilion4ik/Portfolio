<script setup>
import { onMounted, reactive, ref } from 'vue'
import { api, day, errorText, t } from '../app.js'
import { face, paint, work } from '../works.js'

const state = ref('loading')
const list = ref([])
const password = ref('')
const error = ref('')
const asking = ref(null)

async function load() {
  error.value = ''
  try {
    list.value = (await api('/admin/board')).requests.map((r) => reactive(r))
    state.value = 'in'
  } catch (e) {
    state.value = 'out'
    if (e.status !== 401) error.value = errorText(e)
  }
}
async function run(job) {
  error.value = ''
  try {
    await job()
  } catch (e) {
    error.value = errorText(e)
    if (e.status === 401 && state.value === 'in') state.value = 'out'
    return false
  }
  return true
}
const login = () => run(async () => { await api('/admin/login', { method: 'POST', body: { password: password.value } }); password.value = ''; await load() })
const logout = () => run(async () => { await api('/admin/logout', { method: 'POST', body: {} }); state.value = 'out'; list.value = [] })
async function mark(r, status) {
  if (await run(() => api(`/admin/requests/${r.id}`, { method: 'PATCH', body: { status } }))) r.status = status
  else if (state.value === 'in') { const text = error.value; await load(); error.value = text }
}
const remove = (r) => run(async () => { await api(`/admin/requests/${r.id}`, { method: 'DELETE' }); list.value = list.value.filter((x) => x !== r); asking.value = null })
onMounted(load)
</script>

<template>
  <section class="page" data-ink="#15171c">
    <p v-if="state === 'loading'">{{ t('loading') }}</p>
    <form v-else-if="state === 'out'" class="login" @submit.prevent="login">
      <h1>{{ t('admin.title') }}</h1>
      <label class="field"><span>{{ t('admin.password') }}</span><input v-model="password" class="input" type="password" autocomplete="current-password" required /></label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="btn" type="submit">{{ t('admin.login') }}</button>
    </form>
    <template v-else>
      <div class="head"><h1>{{ t('admin.title') }}</h1><button class="btn btn--quiet" type="button" @click="logout">{{ t('admin.logout') }}</button></div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="!list.length">{{ t('admin.empty') }}</p>
      <ul>
        <li v-for="r in list" :key="r.id">
          <span class="look" :style="work(r.style) && { ...paint(work(r.style)), ...face(work(r.style)) }">{{ r.business }}</span>
          <div><p><strong>{{ r.name }}</strong>, {{ day(r.created_at.slice(0, 10)) }}</p><p>{{ r.contact }}</p><p class="msg">{{ r.message }}</p></div>
          <div class="act">
            <label><span class="hidden">{{ t('admin.status') }}</span><select class="input" :value="r.status" @change="mark(r, $event.target.value)"><option v-for="s in ['new', 'talking', 'closed']" :key="s" :value="s">{{ t(`admin.statuses.${s}`) }}</option></select></label>
            <button v-if="asking !== r.id" class="link" type="button" @click="asking = r.id">{{ t('admin.remove') }}</button>
            <template v-else><button class="link error" type="button" @click="remove(r)">{{ t('admin.sure') }}</button> <button class="link" type="button" @click="asking = null">{{ t('admin.keep') }}</button></template>
          </div>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.page { min-height: 100svh; }
h1 { font-size: clamp(2.2rem, 5vw, 4rem); }
.login { display: grid; gap: 1.2rem; max-width: 24rem; }
.head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 2rem; }
li { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr) 13rem; gap: 0.8rem 2rem; align-items: start; padding: 1.2rem 0; border-top: 2px solid var(--ink); overflow-wrap: anywhere; }
.look { justify-self: start; padding: 0.7rem 1rem; border-radius: 6px; background: var(--bg); color: var(--ink); font-size: calc(1.4rem * (0.4 + 0.6 * var(--size))); line-height: 1.1; }
.msg { margin-top: 0.4rem; white-space: pre-line; }
.act { display: grid; justify-items: start; }
.act label { width: 100%; }
@media (max-width: 860px) { li { grid-template-columns: minmax(0, 1fr); } }
</style>
