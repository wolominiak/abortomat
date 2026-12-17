import { randomUUID } from 'node:crypto';
import { sb, rpc, json, KUBEL, PLIK, UUID } from '../lib/baza.js';
import { hasloOk, ktoHash, nowaSesja, koniecSesji, zalogowany, wlasne } from '../lib/sesja.js';

const MAX = 2 * 1024 * 1024;
const blad = (t, s = 400) => json({ blad: t }, s);
const DATA = /^\d{4}-\d{2}-\d{2}$/;

function typ(b) {
  const h = b.subarray(0, 12).toString('latin1');
  if (h.startsWith('\x89PNG\r\n\x1a\n')) return ['png', 'image/png'];
  if (h.startsWith('\xff\xd8\xff')) return ['jpg', 'image/jpeg'];
  if (/^GIF8[79]a/.test(h)) return ['gif', 'image/gif'];
  if (h.startsWith('RIFF') && h.slice(8) === 'WEBP') return ['webp', 'image/webp'];
}
function sprawdz(d) {
  const w = {
    miejsce: d.miejsce, nazwa: String(d.nazwa || '').trim().slice(0, 120), link: String(d.link || '').trim(),
    alt: String(d.alt || '').trim().slice(0, 200), obraz: d.obraz, obraz_m: d.obraz_m || null,
    od: d.od || null, do_dnia: d.do_dnia || null, aktywny: d.aktywny !== false,
  };
  if (!['gora', 'lista', 'srodek'].includes(w.miejsce)) return 'Wybierz miejsce na stronie.';
  if (!w.nazwa) return 'Wpisz nazwę reklamy.';
  try { if (new URL(w.link).protocol !== 'https:' || w.link.length > 2000) throw 0; w.link = new URL(w.link).href; } catch { return 'Link musi zaczynać się od https://'; }
  if (!PLIK.test(w.obraz || '')) return 'Dodaj baner.';
  if (w.obraz_m && !PLIK.test(w.obraz_m)) return 'Baner na telefon jest nieprawidłowy.';
  if ([w.od, w.do_dnia].some((x) => x && !DATA.test(x))) return 'Nieprawidłowa data.';
  if (w.od && w.do_dnia && w.od > w.do_dnia) return 'Data końca jest przed datą startu.';
  return w;
}
const usunPliki = (p) => p.length ? sb(`/storage/v1/object/${KUBEL}`, { method: 'DELETE', body: JSON.stringify({ prefixes: p }) }).catch((e) => console.error(e.message)) : null;
const pobierz = async (id) => (await (await sb(`/rest/v1/abm_bloki?id=eq.${id}&select=obraz,obraz_m`)).json())[0];

async function loguj(req) {
  const kto = ktoHash(req), od = new Date(Date.now() - 15 * 60e3).toISOString();
  // Próbę zapisujemy przed sprawdzeniem hasła, żeby równoległe żądania nie obeszły limitu.
  await sb('/rest/v1/abm_proby', { method: 'POST', body: JSON.stringify({ kto }) });
  const proby = await (await sb(`/rest/v1/abm_proby?kto=eq.${kto}&kiedy=gte.${od}&select=id&limit=7`)).json();
  if (proby.length > 6) return blad('Za dużo prób. Spróbuj za 15 minut.', 429);
  const { haslo } = await req.json();
  if (!hasloOk(haslo)) return blad('Nieprawidłowe hasło.', 401);
  await sb(`/rest/v1/abm_proby?or=(kto.eq.${kto},kiedy.lt.${od})`, { method: 'DELETE' });
  return json({ ok: true }, 200, { 'Set-Cookie': nowaSesja() });
}

async function obsluz(req) {
  const u = new URL(req.url, 'http://x'), co = u.searchParams.get('co'), id = u.searchParams.get('id');
  if (req.method !== 'GET' && !wlasne(req)) return blad('Niedozwolone źródło żądania.', 403);
  if (req.method === 'POST' && co === 'login') return loguj(req);
  if (!zalogowany(req)) return blad('Zaloguj się.', 401);
  if (id !== null && !UUID.test(id)) return blad('Nieprawidłowe id.');

  if (req.method === 'GET') {
    const [bloki, sumy] = await Promise.all([
      sb('/rest/v1/abm_bloki?select=*&order=utworzono.desc').then((r) => r.json()),
      rpc('abm_sumy').then((r) => r.json()),
    ]);
    const s = Object.fromEntries(sumy.map((x) => [x.blok, x]));
    return json(bloki.map((b) => ({ ...b, stat: s[b.id] || { wysw: 0, klik: 0, wysw7: 0, klik7: 0 } })));
  }
  if (req.method === 'POST' && co === 'wyloguj') return json({ ok: true }, 200, { 'Set-Cookie': koniecSesji() });
  if (req.method === 'POST' && co === 'plik') {
    const b = Buffer.from(await req.arrayBuffer());
    if (b.length > MAX) return blad('Plik może mieć najwyżej 2 MB.', 413);
    const t = typ(b);
    if (!t) return blad('Dozwolone są PNG, JPG, WebP i GIF.');
    const f = `${randomUUID()}.${t[0]}`;
    await sb(`/storage/v1/object/${KUBEL}/${f}`, { method: 'POST', body: b, headers: { 'Content-Type': t[1] } });
    return json({ plik: f });
  }
  if (req.method === 'POST' && !co) {
    const w = sprawdz(await req.json());
    if (typeof w === 'string') return blad(w);
    await sb('/rest/v1/abm_bloki', { method: 'POST', body: JSON.stringify(w) });
    return json({ ok: true });
  }
  if (req.method === 'PUT' && id) {
    const w = sprawdz(await req.json());
    if (typeof w === 'string') return blad(w);
    const stare = await pobierz(id);
    if (!stare) return blad('Nie ma takiej reklamy.', 404);
    await sb(`/rest/v1/abm_bloki?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(w) });
    await usunPliki([stare.obraz, stare.obraz_m].filter((f) => f && f !== w.obraz && f !== w.obraz_m));
    return json({ ok: true });
  }
  if (req.method === 'DELETE' && id) {
    const stare = await pobierz(id);
    if (!stare) return blad('Nie ma takiej reklamy.', 404);
    await sb(`/rest/v1/abm_bloki?id=eq.${id}`, { method: 'DELETE' });
    await usunPliki([stare.obraz, stare.obraz_m].filter(Boolean));
    return json({ ok: true });
  }
  return blad('Nieznana operacja.', 405);
}
const h = async (req) => {
  try { return await obsluz(req); } catch (e) {
    if (e instanceof SyntaxError) return blad('Nieprawidłowe dane.');
    console.error(e.message);
    return blad('Błąd serwera. Sprawdź zmienne środowiskowe i logi w Vercel.', 500);
  }
};
export { h as GET, h as POST, h as PUT, h as DELETE };
