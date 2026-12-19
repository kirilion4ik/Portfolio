import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { SHOWN, WORKS } from '../src/works.js'

const [uk, en] = ['uk', 'en'].map((l) => JSON.parse(readFileSync(new URL(`../src/locales/${l}.json`, import.meta.url))))
const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${p}${k}.`) : `${p}${k}`))

test('both languages have the same texts', () => assert.deepEqual(keys(uk), keys(en)))

test('every work is in the grid and has its texts and files', () => {
  assert.equal(SHOWN.filter(Boolean).length, WORKS.length)
  for (const { id } of WORKS) {
    for (const k of ['name', 'kind', 'task', 'try', 'made']) assert.ok(uk.works[id][k], `${id}.${k}`)
    for (const f of ['.webp', '.mp4', '-phone.webp', '-m.webp', '-use.webp']) assert.ok(existsSync(new URL(`../public/works/${id}${f}`, import.meta.url)), id + f)
  }
})
