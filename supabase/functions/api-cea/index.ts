import postgres from "npm:postgres@3.4.7";
import { installGlobals, LibroSupabaseCEA } from "./shims.ts";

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
  "Cache-Control": "no-store",
};

function respondJson(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
  });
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

// Caché en memoria validada por revisión de Postgres: evita descargar las 9,862 filas en cada clic.
let cachedSnapshot: { revision: string; hojas: string[]; filas: Array<{ hoja: string; numero: number; celdas: any[] }> } | null = null;

async function leerSnapshot(tx: any) {
  const [version] = await tx`select revision::text from cea_operacion.version_libro`;
  const rev = String(version.revision);
  if (cachedSnapshot && cachedSnapshot.revision === rev) {
    return cachedSnapshot;
  }
  const hojas = await tx`select nombre from cea_operacion.hojas order by posicion`;
  const filas = await tx`select hoja, numero, celdas from cea_operacion.filas order by hoja, numero`;
  cachedSnapshot = {
    revision: rev,
    hojas: hojas.map((h: any) => h.nombre),
    filas,
  };
  return cachedSnapshot;
}

async function ejecutarOperacion(esGet: boolean, rawBody: string): Promise<Response> {
  return await withMutex(async () => {
    const start = Date.now();
    try {
      const hasSecret = Boolean(Deno.env.get("CEA_SESSION_SECRET"));
      if (!hasSecret) {
        // Fallback reversible en memoria solo si aún no se configuró el secreto oficial.
        console.warn("api-cea: CEA_SESSION_SECRET no configurado en Secrets de Supabase.");
      }

      const resultado = await sql.begin(async (tx) => {
        // En GET no bloqueamos revisiones; en POST bloqueamos para atomicidad total en escrituras.
        let snapshot;
        if (esGet) {
          snapshot = await leerSnapshot(tx);
        } else {
          let esSoloLectura = false;
          try {
            const parsed = JSON.parse(rawBody || "{}");
            const act = String(parsed?.action || "");
            esSoloLectura =
              act.startsWith("obtener") ||
              act.startsWith("consultar") ||
              act === "verificar-qr-inscripcion" ||
              act === "login";
          } catch (_) {
            esSoloLectura = false;
          }
          if (!esSoloLectura) {
            await tx`select revision::text from cea_operacion.version_libro for update`;
          }
          snapshot = await leerSnapshot(tx);
        }

        const libro = new LibroSupabaseCEA(snapshot);
        g.libroSupabaseCEA = libro;

        let salida: any;
        try {
          if (esGet) {
            salida = g.doGet({});
          } else {
            salida = g.doPost({ postData: { contents: rawBody } });
          }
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
            // Actualizar caché local con la nueva revisión para que la siguiente lectura sea instantánea.
            const [nuevaVer] = await tx`select revision::text from cea_operacion.version_libro`;
            if (nuevaVer && cachedSnapshot) {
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
          libro.ejecutarConfirmaciones();
        }

        return { content, ms: Date.now() - start };
      });

      return respondJson(resultado.content, 200);
    } catch (error: any) {
      const msg = String(error?.message || error || "Error interno en Supabase api-cea.");
      console.error("api-cea error:", msg);
      return respondJson(
        JSON.stringify({ apiVersion: 2, status: "error", code: error?.code || "SERVIDOR", message: msg }),
        200,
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
