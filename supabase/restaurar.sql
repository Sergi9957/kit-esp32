-- Recupera progreso y mensajes desde una copia descifrada.
-- 1. En la web: Tu cuenta > Abrir una copia. Descarga el archivo descifrado.
-- 2. Sustituye PEGA_AQUI_LA_COPIA por su contenido y ejecuta todo en el SQL Editor.
-- Solo recupera datos de cuentas que siguen existiendo y no duplica lo que ya está.

begin;

create temporary table copia on commit drop as
  select $copia$PEGA_AQUI_LA_COPIA$copia$::jsonb as d;

insert into public.progreso (usuario, paso, hecho)
select x.usuario, x.paso, x.hecho
  from copia, jsonb_to_recordset(d -> 'progreso') as x(usuario uuid, paso text, hecho timestamptz)
 where exists (select 1 from public.perfiles p where p.id = x.usuario)
on conflict do nothing;

insert into public.mensajes (id, conversacion, canal, autor, texto, creado)
overriding system value
select x.id, x.conversacion, x.canal, x.autor, x.texto, x.creado
  from copia, jsonb_to_recordset(d -> 'mensajes')
       as x(id bigint, conversacion uuid, canal text, autor uuid, texto text, creado timestamptz)
 where exists (select 1 from public.perfiles p where p.id = x.conversacion)
   and exists (select 1 from public.perfiles p where p.id = x.autor)
on conflict (id) do nothing;

select setval(pg_get_serial_sequence('public.mensajes', 'id'), greatest((select max(id) from public.mensajes), 1));

commit;

select (select count(*) from public.progreso) as pasos, (select count(*) from public.mensajes) as mensajes;
