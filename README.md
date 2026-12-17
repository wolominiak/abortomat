# abortomat.pl

Niezależny serwis informacyjny o abortomatach w Polsce. Statyczny HTML, bez budowania.

## Vercel

Import repo, Framework Preset: Other, bez komendy build. W Settings > Domains dodaj `abortomat.pl` i `abortomaty.pl`. Przekierowanie 301 z drugiej domeny jest w `vercel.json`.

## Edycja (`index.html`)

- `POINTS` - punkty na mapie i liście
- `NEWS` - aktualności: data, tytuł, opis, link
- `class="ad"` - miejsca na reklamy
- stopka - wydawca, e-mail i polityka prywatności do uzupełnienia
