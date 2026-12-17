// Cienki klient Supabase (REST). Klucz service role nie opuszcza serwera.
export const KUBEL = 'abm-grafiki';
export const PLIK = /^[0-9a-f-]{36}\.(png|jpg|webp|gif)$/;
export const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function sb(sciezka, opcje = {}) {
  const baza = process.env.SUPABASE_URL, klucz = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!baza || !klucz) throw new Error('Brak konfiguracji Supabase');
  const r = await fetch(baza.replace(/\/+$/, '') + sciezka, {
    ...opcje,
    headers: { apikey: klucz, Authorization: `Bearer ${klucz}`, 'Content-Type': 'application/json', ...opcje.headers },
  });
  if (!r.ok) throw new Error(`Supabase ${r.status} ${sciezka.split('?')[0]}: ${(await r.text()).slice(0, 300)}`);
  return r;
}
export const rpc = (nazwa, dane = {}) => sb(`/rest/v1/rpc/${nazwa}`, { method: 'POST', body: JSON.stringify(dane) });
export const json = (dane, status = 200, naglowki = {}) =>
  new Response(JSON.stringify(dane), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...naglowki } });
export const dzisPL = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
