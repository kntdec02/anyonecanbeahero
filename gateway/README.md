# Brain Gateway (ChatGPT Actions Backend)

A tiny, zero-dependency, stateless HTTPS bridge between **ChatGPT Custom GPT Actions** and your private GitHub Brain repo (`kntdec02/anyonecanbeahero`). GitHub *is* the database.

## Endpoints
- `GET /health` — Public health check
- `GET /boot` — Returns `BOOT.md`, `INDEX.md`, and recent `diary/TIMELINE.md` in one call
- `GET /tree?prefix=` — Lists files in the repo
- `GET /note?path=` — Reads any plain UTF-8 file
- `POST /diary` — Creates `diary/sessions/<date>_<slug>.md` + updates `diary/TIMELINE.md` (+ `projects/<project>/DIARY.md` if cached)
- `POST /knowledge` — Upserts files under `knowledge/`, `raw/`, or `skills/`
- `GET /cache?project=` — Reads `projects/<project>/MAP.md` + `DIARY.md`
- `POST /cache` — Creates/updates `projects/<project>/MAP.md`

## Deploy Option 1: Cloudflare Workers (Free Tier)
```bash
cd gateway
npx wrangler login
npx wrangler secret put GITHUB_TOKEN      # Fine-grained PAT scoped to kntdec02/anyonecanbeahero (Contents: R/W)
npx wrangler secret put GATEWAY_API_KEY   # Random secret you paste into ChatGPT Actions Bearer Auth
npx wrangler deploy
```

## Deploy Option 2: Vercel (Free Tier)
```bash
cd gateway
npx vercel
# Add env vars in Vercel Dashboard:
#   GITHUB_TOKEN, GATEWAY_API_KEY, GITHUB_OWNER=kntdec02, GITHUB_REPO=anyonecanbeahero, GITHUB_BRANCH=main
npx vercel --prod
```

## Local Test
```bash
cd gateway
npm test
```
