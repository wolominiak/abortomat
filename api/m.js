import { sb, KUBEL, PLIK } from '../lib/baza.js';
const TYP = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };

export async function GET(req) {
  const u = new URL(req.url, 'http://x');
  const f = u.searchParams.get('f') || u.pathname.split('/').pop();
  const m = PLIK.exec(f);
  if (!m) return new Response('Nie ma', { status: 404 });
  try {
    const r = await sb(`/storage/v1/object/${KUBEL}/${f}`);
    return new Response(await r.arrayBuffer(), {
      headers: { 'Content-Type': TYP[m[1]], 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable' },
    });
  } catch (e) {
    console.error(e.message);
    return new Response('Nie ma', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  }
}
