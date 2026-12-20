"""Cotejo de solo lectura entre un libro exportado de Google Sheets (.xlsx)
y la base operativa en Supabase (cea_operacion).

Uso:
  Definir CEA_MIGRATION_DATABASE_URL y ejecutar:
  python migracion/verificar_paridad.py ruta/al/libro.xlsx
"""
import argparse
import os
import sys
from io import BytesIO
from itertools import zip_longest
from pathlib import Path

import openpyxl
import psycopg

from importar_libro import filas


def verificar(ruta: Path, max_errores: int) -> int:
    original = ruta.read_bytes()
    libro = openpyxl.load_workbook(BytesIO(original), read_only=True)
    cache = openpyxl.load_workbook(BytesIO(original), read_only=True, data_only=True)
    errores = 0
    try:
        with psycopg.connect(os.environ["CEA_MIGRATION_DATABASE_URL"], client_encoding="UTF8") as db:
            db.execute("set transaction isolation level repeatable read read only")
            revision = db.execute("select revision from cea_operacion.version_libro").fetchone()[0]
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
            pendientes = db.execute("select count(*) from cea_operacion.respaldo_pendiente").fetchone()[0]
            print(f"Supabase cea_operacion | revisión={revision} | trigger_respaldo_activo={trigger_activo} | respaldo_pendiente={pendientes}")

            hojas_xlsx = [(ws.title, pos, ws.sheet_state) for pos, ws in enumerate(libro.worksheets)]
            hojas_db = db.execute("select nombre, posicion, visibilidad from cea_operacion.hojas order by posicion").fetchall()
            if hojas_xlsx != hojas_db:
                print("DIFERENCIA EN HOJAS:")
                print("  XLSX:", len(hojas_xlsx), "hojas")
                print("  DB:  ", len(hojas_db), "hojas")
                set_x = {h[0] for h in hojas_xlsx}
                set_d = {h[0] for h in hojas_db}
                if set_x - set_d:
                    print("  Solo en XLSX:", sorted(set_x - set_d))
                if set_d - set_x:
                    print("  Solo en DB:  ", sorted(set_d - set_x))
                errores += 1

            total_filas_ok = 0
            for idx, ws in enumerate(libro.worksheets):
                with db.cursor(name=f"verif_{idx}") as cursor:
                    cursor.execute("select numero, celdas from cea_operacion.filas where hoja = %s order by numero", (ws.title,))
                    filas_hoja = 0
                    for origen, destino in zip_longest(filas(ws, cache[ws.title]), cursor):
                        if origen != destino:
                            errores += 1
                            if errores <= max_errores:
                                print(f"DIFERENCIA en hoja '{ws.title}':")
                                print(f"  XLSX: {origen}")
                                print(f"  DB:   {destino}")
                        else:
                            filas_hoja += 1
                    total_filas_ok += filas_hoja
                    print(f"  Hoja '{ws.title}': {filas_hoja} filas coincidentes")

            if errores == 0:
                print(f"OK: paridad 100% exacta ({total_filas_ok} filas verificadas sin diferencias).")
                return 0
            print(f"ATENCIÓN: se encontraron {errores} diferencias.")
            return 1
    finally:
        libro.close()
        cache.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("libro", type=Path)
    parser.add_argument("--max-errores", type=int, default=20)
    args = parser.parse_args()
    sys.exit(verificar(args.libro, args.max_errores))
