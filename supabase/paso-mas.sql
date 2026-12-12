-- ============ MÁS: notas, lecturas, estudios, logros, personas, documentos, hogar, salud, sueño, nutrición y ajustes ============
-- Una sola tabla con un "tipo". Se puede correr varias veces sin problema.
create table if not exists cosas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tipo text not null,
  titulo text not null default '',
  texto text,
  fecha date,
  fecha2 date,
  numero numeric,
  numero2 numeric,
  estado text,
  etiquetas text[] not null default '{}',
  fijada boolean not null default false,
  creado_en timestamptz not null default now(),
  eliminada_en timestamptz
);
create index if not exists cosas_tipo on cosas (user_id, tipo);
alter table cosas enable row level security;
drop policy if exists solo_dueno on cosas;
create policy solo_dueno on cosas for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on cosas to authenticated;
