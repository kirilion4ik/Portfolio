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
- `public/works/<id>-m.webp`, `<id>-use.webp`: 4:3 covers for phones, shot from the demos
- `public/og-uk.jpg`, `og-en.jpg`: covers for shared links, 1200×630
- Motion follows the system setting; the visitor can switch it on the first screen or in the footer (`?motion=on` and `?motion=off` work too).

## The copy next to the live site

Live: `kirilion`, the copy: `kirilion-new`. Every demo has a copy under the same name with `-new`.

```
npx vite build                        # for the copy set VITE_COPY=-new first
node tools/pages.mjs portfolio -new    # without -new for the live site
npx wrangler deploy --env new
```

`tools/pages.mjs <site>` saves the pages of any of the seven sites (`tools/sites.mjs` lists them) as HTML in both languages, with the sitemap and 404 pages. It needs Chrome.

## Browser checks

Build the seven sites and save their pages, then `npm run e2e`. Every site runs on a local Worker with an empty database; orders and bookings are answered by the test and never leave it.
