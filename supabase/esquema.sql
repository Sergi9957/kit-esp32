-- Tu kit ESP32-S3: tablas, permisos y funciones.
-- Se ejecuta una vez, completo, en el SQL Editor de Supabase.

begin;

create schema privado;
revoke all on schema privado from public, anon, authenticated;

-- Tablas

create table public.perfiles (
  id     uuid primary key references auth.users (id) on delete cascade,
  nombre text not null check (nombre ~ '^[A-Za-z0-9_.-]{3,20}$'),
  rol    text not null default 'alumno' check (rol in ('alumno', 'admin')),
  creado timestamptz not null default now()
);
create unique index perfiles_nombre on public.perfiles (lower(nombre));

create table public.progreso (
  usuario uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  paso    text not null check (paso ~ '^(i-[a-z]{2,10}|p-[a-z]{2,12}-[0-9]{1,2})$'),
  hecho   timestamptz not null default now(),
  primary key (usuario, paso)
);

-- Cada alumno tiene su conversación con el administrador, repartida en tres canales
create table public.mensajes (
  id           bigint generated always as identity primary key,
  conversacion uuid not null references public.perfiles (id) on delete cascade,
  canal        text not null check (canal in ('general', 'dudas', 'progreso')),
  autor        uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  texto        text not null check (char_length(btrim(texto)) between 1 and 2000),
  creado       timestamptz not null default now()
);
create index mensajes_orden on public.mensajes (conversacion, canal, id desc);
create index mensajes_autor on public.mensajes (autor, creado desc);

create table public.lecturas (
  usuario      uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  conversacion uuid not null references public.perfiles (id) on delete cascade,
  canal        text not null check (canal in ('general', 'dudas', 'progreso')),
  ultimo       bigint not null default 0,
  primary key (usuario, conversacion, canal)
);

create table privado.invitaciones (
  huella bytea primary key,
  creada timestamptz not null default now(),
  caduca timestamptz not null default now() + interval '7 days',
  usada  timestamptz
);

create table privado.registro (
  id      bigint generated always as identity primary key,
  cuando  timestamptz not null default now(),
  suceso  text not null,
  usuario uuid,
  detalle text
);

-- Quién es admin

-- El rol solo cuenta con la sesión verificada en dos pasos (aal2)
create function privado.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.perfiles where id = auth.uid() and rol = 'admin');
$$;

create function privado.es_alumno(quien uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles where id = quien and rol = 'alumno');
$$;

grant usage on schema privado to authenticated;
revoke all on function privado.es_admin(), privado.es_alumno(uuid) from public;
grant execute on function privado.es_admin(), privado.es_alumno(uuid) to authenticated;

-- Alta con invitación

create function privado.nueva_invitacion() returns text
language plpgsql security definer set search_path = '' as $$
declare codigo text := upper(replace(gen_random_uuid()::text, '-', ''));
begin
  codigo := substr(codigo, 1, 4) || '-' || substr(codigo, 5, 4) || '-' || substr(codigo, 17, 4) || '-' || substr(codigo, 21, 4);
  insert into privado.invitaciones (huella) values (sha256(convert_to(codigo, 'UTF8')));
  return codigo;
end $$;
revoke all on function privado.nueva_invitacion() from public;

create function public.crear_invitacion() returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_admin() then raise exception 'No autorizado' using errcode = '42501'; end if;
  insert into privado.registro (suceso, usuario) values ('invitacion_creada', auth.uid());
  return privado.nueva_invitacion();
end $$;
revoke all on function public.crear_invitacion() from public, anon;
grant execute on function public.crear_invitacion() to authenticated;

-- Sin invitación válida no se crea la cuenta. Cada código se gasta al usarlo
create function privado.antes_de_alta() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update privado.invitaciones set usada = now()
   where huella = sha256(convert_to(upper(btrim(coalesce(new.raw_user_meta_data ->> 'codigo', ''))), 'UTF8'))
     and usada is null and caduca > now();
  if not found then raise exception 'Invitacion no valida'; end if;
  new.raw_user_meta_data := new.raw_user_meta_data - 'codigo';
  return new;
end $$;

create function privado.despues_de_alta() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, nombre) values (new.id, new.raw_user_meta_data ->> 'nombre');
  insert into privado.registro (suceso, usuario) values ('cuenta_creada', new.id);
  return new;
end $$;

revoke all on function privado.antes_de_alta(), privado.despues_de_alta() from public;
create trigger kit_antes_de_alta before insert on auth.users
  for each row execute function privado.antes_de_alta();
create trigger kit_despues_de_alta after insert on auth.users
  for each row execute function privado.despues_de_alta();

create function privado.anotar_rol() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into privado.registro (suceso, usuario, detalle)
  values ('cambio_de_rol', new.id, old.rol || ' -> ' || new.rol);
  return new;
end $$;
revoke all on function privado.anotar_rol() from public;
create trigger kit_anotar_rol after update of rol on public.perfiles
  for each row when (old.rol is distinct from new.rol) execute function privado.anotar_rol();

-- Límites de uso

create function privado.limitar_mensajes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.autor::text, 0));
  if (select count(*) from public.mensajes where autor = new.autor and creado > now() - interval '1 minute') >= 20 then
    raise exception 'Demasiados mensajes seguidos' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function privado.limitar_mensajes() from public;
create trigger kit_limitar_mensajes before insert on public.mensajes
  for each row execute function privado.limitar_mensajes();

create function privado.limitar_progreso() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.progreso where usuario = new.usuario) >= 300 then
    raise exception 'Demasiados pasos' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function privado.limitar_progreso() from public;
create trigger kit_limitar_progreso before insert on public.progreso
  for each row execute function privado.limitar_progreso();

-- Permisos por fila

alter table public.perfiles enable row level security;
alter table public.progreso enable row level security;
alter table public.mensajes enable row level security;
alter table public.lecturas enable row level security;
alter table privado.invitaciones enable row level security;
alter table privado.registro enable row level security;

revoke all on public.perfiles, public.progreso, public.mensajes, public.lecturas from anon, authenticated;
grant select on public.perfiles to authenticated;
grant select, delete on public.progreso to authenticated;
grant insert (paso) on public.progreso to authenticated;
grant select, delete on public.mensajes to authenticated;
grant insert (conversacion, canal, texto) on public.mensajes to authenticated;
grant select on public.lecturas to authenticated;
grant insert (conversacion, canal, ultimo), update (ultimo, conversacion, canal) on public.lecturas to authenticated;

create policy "ver mi perfil y el del admin" on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or rol = 'admin' or (select privado.es_admin()));

create policy "ver progreso propio o como admin" on public.progreso for select to authenticated
  using (usuario = (select auth.uid()) or (select privado.es_admin()));
create policy "marcar progreso propio" on public.progreso for insert to authenticated
  with check (usuario = (select auth.uid()));
create policy "desmarcar progreso propio" on public.progreso for delete to authenticated
  using (usuario = (select auth.uid()));

create policy "leer mi conversacion o como admin" on public.mensajes for select to authenticated
  using (conversacion = (select auth.uid()) or (select privado.es_admin()));
create policy "escribir en mi conversacion o como admin" on public.mensajes for insert to authenticated
  with check (
    autor = (select auth.uid())
    and privado.es_alumno(conversacion)
    and (conversacion = (select auth.uid()) or (select privado.es_admin()))
  );
create policy "borrar mis mensajes" on public.mensajes for delete to authenticated
  using (autor = (select auth.uid()));

create policy "ver mis lecturas" on public.lecturas for select to authenticated
  using (usuario = (select auth.uid()));
create policy "anotar mis lecturas" on public.lecturas for insert to authenticated
  with check (usuario = (select auth.uid()) and (conversacion = (select auth.uid()) or (select privado.es_admin())));
create policy "actualizar mis lecturas" on public.lecturas for update to authenticated
  using (usuario = (select auth.uid()))
  with check (usuario = (select auth.uid()) and (conversacion = (select auth.uid()) or (select privado.es_admin())));

-- Avisos sin leer

create function public.sin_leer() returns table (conversacion uuid, canal text, cuantos bigint)
language sql stable security invoker set search_path = '' as $$
  select m.conversacion, m.canal, count(*)
    from public.mensajes m
    left join public.lecturas l
      on l.usuario = auth.uid() and l.conversacion = m.conversacion and l.canal = m.canal
   where m.autor <> auth.uid() and m.id > coalesce(l.ultimo, 0)
   group by m.conversacion, m.canal;
$$;
revoke all on function public.sin_leer() from public, anon;
grant execute on function public.sin_leer() to authenticated;

commit;

-- Primer código de invitación: es para tu propia cuenta. Cópialo del resultado.
select privado.nueva_invitacion() as codigo_de_invitacion;
