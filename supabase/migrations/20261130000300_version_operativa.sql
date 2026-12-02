create table cea_operacion.version_libro (
  unico boolean primary key default true check (unico),
  revision bigint not null default 0
);
insert into cea_operacion.version_libro default values;
alter table cea_operacion.version_libro enable row level security;
revoke all on cea_operacion.version_libro from public, anon, authenticated;

create function cea_operacion.avanzar_version() returns trigger
language plpgsql set search_path = pg_catalog, cea_operacion as $$
begin
  update version_libro set revision = revision + 1;
  return null;
end;
$$;
create trigger version_filas after insert or delete or update on cea_operacion.filas
  for each statement execute function cea_operacion.avanzar_version();
create trigger version_hojas after insert or delete or update on cea_operacion.hojas
  for each statement execute function cea_operacion.avanzar_version();
