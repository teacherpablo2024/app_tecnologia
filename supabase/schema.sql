begin;
create schema if not exists steam_private;
revoke all on schema steam_private from public, anon, authenticated;

create table if not exists steam_private.docentes (
  correo text primary key,
  uid uuid unique references auth.users(id) on delete cascade
);
create table if not exists steam_private.fichas (
  qr uuid primary key default gen_random_uuid(),
  clave uuid unique not null default gen_random_uuid(),
  docente uuid not null references auth.users(id),
  alias text not null check (length(alias) between 1 and 40),
  saldo integer not null default 0 check (saldo >= 0),
  ultimo timestamptz,
  unique(docente,alias)
);
create table if not exists steam_private.movimientos (
  solicitud uuid primary key,
  ficha uuid not null references steam_private.fichas(qr),
  fecha timestamptz not null default now(),
  puntos integer not null check (puntos <> 0),
  concepto text not null check (length(concepto) between 1 and 80)
);
create index if not exists steam_historial on steam_private.movimientos(ficha,fecha desc);
revoke all on all tables in schema steam_private from public,anon,authenticated;
alter table steam_private.docentes enable row level security;
alter table steam_private.fichas enable row level security;
alter table steam_private.movimientos enable row level security;

create or replace function steam_private.resumen(f steam_private.fichas)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('alias',f.alias,'qr',f.qr,'saldo',f.saldo,
    'historial',coalesce((select jsonb_agg(h order by h.fecha desc) from (
      select fecha,puntos,concepto from steam_private.movimientos
      where ficha=f.qr order by fecha desc limit 10
    ) h),'[]'::jsonb))
$$;

create or replace function public.steam_consulta(p_clave uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select steam_private.resumen(f) from steam_private.fichas f where clave=p_clave
$$;

create or replace function public.steam_docente(
  p_accion text, p_qr uuid default null, p_texto text default null,
  p_costo integer default null, p_solicitud uuid default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  usuario uuid := auth.uid();
  f steam_private.fichas;
  delta integer;
  motivo text;
begin
  if not exists (select 1 from steam_private.docentes where uid=usuario) then
    update steam_private.docentes d set uid=usuario from auth.users u
      where u.id=usuario and u.email_confirmed_at is not null
      and d.correo=lower(u.email) and d.uid is null;
    if not found then raise exception 'Acceso docente no autorizado'; end if;
  end if;
  if p_accion='listar' then
    return coalesce((select jsonb_agg(jsonb_build_object('alias',alias,'qr',qr,'saldo',saldo) order by alias)
      from steam_private.fichas where docente=usuario),'[]'::jsonb);
  elsif p_accion='crear' then
    insert into steam_private.fichas(docente,alias) values(usuario,btrim(p_texto)) returning * into f;
  else
    select * into f from steam_private.fichas where qr=p_qr and docente=usuario for update;
    if not found then raise exception 'QR no registrado'; end if;
    if p_accion in ('escanear','canjear') then
      if p_solicitud is null then raise exception 'Falta identificador'; end if;
      if exists(select 1 from steam_private.movimientos where solicitud=p_solicitud and ficha=f.qr) then
        return steam_private.resumen(f) || jsonb_build_object('clave',f.clave);
      end if;
      if p_accion='escanear' then
        if f.ultimo > clock_timestamp()-interval '10 seconds' then
          raise exception 'Lectura repetida';
        end if;
        delta := 1;
        motivo := 'Lectura QR';
      else
        if p_costo is null or p_costo < 1 or p_costo > f.saldo then
          raise exception 'Costo inválido o saldo insuficiente';
        end if;
        delta := -p_costo;
        motivo := btrim(p_texto);
      end if;
      insert into steam_private.movimientos(solicitud,ficha,puntos,concepto)
        values(p_solicitud,f.qr,delta,motivo);
      update steam_private.fichas set saldo=saldo+delta,
        ultimo=case when delta>0 then clock_timestamp() else ultimo end
        where qr=f.qr returning * into f;
    elsif p_accion='renovar' then
      update steam_private.fichas set clave=gen_random_uuid() where qr=f.qr returning * into f;
    elsif p_accion is distinct from 'ver' then raise exception 'Acción inválida';
    end if;
  end if;
  return steam_private.resumen(f) || jsonb_build_object('clave',f.clave);
end $$;
revoke all on function public.steam_consulta(uuid) from public,anon,authenticated;
revoke all on function public.steam_docente(text,uuid,text,integer,uuid) from public,anon,authenticated;
grant execute on function public.steam_consulta(uuid) to anon,authenticated;
grant execute on function public.steam_docente(text,uuid,text,integer,uuid) to authenticated;
commit;
