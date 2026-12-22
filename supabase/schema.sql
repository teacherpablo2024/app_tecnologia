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
  ultimo timestamptz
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

create table if not exists steam_private.premios (
  id uuid primary key default gen_random_uuid(),
  docente uuid not null references auth.users(id),
  nombre text not null check (length(btrim(nombre)) between 1 and 80),
  costo integer not null check (costo between 1 and 1000000),
  activo boolean not null default true,
  unique(docente,nombre)
);
alter table steam_private.premios enable row level security;
revoke all on steam_private.premios from public,anon,authenticated;

create table if not exists steam_private.cursos (
  id uuid primary key default gen_random_uuid(),
  docente uuid not null references auth.users(id),
  nombre text not null check(length(btrim(nombre)) between 1 and 50),
  unique(docente,id)
);
create unique index if not exists cursos_nombre on steam_private.cursos(docente,lower(nombre));
alter table steam_private.cursos enable row level security;
revoke all on steam_private.cursos from public,anon,authenticated;
alter table steam_private.fichas add column if not exists curso uuid;
do $$
begin
  if not exists (select 1 from pg_constraint where conrelid='steam_private.fichas'::regclass and conname='curso_del_docente') then
    alter table steam_private.fichas add constraint curso_del_docente
      foreign key(docente,curso) references steam_private.cursos(docente,id);
  end if;
end $$;
alter table steam_private.fichas add column if not exists eliminado timestamptz;
create unique index if not exists alias_activo_por_curso on steam_private.fichas(docente,curso,alias)
  where eliminado is null and curso is not null;
drop index if exists steam_private.alias_por_curso;
drop index if exists steam_private.alias_sin_curso;
alter table steam_private.fichas drop constraint if exists fichas_docente_alias_key;

create or replace function steam_private.resumen(f steam_private.fichas)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('alias',f.alias,'qr',f.qr,'saldo',f.saldo,
    'curso_nombre',(select nombre from steam_private.cursos where id=f.curso),
    'premios',coalesce((select jsonb_agg(jsonb_build_object('nombre',nombre,'costo',costo) order by costo,nombre)
      from steam_private.premios where docente=f.docente and activo),'[]'::jsonb),
    'historial',coalesce((select jsonb_agg(h order by h.fecha desc) from (
      select fecha,puntos,concepto from steam_private.movimientos
      where ficha=f.qr order by fecha desc limit 10
    ) h),'[]'::jsonb))
$$;

create or replace function public.steam_consulta(p_clave uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with periodo as (
    select date_trunc('year', now() at time zone 'America/Santiago') as inicio
  )
  select steam_private.resumen(f) || jsonb_build_object(
    'anio', extract(year from inicio)::int,
    'canjes', coalesce((
      select jsonb_agg(jsonb_build_object('fecha',m.fecha,'premio',m.concepto,'costo',-m.puntos)
                       order by m.fecha desc,m.solicitud)
      from steam_private.movimientos m
      where m.ficha=f.qr and m.puntos<0
        and m.fecha >= (inicio at time zone 'America/Santiago')
        and m.fecha < ((inicio + interval '1 year') at time zone 'America/Santiago')
    ),'[]'::jsonb)
  )
  from steam_private.fichas f cross join periodo
  where f.clave=p_clave and f.eliminado is null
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
  grupo uuid;
begin
  if not exists (select 1 from steam_private.docentes where uid=usuario) then
    update steam_private.docentes d set uid=usuario from auth.users u
      where u.id=usuario and u.email_confirmed_at is not null
      and d.correo=lower(u.email) and d.uid is null;
    if not found then raise exception 'Acceso docente no autorizado'; end if;
  end if;
  if p_accion in ('panel','crear_curso','editar_curso','eliminar_curso','eliminar_alumno','restaurar','borrar_definitivo') then
    if p_accion in ('crear_curso','editar_curso') then
      if nullif(btrim(p_texto),'') is null or length(p_texto)>50 or lower(btrim(p_texto))='sin curso' then
        raise exception 'Elige otro nombre para el curso';
      end if;
      if p_accion='crear_curso' then
        insert into steam_private.cursos(docente,nombre) values(usuario,btrim(p_texto)) returning id into grupo;
      else
        update steam_private.cursos set nombre=btrim(p_texto) where id=p_qr and docente=usuario;
        if not found then raise exception 'Curso no disponible'; end if;
      end if;
    elsif p_accion='eliminar_curso' then
      perform 1 from steam_private.cursos where id=p_qr and docente=usuario and nombre=p_texto for update;
      if not found then raise exception 'El curso ha cambiado. Actualiza la lista.'; end if;
      update steam_private.fichas set curso=null where curso=p_qr and docente=usuario;
      delete from steam_private.cursos where id=p_qr and docente=usuario;
    elsif p_accion='eliminar_alumno' then
      update steam_private.fichas set eliminado=now()
        where qr=p_qr and docente=usuario and eliminado is null and alias=p_texto;
      if not found then raise exception 'La ficha ha cambiado. Actualiza la lista.'; end if;
    elsif p_accion in ('restaurar','borrar_definitivo') then
      select * into f from steam_private.fichas where qr=p_qr and docente=usuario
        and eliminado is not null and eliminado=p_texto::timestamptz for update;
      if not found then raise exception 'La ficha ya no está en la papelera. Actualiza la lista.'; end if;
      if p_accion='restaurar' then
        grupo := f.curso;
        if exists(select 1 from steam_private.fichas where docente=usuario and curso=grupo and alias=f.alias and eliminado is null) then
          grupo := null;
        end if;
        update steam_private.fichas set eliminado=null,curso=grupo where qr=f.qr;
      else
        delete from steam_private.movimientos where ficha=f.qr;
        delete from steam_private.fichas where qr=f.qr and docente=usuario;
      end if;
    end if;
    return jsonb_build_object('nuevo',case when p_accion='crear_curso' then grupo end,
      'papelera',coalesce((select jsonb_agg(jsonb_build_object('qr',qr,'alias',alias,'saldo',saldo,'curso',curso,
        'eliminado',eliminado) order by eliminado desc) from steam_private.fichas where docente=usuario and eliminado is not null),'[]'::jsonb),
      'cursos',coalesce((select jsonb_agg(jsonb_build_object('id',id,'nombre',nombre) order by nombre)
        from steam_private.cursos where docente=usuario),'[]'::jsonb),
      'lista',coalesce((select jsonb_agg(jsonb_build_object('qr',qr,'alias',alias,'saldo',saldo,'curso',curso) order by alias)
        from steam_private.fichas where docente=usuario and eliminado is null),'[]'::jsonb));
  elsif p_accion in ('catalogo','guardar_premio','ocultar','publicar') then
    if p_accion='guardar_premio' then
      if nullif(btrim(p_texto),'') is null or length(p_texto)>80 or p_costo is null or p_costo not between 1 and 1000000 then
        raise exception 'Revisa el nombre y el costo del premio';
      end if;
      if p_qr is null then
        insert into steam_private.premios(docente,nombre,costo) values(usuario,btrim(p_texto),p_costo);
      else
        update steam_private.premios set nombre=btrim(p_texto),costo=p_costo where id=p_qr and docente=usuario;
        if not found then raise exception 'Premio no encontrado'; end if;
      end if;
    elsif p_accion in ('ocultar','publicar') then
      update steam_private.premios set activo=(p_accion='publicar') where id=p_qr and docente=usuario;
      if not found then raise exception 'Premio no encontrado'; end if;
    end if;
    return coalesce((select jsonb_agg(jsonb_build_object('id',id,'nombre',nombre,'costo',costo,'activo',activo)
      order by activo desc,costo,nombre) from steam_private.premios where docente=usuario),'[]'::jsonb);
  elsif p_accion='listar' then
    return coalesce((select jsonb_agg(jsonb_build_object('alias',alias,'qr',qr,'saldo',saldo) order by alias)
      from steam_private.fichas where docente=usuario and eliminado is null),'[]'::jsonb);
  elsif p_accion='crear' then
    if not exists(select 1 from steam_private.cursos where docente=usuario and id=p_qr) then
      raise exception 'Selecciona un curso antes de crear la ficha';
    end if;
    insert into steam_private.fichas(docente,curso,alias) values(usuario,p_qr,btrim(p_texto)) returning * into f;
  else
    select * into f from steam_private.fichas where qr=p_qr and docente=usuario and eliminado is null for update;
    if not found then raise exception 'QR no registrado'; end if;
    if p_accion='escanear' and (f.curso is null or f.curso::text is distinct from p_texto) then
      raise exception 'Este QR no pertenece al curso seleccionado. No se sumaron puntos.';
    end if;
    if p_accion='editar_alumno' then
      if nullif(btrim(p_texto),'') is null or length(btrim(p_texto))>40 then
        raise exception 'Escribe un alias de hasta 40 caracteres';
      end if;
      update steam_private.fichas set alias=btrim(p_texto) where qr=f.qr returning * into f;
    elsif p_accion='mover' then
      select id into grupo from steam_private.cursos where docente=usuario and id::text=p_texto;
      if not found then raise exception 'Curso no disponible'; end if;
      update steam_private.fichas set curso=grupo where qr=f.qr returning * into f;
    elsif p_accion in ('escanear','canjear','canjear_catalogo') then
      if p_solicitud is null then raise exception 'Falta identificador'; end if;
      if exists(select 1 from steam_private.movimientos where solicitud=p_solicitud and ficha=f.qr) then
        return steam_private.resumen(f) || jsonb_build_object('clave',f.clave,'curso',f.curso);
      end if;
      if p_accion='escanear' then
        if f.ultimo > clock_timestamp()-interval '10 seconds' then
          raise exception 'Lectura repetida';
        end if;
        delta := 1;
        motivo := 'Lectura QR';
      else
        if p_accion='canjear_catalogo' then
          perform 1 from steam_private.premios where docente=usuario and activo
            and nombre=p_texto and costo=p_costo for share;
          if not found then raise exception 'El premio cambió. Abre la ficha de nuevo.'; end if;
        end if;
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
  return steam_private.resumen(f) || jsonb_build_object('clave',f.clave,'curso',f.curso);
end $$;
revoke all on function public.steam_consulta(uuid) from public,anon,authenticated;
revoke all on function public.steam_docente(text,uuid,text,integer,uuid) from public,anon,authenticated;
grant execute on function public.steam_consulta(uuid) to anon,authenticated;
grant execute on function public.steam_docente(text,uuid,text,integer,uuid) to authenticated;
commit;
