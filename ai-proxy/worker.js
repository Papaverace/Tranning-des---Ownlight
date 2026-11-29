/**
 * AI proxy cho AI Design Assistant (Cloudflare Worker).
 * Giữ ANTHROPIC_API_KEY ở phía server — KHÔNG đặt key trong index.html.
 *
 * Request  (POST JSON): { prompt: string, tier?: "quick"|"default"|"complex", images?: [{mediaType, data(base64)}] }
 * Response (JSON):      { text: string }
 *
 * Biến môi trường cần cấu hình (wrangler secret / dashboard):
 *   ANTHROPIC_API_KEY  — API key (secret)
 *   ALLOWED_ORIGIN     — ví dụ https://papaverace.github.io
 *   MODEL_DEFAULT      — model id dùng cho tier default (xem docs.claude.com)
 *   MODEL_QUICK        — model id cho tier quick (tùy chọn)
 *   MODEL_COMPLEX      — model id cho tier complex (tùy chọn)
 */
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });
    if (env.ALLOWED_ORIGIN && origin !== env.ALLOWED_ORIGIN) return new Response('Forbidden', { status: 403, headers: cors });

    let body;
    try { body = await req.json(); } catch { return json({ error: 'invalid_json' }, 400, cors); }
    const prompt = String(body.prompt || '');
    if (!prompt || prompt.length > 200000) return json({ error: 'invalid_prompt' }, 400, cors);
    const images = Array.isArray(body.images) ? body.images.slice(0, 5) : [];
    const ok = /^image\/(jpeg|png|webp|gif)$/;
    const content = [
      ...images.filter(i => ok.test(i?.mediaType) && typeof i.data === 'string' && i.data.length < 8_000_000)
        .map(i => ({ type: 'image', source: { type: 'base64', media_type: i.mediaType, data: i.data } })),
      { type: 'text', text: prompt },
    ];
    const model = { quick: env.MODEL_QUICK, complex: env.MODEL_COMPLEX }[body.tier] || env.MODEL_DEFAULT;
    if (!model || !env.ANTHROPIC_API_KEY) return json({ error: 'proxy_not_configured' }, 500, cors);

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 8000, messages: [{ role: 'user', content }] }),
    });
    if (!r.ok) return json({ error: 'upstream', status: r.status }, r.status === 429 ? 429 : 502, cors);
    const d = await r.json();
    const text = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    return json({ text }, 200, cors);
  },
};
const json = (o, status, headers) => new Response(JSON.stringify(o), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
