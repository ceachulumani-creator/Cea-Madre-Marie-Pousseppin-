"""Inventario local: python importar_libro.py libro.xlsx
Importación privada tras aplicar la migración SQL: añadir --importar y definir
CEA_MIGRATION_DATABASE_URL con una conexión administrativa a PostgreSQL.
Para promover esa copia exacta a la base operativa (cea_operacion) en una sola
transacción atómica con cotejo total, añadir también --promover.
Dependencias: openpyxl y psycopg[binary].
"""
import argparse
import hashlib
import os
from datetime import date, time, timedelta
from io import BytesIO
from itertools import zip_longest
from pathlib import Path

import openpyxl


def valor(v):
    if isinstance(v, (date, time)):
        return v.isoformat()
    if isinstance(v, timedelta):
        return v.total_seconds()
    return v


def filas(hoja, cache):
    for fila, leida in zip(hoja.iter_rows(), cache.iter_rows(), strict=True):
        celdas = []
        for celda, resultado in zip(fila, leida, strict=True):
            if celda.value is None:
                continue
            v = celda.value
            if celda.data_type == "f" and not isinstance(v, str):
                v = dict(v)
                if hasattr(celda.value, "text"):
                    v["text"] = celda.value.text
            dato = dict(columna=celda.column, tipo=celda.data_type,
                        valor=valor(v), formato=celda.number_format)
            if celda.data_type == "f":
                dato["resultado"] = valor(resultado.value)
            celdas.append(dato)
        if celdas:
            yield next(c.row for c in fila if c.value is not None), celdas


def ejecutar(ruta, importar, promover):
    original = ruta.read_bytes()
    identificador = hashlib.sha256(original).hexdigest()
    libro = openpyxl.load_workbook(BytesIO(original), read_only=True)
    cache = openpyxl.load_workbook(BytesIO(original), read_only=True, data_only=True)
    try:
        if not importar:
            for hoja in libro.worksheets:
                print(hoja.title, sum(1 for _ in filas(hoja, cache[hoja.title])))
            return
        import psycopg
        from psycopg.types.json import Jsonb
        with psycopg.connect(os.environ["CEA_MIGRATION_DATABASE_URL"], client_encoding="UTF8") as db:
            db.execute("insert into cea_importacion.libros (sha256,original_xlsx) values (%s,%s) on conflict do nothing",
                       (identificador, original))
            guardado = db.execute("select original_xlsx from cea_importacion.libros where sha256=%s for update",
                                  (identificador,)).fetchone()[0]
            if bytes(guardado) != original:
                raise ValueError("El libro guardado difiere del original")
            for posicion, hoja in enumerate(libro.worksheets):
                clave = (identificador, hoja.title)
                db.execute("insert into cea_importacion.hojas values (%s,%s,%s,%s) on conflict do nothing",
                           (*clave, posicion, hoja.sheet_state))
                with db.cursor() as cursor:
                    cursor.executemany("insert into cea_importacion.filas values (%s,%s,%s,%s) on conflict do nothing",
                                       ((*clave, num, Jsonb(datos)) for num, datos in filas(hoja, cache[hoja.title])))
                with db.cursor(name="cotejo") as cursor:
                    cursor.execute("select numero,celdas from cea_importacion.filas where libro=%s and hoja=%s order by numero", clave)
                    total = 0
                    for origen, destino in zip_longest(filas(hoja, cache[hoja.title]), cursor):
                        if origen != destino:
                            raise ValueError(f"Diferencia en hoja {hoja.title} tras {total} filas")
                        total += 1
                print("Importada:", hoja.title, total, "filas")
            if promover:
                db.execute("select revision from cea_operacion.version_libro for update")
                trigger_activo = db.execute("""
                    select exists(
                      select 1 from pg_trigger t
                      join pg_class c on c.oid = t.tgrelid
                      join pg_namespace n on n.oid = c.relnamespace
                      where n.nspname = 'cea_operacion'
                        and c.relname = 'filas'
                        and t.tgname = 'respaldo_al_guardar'
                        and t.tgenabled <> 'D'
                    )
                """).fetchone()[0]
                if trigger_activo:
                    print("AVISO: el trigger respaldo_al_guardar sigue activo. "
                          "Aplica la migración 20261220000100_desactivar_respaldo_sheets.sql para apagar Google Sheets.")
                db.execute("delete from cea_operacion.filas")
                db.execute("delete from cea_operacion.hojas")
                db.execute("""
                    insert into cea_operacion.hojas (nombre, posicion, visibilidad, libro_origen)
                    select nombre, posicion, visibilidad, libro
                    from cea_importacion.hojas
                    where libro = %s
                    order by posicion
                """, (identificador,))
                db.execute("""
                    insert into cea_operacion.filas (hoja, numero, celdas)
                    select hoja, numero, celdas
                    from cea_importacion.filas
                    where libro = %s
                    order by hoja, numero
                """, (identificador,))
                diffs_hojas = db.execute("""
                    (select nombre, posicion, visibilidad from cea_importacion.hojas where libro = %s
                     except
                     select nombre, posicion, visibilidad from cea_operacion.hojas)
                    union all
                    (select nombre, posicion, visibilidad from cea_operacion.hojas
                     except
                     select nombre, posicion, visibilidad from cea_importacion.hojas where libro = %s)
                """, (identificador, identificador)).fetchall()
                if diffs_hojas:
                    raise ValueError(f"Diferencias en hojas tras promover: {diffs_hojas[:5]}")
                diffs_filas = db.execute("""
                    select count(*) from (
                      (select hoja, numero, celdas from cea_importacion.filas where libro = %s
                       except all
                       select hoja, numero, celdas from cea_operacion.filas)
                      union all
                      (select hoja, numero, celdas from cea_operacion.filas
                       except all
                       select hoja, numero, celdas from cea_importacion.filas where libro = %s)
                    ) d
                """, (identificador, identificador)).fetchone()[0]
                if diffs_filas != 0:
                    raise ValueError(f"Se detectaron {diffs_filas} filas distintas tras promover; transacción revertida.")
                revision = db.execute("select revision from cea_operacion.version_libro").fetchone()[0]
                total_hojas = db.execute("select count(*) from cea_operacion.hojas").fetchone()[0]
                total_filas = db.execute("select count(*) from cea_operacion.filas").fetchone()[0]
                print(f"Promoción exacta confirmada: {total_hojas} hojas, {total_filas} filas, revisión {revision}.")
    finally:
        libro.close()
        cache.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("libro", type=Path)
    parser.add_argument("--importar", action="store_true")
    parser.add_argument("--promover", action="store_true",
                        help="Reemplaza cea_operacion con la copia exacta verificada (requiere --importar).")
    args = parser.parse_args()
    if args.promover and not args.importar:
        parser.error("--promover requiere --importar")
    ejecutar(args.libro, args.importar, args.promover)
