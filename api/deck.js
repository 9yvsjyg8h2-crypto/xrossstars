// Vercel Serverless Function: 公式デッキAPIへの同一オリジンプロキシ。
// ブラウザは相対パス `api/deck?uuid=<uuid>` を同一オリジンで取得する。
// 公式API直接fetchはCORSで失敗する可能性があるため、この中継を優先する。
const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'method not allowed' });
    return;
  }
  const uuid = String((req.query && req.query.uuid) || '').toLowerCase();
  if (!UUID_RE.test(uuid)) {
    res.status(400).json({ error: 'invalid uuid' });
    return;
  }
  try {
    const upstream = await fetch(
      `https://api.xross-stars.com/v1/decks/${encodeURIComponent(uuid)}`,
      { headers: { Accept: 'application/json' } },
    );
    const body = await upstream.text();
    res.status(upstream.status);
    res.setHeader(
      'Content-Type',
      upstream.headers.get('content-type') || 'application/json; charset=utf-8',
    );
    res.setHeader(
      'Cache-Control',
      'public, s-maxage=300, stale-while-revalidate=3600',
    );
    res.send(body);
  } catch (err) {
    res.status(502).json({ error: 'upstream fetch failed', detail: String(err && err.message || err) });
  }
}
