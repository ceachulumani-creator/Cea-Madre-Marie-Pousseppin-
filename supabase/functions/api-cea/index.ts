import postgres from "npm:postgres@3.4.7";
import { installGlobals, LibroSupabaseCEA, type SnapshotLibro } from "./shims.ts";

// Instala globales compatibles con google-apps-script.gs antes de cargar las reglas.
installGlobals();

// Carga estática del motor institucional sin alterar el archivo original google-apps-script.gs.
await import("./rules.js");

const g = globalThis as Record<string, any>;
// Mantener conexiones calientes evita el costo de abrir TCP/TLS en cada clic.
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, {
  max: 4,
  prepare: false,
  idle_timeout: 60,
  connect_timeout: 15,
});

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, authorization, x-client-info, apikey",
  "Access-Control-Expose-Headers": "Server-Timing",
  "Cache-Control": "no-store",
};

function respondJson(body: string, status = 200, timingMs?: number, dbMs?: number): Response {
  const headers: Record<string, string> = {
    ...CORS_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
  };
  if (typeof timingMs === "number") {
    const parts = [`total;dur=${timingMs}`];
    if (typeof dbMs === "number") parts.push(`db;dur=${dbMs}`);
    headers["Server-Timing"] = parts.join(", ");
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

// Hojas mínimas por operación frecuente: evita descargar Visitas (1.5 MB), Auditoría (1.1 MB), etc.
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
const HOJAS_CALIFICACIONES = [
  "Calificaciones_Registros",
  "Calificaciones_Detalle",
  "Criterios_Configuracion",
  "Criterios_Definiciones",
  "Criterios_Notas",
  "Criterios_Resultados",
  "Criterios_Historial",
  "Papelera_Matriculas",
  "Control_Subida_Estudiantes",
  "Estados_Boletin",
  "Mallas_Curriculares",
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
    if (
      act === "obtener-criterios-evaluacion" ||
      act === "guardar-calificaciones-registro" ||
      act === "guardar-boletin" ||
      act === "cambiar-estado-calificaciones" ||
      act === "cambiar-bloqueo-calificaciones"
    ) {
      return HOJAS_CALIFICACIONES;
    }
  } catch (_) {
    /* fallback a snapshot completo */
  }
  return null;
}

// Caché en memoria validada por revisión de Postgres.
let cachedSnapshot: SnapshotLibro | null = null;
// Caché de lectura rápida para operaciones parciales (por clave de filtro + revisión).
let cachedParcial: { clave: string; revision: string; snapshot: SnapshotLibro } | null = null;

async function leerSnapshot(
  db: any,
  filtroHojas: string[] | null,
): Promise<{ snapshot: SnapshotLibro; parcial: boolean }> {
  const [version] = await db`select revision::text from cea_operacion.version_libro`;
  const rev = String(version.revision);

  if (cachedSnapshot && cachedSnapshot.revision === rev) {
    return { snapshot: cachedSnapshot, parcial: false };
  }

  if (filtroHojas && filtroHojas.length > 0) {
    const clave = filtroHojas.slice().sort().join(",");
    if (cachedParcial && cachedParcial.revision === rev && cachedParcial.clave === clave) {
      return { snapshot: cachedParcial.snapshot, parcial: true };
    }
    // 1 sola consulta combinada en vez de 2 viajes separados a Postgres.
    const [res] = await db`
      select
        (select coalesce(jsonb_agg(nombre order by posicion), '[]'::jsonb)
         from cea_operacion.hojas where nombre = any(${filtroHojas})) as hojas,
        (select coalesce(jsonb_agg(jsonb_build_object('hoja', hoja, 'numero', numero, 'celdas', celdas) order by hoja, numero), '[]'::jsonb)
         from cea_operacion.filas where hoja = any(${filtroHojas})) as filas
    `;
    const snapshot: SnapshotLibro = {
      revision: rev,
      hojas: res.hojas || [],
      filas: res.filas || [],
    };
    cachedParcial = { clave, revision: rev, snapshot };
    return { snapshot, parcial: true };
  }

  // Snapshot completo en 1 sola consulta combinada.
  const [res] = await db`
    select
      (select coalesce(jsonb_agg(nombre order by posicion), '[]'::jsonb)
       from cea_operacion.hojas) as hojas,
      (select coalesce(jsonb_agg(jsonb_build_object('hoja', hoja, 'numero', numero, 'celdas', celdas) order by hoja, numero), '[]'::jsonb)
       from cea_operacion.filas) as filas
  `;
  cachedSnapshot = {
    revision: rev,
    hojas: res.hojas || [],
    filas: res.filas || [],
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

function aplicarCambiosEnSnapshot(
  base: SnapshotLibro,
  nuevaRev: string,
  nuevas: string[],
  cambios: Array<{ hoja: string; numero: number; celdas: any[] | null }>,
): SnapshotLibro {
  const mapaFilas = new Map<string, { hoja: string; numero: number; celdas: any[] }>();
  for (const f of base.filas) mapaFilas.set(f.hoja + "#" + f.numero, f);
  for (const c of cambios) {
    const k = c.hoja + "#" + c.numero;
    if (c.celdas === null) mapaFilas.delete(k);
    else mapaFilas.set(k, { hoja: c.hoja, numero: c.numero, celdas: c.celdas });
  }
  return {
    revision: nuevaRev,
    hojas: [...base.hojas, ...nuevas],
    filas: [...mapaFilas.values()],
  };
}

async function ejecutarOperacion(esGet: boolean, rawBody: string): Promise<Response> {
  return await withMutex(async () => {
    const start = Date.now();
    try {
      const soloLectura = esAccionSoloLectura(esGet, rawBody);
      const filtroHojas = esGet ? null : hojasRapidasPara(rawBody);

      // Lecturas rápidas: sin transacción BEGIN/COMMIT ni bloqueo FOR UPDATE.
      if (soloLectura) {
        const dbStart = Date.now();
        const { snapshot } = await leerSnapshot(sql, filtroHojas);
        const dbMs = Date.now() - dbStart;
        const { libro, content, parsedResp } = ejecutarEnMemoria(esGet, rawBody, snapshot);
        if (parsedResp && parsedResp.status === "success") {
          libro.ejecutarConfirmaciones();
        }
        return respondJson(content, 200, Date.now() - start, dbMs);
      }

      const dbStart = Date.now();
      const resultado = await sql.begin(async (tx) => {
        await tx`select revision::text from cea_operacion.version_libro for update`;
        const { snapshot, parcial } = await leerSnapshot(tx, filtroHojas);
        const dbReadMs = Date.now() - dbStart;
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
            const [nuevaVer] = await tx`select revision::text from cea_operacion.version_libro`;
            const revStr = nuevaVer ? String(nuevaVer.revision) : "";
            if (revStr) {
              if (!parcial && cachedSnapshot) {
                cachedSnapshot = aplicarCambiosEnSnapshot(cachedSnapshot, revStr, nuevas, cambios);
              }
              if (cachedParcial && parcial && snapshot === cachedParcial.snapshot) {
                cachedParcial = {
                  clave: cachedParcial.clave,
                  revision: revStr,
                  snapshot: aplicarCambiosEnSnapshot(cachedParcial.snapshot, revStr, nuevas, cambios),
                };
              } else if (cachedParcial && cachedParcial.revision !== revStr) {
                cachedParcial = null;
              }
            } else {
              cachedSnapshot = null;
              cachedParcial = null;
            }
          }
          libro.ejecutarConfirmaciones();
        }

        return { content, ms: Date.now() - start, dbMs: dbReadMs };
      });

      return respondJson(resultado.content, 200, resultado.ms, resultado.dbMs);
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
