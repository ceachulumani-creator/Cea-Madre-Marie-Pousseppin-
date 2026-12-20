import postgres from "npm:postgres@3.4.7";
import { timingSafeEqual } from "node:crypto";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });
const esperado = Deno.env.get("CEA_RESPALDO_TOKEN");
const libro = Deno.env.get("CEA_RESPALDO_LIBRO");
// Apagado por defecto: solo se reactiva si se define CEA_RESPALDO_SHEETS_ACTIVO="true".
const respaldoActivo = Deno.env.get("CEA_RESPALDO_SHEETS_ACTIVO") === "true";

Deno.serve(async request => {
  const recibido = request.headers.get("authorization") ?? "";
  const credencial = "Bearer " + esperado;
  const encoder = new TextEncoder();
  const a = encoder.encode(recibido);
  const b = encoder.encode(credencial);
  if (!esperado || !libro || a.length !== b.length || !timingSafeEqual(a, b)) {
    return new Response(null, { status: 403 });
  }
  if (!respaldoActivo) {
    return Response.json(
      { ok: false, desactivado: true, message: "Respaldo a Google Sheets desactivado temporalmente." },
      { status: 423, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (request.method !== "POST") return new Response(null, { status: 405 });
  try {
    const datos = await request.json();
    if (datos.libro !== libro) return new Response(null, { status: 403 });
    if (datos.accion === "leer") {
      const filas = await sql`
        select p.hoja,p.numero,p.revision::text,f.celdas
        from cea_operacion.respaldo_pendiente p
        left join cea_operacion.filas f using (hoja,numero)
        order by p.revision limit 50`;
      return Response.json({ filas }, { headers: { "Cache-Control": "no-store" } });
    }
    if (datos.accion === "confirmar" && Array.isArray(datos.revisiones)
        && datos.revisiones.length <= 50
        && datos.revisiones.every((v: unknown) => typeof v === "string" && /^\d{1,19}$/.test(v))) {
      await sql`delete from cea_operacion.respaldo_pendiente where revision = any(${sql.array(datos.revisiones)}::bigint[])`;
      return Response.json({ ok: true });
    }
    return new Response(null, { status: 400 });
  } catch {
    return new Response(null, { status: 503 });
  }
});
