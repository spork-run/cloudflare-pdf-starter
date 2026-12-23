import { SporkApiError, SporkClient } from '@spork-run/sdk';

export interface Env {
  SPORK_API_KEY?: string;
}

const DEMO_PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Cloudflare Workers + Spork PDF &amp; Screenshot Starter</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 780px; margin: 48px auto; padding: 0 20px; color: #141413; line-height: 1.55; }
  h1 { font-size: 30px; letter-spacing: -0.02em; margin-bottom: 8px; }
  p { color: #444; }
  textarea, input, select { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #d4d4d0; border-radius: 8px; font: 13px ui-monospace, monospace; background: #faf9f6; }
  .row { display: flex; gap: 10px; margin: 14px 0; flex-wrap: wrap; }
  button { padding: 10px 16px; border: 0; border-radius: 8px; background: #141413; color: #fff; font-weight: 600; cursor: pointer; }
  button.sec { background: #fff; color: #141413; border: 1px solid #141413; }
  #out { margin-top: 20px; }
  iframe, img { width: 100%; border: 1px solid #d4d4d0; border-radius: 10px; }
  iframe { height: 460px; }
</style>
</head>
<body>
  <h1>Cloudflare Workers + Spork Starter</h1>
  <p>Zero-dependency HTML-to-PDF &amp; website screenshots from a Cloudflare Worker using <code>@spork-run/sdk</code> (streams raw bytes with <code>store: false</code>).</p>
  <textarea id="html" rows="8">&lt;h1&gt;Invoice #1042&lt;/h1&gt;&lt;p&gt;Rendered from a Cloudflare Worker via Spork.&lt;/p&gt;</textarea>
  <div class="row">
    <button onclick="renderPdf()">Render HTML to PDF</button>
    <button class="sec" onclick="captureShot()">Screenshot example.com</button>
  </div>
  <div id="out"></div>
  <script>
    async function renderPdf() {
      const out = document.getElementById('out');
      out.textContent = 'Rendering PDF...';
      const r = await fetch('/api/pdf', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ html: document.getElementById('html').value, format: 'a4' }) });
      if (!r.ok) { out.textContent = 'Error: ' + await r.text(); return; }
      const url = URL.createObjectURL(await r.blob());
      out.innerHTML = '<p><a href="' + url + '" download="worker-output.pdf">Download PDF</a></p><iframe src="' + url + '"></iframe>';
    }
    async function captureShot() {
      const out = document.getElementById('out');
      out.textContent = 'Capturing screenshot...';
      const r = await fetch('/api/screenshot', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ url: 'https://example.com', viewport_preset: 'desktop' }) });
      if (!r.ok) { out.textContent = 'Error: ' + await r.text(); return; }
      const url = URL.createObjectURL(await r.blob());
      out.innerHTML = '<img src="' + url + '" alt="Website screenshot" />';
    }
  </script>
</body>
</html>`;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/') {
      return new Response(DEMO_PAGE, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    if (request.method === 'POST' && (url.pathname === '/api/pdf' || url.pathname === '/api/screenshot')) {
      const isPdf = url.pathname === '/api/pdf';
      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
      }

      const apiKey = env.SPORK_API_KEY?.trim();
      try {
        if (apiKey) {
          const spork = new SporkClient({ apiKey, autoIdempotencyKey: true });
          const result = isPdf
            ? await spork.htmlToPdfBinary({
                ...(typeof body.url === 'string' ? { url: body.url } : { html: String(body.html ?? '') }),
                format: (body.format as 'a4' | 'letter') ?? 'a4',
                print_background: true,
                store: false,
              })
            : await spork.screenshotBinary({
                url: String(body.url ?? 'https://example.com'),
                viewport_preset: (body.viewport_preset as 'desktop' | 'mobile' | 'tablet') ?? 'desktop',
                block_banners: true,
                store: false,
              });

          return new Response(new Uint8Array(result.bytes), {
            headers: {
              'Content-Type': isPdf ? 'application/pdf' : 'image/png',
              'Cache-Control': 'no-store',
              'X-Spork-Mode': 'authenticated-zdr',
            },
          });
        }

        // Demo fallback: Spork keyless /v1/try/* sandbox (10 free credits/week)
        const tryEndpoint = isPdf ? 'https://api.spork.run/v1/try/pdf' : 'https://api.spork.run/v1/try/screenshot';
        const tryRes = await fetch(tryEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = (await tryRes.json()) as { url?: string; message?: string; error?: string };
        if (!tryRes.ok || !data.url) {
          return Response.json({ error: data.message || data.error || 'Sandbox request failed.' }, { status: tryRes.status || 502 });
        }
        const assetRes = await fetch(data.url);
        return new Response(assetRes.body, {
          headers: {
            'Content-Type': isPdf ? 'application/pdf' : 'image/png',
            'Cache-Control': 'no-store',
            'X-Spork-Mode': 'sandbox',
          },
        });
      } catch (err) {
        if (err instanceof SporkApiError) {
          return Response.json({ error: err.message, code: err.code }, { status: err.status || 502 });
        }
        return Response.json({ error: 'Unexpected Worker error.' }, { status: 500 });
      }
    }

    return Response.json({ error: 'Not found' }, { status: 404 });
  },
};
