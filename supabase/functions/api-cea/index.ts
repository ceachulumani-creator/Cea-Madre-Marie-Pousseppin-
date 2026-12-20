import postgres from "npm:postgres@3.4.7";
import { installGlobals, LibroSupabaseCEA, type SnapshotLibro } from "./shims.ts";

// Instala globales compatibles con google-apps-script.gs antes de cargar las reglas.
installGlobals();

// Carga estática del motor institucional sin alterar el archivo original google-apps-script.gs.
await import("./rules.js");

const g = globalThis as Record<string, any>;
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 2, prepare: false });

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, authorization, x-client-info, apikey",
  "Access-Control-Expose-Headers": "Server-Timing",
  "Cache-Control": "no-store",
};

function respondJson(body: string, status = 200, timingMs?: number): Response {
  const headers: Record<string, string> = {
    ...CORS_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
  };
  if (typeof timingMs === "number") {
    headers["Server-Timing"] = `total;dur=${timingMs}`;
  }
  return new Response(body, { status, headers });
}

// Cola serializada por isolate para aislar la instancia global libroSupabaseCEA entre peticiones simultáneas.
let mutex: Promise<void> = Promise.resolve();
function withMutex<T>(fn: () => Promise<T>): Promise<T> {
  const next = mutex.then(fn, fn);
  mutex = next.then(
    () => {},
    () => {},
  );
  return next;
}

// Hojas mínimas por operación frecuente: evita descargar las 9,862 filas (~7.7 MB) en frío.
const HOJAS_AUTH = [
  "Director_y_Textos",
  "Usuarios_Docentes",
  "Docentes",
  "Carreras_Tecnicas",
  "Materias_Humanistica",
];
const HOJAS_ASISTENCIA = [
  "Asistencia",
  ...HOJAS_AUTH,
];

function hojasRapidasPara(rawBody: string): string[] | null {
  try {
    const parsed = JSON.parse(rawBody || "{}");
    const act = String(parsed?.action || "");
    if (act === "obtener-asistencia" || act === "guardar-asistencia") {
      return HOJAS_ASISTENCIA;
    }
    if (act === "login" && !parsed?.incluirDatos) {
      return HOJAS_AUTH;
    }
  } catch (_) {
    /* fallback a snapshot completo */
  }
  return null;
}

// Caché en memoria validada por revisión de Postgres: evita descargar las 9,862 filas en cada clic.
let cachedSnapshot: SnapshotLibro | null = null;

async function leerSnapshot(db: any, filtroHojas: string[] | null): Promise<{ snapshot: SnapshotLibro; parcial: boolean }> {
  const [version] = await db`select revision::text from cea_operacion.version_libro`;
  const rev = String(version.revision);
  if (cachedSnapshot && cachedSnapshot.revision === rev) {
    return { snapshot: cachedSnapshot, parcial: false };
  }
  if (filtroHojas && filtroHojas.length > 0) {
    const hojasDb = await db`select nombre from cea_operacion.hojas where nombre = any(${filtroHojas}) order by posicion`;
    const filasDb = await db`select hoja, numero, celdas from cea_operacion.filas where hoja = any(${filtroHojas}) order by hoja, numero`;
    return {
      snapshot: {
        revision: rev,
        hojas: hojasDb.map((h: any) => h.nombre),
        filas: filasDb,
      },
      parcial: true,
    };
  }
  const hojas = await db`select nombre from cea_operacion.hojas order by posicion`;
  const filas = await db`select hoja, numero, celdas from cea_operacion.filas order by hoja, numero`;
  cachedSnapshot = {
    revision: rev,
    hojas: hojas.map((h: any) => h.nombre),
    filas,
  };
  return { snapshot: cachedSnapshot, parcial: false };
}

function esAccionSoloLectura(esGet: boolean, rawBody: string): boolean {
  if (esGet) return true;
  try {
    const parsed = JSON.parse(rawBody || "{}");
    const act = String(parsed?.action || "");
    return (
      act.startsWith("obtener") ||
      act.startsWith("consultar") ||
      act === "verificar-qr-inscripcion" ||
      act === "login"
    );
  } catch (_) {
    return false;
  }
}

function ejecutarEnMemoria(esGet: boolean, rawBody: string, snapshot: SnapshotLibro) {
  const libro = new LibroSupabaseCEA(snapshot);
  g.libroSupabaseCEA = libro;
  let salida: any;
  try {
    salida = esGet ? g.doGet({}) : g.doPost({ postData: { contents: rawBody } });
  } finally {
    g.libroSupabaseCEA = null;
  }
  const content = salida && typeof salida.getContent === "function" ? salida.getContent() : JSON.stringify(salida);
  let parsedResp: any = null;
  try {
    parsedResp = JSON.parse(content);
  } catch (_) {
    parsedResp = null;
  }
  return { libro, content, parsedResp };
}

async function ejecutarOperacion(esGet: boolean, rawBody: string): Promise<Response> {
  return await withMutex(async () => {
    const start = Date.now();
    try {
      const soloLectura = esAccionSoloLectura(esGet, rawBody);
      const filtroHojas = esGet ? null : hojasRapidasPara(rawBody);

      // Lecturas rápidas: sin transacción BEGIN/COMMIT ni bloqueo FOR UPDATE.
      if (soloLectura) {
        const { snapshot } = await leerSnapshot(sql, filtroHojas);
        const { libro, content, parsedResp } = ejecutarEnMemoria(esGet, rawBody, snapshot);
        if (parsedResp && parsedResp.status === "success") {
          libro.ejecutarConfirmaciones();
        }
        return respondJson(content, 200, Date.now() - start);
      }

      const resultado = await sql.begin(async (tx) => {
        await tx`select revision::text from cea_operacion.version_libro for update`;
        const { snapshot, parcial } = await leerSnapshot(tx, filtroHojas);
        const { libro, content, parsedResp } = ejecutarEnMemoria(false, rawBody, snapshot);

        if (parsedResp && parsedResp.status === "success") {
          const { nuevas, cambios } = libro.cambios();
          if (nuevas.length || cambios.length) {
            for (const nombre of nuevas) {
              await tx`
                insert into cea_operacion.hojas(nombre, posicion, visibilidad, libro_origen)
                select ${nombre}, coalesce(max(posicion), -1) + 1, 'visible', min(libro_origen)
                from cea_operacion.hojas
              `;
            }
            if (cambios.length) {
              const jsonCambios = tx.json(cambios);
              await tx`
                delete from cea_operacion.filas f using
                  jsonb_to_recordset(${jsonCambios}::jsonb) as c(hoja text, numero int, celdas jsonb)
                where c.celdas is null and f.hoja = c.hoja and f.numero = c.numero
              `;
              await tx`
                insert into cea_operacion.filas select c.hoja, c.numero, c.celdas from
                  jsonb_to_recordset(${jsonCambios}::jsonb) as c(hoja text, numero int, celdas jsonb)
                where c.celdas is not null
                on conflict (hoja, numero) do update set celdas = excluded.celdas
                where cea_operacion.filas.celdas is distinct from excluded.celdas
              `;
            }
            // Actualizar caché local si está caliente para que la siguiente operación sea instantánea.
            if (!parcial && cachedSnapshot) {
              const [nuevaVer] = await tx`select revision::text from cea_operacion.version_libro`;
              if (nuevaVer) {
                const nuevasHojas = [...cachedSnapshot.hojas, ...nuevas];
                const mapaFilas = new Map<string, { hoja: string; numero: number; celdas: any[] }>();
                for (const f of cachedSnapshot.filas) mapaFilas.set(f.hoja + "#" + f.numero, f);
                for (const c of cambios) {
                  const k = c.hoja + "#" + c.numero;
                  if (c.celdas === null) mapaFilas.delete(k);
                  else mapaFilas.set(k, { hoja: c.hoja, numero: c.numero, celdas: c.celdas });
                }
                cachedSnapshot = {
                  revision: String(nuevaVer.revision),
                  hojas: nuevasHojas,
                  filas: [...mapaFilas.values()],
                };
              } else {
                cachedSnapshot = null;
              }
            }
          }
          libro.ejecutarConfirmaciones();
        }

        return { content, ms: Date.now() - start };
      });

      return respondJson(resultado.content, 200, resultado.ms);
    } catch (error: any) {
      const msg = String(error?.message || error || "Error interno en Supabase api-cea.");
      console.error("api-cea error:", msg);
      return respondJson(
        JSON.stringify({ apiVersion: 2, status: "error", code: error?.code || "SERVIDOR", message: msg }),
        200,
        Date.now() - start,
      );
    }
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method === "GET") {
    return await ejecutarOperacion(true, "");
  }
  if (req.method === "POST") {
    const rawBody = await req.text();
    return await ejecutarOperacion(false, rawBody);
  }
  return respondJson(JSON.stringify({ apiVersion: 2, status: "error", message: "Método no permitido." }), 405);
});
