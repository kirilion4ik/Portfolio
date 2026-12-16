# Kirilion, portfolio

Five live websites shown in their own colours, typefaces and motion, and a request form with an inbox.

Vue 3, Vue Router, GSAP, Vite · Cloudflare Worker + D1.

```
npm install
cp .dev.vars.example .dev.vars
npm run dev:api   # http://localhost:8793
npm run dev:web   # http://localhost:5186
npm test
```

- `src/works.js`: the works. The comment at the top lists what a new one needs
- `public/works`: clips and screenshots recorded from the live sites
- `worker/`: API and the database schema, created on the first request
- Telegram: create a bot with @BotFather, run `npx wrangler secret put TELEGRAM_TOKEN` and paste its token, then follow the steps in the inbox
- Inbox: `/uk/admin`, password in the `ADMIN_PASSWORD` secret
