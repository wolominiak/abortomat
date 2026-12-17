import { sb, rpc, json, dzisPL, UUID } from '../lib/baza.js';

// Aktywne bloki dla strony. Pamięć CDN: minuta.
export async function GET() {
  try {
    const d = dzisPL();
    const r = await sb(`/rest/v1/abm_bloki?select=id,miejsce,link,alt,obraz,obraz_m&aktywny=is.true&and=(or(od.is.null,od.lte.${d}),or(do_dnia.is.null,do_dnia.gte.${d}))&order=utworzono`);
    return json(await r.json(), 200, { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' });
  } catch (e) {
    console.error(e.message);
    return json([]); // bez reklam strona działa normalnie
  }
}

// Licznik bez ciastek, adresów IP i identyfikatorów osób.
export async function POST(req) {
  try {
    const { id, k } = JSON.parse((await req.text()).slice(0, 200));
    if (!UUID.test(id)) return json({ blad: 'id' }, 400);
    await rpc('abm_licz', { p_blok: id, p_klik: k === 1 });
    return new Response(null, { status: 204 });
  } catch (e) {
    if (e instanceof SyntaxError) return json({ blad: 'json' }, 400);
    console.error(e.message);
    return new Response(null, { status: 204 });
  }
}
