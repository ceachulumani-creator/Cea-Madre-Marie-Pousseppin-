// Ejecutar desde el proyecto de Apps Script destinado a la copia secundaria.
function prepararCopiaCEA() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) throw Error('La configuración ya está en curso.');
  try {
    const props = PropertiesService.getScriptProperties();
    if (props.getProperty('CEA_RESPALDO_LIBRO')) return;
    const original = SpreadsheetApp.openById('1XIupmVqXvolgKKlhPxifE7_y0HB_HbEOAduWPCby31A');
    const copia = original.copy('CEA Chulumani - Respaldo de Supabase');
    props.setProperty('CEA_RESPALDO_LIBRO', copia.getId());
    console.log(copia.getUrl());
  } finally {
    lock.releaseLock();
  }
}

function respaldoSheetsActivoCEA_() {
  return PropertiesService.getScriptProperties().getProperty('CEA_RESPALDO_SHEETS_ACTIVO') === 'true';
}

// Apaga el respaldo en segundo plano sin eliminar este script ni la hoja de cálculo.
function pausarRespaldoCEA() {
  PropertiesService.getScriptProperties().setProperty('CEA_RESPALDO_SHEETS_ACTIVO', 'false');
  let eliminados = 0;
  for (const t of ScriptApp.getProjectTriggers()) {
    if (t.getHandlerFunction() === 'sincronizarRespaldoCEA') {
      ScriptApp.deleteTrigger(t);
      eliminados++;
    }
  }
  console.log('Respaldo a Google Sheets pausado. Activadores eliminados: ' + eliminados);
}

function activarRespaldoCEA() {
  if (!respaldoSheetsActivoCEA_()) {
    throw Error('El respaldo a Google Sheets está desactivado (define CEA_RESPALDO_SHEETS_ACTIVO=true para reactivarlo).');
  }
  sincronizarRespaldoCEA();
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'sincronizarRespaldoCEA')) {
    ScriptApp.newTrigger('sincronizarRespaldoCEA').timeBased().everyMinutes(5).create();
  }
}

function sincronizarRespaldoCEA() {
  if (!respaldoSheetsActivoCEA_()) {
    console.log('Respaldo a Google Sheets omitido: está desactivado.');
    return;
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    const libro = props.getProperty('CEA_RESPALDO_LIBRO');
    const token = props.getProperty('CEA_RESPALDO_TOKEN');
    if (!libro || !token) throw Error('Falta configurar la copia de respaldo.');
    if (libro === '1XIupmVqXvolgKKlhPxifE7_y0HB_HbEOAduWPCby31A') throw Error('Se requiere la copia secundaria.');
    function solicitar(datos) {
      const resp = UrlFetchApp.fetch('https://lcpztlylxhcjsbtkzywj.supabase.co/functions/v1/respaldo-sheets', {
        method:'post', contentType:'application/json', headers:{Authorization:'Bearer ' + token},
        payload:JSON.stringify({...datos, libro}), muteHttpExceptions:true
      });
      if (resp.getResponseCode() !== 200) throw Error('El respaldo recibió HTTP ' + resp.getResponseCode());
      return JSON.parse(resp.getContentText());
    }
    const {filas} = solicitar({accion:'leer'});
    if (!filas.length) return;
    const ss = SpreadsheetApp.openById(libro);
    const escrituras = [];
    for (const fila of filas) {
      const hoja = ss.getSheetByName(fila.hoja) || ss.insertSheet(fila.hoja);
      if (fila.numero > hoja.getMaxRows()) hoja.insertRowsAfter(hoja.getMaxRows(), fila.numero - hoja.getMaxRows());
      const valores = [];
      for (const celda of fila.celdas || []) {
        while (valores.length < celda.columna - 1) valores.push({});
        const v = celda.valor;
        let dato;
        if (celda.tipo === 'f') {
          if (typeof v !== 'string') throw Error('Fórmula especial pendiente de respaldo.');
          dato = {formulaValue:v};
        } else if (celda.tipo === 'd') {
          const fecha = Date.parse(String(v).includes('T') ? v + (/Z$|[+-]\d\d:\d\d$/.test(v) ? '' : 'Z') : v + 'T00:00:00Z');
          if (!Number.isFinite(fecha)) throw Error('Fecha no reconocida.');
          dato = {numberValue:fecha / 86400000 + 25569};
        } else if (typeof v === 'number') dato = {numberValue:v};
        else if (typeof v === 'boolean') dato = {boolValue:v};
        else dato = {stringValue:String(v)};
        valores.push({userEnteredValue:dato});
      }
      if (valores.length > hoja.getMaxColumns()) hoja.insertColumnsAfter(hoja.getMaxColumns(), valores.length - hoja.getMaxColumns());
      escrituras.push({updateCells:{
        range:{sheetId:hoja.getSheetId(),startRowIndex:fila.numero-1,endRowIndex:fila.numero},
        rows:[{values:valores}], fields:'userEnteredValue'
      }});
    }
    SpreadsheetApp.flush();
    Sheets.Spreadsheets.batchUpdate({requests:escrituras},libro);
    solicitar({accion:'confirmar',revisiones:filas.map(f=>f.revision)});
  } finally { lock.releaseLock(); }
}
