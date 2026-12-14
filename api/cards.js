// Vercel Serverless Function: 公式カードAPIへの同一オリジンプロキシ。
// 公式API (api.xross-stars.com) は別オリジンからのfetchがCORSで失敗する確認が
// あるため、GitHub Pages等の静的ホスティング単体では取得できない。
// この関数を併設できるホスティング（Vercel等、プロジェクトルート=site/）では
// ブラウザが相対パス `api/cards` を同一オリジンで取得できる。
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'method not allowed' });
    return;
  }
  const rawLimit = Number((req.query && req.query.limit) || 1000);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(1000, Math.max(1, Math.floor(rawLimit)))
    : 1000;
  try {
    const upstream = await fetch(
      `https://api.xross-stars.com/v1/cards?limit=${limit}`,
      { headers: { Accept: 'application/json' } },
    );
    const body = await upstream.text();
    res.status(upstream.status);
    res.setHeader(
      'Content-Type',
      upstream.headers.get('content-type') || 'application/json; charset=utf-8',
    );
    // カード一覧は頻繁に変わらないためCDNキャッシュを効かせる。
    res.setHeader(
      'Cache-Control',
      'public, s-maxage=3600, stale-while-revalidate=86400',
    );
    res.send(body);
  } catch (err) {
    res.status(502).json({ error: 'upstream fetch failed', detail: String(err && err.message || err) });
  }
}
