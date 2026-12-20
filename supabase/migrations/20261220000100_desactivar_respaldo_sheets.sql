-- Desactiva de forma reversible la sincronización hacia Google Sheets.
-- No elimina tablas, datos, funciones ni triggers: permite reactivar Google Sheets
-- en el futuro con: ALTER TABLE cea_operacion.filas ENABLE TRIGGER respaldo_al_guardar;

alter table cea_operacion.filas disable trigger respaldo_al_guardar;

create table if not exists cea_operacion.configuracion (
  clave text primary key,
  valor text not null,
  actualizado_en timestamptz not null default now()
);

alter table cea_operacion.configuracion enable row level security;
revoke all on cea_operacion.configuracion from public, anon, authenticated;

insert into cea_operacion.configuracion (clave, valor, actualizado_en)
values
  ('base_principal', 'supabase', now()),
  ('respaldo_sheets_activo', 'false', now()),
  ('respaldo_sheets_nota', 'Desactivado temporalmente por solicitud institucional; código y tablas preservados para reactivación futura.', now())
on conflict (clave) do update
  set valor = excluded.valor,
      actualizado_en = excluded.actualizado_en;
