-- =============================================================
--  Agenda personal · Esquema para Supabase
--  Pégalo completo en: Supabase > SQL Editor > New query > Run
-- =============================================================

-- ---------- ÁREAS (Trabajo, Estudios, Personal, ...) ----------
create table if not exists areas (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  nombre     text not null,
  color      text not null default '#6366f1',
  created_at timestamptz not null default now()
);

-- ---------- TAREAS ----------
create table if not exists tareas (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users on delete cascade,
  area_id          uuid references areas on delete set null,
  titulo           text not null,
  notas            text,
  fecha            date not null default current_date,   -- día en que la piensas hacer
  fecha_limite     date,                                  -- hasta cuándo tienes para hacerla
  prioridad        smallint not null default 2 check (prioridad between 1 and 3), -- 1 baja, 2 media, 3 alta
  hecha            boolean not null default false,
  hecha_en         timestamptz,
  dias_arrastrada  int not null default 0,                -- cuántos días se ha pasado sin hacer
  created_at       timestamptz not null default now()
);
create index if not exists tareas_user_fecha on tareas (user_id, fecha);

-- Pasa al día de hoy todas las tareas sin marcar de días anteriores.
-- La app la llama cada vez que se abre (con la fecha local del navegador).
create or replace function pasar_pendientes(hoy date)
returns int
language sql
security invoker
as $$
  with movidas as (
    update tareas
       set dias_arrastrada = dias_arrastrada + (hoy - fecha),
           fecha = hoy
     where user_id = auth.uid()
       and hecha = false
       and fecha < hoy
    returning 1
  )
  select count(*)::int from movidas;
$$;

-- ---------- FINANZAS ----------
create table if not exists movimientos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  tipo        text not null check (tipo in ('ingreso','gasto')),
  monto       numeric(14,2) not null check (monto > 0),
  categoria   text not null default 'Otros',
  descripcion text,
  fecha       date not null default current_date,
  created_at  timestamptz not null default now()
);
create index if not exists movimientos_user_fecha on movimientos (user_id, fecha);

create table if not exists presupuestos (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  categoria     text not null,
  monto_mensual numeric(14,2) not null check (monto_mensual > 0),
  unique (user_id, categoria)
);

-- ---------- GYM ----------
create table if not exists entrenamientos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  fecha        date not null default current_date,
  tipo         text,              -- Pecho, Pierna, Cardio...
  duracion_min int,
  notas        text,
  created_at   timestamptz not null default now()
);

create table if not exists series (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users on delete cascade,
  entrenamiento_id uuid not null references entrenamientos on delete cascade,
  ejercicio        text not null,
  series           int,
  repeticiones     int,
  peso             numeric(6,2)
);

create table if not exists peso_corporal (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  fecha   date not null default current_date,
  peso    numeric(5,2) not null,
  unique (user_id, fecha)
);

-- ---------- SEGURIDAD (RLS): cada quien solo ve lo suyo ----------
do $$
declare t text;
begin
  foreach t in array array['areas','tareas','movimientos','presupuestos','entrenamientos','series','peso_corporal']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "solo_dueno" on %I', t);
    execute format(
      'create policy "solo_dueno" on %I for all to authenticated
         using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
