// Every work brings its own colours, typeface and way to move. `size` evens out how large the faces look.
// To add a work: an object here, texts in locales under works.<id>, files in public/works, its id in STYLES in worker/index.js.
const live = (host) => `https://${host}.kirilion4ik0608.workers.dev`

export const WORKS = [
  { id: 'polumysok', url: live('restaurant'), bg: '#eeb033', ink: '#2b1512', font: "'Dela Gothic One'", weight: 400, size: 0.84, can: ['order', 'booking'] },
  { id: 'plai', url: live('plai-cabins'), bg: '#14201b', ink: '#e6eae8', font: "'Ysabeau Office Variable'", weight: 300, size: 1.32, can: ['booking'] },
  { id: 'makiv', url: live('makiv-flowers'), bg: '#87b8db', ink: '#360a17', font: "'Commissioner Variable'", weight: 800, size: 1, can: ['order'] },
  { id: 'glianets', url: live('glianets-detailing'), bg: '#1c46c4', ink: '#ffffff', font: "'Sofia Sans Extra Condensed Variable'", weight: 900, size: 1.4, caps: true, can: ['price', 'booking'] },
  { id: 'proiavka', url: live('proiavka-photo'), bg: '#f5322d', ink: '#170a0b', font: "'Geologica Variable'", weight: 300, size: 0.98, can: ['booking'] }
]
export const work = (id) => WORKS.find((w) => w.id === id)
export const face = (w) => ({ fontFamily: `${w.font}, 'Commissioner Variable', sans-serif`, fontWeight: w.weight, textTransform: w.caps ? 'uppercase' : 'none', '--size': w.size })
export const paint = (w) => ({ '--bg': w.bg, '--ink': w.ink })
