# Cloudflare Workers HTML-to-PDF & Screenshot Starter

Generate print-ready Chromium PDFs and banner-blocked website screenshots directly from a Cloudflare Worker using the zero-dependency [`@spork-run/sdk`](https://www.npmjs.com/package/@spork-run/sdk)—no Browser Rendering pool management, no Durable Objects boilerplate, and `store: false` Zero Data Retention binary streaming.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/spork-run/cloudflare-pdf-starter)

Or scaffold locally with C3:

```bash
npm create cloudflare@latest -- --template=spork-run/cloudflare-pdf-starter
```

## Quickstart

```bash
npm install
npm run dev
```

Open http://localhost:8787 to test HTML-to-PDF and website screenshots immediately (falls back to Spork's keyless `/v1/try/*` sandbox when `SPORK_API_KEY` is not set).

### Production Setup (1,000 Free Trial Credits)

```bash
npx wrangler secret put SPORK_API_KEY
npm run deploy
```

Get an API key at https://spork.run/app/keys (1,000 free trial credits, no credit card).

## Endpoints Included

- `GET /` — Interactive browser demo UI
- `POST /api/pdf` — Renders HTML or a public URL to PDF (`application/pdf`)
- `POST /api/screenshot` — Captures a banner-blocked PNG screenshot (`image/png`)

## Learn More

- [Cloudflare Browser Rendering vs. Managed API Guide](https://spork.run/guides/cloudflare-browser-rendering-vs-managed-api)
- [Spork TypeScript SDK Docs](https://spork.run/sdk/typescript)
- [Spork HTML-to-PDF API](https://spork.run/tools/html-to-pdf-api)

## License

MIT
