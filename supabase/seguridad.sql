-- =====================================================================
-- Boaz · Seguridad de la base de datos
-- Pégalo completo en Supabase → SQL Editor → New query → Run.
-- Se puede correr varias veces sin problema. No borra ni cambia tus datos.
-- =====================================================================

-- 1) Verificación en dos pasos obligatoria en la base de datos.
--    Si tu cuenta tiene la verificación activada, la base de datos NO entrega nada
--    a una sesión que solo puso la contraseña: exige también el código.
--    (Mientras no la actives, todo sigue funcionando igual.)
create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

create or replace function privado.paso_dos_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f
                     where f.user_id = auth.uid() and f.status = 'verified');
$$;
revoke all on function privado.paso_dos_ok() from public, anon;
grant execute on function privado.paso_dos_ok() to authenticated;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists exigir_dos_pasos on public.%I', t);
    execute format('create policy exigir_dos_pasos on public.%I as restrictive to authenticated
                    using ((select privado.paso_dos_ok())) with check ((select privado.paso_dos_ok()))', t);
  end loop;
end $$;

-- 2) Tasas de cambio: solo valores razonables (nadie puede guardar una tasa absurda).
drop policy if exists guardar_tasas on public.tasas;
create policy guardar_tasas on public.tasas for insert to authenticated
  with check (moneda in ('USD', 'EUR') and cop between 100 and 100000);

-- 3) Quien NO ha iniciado sesión no puede tocar nada (ni leer, ni escribir, ni ejecutar funciones).
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon, public;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon, public;

-- 4) Revisión: TODAS las tablas deben decir protegida = true y tener 2 o más reglas.
select c.relname as tabla,
       c.relrowsecurity as protegida,
       (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as reglas
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by protegida, tabla;
