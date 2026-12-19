# Kirilion, portfolio

Six interactive demos for made-up businesses, shown in their own colours, typefaces and motion. The only way to get in touch is a link to Telegram (`TELEGRAM` in `src/app.js`).

Vue 3, Vue Router, GSAP, Vite · static files on Cloudflare.

```
npm install
npm run dev     # http://localhost:5186
npm test
```

- `src/works.js`: the works and their order. The comment at the top lists what a new one needs
- `src/locales`: all texts, Ukrainian and English
- `public/works`: clips and screenshots recorded from the demos
- `public/og.jpg`: the cover for shared links, 1200×630. The meta tags in `index.html` are in Ukrainian for both languages
- Animation is on from the first visit; the switch in the footer or `?motion=off` turns it off
