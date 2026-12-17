import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
const CZAS = 7 * 24 * 3600;
export const CIASTKO = '__Host-panel';
const sekret = () => {
  const h = process.env.PANEL_HASLO || '', k = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (h.length < 12 || !k) throw new Error('PANEL_HASLO musi mieć co najmniej 12 znaków');
  return createHash('sha256').update(`${h}\0${k}`).digest(); // zmiana hasła wylogowuje wszystkich
};
const skrot = (t) => createHmac('sha256', sekret()).update(t).digest();
const rowne = (a, b) => a.length === b.length && timingSafeEqual(a, b);

export const hasloOk = (h) => typeof h === 'string' && rowne(skrot(`h:${h}`), skrot(`h:${process.env.PANEL_HASLO}`));
export const ktoHash = (req) =>
  skrot(`ip:${req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim()}`).toString('hex').slice(0, 32);
export function nowaSesja() {
  const t = String(Math.floor(Date.now() / 1000) + CZAS);
  return `${CIASTKO}=${t}.${skrot(`s:${t}`).toString('hex')}; Path=/; Max-Age=${CZAS}; HttpOnly; Secure; SameSite=Strict`;
}
export const koniecSesji = () => `${CIASTKO}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
export function zalogowany(req) {
  const c = (req.headers.get('cookie') || '').split(/;\s*/).find((x) => x.startsWith(`${CIASTKO}=`));
  const m = /^(\d{10})\.([0-9a-f]{64})$/.exec(c ? c.slice(CIASTKO.length + 1) : '');
  return !!m && Number(m[1]) > Date.now() / 1000 && rowne(Buffer.from(m[2], 'hex'), skrot(`s:${m[1]}`));
}
// Zapis tylko z własnej strony.
export const wlasne = (req) => {
  const o = req.headers.get('origin');
  try { return !!o && new URL(o).host === (req.headers.get('x-forwarded-host') || req.headers.get('host')); } catch { return false; }
};
