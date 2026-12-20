// Adaptador para ejecutar las reglas de Code.gs contra una revisión de Supabase.
// Con la propiedad CEA_BASE_PRINCIPAL='supabase', Supabase es la única base activa
// y el respaldo a Google Sheets queda desactivado (sin eliminar archivos ni tablas).
// Para volver a Google Sheets en el futuro, cambia CEA_BASE_PRINCIPAL a 'sheets'.
let libroSupabaseCEA = null;

function usarSupabaseCEA() {
  return PropertiesService.getScriptProperties().getProperty('CEA_BASE_PRINCIPAL') === 'supabase';
}

function ejecutarConSupabaseCEA(procesar) {
  try {
    libroSupabaseCEA = new LibroSupabaseCEA(consultaSupabaseCEA({accion:'leer'}));
    const salida = procesar();
    const resultado = JSON.parse(salida.getContent());
    if (resultado.status === 'success') libroSupabaseCEA.guardar();
    return salida;
  } catch (error) {
    return responseJSON({status:'error', code:error.code || 'SERVIDOR', message:error.message});
  } finally {
    libroSupabaseCEA = null;
  }
}

function consultaSupabaseCEA(datos) {
  const token = PropertiesService.getScriptProperties().getProperty('CEA_DATOS_TOKEN');
  if (!token) throw Error('Falta la credencial del servidor de datos.');
  const resp = UrlFetchApp.fetch('https://lcpztlylxhcjsbtkzywj.supabase.co/functions/v1/datos-internos', {
    method:'post', contentType:'application/json', headers:{Authorization:'Bearer '+token},
    payload:JSON.stringify(datos), muteHttpExceptions:true
  });
  if (resp.getResponseCode() === 409) {
    throw Object.assign(Error('Los datos cambiaron. Actualiza antes de guardar.'), {code:'CONFLICTO'});
  }
  if (resp.getResponseCode() !== 200) throw Error('No se pudo conectar con la base de datos.');
  return JSON.parse(resp.getContentText());
}

class LibroSupabaseCEA {
  constructor(snapshot) {
    this.revision = snapshot.revision;
    this.hojas = new Map(snapshot.hojas.map(nombre => [nombre, new HojaSupabaseCEA(nombre)]));
    this.creadas = new Set();
    this.confirmaciones = [];
    for (const fila of snapshot.filas) this.hojas.get(fila.hoja).filas.set(fila.numero, fila.celdas);
  }
  getSheetByName(nombre) { return this.hojas.get(nombre) || null; }
  getSheets() { return [...this.hojas.values()]; }
  insertSheet(nombre) {
    if (this.hojas.has(nombre)) throw Error('Ya existe la hoja ' + nombre);
    const hoja = new HojaSupabaseCEA(nombre);
    this.hojas.set(nombre, hoja);
    this.creadas.add(nombre);
    return hoja;
  }
  deleteSheet(hoja) {
    if (!this.creadas.delete(hoja.nombre)) throw Error('No se puede eliminar una hoja operativa.');
    this.hojas.delete(hoja.nombre);
  }
  guardar() {
    const cambios = this.getSheets().flatMap(hoja => hoja.cambios());
    if ((cambios.length || this.creadas.size) &&
        !consultaSupabaseCEA({accion:'guardar', revision:this.revision, nuevas:[...this.creadas], cambios}).ok) {
      throw Error('La base de datos no confirmó el guardado.');
    }
    for (const escribir of this.confirmaciones) {
      try { escribir(); } catch (error) { console.warn('No se pudo guardar la confirmación temporal.'); }
    }
  }
  cacheConfirmado() {
    const cache = CacheService.getScriptCache();
    return {
      get: clave => cache.get(clave),
      put: (...args) => this.confirmaciones.push(() => cache.put(...args))
    };
  }
}

class HojaSupabaseCEA {
  constructor(nombre) {
    this.nombre = nombre;
    this.filas = new Map();
    this.originales = new Map();
    this.columnas = 26;
    this.capacidad = 1000;
  }
  getName() { return this.nombre; }
  getLastRow() { return Math.max(0, ...this.filas.keys()); }
  getLastColumn() {
    let ultima = 0;
    for (const fila of this.filas.values()) {
      for (const celda of fila) ultima = Math.max(ultima, celda.columna);
    }
    return ultima;
  }
  getMaxColumns() { return Math.max(this.columnas, this.getLastColumn()); }
  getMaxRows() { return Math.max(this.capacidad, this.getLastRow()); }
  insertColumnsAfter(posicion, cantidad) {
    if (posicion !== this.getMaxColumns()) throw Error('Inserción de columnas fuera del final.');
    this.columnas = posicion + cantidad;
  }
  insertRowsAfter(posicion, cantidad) {
    if (posicion !== this.getMaxRows()) throw Error('Inserción de filas fuera del final.');
    this.capacidad = posicion + cantidad;
  }
  getRange(fila, columna, alto = 1, ancho = 1) { return new RangoSupabaseCEA(this,fila,columna,alto,ancho); }
  getDataRange() { return this.getRange(1,1,Math.max(1,this.getLastRow()),Math.max(1,this.getLastColumn())); }
  appendRow(valores) { this.getRange(this.getLastRow()+1,1,1,valores.length).setValues([valores]); return this; }
  clearContents() { for (const i of this.filas.keys()) this.escribir(i,[]); return this; }
  deleteRow(fila) {
    for (let n=fila, ultima=this.getLastRow(); n<=ultima; n++) this.escribir(n,this.filas.get(n+1)||[]);
  }
  escribir(numero, celdas) {
    if (!this.originales.has(numero)) this.originales.set(numero,this.filas.get(numero)||[]);
    if (celdas.length) this.filas.set(numero,celdas);
    else this.filas.delete(numero);
  }
  cambios() {
    const result = [];
    for (const [numero, antes] of this.originales) {
      const despues = this.filas.get(numero) || [];
      if (JSON.stringify(antes) !== JSON.stringify(despues)) {
        result.push({hoja:this.nombre, numero, celdas:despues.length ? despues : null});
      }
    }
    return result;
  }
  getFilter() { return null; }
  setFrozenRows() { return this; }
  setRowHeight() { return this; }
  hideColumns() { return this; }
  autoResizeColumns() { return this; }
}

class RangoSupabaseCEA {
  constructor(hoja,fila,columna,alto,ancho) {
    Object.assign(this,{hoja,fila,columna,alto,ancho});
  }
  leer(convertir) {
    return Array.from({length:this.alto},(_,i) => {
      const entradas = new Map((this.hoja.filas.get(this.fila+i)||[]).map(c => [c.columna,c]));
      return Array.from({length:this.ancho},(_,j) => {
        const celda = entradas.get(this.columna+j);
        return celda ? convertir(celda) : '';
      });
    });
  }
  static valor(c) {
    if (c.tipo === 'f') return c.resultado ?? '';
    if (c.tipo === 'd') return new Date(/Z$|[+-]\d\d:\d\d$/.test(c.valor) ? c.valor : c.valor + (c.valor.includes('T') ? '-04:00' : 'T00:00:00-04:00'));
    return c.valor;
  }
  getValues() { return this.leer(RangoSupabaseCEA.valor); }
  getValue() { return this.getValues()[0][0]; }
  getFormulas() { return this.leer(c => c.tipo === 'f' ? c.valor : ''); }
  getDisplayValues() {
    return this.leer(c => {
      const valor = RangoSupabaseCEA.valor(c);
      if (valor instanceof Date) return Utilities.formatDate(valor,'America/La_Paz','dd/MM/yyyy');
      if (typeof valor === 'number' && /^0+$/.test(c.formato)) return String(valor).padStart(c.formato.length,'0');
      if (typeof valor === 'boolean') return valor ? 'TRUE' : 'FALSE';
      return String(valor);
    });
  }
  setValue(valor) { return this.setValues([[valor]]); }
  setValues(valores) {
    if (valores.length !== this.alto || valores.some(f => f.length !== this.ancho)) throw Error('Dimensiones de rango incorrectas.');
    valores.forEach((fila,i) => {
      const numero = this.fila+i;
      const actuales = new Map((this.hoja.filas.get(numero)||[]).map(c => [c.columna,c]));
      fila.forEach((dato,j) => {
        const columna = this.columna+j;
        const anterior = actuales.get(columna);
        if (dato === '' || dato == null) { actuales.delete(columna); return; }
        const valorAnterior = anterior ? RangoSupabaseCEA.valor(anterior) : undefined;
        const sinCambios = anterior && (
          valorAnterior instanceof Date && dato instanceof Date
            ? valorAnterior.getTime() === dato.getTime()
            : valorAnterior === dato
        );
        if (sinCambios) return;
        const formato = this.formato || anterior?.formato || 'General';
        if (dato instanceof Date) {
          actuales.set(columna,{columna,formato,tipo:'d',valor:dato.toISOString()});
          return;
        }
        const valor = typeof dato === 'string' && dato.startsWith("'") ? dato.slice(1) : dato;
        const tipo = typeof valor === 'boolean' ? 'b' : typeof valor === 'number' ? 'n' :
          formato !== '@' && dato === valor && valor.startsWith('=') ? 'f' : 's';
        actuales.set(columna,{columna,formato,tipo,valor});
      });
      this.hoja.escribir(numero,[...actuales.values()].sort((a,b)=>a.columna-b.columna));
    });
    return this;
  }
  clearContent() { return this.setValues(Array.from({length:this.alto},()=>Array(this.ancho).fill(''))); }
  setNumberFormat(formato) { this.formato=formato; return this; }
  setBackground() { return this; }
  setFontColor() { return this; }
  setFontFamily() { return this; }
  setFontWeight() { return this; }
  setHorizontalAlignment() { return this; }
  setVerticalAlignment() { return this; }
  createFilter() { return this; }
  sort(orden) {
    const valores = this.getValues();
    valores.sort((a,b) => {
      for (const {column,ascending} of orden) {
        const indice=column-this.columna;
        const x=a[indice],y=b[indice];
        const cmp=typeof x==='number' && typeof y==='number' ? x-y :
          String(x).localeCompare(String(y),'es',{numeric:true});
        if(cmp) return ascending ? cmp : -cmp;
      }
      return 0;
    });
    return this.setValues(valores);
  }
}
