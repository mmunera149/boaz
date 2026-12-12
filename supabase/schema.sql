-- Boaz · base de datos (etapa 1)
-- Pegar completo en Supabase → SQL Editor → Run. Se puede correr una sola vez.

create extension if not exists pgcrypto;

-- ============ AGENDA ============
create table areas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  color text not null,
  orden int not null default 0,
  creado_en timestamptz not null default now()
);

create table tareas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  area_id uuid references areas on delete set null,
  titulo text not null,
  notas text,
  fecha date,                      -- día en que la piensas hacer; vacío = "Algún día"
  fecha_limite date,
  hora time,
  duracion_min int,
  prioridad smallint not null default 2 check (prioridad between 1 and 3),
  repetir text check (repetir in ('diaria','semanal','mensual')),
  hecha boolean not null default false,
  hecha_en timestamptz,
  dias_arrastrada int not null default 0,
  eliminada_en timestamptz,
  creado_en timestamptz not null default now()
);
create index on tareas (user_id, fecha);

create table subtareas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tarea_id uuid not null references tareas on delete cascade,
  titulo text not null,
  hecha boolean not null default false,
  orden int not null default 0
);

-- Pasa al día de hoy todo lo que no se marcó. La app la llama al abrir.
create or replace function pasar_pendientes(hoy date)
returns int language sql security invoker as $$
  with movidas as (
    update tareas
       set dias_arrastrada = dias_arrastrada + (hoy - fecha),
           fecha = hoy
     where user_id = auth.uid()
       and not hecha
       and eliminada_en is null
       and fecha < hoy
    returning 1
  )
  select count(*)::int from movidas;
$$;

-- ============ FINANZAS ============
create table cuentas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  tipo text not null check (tipo in ('ahorros','efectivo','tarjeta','inversion')),
  moneda text not null default 'COP',
  saldo_inicial numeric not null default 0,
  orden int not null default 0
);

create table categorias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  icono text,
  tipo text not null default 'gasto' check (tipo in ('gasto','ingreso')),
  presupuesto_mensual numeric,       -- en pesos
  orden int not null default 0
);

create table movimientos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tipo text not null check (tipo in ('gasto','ingreso','transferencia')),
  monto numeric not null,            -- en la moneda original
  moneda text not null default 'COP',
  tasa numeric not null default 1,   -- pesos por 1 unidad de la moneda, el día del movimiento
  monto_cop numeric generated always as (monto * tasa) stored,
  categoria_id uuid references categorias on delete set null,
  cuenta_id uuid references cuentas on delete set null,
  cuenta_destino_id uuid references cuentas on delete set null,
  fecha date not null default current_date,
  descripcion text,
  cuotas int not null default 1,
  cuota_actual int,
  viaje_id uuid,
  creado_en timestamptz not null default now()
);
create index on movimientos (user_id, fecha);

create table inversiones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  tipo text,
  moneda text not null default 'COP',
  valor_actual numeric not null default 0,
  aporte_mensual numeric,
  dia_aporte int,
  actualizado_en date default current_date
);

create table aportes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  inversion_id uuid not null references inversiones on delete cascade,
  fecha date not null default current_date,
  monto numeric not null,
  tasa numeric not null default 1
);

create table metas_ahorro (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  moneda text not null default 'COP',
  objetivo numeric not null,
  ahorrado numeric not null default 0,
  fecha_meta date,
  viaje_id uuid
);

-- Tasas del día (USD y EUR a pesos). La app guarda aquí la última que consulta.
create table tasas (
  fecha date not null,
  moneda text not null,
  cop numeric not null,
  primary key (fecha, moneda)
);

-- ============ GYM ============
create table ejercicios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  musculo text
);

create table rutinas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  etiqueta text,
  dias int[] default '{}',           -- 1 = lunes … 7 = domingo
  orden int not null default 0
);

create table rutina_ejercicios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  rutina_id uuid not null references rutinas on delete cascade,
  ejercicio_id uuid not null references ejercicios on delete cascade,
  orden int not null default 0,
  series int not null default 3,
  reps_min int, reps_max int,
  descanso_seg int default 120,
  nota text
);

create table entrenos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  rutina_id uuid references rutinas on delete set null,
  inicio timestamptz not null default now(),
  fin timestamptz,
  nota text
);

create table series (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  entreno_id uuid not null references entrenos on delete cascade,
  ejercicio_id uuid not null references ejercicios on delete cascade,
  n int not null,
  kg numeric, reps int,
  hecha boolean not null default false
);

create table peso_corporal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  fecha date not null default current_date,
  kg numeric not null
);

-- ============ HÁBITOS ============
create table habitos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  icono text,
  tipo text not null default 'si_no' check (tipo in ('si_no','cantidad','tiempo')),
  meta numeric not null default 1,
  unidad text,
  dias int[] not null default '{1,2,3,4,5,6,7}',
  momento text not null default 'dia' check (momento in ('manana','dia','noche')),
  recordatorio time,
  area_id uuid references areas on delete set null,
  automatico text,                   -- 'gym' = se marca solo al terminar un entreno
  activo boolean not null default true,
  orden int not null default 0
);

create table habito_registros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  habito_id uuid not null references habitos on delete cascade,
  fecha date not null,
  valor numeric not null default 1,
  unique (habito_id, fecha)
);

-- ============ VIAJES ============
create table viajes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  destino text not null,
  pais text,
  inicio date, fin date,
  estado text not null default 'idea' check (estado in ('idea','plan','hecho')),
  anio_meta int,
  presupuesto numeric,
  moneda text not null default 'COP'
);

create table viaje_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  viaje_id uuid not null references viajes on delete cascade,
  tipo text not null check (tipo in ('pendiente','dia','presupuesto')),
  titulo text not null,
  detalle text,
  fecha date,
  monto numeric,
  estado text,                       -- presupuesto: pagado / reservado
  hecho boolean not null default false,
  orden int not null default 0
);

-- ============ JOURNAL, METAS, VERSÍCULOS ============
create table journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  creado_en timestamptz not null default now(),
  animo smallint check (animo between 1 and 5),
  pregunta text,
  texto text not null,
  etiquetas text[] not null default '{}',
  versiculo text
);

create table metas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  anio int not null,
  titulo text not null,
  grupo text,
  fuente text,                       -- de dónde avanza sola: gym, finanzas, habitos, viajes… o vacío
  fuente_ref uuid,
  actual numeric not null default 0,
  objetivo numeric not null default 1,
  unidad text
);

create table palabra_anio (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  anio int not null,
  palabra text not null,
  cita text,
  primary key (user_id, anio)
);

create table favoritos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  texto text not null,
  cita text,
  creado_en timestamptz not null default now()
);

-- ============ SEGURIDAD: cada quien ve solo lo suyo ============
do $$
declare t text;
begin
  foreach t in array array[
    'areas','tareas','subtareas','cuentas','categorias','movimientos','inversiones','aportes',
    'metas_ahorro','ejercicios','rutinas','rutina_ejercicios','entrenos','series','peso_corporal',
    'habitos','habito_registros','viajes','viaje_items','journal','metas','palabra_anio','favoritos'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy solo_dueno on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- Las tasas no son personales: cualquiera con sesión las lee y las guarda.
alter table tasas enable row level security;
create policy leer_tasas on tasas for select to authenticated using (true);
create policy guardar_tasas on tasas for insert to authenticated with check (true);

-- ============ PERMISOS ============
-- Los proyectos nuevos de Supabase no dan acceso automático a las tablas.
-- Solo quien tiene sesión puede usarlas (y la seguridad de arriba limita a sus propios datos).
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- ============ AGREGADO (Finanzas, parte 2) ============
-- Historial del valor de cada inversión, para la gráfica.
create table if not exists inversion_valores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  inversion_id uuid not null references inversiones on delete cascade,
  fecha date not null default current_date,
  valor numeric not null
);
alter table inversion_valores enable row level security;
create policy solo_dueno on inversion_valores for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on inversion_valores to authenticated;

-- ============ TARJETAS DE CRÉDITO (fechas de corte y pago, cupo, interés) ============
alter table cuentas add column if not exists cupo numeric;
alter table cuentas add column if not exists dia_corte int check (dia_corte between 1 and 31);
alter table cuentas add column if not exists dia_pago int check (dia_pago between 1 and 31);
alter table cuentas add column if not exists interes_ea numeric;   -- % efectivo anual

-- ============ CRÉDITOS Y PRÉSTAMOS ============
create table if not exists creditos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  tipo text not null default 'libre_inversion',
  sentido text not null default 'debo' check (sentido in ('debo','me_deben')),
  entidad text,                       -- banco o persona
  moneda text not null default 'COP',
  monto numeric not null,             -- lo que se prestó
  saldo_inicial numeric,              -- lo que se debía al registrarlo (si ya venía pagándose)
  fecha_inicio date default current_date,
  plazo_meses int,
  interes_ea numeric,                 -- % efectivo anual
  cuota numeric,                      -- cuota mensual (con seguros)
  seguro_mensual numeric,
  dia_pago int check (dia_pago between 1 and 31),
  cerrado boolean not null default false,
  notas text,
  creado_en timestamptz not null default now()
);
create table if not exists pagos_credito (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  credito_id uuid not null references creditos on delete cascade,
  fecha date not null default current_date,
  monto numeric not null,
  capital numeric not null default 0,
  interes numeric not null default 0,
  seguro numeric not null default 0,
  cuenta_id uuid references cuentas on delete set null,
  movimiento_id uuid references movimientos on delete set null,
  extra boolean not null default false
);
alter table creditos enable row level security;
alter table pagos_credito enable row level security;
create policy solo_dueno on creditos for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy solo_dueno on pagos_credito for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on creditos, pagos_credito to authenticated;

-- ============ BIENES (apartamento, carro, lote...) ============
create table if not exists bienes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  tipo text not null default 'inmueble',
  moneda text not null default 'COP',
  valor_actual numeric not null default 0,
  valor_compra numeric,
  fecha_compra date,
  credito_id uuid references creditos on delete set null,
  actualizado_en date default current_date,
  notas text,
  creado_en timestamptz not null default now()
);
alter table bienes enable row level security;
drop policy if exists solo_dueno on bienes;
create policy solo_dueno on bienes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on bienes to authenticated;

-- ============ PLAN DEL MES: salario, gastos fijos y suscripciones ============
create table if not exists recurrentes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  tipo text not null default 'gasto' check (tipo in ('gasto','ingreso')),
  clase text not null default 'fijo',          -- salario, ingreso, fijo, suscripcion
  monto numeric not null,
  moneda text not null default 'COP',
  frecuencia text not null default 'mensual',  -- semanal, quincenal, mensual, anual
  dia int,                                     -- semanal: 0 domingo … 6 sábado; mensual/anual: día del mes
  dia2 int,                                    -- quincenal: segundo día
  mes int,                                     -- anual: 1…12
  categoria_id uuid references categorias on delete set null,
  cuenta_id uuid references cuentas on delete set null,
  activo boolean not null default true,
  notas text,
  creado_en timestamptz not null default now()
);
alter table recurrentes enable row level security;
drop policy if exists solo_dueno on recurrentes;
create policy solo_dueno on recurrentes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on recurrentes to authenticated;
-- Si una categoría es "necesaria" o de "ocio"
alter table categorias add column if not exists grupo text;
notify pgrst, 'reload schema';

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
