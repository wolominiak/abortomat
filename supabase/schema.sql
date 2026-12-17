-- Wklej w Supabase > SQL Editor i uruchom raz.
create table if not exists public.abm_bloki (
  id uuid primary key default gen_random_uuid(),
  miejsce text not null check (miejsce in ('gora','lista','srodek')),
  nazwa text not null check (char_length(nazwa) between 1 and 120),
  link text not null check (link ~ '^https://' and char_length(link) <= 2000),
  alt text not null default '' check (char_length(alt) <= 200),
  obraz text not null,
  obraz_m text,
  od date,
  do_dnia date,
  aktywny boolean not null default true,
  utworzono timestamptz not null default now(),
  check (od is null or do_dnia is null or od <= do_dnia)
);
create table if not exists public.abm_dni (
  blok uuid not null references public.abm_bloki(id) on delete cascade,
  dzien date not null,
  wysw integer not null default 0,
  klik integer not null default 0,
  primary key (blok, dzien)
);
create table if not exists public.abm_proby (
  id bigint generated always as identity primary key,
  kto text not null,
  kiedy timestamptz not null default now()
);
create index if not exists abm_proby_kto on public.abm_proby (kto, kiedy);

-- RLS bez polityk: dostęp ma tylko serwer (service role).
alter table public.abm_bloki enable row level security;
alter table public.abm_dni enable row level security;
alter table public.abm_proby enable row level security;
revoke all on public.abm_bloki, public.abm_dni, public.abm_proby from anon, authenticated;
grant all on public.abm_bloki, public.abm_dni, public.abm_proby to service_role;

create or replace function public.abm_licz(p_blok uuid, p_klik boolean)
returns void language sql set search_path = '' as $$
  insert into public.abm_dni (blok, dzien, wysw, klik)
  select b.id, (now() at time zone 'Europe/Warsaw')::date, (not p_klik)::int, p_klik::int
  from public.abm_bloki b where b.id = p_blok
  on conflict (blok, dzien) do update
    set wysw = public.abm_dni.wysw + excluded.wysw, klik = public.abm_dni.klik + excluded.klik;
$$;
create or replace function public.abm_sumy()
returns table (blok uuid, wysw bigint, klik bigint, wysw7 bigint, klik7 bigint)
language sql stable set search_path = '' as $$
  select d.blok, sum(d.wysw), sum(d.klik),
    coalesce(sum(d.wysw) filter (where d.dzien > (now() at time zone 'Europe/Warsaw')::date - 7), 0),
    coalesce(sum(d.klik) filter (where d.dzien > (now() at time zone 'Europe/Warsaw')::date - 7), 0)
  from public.abm_dni d group by d.blok;
$$;
revoke execute on function public.abm_licz(uuid, boolean), public.abm_sumy() from public, anon, authenticated;
grant execute on function public.abm_licz(uuid, boolean), public.abm_sumy() to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('abm-grafiki', 'abm-grafiki', false, 2097152, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do nothing;
