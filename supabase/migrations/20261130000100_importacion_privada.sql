-- Área privada para cotejar el libro antes de promover datos al sistema académico.
create schema if not exists cea_importacion;
revoke all on schema cea_importacion from public, anon, authenticated;

create table cea_importacion.libros (
  sha256 text primary key check (length(sha256) = 64),
  original_xlsx bytea not null,
  importado_en timestamptz not null default now()
);

create table cea_importacion.hojas (
  libro text not null references cea_importacion.libros,
  nombre text not null,
  posicion integer not null,
  visibilidad text not null,
  primary key (libro, nombre),
  unique (libro, posicion)
);

create table cea_importacion.filas (
  libro text not null,
  hoja text not null,
  numero integer not null check (numero > 0),
  celdas jsonb not null check (jsonb_typeof(celdas) = 'array'),
  primary key (libro, hoja, numero),
  foreign key (libro, hoja) references cea_importacion.hojas (libro, nombre)
);

alter table cea_importacion.libros enable row level security;
alter table cea_importacion.hojas enable row level security;
alter table cea_importacion.filas enable row level security;
revoke all on all tables in schema cea_importacion from public, anon, authenticated;
