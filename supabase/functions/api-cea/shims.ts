import { createHash, createHmac } from "node:crypto";

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function toBytes(input: unknown): Uint8Array {
  if (input instanceof Uint8Array) return input;
  if (Array.isArray(input)) return new Uint8Array(input.map((b) => (b < 0 ? b + 256 : b) & 0xff));
  return textEncoder.encode(String(input ?? ""));
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const clean = String(b64 ?? "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = clean.length % 4 === 0 ? "" : "=".repeat(4 - (clean.length % 4));
  const binary = atob(clean + pad);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export function formatDateTZ(dateInput: Date | string | number, tz: string, fmt: string): string {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const zone = tz || "America/La_Paz";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return String(fmt || "yyyy-MM-dd")
    .replace(/yyyy/g, map.year || "0000")
    .replace(/MM/g, map.month || "01")
    .replace(/dd/g, map.day || "01")
    .replace(/HH/g, map.hour === "24" ? "00" : map.hour || "00")
    .replace(/mm/g, map.minute || "00")
    .replace(/ss/g, map.second || "00");
}

// Estado en memoria para cache temporal por instancia
const memoryCache = new Map<string, { value: string; expiresAt: number }>();

export function getMemoryCache() {
  return {
    get(key: string): string | null {
      const entry = memoryCache.get(String(key));
      if (!entry) return null;
      if (Date.now() > entry.expiresAt) {
        memoryCache.delete(String(key));
        return null;
      }
      return entry.value;
    },
    put(key: string, value: string, expirationInSeconds = 600): void {
      memoryCache.set(String(key), {
        value: String(value),
        expiresAt: Date.now() + Number(expirationInSeconds) * 1000,
      });
    },
    remove(key: string): void {
      memoryCache.delete(String(key));
    },
  };
}

export interface Celda {
  columna: number;
  formato?: string;
  tipo: string;
  valor?: unknown;
  resultado?: unknown;
}

export interface FilaSnapshot {
  hoja: string;
  numero: number;
  celdas: Celda[];
}

export interface SnapshotLibro {
  revision: string;
  hojas: string[];
  filas: FilaSnapshot[];
}

export class RangoSupabaseCEA {
  hoja: HojaSupabaseCEA;
  fila: number;
  columna: number;
  alto: number;
  ancho: number;
  formato?: string;

  constructor(hoja: HojaSupabaseCEA, fila: number, columna: number, alto = 1, ancho = 1) {
    this.hoja = hoja;
    this.fila = fila;
    this.columna = columna;
    this.alto = alto;
    this.ancho = ancho;
  }

  leer(convertir: (c: Celda) => unknown): unknown[][] {
    return Array.from({ length: this.alto }, (_, i) => {
      const entradas = new Map((this.hoja.filas.get(this.fila + i) || []).map((c) => [c.columna, c]));
      return Array.from({ length: this.ancho }, (_, j) => {
        const celda = entradas.get(this.columna + j);
        return celda ? convertir(celda) : "";
      });
    });
  }

  static valor(c: Celda): unknown {
    if (c.tipo === "f") return c.resultado ?? "";
    if (c.tipo === "d") {
      const raw = String(c.valor ?? "");
      return new Date(/Z$|[+-]\d\d:\d\d$/.test(raw) ? raw : raw + (raw.includes("T") ? "-04:00" : "T00:00:00-04:00"));
    }
    return c.valor;
  }

  getValues(): unknown[][] {
    return this.leer(RangoSupabaseCEA.valor);
  }
  getValue(): unknown {
    return this.getValues()[0][0];
  }
  getFormulas(): unknown[][] {
    return this.leer((c) => (c.tipo === "f" ? c.valor : ""));
  }
  getDisplayValues(): unknown[][] {
    return this.leer((c) => {
      const valor = RangoSupabaseCEA.valor(c);
      if (valor instanceof Date) return formatDateTZ(valor, "America/La_Paz", "dd/MM/yyyy");
      if (typeof valor === "number" && c.formato && /^0+$/.test(c.formato)) {
        return String(valor).padStart(c.formato.length, "0");
      }
      if (typeof valor === "boolean") return valor ? "TRUE" : "FALSE";
      return String(valor ?? "");
    });
  }
  setValue(valor: unknown): this {
    return this.setValues([[valor]]);
  }
  setValues(valores: unknown[][]): this {
    if (valores.length !== this.alto || valores.some((f) => f.length !== this.ancho)) {
      throw new Error("Dimensiones de rango incorrectas.");
    }
    valores.forEach((fila, i) => {
      const numero = this.fila + i;
      const actuales = new Map((this.hoja.filas.get(numero) || []).map((c) => [c.columna, c]));
      fila.forEach((dato, j) => {
        const columna = this.columna + j;
        const anterior = actuales.get(columna);
        if (dato === "" || dato == null) {
          actuales.delete(columna);
          return;
        }
        const valorAnterior = anterior ? RangoSupabaseCEA.valor(anterior) : undefined;
        const sinCambios =
          anterior &&
          (valorAnterior instanceof Date && dato instanceof Date
            ? valorAnterior.getTime() === dato.getTime()
            : valorAnterior === dato);
        if (sinCambios) return;
        const formato = this.formato || anterior?.formato || "General";
        if (dato instanceof Date) {
          actuales.set(columna, { columna, formato, tipo: "d", valor: dato.toISOString() });
          return;
        }
        const valor = typeof dato === "string" && dato.startsWith("'") ? dato.slice(1) : dato;
        const tipo =
          typeof valor === "boolean"
            ? "b"
            : typeof valor === "number"
              ? "n"
              : formato !== "@" && dato === valor && typeof valor === "string" && valor.startsWith("=")
                ? "f"
                : "s";
        actuales.set(columna, { columna, formato, tipo, valor });
      });
      this.hoja.escribir(
        numero,
        [...actuales.values()].sort((a, b) => a.columna - b.columna),
      );
    });
    return this;
  }
  clearContent(): this {
    return this.setValues(Array.from({ length: this.alto }, () => Array(this.ancho).fill("")));
  }
  setNumberFormat(formato: string): this {
    this.formato = formato;
    return this;
  }
  setBackground(): this {
    return this;
  }
  setFontColor(): this {
    return this;
  }
  setFontFamily(): this {
    return this;
  }
  setFontWeight(): this {
    return this;
  }
  setHorizontalAlignment(): this {
    return this;
  }
  setVerticalAlignment(): this {
    return this;
  }
  createFilter(): this {
    return this;
  }
  sort(orden: Array<{ column: number; ascending: boolean }>): this {
    const valores = this.getValues();
    valores.sort((a, b) => {
      for (const { column, ascending } of orden) {
        const indice = column - this.columna;
        const x = a[indice];
        const y = b[indice];
        const cmp =
          typeof x === "number" && typeof y === "number"
            ? x - y
            : String(x).localeCompare(String(y), "es", { numeric: true });
        if (cmp) return ascending ? cmp : -cmp;
      }
      return 0;
    });
    return this.setValues(valores);
  }
}

export class HojaSupabaseCEA {
  nombre: string;
  filas: Map<number, Celda[]>;
  originales: Map<number, Celda[]>;
  columnas: number;
  capacidad: number;

  constructor(nombre: string) {
    this.nombre = nombre;
    this.filas = new Map();
    this.originales = new Map();
    this.columnas = 26;
    this.capacidad = 1000;
  }

  getName(): string {
    return this.nombre;
  }
  getLastRow(): number {
    return Math.max(0, ...this.filas.keys());
  }
  getLastColumn(): number {
    let ultima = 0;
    for (const fila of this.filas.values()) {
      for (const celda of fila) ultima = Math.max(ultima, celda.columna);
    }
    return ultima;
  }
  getMaxColumns(): number {
    return Math.max(this.columnas, this.getLastColumn());
  }
  getMaxRows(): number {
    return Math.max(this.capacidad, this.getLastRow());
  }
  insertColumnsAfter(posicion: number, cantidad: number): void {
    if (posicion !== this.getMaxColumns()) throw new Error("Inserción de columnas fuera del final.");
    this.columnas = posicion + cantidad;
  }
  insertRowsAfter(posicion: number, cantidad: number): void {
    if (posicion !== this.getMaxRows()) throw new Error("Inserción de filas fuera del final.");
    this.capacidad = posicion + cantidad;
  }
  getRange(fila: number, columna: number, alto = 1, ancho = 1): RangoSupabaseCEA {
    return new RangoSupabaseCEA(this, fila, columna, alto, ancho);
  }
  getDataRange(): RangoSupabaseCEA {
    return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn()));
  }
  appendRow(valores: unknown[]): this {
    this.getRange(this.getLastRow() + 1, 1, 1, valores.length).setValues([valores]);
    return this;
  }
  clearContents(): this {
    for (const i of [...this.filas.keys()]) this.escribir(i, []);
    return this;
  }
  deleteRow(fila: number): void {
    for (let n = fila, ultima = this.getLastRow(); n <= ultima; n++) {
      this.escribir(n, this.filas.get(n + 1) || []);
    }
  }
  escribir(numero: number, celdas: Celda[]): void {
    if (!this.originales.has(numero)) this.originales.set(numero, this.filas.get(numero) || []);
    if (celdas.length) this.filas.set(numero, celdas);
    else this.filas.delete(numero);
  }
  cambios(): Array<{ hoja: string; numero: number; celdas: Celda[] | null }> {
    const result: Array<{ hoja: string; numero: number; celdas: Celda[] | null }> = [];
    for (const [numero, antes] of this.originales) {
      const despues = this.filas.get(numero) || [];
      if (JSON.stringify(antes) !== JSON.stringify(despues)) {
        result.push({ hoja: this.nombre, numero, celdas: despues.length ? despues : null });
      }
    }
    return result;
  }
  getFilter() {
    return null;
  }
  setFrozenRows() {
    return this;
  }
  setRowHeight() {
    return this;
  }
  hideColumns() {
    return this;
  }
  autoResizeColumns() {
    return this;
  }
}

export class LibroSupabaseCEA {
  revision: string;
  hojas: Map<string, HojaSupabaseCEA>;
  creadas: Set<string>;
  confirmaciones: Array<() => void>;

  constructor(snapshot: SnapshotLibro) {
    this.revision = snapshot.revision;
    this.hojas = new Map(snapshot.hojas.map((nombre) => [nombre, new HojaSupabaseCEA(nombre)]));
    this.creadas = new Set();
    this.confirmaciones = [];
    for (const fila of snapshot.filas) {
      let hoja = this.hojas.get(fila.hoja);
      if (!hoja) {
        hoja = new HojaSupabaseCEA(fila.hoja);
        this.hojas.set(fila.hoja, hoja);
      }
      hoja.filas.set(fila.numero, fila.celdas);
    }
  }

  getSheetByName(nombre: string): HojaSupabaseCEA | null {
    return this.hojas.get(nombre) || null;
  }
  getSheets(): HojaSupabaseCEA[] {
    return [...this.hojas.values()];
  }
  insertSheet(nombre: string): HojaSupabaseCEA {
    if (this.hojas.has(nombre)) throw new Error("Ya existe la hoja " + nombre);
    const hoja = new HojaSupabaseCEA(nombre);
    this.hojas.set(nombre, hoja);
    this.creadas.add(nombre);
    return hoja;
  }
  deleteSheet(hoja: HojaSupabaseCEA): void {
    if (!this.creadas.delete(hoja.nombre)) throw new Error("No se puede eliminar una hoja operativa.");
    this.hojas.delete(hoja.nombre);
  }
  cambios(): { nuevas: string[]; cambios: Array<{ hoja: string; numero: number; celdas: Celda[] | null }> } {
    return {
      nuevas: [...this.creadas],
      cambios: this.getSheets().flatMap((hoja) => hoja.cambios()),
    };
  }
  ejecutarConfirmaciones(): void {
    for (const fn of this.confirmaciones) {
      try {
        fn();
      } catch (_) {
        /* ignore */
      }
    }
  }
  cacheConfirmado() {
    const cache = getMemoryCache();
    return {
      get: (clave: string) => cache.get(clave),
      put: (clave: string, valor: string, ttl?: number) => {
        this.confirmaciones.push(() => cache.put(clave, valor, ttl));
      },
    };
  }
}

export function installGlobals(): void {
  const g = globalThis as Record<string, unknown>;
  const runtimeProps = new Map<string, string>();

  g.usarSupabaseCEA = () => true;
  g.libroSupabaseCEA = null;

  g.ContentService = {
    MimeType: { JSON: "application/json", TEXT: "text/plain" },
    createTextOutput(text: string) {
      const out = {
        _text: String(text ?? ""),
        getContent() {
          return this._text;
        },
        setMimeType() {
          return this;
        },
      };
      return out;
    },
  };

  g.Utilities = {
    DigestAlgorithm: { SHA_256: "SHA_256" },
    getUuid: () => crypto.randomUUID(),
    base64Encode: (input: unknown) => bytesToBase64(toBytes(input)),
    base64EncodeWebSafe: (input: unknown) =>
      bytesToBase64(toBytes(input)).replace(/\+/g, "-").replace(/\//g, "_"),
    base64Decode: (b64: string) => base64ToBytes(b64),
    newBlob: (bytes: unknown) => ({
      getDataAsString: () => textDecoder.decode(toBytes(bytes)),
    }),
    computeHmacSha256Signature: (value: unknown, key: unknown) => {
      const digest = createHmac("sha256", toBytes(key)).update(toBytes(value)).digest();
      return new Uint8Array(digest.buffer, digest.byteOffset, digest.byteLength);
    },
    computeDigest: (_alg: string, value: unknown) => {
      const digest = createHash("sha256").update(toBytes(value)).digest();
      return new Uint8Array(digest.buffer, digest.byteOffset, digest.byteLength);
    },
    formatDate: (date: Date | string | number, tz: string, fmt: string) => formatDateTZ(date, tz, fmt),
  };

  g.Session = {
    getScriptTimeZone: () => "America/La_Paz",
  };

  g.PropertiesService = {
    getScriptProperties: () => ({
      getProperty(key: string): string | null {
        if (key === "CEA_BASE_PRINCIPAL") return "supabase";
        if (runtimeProps.has(key)) return runtimeProps.get(key)!;
        const envVal = Deno.env.get(key);
        return envVal !== undefined && envVal !== "" ? envVal : null;
      },
      setProperty(key: string, value: string): void {
        runtimeProps.set(key, String(value));
      },
    }),
  };

  g.CacheService = {
    getScriptCache: () => getMemoryCache(),
  };

  g.LockService = {
    getScriptLock: () => ({
      tryLock: () => true,
      waitLock: () => true,
      hasLock: () => true,
      releaseLock: () => {},
    }),
  };

  g.SpreadsheetApp = {
    flush: () => {},
    openById: () => g.libroSupabaseCEA,
    getActiveSpreadsheet: () => g.libroSupabaseCEA,
    getUi: () => ({ alert: () => {} }),
  };

  g.Logger = {
    log: (...args: unknown[]) => console.log(...args),
  };
}
