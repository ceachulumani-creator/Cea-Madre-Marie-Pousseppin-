import postgres from "npm:postgres@3.4.7";
import { timingSafeEqual } from "node:crypto";

// Solo el servidor de reglas académicas recibe esta credencial.
const secreto = Deno.env.get("CEA_DATOS_TOKEN");
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });
const json = (data: unknown, status = 200) => Response.json(data, {
  status, headers: { "Cache-Control": "no-store" }
});
Deno.serve(async req => {
  const a = new TextEncoder().encode(req.headers.get("authorization") || "");
  const b = new TextEncoder().encode("Bearer " + secreto);
  if (!secreto || a.length !== b.length || !timingSafeEqual(a,b)) return json({},403);
  if (req.method !== "POST") return json({},405);
  try {
    const data = await req.json();
    if (data.accion === "leer") {
      const result = await sql.begin("isolation level repeatable read read only", async tx => {
        const [version] = await tx`select revision::text from cea_operacion.version_libro`;
        const hojas = await tx`select nombre from cea_operacion.hojas order by posicion`;
        const filas = await tx`select hoja, numero, celdas from cea_operacion.filas order by hoja,numero`;
        return {revision:version.revision, hojas:hojas.map(h=>h.nombre), filas};
      });
      return json(result);
    }
    if (data.accion !== "guardar" || !/^\d+$/.test(data.revision) ||
        !Array.isArray(data.nuevas) || !Array.isArray(data.cambios)) return json({},400);
    return await sql.begin(async tx => {
      const [actual] = await tx`select revision::text from cea_operacion.version_libro for update`;
      if (actual.revision !== data.revision) return json({codigo:"CONFLICTO"},409);
      for (const nombre of data.nuevas) {
        await tx`insert into cea_operacion.hojas(nombre,posicion,visibilidad,libro_origen)
          select ${nombre},max(posicion)+1,'visible',min(libro_origen) from cea_operacion.hojas`;
      }
      const cambios = tx.json(data.cambios);
      await tx`delete from cea_operacion.filas f using
        jsonb_to_recordset(${cambios}::jsonb) as c(hoja text,numero int,celdas jsonb)
        where c.celdas is null and f.hoja=c.hoja and f.numero=c.numero`;
      await tx`insert into cea_operacion.filas select c.hoja,c.numero,c.celdas from
        jsonb_to_recordset(${cambios}::jsonb) as c(hoja text,numero int,celdas jsonb)
        where c.celdas is not null on conflict (hoja,numero) do update set celdas=excluded.celdas
        where cea_operacion.filas.celdas is distinct from excluded.celdas`;
      return json({ok:true});
    });
  } catch (error) {
    const code = (error as { code?: string }).code;
    console.error("datos-internos", code || "error de ejecución");
    return json({codigo:"ERROR"},500);
  }
});
