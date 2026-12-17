# abortomat.pl

Niezależny serwis informacyjny o abortomatach w Polsce. Statyczny HTML, bez budowania.

## Uruchomienie

1. Supabase > SQL Editor: uruchom `supabase/schema.sql`.
2. Vercel: import repo, Framework Preset: Other, bez komendy build.
3. Vercel > Settings > Environment Variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (tajny klucz serwerowy) i `PANEL_HASLO` (co najmniej 12 znaków). Potem Redeploy.
4. Vercel > Settings > Domains: `abortomat.pl` i `abortomaty.pl`. Przekierowanie 301 jest w `vercel.json`.

## Panel reklam

Adres: `/panel`. Banery (PNG, JPG, WebP, GIF do 2 MB), link, terminy, statystyki. Kilka reklam w jednym miejscu wyświetla się losowo. Puste miejsca są niewidoczne. Zmiana hasła wylogowuje wszystkich.

## Edycja treści (`public/index.html`)

- `POINTS` - punkty na mapie i liście
- `NEWS` - aktualności: data, tytuł, opis, link
- stopka - wydawca, e-mail i polityka prywatności do uzupełnienia
