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
  idle_timeout: 300,
  connect_timeout: 15,
});
// Calienta TCP/TLS con Postgres apenas arranca el isolate (sin bloquear el arranque).
void sql`select 1`.catch(() => {});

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
  "Registro_Estudiantes",
  "Criterios_Configuracion",
  "Criterios_Definiciones",
  "Criterios_Notas",
  "Criterios_Resultados",
  "Criterios_Historial",
  "Papelera_Matriculas",
  "Director_y_Textos",
  "Usuarios_Docentes",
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
  revisionConocida?: string,
): Promise<{ snapshot: SnapshotLibro; parcial: boolean }> {
  let rev = revisionConocida;
  if (!rev) {
    const [version] = await db`select revision::text from cea_operacion.version_libro`;
    rev = String(version.revision);
  }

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

function normalizarAreaRapida(v: unknown): string {
  const key = String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const aliases: Record<string, string> = {
    sistemas: "tec-sis",
    "tec-sistemas": "tec-sis",
    "sistemas informaticos": "tec-sis",
    "tec-agropecuaria": "tec-agr",
    agropecuaria: "tec-agr",
    secretariado: "tec-sec",
    gastronomia: "tec-gas",
    belleza: "tec-bel",
    textil: "tec-tex",
  };
  return aliases[key] || key;
}

// Expresión SQL para leer el display value de una celda (coincide con RangoSupabaseCEA.getDisplayValues).
const sqlCellDisplay = (col: number) => `(
  select case
    when c is null then ''
    when c->>'tipo' = 'f' then coalesce(c->>'resultado', '')
    when c->>'tipo' = 'b' then case when (c->'valor')::text = 'true' then 'TRUE' else 'FALSE' end
    when c->>'tipo' = 'n' and coalesce(c->>'formato', '') ~ '^0+$'
      then lpad(coalesce(c->>'valor', ''), length(c->>'formato'), '0')
    else coalesce(c->>'valor', '')
  end
  from jsonb_array_elements(f.celdas) c
  where (c->>'columna')::int = ${col}
  limit 1
)`;

// Vía rápida 1-round-trip para obtener-asistencia y guardar-asistencia:
// evita BEGIN/COMMIT, FOR UPDATE en version_libro, DELETE innecesario y carga de 5 hojas extra.
async function intentarAsistenciaRapida(rawBody: string): Promise<Response | null> {
  const start = Date.now();
  let data: any;
  try {
    data = JSON.parse(rawBody || "{}");
    if (typeof data?.payload === "string") data = JSON.parse(data.payload);
  } catch (_) {
    return null;
  }
  const action = String(data?.action || "");
  if (action !== "obtener-asistencia" && action !== "guardar-asistencia") return null;

  // Validación de sesión HMAC y permisos en memoria (0 ms, 0 consultas).
  if (typeof g.validarTokenSeguro !== "function" || typeof g.permisoAreaCEA !== "function") {
    return null;
  }
  const auth = g.validarTokenSeguro(data.token);
  if (!auth) {
    return respondJson(
      JSON.stringify({ apiVersion: 2, status: "error", code: "SESION", message: "La sesión venció. Ingresa nuevamente." }),
      200,
      Date.now() - start,
      0,
    );
  }
  if (auth.r !== "docente" || !g.permisoAreaCEA(auth, data.areaKey, false)) {
    return respondJson(
      JSON.stringify({ apiVersion: 2, status: "error", code: "PERMISO", message: "Este registro pertenece a otra área." }),
      200,
      Date.now() - start,
      0,
    );
  }

  const campos = ["areaKey", "nivel", "modulo", "gestion", "semestre", "paralelo", "fecha"];
  const partes = campos.map((k) => String(data[k] || ""));
  if (!partes.every((v) => v.length > 0 && v.length <= 250) || !/^\d{4}-\d{2}-\d{2}$/.test(data.fecha)) {
    return respondJson(
      JSON.stringify({ apiVersion: 2, status: "error", code: "VALIDACION", message: "Curso o fecha inválidos." }),
      200,
      Date.now() - start,
      0,
    );
  }

  const clave = JSON.stringify(partes);
  const prefijo = JSON.stringify(partes.slice(0, 6)).slice(0, -1) + ",";
  const cuentaKey = String(auth.cuentaKey || auth.areaKey);
  const authUser = String(auth.u || "");
  const authVer = String(auth.v || "");
  const authArea = normalizarAreaRapida(auth.areaKey);

  // Solo manejamos en vía rápida las cuentas con área asignada directamente en columna 5;
  // si alguna cuenta dependiera del JSON de Director_y_Textos, cae al camino completo sin errores.
  const aliasMapSql = (expr: string) => `
    case lower(btrim(translate(${expr}, 'ÁÉÍÓÚáéíóúÀÈÌÒÙàèìòùÂÊÎÔÛâêîôûÄËÏÖÜäëïöüÑñ', 'AEIOUaeiouAEIOUaeiouAEIOUaeiouAEIOUaeiouNn')))
      when 'sistemas' then 'tec-sis'
      when 'tec-sistemas' then 'tec-sis'
      when 'sistemas informaticos' then 'tec-sis'
      when 'tec-agropecuaria' then 'tec-agr'
      when 'agropecuaria' then 'tec-agr'
      when 'secretariado' then 'tec-sec'
      when 'gastronomia' then 'tec-gas'
      when 'belleza' then 'tec-bel'
      when 'textil' then 'tec-tex'
      else lower(btrim(translate(${expr}, 'ÁÉÍÓÚáéíóúÀÈÌÒÙàèìòùÂÊÎÔÛâêîôûÄËÏÖÜäëïöüÑñ', 'AEIOUaeiouAEIOUaeiouAEIOUaeiouAEIOUaeiouNn')))
    end
  `;

  try {
    if (action === "obtener-asistencia") {
      const wantHist = Boolean(data.historial);
      const dbStart = Date.now();
      const [res] = await sql.unsafe(
        `
        with auth_row as (
          select
            coalesce(${sqlCellDisplay(5)}, '') as asig
          from cea_operacion.filas f
          where f.hoja = 'Usuarios_Docentes'
            and f.numero > 1
            and btrim(coalesce(${sqlCellDisplay(1)}, '')) = $1
            and lower(btrim(normalize(coalesce(${sqlCellDisplay(2)}, ''), NFC))) = $2
            and rtrim(translate(encode(sha256(convert_to(to_jsonb(coalesce(${sqlCellDisplay(3)}, ''))::text, 'UTF8')), 'base64'), '+/', '-_'), '=') = $3
          limit 1
        ),
        auth_ok as (
          select
            count(*) > 0 as ok,
            bool_or(asig <> '' and ${aliasMapSql("asig")} = $4) as area_ok,
            bool_or(asig = '') as sin_asig
          from auth_row
        ),
        filas_asis as (
          select
            (select c->>'valor' from jsonb_array_elements(f.celdas) c where (c->>'columna')::int = 1 limit 1) as clave,
            (select c->>'valor' from jsonb_array_elements(f.celdas) c where (c->>'columna')::int = 9 limit 1) as marcas_raw
          from cea_operacion.filas f, auth_ok a
          where a.ok and a.area_ok
            and f.hoja = 'Asistencia'
            and f.numero > 1
            and (
              case when $5::boolean
                then left((select c->>'valor' from jsonb_array_elements(f.celdas) c where (c->>'columna')::int = 1 limit 1), length($6)) = $6
                else (select c->>'valor' from jsonb_array_elements(f.celdas) c where (c->>'columna')::int = 1 limit 1) = $7
              end
            )
        )
        select
          (select ok from auth_ok) as auth_ok,
          (select area_ok from auth_ok) as area_ok,
          (select sin_asig from auth_ok) as sin_asig,
          coalesce((select jsonb_agg(jsonb_build_object('clave', clave, 'marcas_raw', marcas_raw)) from filas_asis), '[]'::jsonb) as filas
        `,
        [cuentaKey, authUser, authVer, authArea, wantHist, prefijo, clave],
      );
      const dbMs = Date.now() - dbStart;
      if (!res || res.sin_asig || !res.auth_ok || !res.area_ok) {
        return null; // fallback seguro al motor completo para error exacto o asignación en JSON
      }
      const rowsRaw = res.filas;
      const rows = typeof rowsRaw === "string"
        ? JSON.parse(rowsRaw || "[]")
        : (Array.isArray(rowsRaw) ? rowsRaw : []);
      let marcas: Record<string, string> = {};
      const historial: Record<string, Record<string, string>> = {};
      for (const r of rows) {
        const parsed = r.marcas_raw ? JSON.parse(String(r.marcas_raw)) : {};
        if (r.clave === clave) marcas = parsed;
        if (wantHist && typeof r.clave === "string" && r.clave.startsWith(prefijo)) {
          try {
            const fechaKey = JSON.parse(r.clave)[6];
            if (fechaKey) historial[fechaKey] = parsed;
          } catch (_) {
            /* ignorar fila malformada */
          }
        }
      }
      const payloadResp: Record<string, unknown> = { apiVersion: 2, status: "success", clave, marcas };
      if (wantHist) payloadResp.historial = historial;
      return respondJson(JSON.stringify(payloadResp), 200, Date.now() - start, dbMs);
    }

    // guardar-asistencia: 1 solo viaje atómico a Postgres (sin BEGIN/COMMIT, sin FOR UPDATE global, sin DELETE).
    if (!Array.isArray(data.cambios) || data.cambios.length === 0) {
      return respondJson(
        JSON.stringify({ apiVersion: 2, status: "error", code: "VALIDACION", message: "Faltan las marcas." }),
        200,
        Date.now() - start,
        0,
      );
    }
    const setObj: Record<string, string> = {};
    const delSet = new Set<string>();
    for (const item of data.cambios) {
      const id = item?.id;
      const estado = item?.estado;
      if (typeof id !== "string" || !id.length || id.length > 250 || !["", "P", "A", "F", "L"].includes(estado)) {
        return respondJson(
          JSON.stringify({ apiVersion: 2, status: "error", code: "VALIDACION", message: "Marca inválida." }),
          200,
          Date.now() - start,
          0,
        );
      }
      if (estado) {
        setObj[id] = estado;
        delSet.delete(id);
      } else {
        delete setObj[id];
        delSet.add(id);
      }
    }
    const delKeys = [...delSet];
    const headerCeldas = [
      "Clave", "Área", "Nivel", "Módulo", "Gestión", "Semestre", "Paralelo", "Fecha", "Marcas por matrícula",
    ].map((v, idx) => ({ columna: idx + 1, formato: "General", tipo: "s", valor: v }));

    const dbStart = Date.now();
    const [res] = await sql.unsafe(
      `
      with auth_row as (
        select
          coalesce(${sqlCellDisplay(5)}, '') as asig
        from cea_operacion.filas f
        where f.hoja = 'Usuarios_Docentes'
          and f.numero > 1
          and btrim(coalesce(${sqlCellDisplay(1)}, '')) = $1
          and lower(btrim(normalize(coalesce(${sqlCellDisplay(2)}, ''), NFC))) = $2
          and rtrim(translate(encode(sha256(convert_to(to_jsonb(coalesce(${sqlCellDisplay(3)}, ''))::text, 'UTF8')), 'base64'), '+/', '-_'), '=') = $3
        limit 1
      ),
      auth_ok as (
        select
          (count(*) > 0 and bool_or(asig <> '' and ${aliasMapSql("asig")} = $4)) as autorizado,
          coalesce(bool_or(asig = ''), false) as sin_asig,
          exists(select 1 from cea_operacion.hojas where nombre = 'Asistencia') as hoja_existe
        from auth_row
      ),
      candado as (
        select pg_advisory_xact_lock(hashtext('cea_asis_write')) as locked
        from auth_ok a
        where a.autorizado and a.hoja_existe
      ),
      hdr as (
        insert into cea_operacion.filas (hoja, numero, celdas)
        select 'Asistencia', 1, $5::jsonb
        from auth_ok a, candado
        where a.autorizado and a.hoja_existe
          and not exists (select 1 from cea_operacion.filas where hoja = 'Asistencia' and numero = 1)
        on conflict (hoja, numero) do nothing
        returning numero
      ),
      existente as (
        select
          f.numero,
          coalesce((select c->>'valor' from jsonb_array_elements(f.celdas) c where (c->>'columna')::int = 9 limit 1), '{}') as marcas_raw
        from cea_operacion.filas f, auth_ok a, candado
        where a.autorizado and a.hoja_existe
          and f.hoja = 'Asistencia'
          and f.numero > 1
          and (select c->>'valor' from jsonb_array_elements(f.celdas) c where (c->>'columna')::int = 1 limit 1) = $6
        order by f.numero
        limit 1
      ),
      destino as (
        select
          coalesce(
            (select numero from existente),
            greatest(2, coalesce((select max(numero) + 1 from cea_operacion.filas where hoja = 'Asistencia'), 2))
          ) as numero,
          ((coalesce(nullif((select marcas_raw from existente), ''), '{}')::jsonb - $7::text[]) || $8::jsonb) as marcas_nuevas
        from auth_ok a, candado
        where a.autorizado and a.hoja_existe
      ),
      guardado as (
        insert into cea_operacion.filas (hoja, numero, celdas)
        select
          'Asistencia',
          d.numero,
          jsonb_build_array(
            jsonb_build_object('columna', 1, 'formato', 'General', 'tipo', 's', 'valor', $6::text),
            jsonb_build_object('columna', 2, 'formato', 'General', 'tipo', 's', 'valor', $9::text),
            jsonb_build_object('columna', 3, 'formato', 'General', 'tipo', 's', 'valor', $10::text),
            jsonb_build_object('columna', 4, 'formato', 'General', 'tipo', 's', 'valor', $11::text),
            jsonb_build_object('columna', 5, 'formato', 'General', 'tipo', 's', 'valor', $12::text),
            jsonb_build_object('columna', 6, 'formato', 'General', 'tipo', 's', 'valor', $13::text),
            jsonb_build_object('columna', 7, 'formato', 'General', 'tipo', 's', 'valor', $14::text),
            jsonb_build_object('columna', 8, 'formato', 'General', 'tipo', 's', 'valor', $15::text),
            jsonb_build_object('columna', 9, 'formato', 'General', 'tipo', 's', 'valor', d.marcas_nuevas::text)
          )
        from destino d
        on conflict (hoja, numero) do update
          set celdas = excluded.celdas
          where cea_operacion.filas.celdas is distinct from excluded.celdas
        returning numero
      )
      select
        a.autorizado,
        a.sin_asig,
        a.hoja_existe,
        (select marcas_nuevas from destino) as marcas
      from auth_ok a
      `,
      [
        cuentaKey,
        authUser,
        authVer,
        authArea,
        JSON.stringify(headerCeldas),
        clave,
        delKeys,
        JSON.stringify(setObj),
        partes[0],
        partes[1],
        partes[2],
        partes[3],
        partes[4],
        partes[5],
        partes[6],
      ],
    );
    const dbMs = Date.now() - dbStart;
    if (!res || !res.autorizado || res.sin_asig || !res.hoja_existe) {
      return null; // fallback seguro al motor completo
    }
    const marcasRaw = res.marcas;
    const marcas = typeof marcasRaw === "string"
      ? JSON.parse(marcasRaw || "{}")
      : (marcasRaw && typeof marcasRaw === "object" ? marcasRaw : {});
    return respondJson(
      JSON.stringify({ apiVersion: 2, status: "success", clave, marcas }),
      200,
      Date.now() - start,
      dbMs,
    );
  } catch (err) {
    console.warn("api-cea asistencia rapida fallback:", String((err as Error)?.message || err));
    return null;
  }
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
  // Ping ligero para precalentar isolate + conexión TCP/TLS a Postgres antes de guardar.
  if (!esGet) {
    try {
      const quick = JSON.parse(rawBody || "{}");
      const quickAct = String(quick?.action || "");
      if (quickAct === "ping" || quickAct === "calentar") {
        const startPing = Date.now();
        await sql`select 1`;
        return respondJson(
          JSON.stringify({ apiVersion: 2, status: "success", ok: true }),
          200,
          Date.now() - startPing,
          Date.now() - startPing,
        );
      }
      // Si la sincronización automática envía knownRevision y no hubo cambios en Postgres,
      // responde ~70 bytes en lugar de descargar y serializar ~8 MB cada vez.
      if (quickAct === "obtener-datos-privados" && quick?.knownRevision) {
        const startRev = Date.now();
        const [ver] = await sql`select revision::text from cea_operacion.version_libro`;
        const revActual = ver ? String(ver.revision) : "";
        if (revActual && revActual === String(quick.knownRevision)) {
          return respondJson(
            JSON.stringify({ apiVersion: 2, status: "sin-cambios", revision: revActual }),
            200,
            Date.now() - startRev,
            Date.now() - startRev,
          );
        }
      }
    } catch (_) {
      /* continúa por la ruta normal */
    }
    try {
      const rapida = await intentarAsistenciaRapida(rawBody);
      if (rapida) return rapida;
    } catch (err) {
      console.error("api-cea intentarAsistenciaRapida error:", String((err as Error)?.message || err));
    }
  }

  const soloLectura = esAccionSoloLectura(esGet, rawBody);
  const filtroHojas = esGet ? null : hojasRapidasPara(rawBody);

  // Lecturas rápidas: no bloquean el mutex durante la espera de red/DB.
  if (soloLectura) {
    const start = Date.now();
    try {
      const dbStart = Date.now();
      const { snapshot } = await leerSnapshot(sql, filtroHojas);
      const dbMs = Date.now() - dbStart;
      // Solo la ejecución síncrona en memoria usa la variable global libroSupabaseCEA.
      const { libro, content, parsedResp } = ejecutarEnMemoria(esGet, rawBody, snapshot);
      if (parsedResp && parsedResp.status === "success") {
        libro.ejecutarConfirmaciones();
        if (parsedResp.data && typeof parsedResp.data === "object" && !parsedResp.revision) {
          parsedResp.revision = snapshot.revision;
          return respondJson(JSON.stringify(parsedResp), 200, Date.now() - start, dbMs);
        }
      }
      return respondJson(content, 200, Date.now() - start, dbMs);
    } catch (error: any) {
      const msg = String(error?.message || error || "Error interno en Supabase api-cea.");
      console.error("api-cea error:", msg);
      return respondJson(
        JSON.stringify({ apiVersion: 2, status: "error", code: error?.code || "SERVIDOR", message: msg }),
        200,
        Date.now() - start,
      );
    }
  }

  return await withMutex(async () => {
    const start = Date.now();
    try {
      const dbStart = Date.now();
      const resultado = await sql.begin(async (tx) => {
        const [verRow] = await tx`select revision::text from cea_operacion.version_libro for update`;
        const { snapshot, parcial } = await leerSnapshot(tx, filtroHojas, String(verRow.revision));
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
              const hayDeletes = cambios.some((c) => c.celdas === null);
              const hayUpserts = cambios.some((c) => c.celdas !== null);
              if (hayDeletes && hayUpserts) {
                // Combina DELETE + INSERT en 1 solo viaje SQL dentro de la transacción.
                await tx`
                  with dels as (
                    delete from cea_operacion.filas f using
                      jsonb_to_recordset(${jsonCambios}::jsonb) as c(hoja text, numero int, celdas jsonb)
                    where c.celdas is null and f.hoja = c.hoja and f.numero = c.numero
                    returning 1
                  )
                  insert into cea_operacion.filas select c.hoja, c.numero, c.celdas from
                    jsonb_to_recordset(${jsonCambios}::jsonb) as c(hoja text, numero int, celdas jsonb)
                  where c.celdas is not null
                  on conflict (hoja, numero) do update set celdas = excluded.celdas
                  where cea_operacion.filas.celdas is distinct from excluded.celdas
                `;
              } else if (hayDeletes) {
                await tx`
                  delete from cea_operacion.filas f using
                    jsonb_to_recordset(${jsonCambios}::jsonb) as c(hoja text, numero int, celdas jsonb)
                  where c.celdas is null and f.hoja = c.hoja and f.numero = c.numero
                `;
              } else if (hayUpserts) {
                await tx`
                  insert into cea_operacion.filas select c.hoja, c.numero, c.celdas from
                    jsonb_to_recordset(${jsonCambios}::jsonb) as c(hoja text, numero int, celdas jsonb)
                  where c.celdas is not null
                  on conflict (hoja, numero) do update set celdas = excluded.celdas
                  where cea_operacion.filas.celdas is distinct from excluded.celdas
                `;
              }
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
    const reqUrl = new URL(req.url);
    if (reqUrl.searchParams.get("ping") === "1") {
      const startPing = Date.now();
      await sql`select 1`.catch(() => {});
      return respondJson(JSON.stringify({ apiVersion: 2, status: "success", ok: true }), 200, Date.now() - startPing);
    }
    return await ejecutarOperacion(true, "");
  }
  if (req.method === "POST") {
    const rawBody = await req.text();
    return await ejecutarOperacion(false, rawBody);
  }
  return respondJson(JSON.stringify({ apiVersion: 2, status: "error", message: "Método no permitido." }), 405);
});
