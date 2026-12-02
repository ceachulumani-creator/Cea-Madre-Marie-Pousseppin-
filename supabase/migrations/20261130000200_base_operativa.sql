-- La copia de importación permanece inmutable. Las escrituras operativas y
-- sus avisos de respaldo se confirman en la misma transacción.
create schema cea_operacion;
revoke all on schema cea_operacion from public, anon, authenticated;

create table cea_operacion.hojas (
  nombre text primary key,
  posicion integer not null unique,
  visibilidad text not null,
  libro_origen text not null references cea_importacion.libros(sha256)
);
create table cea_operacion.filas (
  hoja text not null references cea_operacion.hojas(nombre),
  numero integer not null check (numero > 0),
  celdas jsonb not null check (jsonb_typeof(celdas) = 'array'),
  primary key (hoja, numero)
);
create table cea_operacion.respaldo_pendiente (
  hoja text not null,
  numero integer not null,
  revision bigint not null generated always as identity,
  primary key (hoja, numero)
);
alter table cea_operacion.hojas enable row level security;
alter table cea_operacion.filas enable row level security;
alter table cea_operacion.respaldo_pendiente enable row level security;
revoke all on all tables in schema cea_operacion from public, anon, authenticated;

do $$
declare origen text;
begin
  select sha256 into strict origen from cea_importacion.libros
    order by importado_en desc, sha256 limit 1;
  insert into cea_operacion.hojas
    select nombre, posicion, visibilidad, libro from cea_importacion.hojas where libro = origen;
  insert into cea_operacion.filas
    select hoja, numero, celdas from cea_importacion.filas where libro = origen;
end;
$$;

create function cea_operacion.encolar_respaldo() returns trigger
language plpgsql set search_path = pg_catalog, cea_operacion as $$
begin
  if tg_op = 'UPDATE' then
    if (new.hoja, new.numero) is distinct from (old.hoja, old.numero) then
      raise exception 'Para mover una fila utilice DELETE e INSERT en una transacción';
    end if;
    if new.celdas = old.celdas then return null; end if;
  end if;
  insert into respaldo_pendiente(hoja, numero)
    values (coalesce(new.hoja, old.hoja), coalesce(new.numero, old.numero))
    on conflict (hoja,numero) do update set revision = default;
  return null;
end;
$$;
create trigger respaldo_al_guardar after insert or update or delete on cea_operacion.filas
  for each row execute function cea_operacion.encolar_respaldo();
