/* ═══════════════════════════════════════════════════════════════════════════
   MÓDULO: LISTA DE ESTUDIANTES REGISTRADOS (PRESENTACIÓN DE DOCUMENTOS)
   Vinculado automáticamente a calificaciones + listas desplegables editables.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const STORAGE_OVERRIDES = 'cea_lista_docs_overrides_v1';
  const STORAGE_GENERO = 'cea_lista_docs_genero_v1';
  const MATERIAS_HUM_FALLBACK = [
    { area: 'CIENCIAS NATURALES', clase: 'hum-cn' },
    { area: 'MATEMÁTICA Y ESTADÍSTICA', clase: 'hum-mat' },
    { area: 'CIENCIAS SOCIALES', clase: 'hum-cs' },
    { area: 'LENGUAJE Y LITERATURA', clase: 'hum-len' }
  ];

  let _host = null;
  let _state = {
    modoPanel: 'docente',
    areaKey: '',
    nivel: '',
    paralelo: 'A',
    gestion: '2026',
    semestre: 'Segundo Semestre',
    incluirGenero: true
  };

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function lsRead(key, fallback) {
    try {
      if (typeof window.lsGet === 'function') return window.lsGet(key, fallback);
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function lsWrite(key, val) {
    try {
      if (typeof window.lsSet === 'function') return window.lsSet(key, val);
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function getAreas(modo, docInfo) {
    const areasTec = lsRead('cea_areas_tec', typeof AREAS_TEC_DEFAULT !== 'undefined' ? AREAS_TEC_DEFAULT : []);
    const matsHum = typeof MATERIAS_HUMANISTICA !== 'undefined' ? MATERIAS_HUMANISTICA : MATERIAS_HUM_FALLBACK;
    const todas = [
      ...areasTec.map(a => ({ key: a.key, nombre: a.nombre, tipo: 'tecnica' })),
      ...matsHum.map(m => ({ key: m.clase, nombre: `Humanística · ${m.area}`, tipo: 'humanistica' }))
    ];
    if (modo === 'docente' && docInfo && docInfo.areaKey) {
      const m = todas.find(a => a.key === docInfo.areaKey);
      return m ? [m] : [{ key: docInfo.areaKey, nombre: docInfo.carrera || docInfo.areaKey, tipo: String(docInfo.areaKey).startsWith('hum-') ? 'humanistica' : 'tecnica' }];
    }
    return todas;
  }

  function getNiveles(areaKey) {
    if (String(areaKey).startsWith('hum-')) {
      const hum = window.NIVELES_HUMANISTICA_OFICIALES || [
        { nivel: 'Aprendizajes Aplicados' },
        { nivel: 'Aprendizajes Complementarios' },
        { nivel: 'Aprendizajes Especializados' }
      ];
      return hum.map(n => n.nivel || n);
    }
    return window.NIVELES_TECNICOS_OFICIALES || [
      'Técnico Básico', 'Técnico Auxiliar', 'Técnico Medio I', 'Técnico Medio II'
    ];
  }

  function cursoKey() {
    return `${_state.areaKey}__${_state.nivel}__${_state.paralelo}__${_state.gestion}__${_state.semestre}`;
  }

  function estKey(est) {
    return String(est.ci || est.rude || est.nombreCompleto || `${est.paterno}_${est.materno}_${est.nombres}`).trim().toUpperCase();
  }

  function estadoAutomatico(estCen) {
    if (!estCen) return 'PENDIENTE';
    if (window.estadoCentralizadorCalif) return window.estadoCentralizadorCalif(estCen);
    const manual = String(estCen.estadoEnCalculo || estCen.estadoManual || '').trim().toUpperCase();
    if (manual && manual !== '-' && manual !== 'PENDIENTE') return manual;
    const notas = (estCen.notas || []).filter(Number.isFinite);
    if (!notas.length) return 'PENDIENTE';
    const prom = Number.isFinite(estCen.promedio) ? estCen.promedio : Math.round(notas.reduce((a, b) => a + b, 0) / notas.length);
    return prom >= 85 ? 'PROMOVIDO EXCELENTE' : prom >= 51 ? 'PROMOVIDO' : 'POSTERGADO';
  }

  function clasificarEstado(estado) {
    const u = String(estado || '').trim().toUpperCase();
    if (u.startsWith('PROMOVIDO') || u === 'APROBADO') return { col: 'promovido', texto: u };
    if (u === 'POSTERGADO' || u === 'REPROBADO') return { col: 'postergado', texto: u };
    if (u && u !== '-' && u !== 'SIN OBSERVACIÓN') return { col: 'observacion', texto: u };
    return { col: '', texto: '' };
  }

  function obtenerDatosCurso() {
    const afiliados = (typeof window.obtenerEstudiantesParaCurso === 'function')
      ? window.obtenerEstudiantesParaCurso(_state.areaKey, _state.nivel, _state.paralelo, _state.gestion, _state.semestre)
      : [];
    const cenDatos = (typeof window.obtenerDatosCentralizadorNivel === 'function')
      ? window.obtenerDatosCentralizadorNivel(_state.areaKey, _state.nivel, _state.gestion, _state.semestre, _state.paralelo)
      : null;

    const cenPorKey = new Map();
    if (cenDatos && Array.isArray(cenDatos.estudiantes)) {
      cenDatos.estudiantes.forEach(e => cenPorKey.set(estKey(e), e));
    }

    const overridesAll = lsRead(STORAGE_OVERRIDES, {});
    const overridesCurso = overridesAll[cursoKey()] || {};

    const filas = [];
    const vistos = new Set();

    const agregar = (raw, cen) => {
      const k = estKey(raw);
      if (vistos.has(k)) return;
      vistos.add(k);

      const paterno = String(raw.paterno || cen?.paterno || '').trim().toUpperCase();
      const materno = String(raw.materno || cen?.materno || '').trim().toUpperCase();
      const nombres = String(raw.nombres || raw.nombre || cen?.nombres || '').trim().toUpperCase();
      const ci = String(raw.ci || cen?.ci || '').trim();
      const genero = String(raw.genero || raw.sexo || '').trim().toUpperCase();
      const autoEst = estadoAutomatico(cen);
      const ov = overridesCurso[k];
      const estadoFinal = ov !== undefined ? ov : autoEst;
      const clasif = clasificarEstado(estadoFinal);

      filas.push({
        key: k,
        paterno,
        materno,
        nombres,
        ci,
        genero,
        autoEst,
        esManual: ov !== undefined,
        estadoFinal,
        clasif
      });
    };

    afiliados.forEach(a => agregar(a, cenPorKey.get(estKey(a))));
    if (cenDatos && Array.isArray(cenDatos.estudiantes)) {
      cenDatos.estudiantes.forEach(c => agregar(c, c));
    }

    filas.sort((a, b) => {
      const na = `${a.paterno} ${a.materno} ${a.nombres}`.trim();
      const nb = `${b.paterno} ${b.materno} ${b.nombres}`.trim();
      return na.localeCompare(nb, 'es-BO', { sensitivity: 'base' }) || a.ci.localeCompare(b.ci);
    });

    // Estadísticas de matrícula
    let nPromovidos = 0, nPostergados = 0, nObservacion = 0;
    let autoHombres = 0, autoMujeres = 0;
    filas.forEach(f => {
      if (f.clasif.col === 'promovido') nPromovidos++;
      else if (f.clasif.col === 'postergado') nPostergados++;
      else nObservacion++;

      if (f.genero === 'M' || f.genero === 'V' || f.genero === 'H' || f.genero === 'MASCULINO') autoHombres++;
      else if (f.genero === 'F' || f.genero === 'FEMENINO') autoMujeres++;
    });

    const genOvAll = lsRead(STORAGE_GENERO, {});
    const genOv = genOvAll[cursoKey()] || null;
    const hombres = genOv && Number.isFinite(Number(genOv.hombres)) ? Number(genOv.hombres) : autoHombres;
    const mujeres = genOv && Number.isFinite(Number(genOv.mujeres)) ? Number(genOv.mujeres) : autoMujeres;

    const directorNom = document.getElementById('display-director-nombre')?.textContent?.trim() || 'José Luis Alanoca Mamani';
    const centroNom = document.getElementById('header-cea-nombre')?.textContent?.trim() || 'CEA Madre Marie Poussepín';
    const celMap = lsRead('cea_docentes_celulares', {});
    const celularDoc = String(celMap[_state.areaKey] || '').trim();
    const docentesMap = lsRead('cea_docentes', typeof DOCENTES_DEFAULT !== 'undefined' ? DOCENTES_DEFAULT : {});
    const docenteNom = cenDatos?.docenteNombre || docentesMap[_state.areaKey] || '';

    return {
      filas,
      stats: {
        inscritos: filas.length,
        promovidos: nPromovidos,
        postergados: nPostergados,
        retiradosObs: nObservacion,
        total: filas.length,
        hombres,
        mujeres,
        totalGenero: hombres + mujeres
      },
      meta: {
        centroNom,
        directorNom,
        docenteNom,
        celularDoc,
        sie: '80630044',
        distrito: 'Chulumani - Sud Yungas'
      }
    };
  }

  function generarHTMLImpresion(datos, areaNombre) {
    const logoSrc = window.KARDEX_LOGO_BASE64 || 'logo.png';
    const { filas, stats, meta } = datos;
    const firmaDocHtml = window.ceaFirmaDocente?.imagen?.(_state.areaKey) || '';
    const formatNombrePropio = (nom) => {
      const limpio = String(nom || '').trim().replace(/\s+/g, ' ');
      if (!limpio) return '';
      const titulado = /^(?:lic(?:enciado|enciada)?|ing(?:eniero|eniera)?|prof(?:esor|esora)?|dra?|msc|mgtr)(?:\.|\s)/i.test(limpio) ? limpio : 'Lic. ' + limpio;
      return titulado.toLocaleLowerCase('es').replace(/(^|[\s’'-])(\p{L})/gu, (_, sep, letra) => sep + letra.toLocaleUpperCase('es'));
    };

    return `
      <div class="lreg-print-doc" style="font-family:Arial,Helvetica,sans-serif;color:#000;background:#fff;width:100%;box-sizing:border-box">
        <div class="lreg-doc-header" style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5pt solid #063b17;padding-bottom:4pt;margin-bottom:5pt;gap:8px">
          <img src="${esc(logoSrc)}" alt="Logo CEA" style="width:44px;height:auto;display:block" onerror="this.style.display='none'">
          <div style="flex:1;text-align:center">
            <h2 style="margin:0;font-size:11.5pt;font-weight:900;color:#063b17;text-transform:uppercase">LISTA DE ESTUDIANTES REGISTRADOS</h2>
            <div style="font-size:7.6pt;font-weight:700;color:#0c5825;margin-top:1.5pt;text-transform:uppercase">PRESENTACIÓN DE DOCUMENTOS · ${esc(areaNombre)} (${esc(_state.nivel)} · PARALELO ${esc(_state.paralelo)})</div>
          </div>
          <div style="width:44px"></div>
        </div>

        <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:2pt 14pt;border:0.8pt solid #cbd5e1;border-radius:6px;padding:4pt 7pt;margin-bottom:5pt;font-size:7.2pt;line-height:1.12;background:#fff">
          <div style="display:flex;flex-direction:column;gap:1.5pt;border-left:2.5pt solid #063b17;padding-left:6pt">
            <div><strong style="color:#063b17">NOMBRE DE LA U.E.:</strong> ${esc(meta.centroNom.toUpperCase())}</div>
            <div><strong style="color:#063b17">NOMBRE DIRECTOR/A:</strong> ${esc(meta.directorNom.toUpperCase())}</div>
            <div><strong style="color:#063b17">MAESTRO/A:</strong> ${esc(meta.docenteNom.toUpperCase())}</div>
            <div><strong style="color:#063b17">ESPECIALIDAD / NIVEL:</strong> ${esc(areaNombre.toUpperCase())} · ${esc(_state.nivel.toUpperCase())} (Par. ${esc(_state.paralelo)})</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:1.5pt;border-left:2.5pt solid #063b17;padding-left:6pt">
            <div><strong style="color:#063b17">CÓDIGO SIE:</strong> ${esc(meta.sie)}</div>
            <div><strong style="color:#063b17">DISTRITO:</strong> ${esc(meta.distrito)}</div>
            <div><strong style="color:#063b17">NRO. CELULAR:</strong> ${esc(meta.celularDoc)}</div>
            <div><strong style="color:#063b17">GESTIÓN:</strong> ${esc(_state.gestion)} · ${esc(_state.semestre)}</div>
          </div>
        </div>

        <table style="width:100%;table-layout:fixed;border-collapse:separate;border-spacing:1.8px 1.8px;font-size:7pt;margin-bottom:6pt">
          <colgroup>
            <col style="width:3.5%">
            <col style="width:${_state.incluirGenero ? '11.5%' : '12%'}">
            <col style="width:${_state.incluirGenero ? '11.5%' : '12%'}">
            <col style="width:${_state.incluirGenero ? '15%' : '16.5%'}">
            ${_state.incluirGenero ? '<col style="width:5.5%">' : ''}
            <col style="width:${_state.incluirGenero ? '10%' : '10.5%'}">
            <col style="width:${_state.incluirGenero ? '12.5%' : '13%'}">
            <col style="width:${_state.incluirGenero ? '10.5%' : '11.5%'}">
            <col style="width:${_state.incluirGenero ? '20%' : '21%'}">
          </colgroup>
          <thead>
            <tr>
              <th colspan="4" style="background:#f8fafc;color:#063b17;border:0.8pt solid #063b17;border-radius:5px;padding:2.5pt;font-weight:800">NOMBRE COMPLETO DEL ESTUDIANTE</th>
              ${_state.incluirGenero ? '<th rowspan="2" style="background:#f8fafc;color:#063b17;border:0.8pt solid #063b17;border-radius:5px;padding:1.5pt;font-weight:800;font-size:6.3pt">GÉN.</th>' : ''}
              <th rowspan="2" style="background:#f8fafc;color:#063b17;border:0.8pt solid #063b17;border-radius:5px;padding:2pt;font-weight:800">Nro. DE CÉDULA<br>DE IDENTIDAD</th>
              <th colspan="3" style="background:#f4fbf6;color:#063b17;border:0.8pt solid #063b17;border-radius:5px;padding:2.5pt;font-weight:800">PRESENTACIÓN DE DOCUMENTOS</th>
            </tr>
            <tr>
              <th style="background:#f8fafc;color:#063b17;border:0.8pt solid #063b17;border-radius:4px;padding:2pt;font-weight:800">N°</th>
              <th style="background:#f8fafc;color:#063b17;border:0.8pt solid #063b17;border-radius:4px;padding:2pt;font-weight:800">PATERNO</th>
              <th style="background:#f8fafc;color:#063b17;border:0.8pt solid #063b17;border-radius:4px;padding:2pt;font-weight:800">MATERNO</th>
              <th style="background:#f8fafc;color:#063b17;border:0.8pt solid #063b17;border-radius:4px;padding:2pt;font-weight:800">NOMBRES</th>
              <th style="background:#f0fdf4;color:#166534;border:0.8pt solid #063b17;border-radius:4px;padding:2pt;font-weight:800">PROMOVIDO</th>
              <th style="background:#fef2f2;color:#991b1b;border:0.8pt solid #063b17;border-radius:4px;padding:2pt;font-weight:800">POSTERGADO</th>
              <th style="background:#f8fafc;color:#334155;border:0.8pt solid #063b17;border-radius:4px;padding:2pt;font-weight:800">OBSERVACIÓN</th>
            </tr>
          </thead>
          <tbody>
            ${filas.map((f, idx) => {
              const bg = idx % 2 === 1 ? '#eaf2fa' : '#ffffff';
              const fw = idx % 2 === 1 ? '700' : '400';
              const genTxt = (f.genero === 'M' || f.genero === 'V' || f.genero === 'H' || f.genero === 'MASCULINO') ? 'M' : (f.genero ? 'F' : '');
              return `
                <tr style="background:${bg};font-weight:${fw};page-break-inside:avoid">
                  <td style="border:0.6pt solid #cbd5e1;border-radius:4px;padding:2.2pt 1pt;text-align:center">${idx + 1}</td>
                  <td style="border:0.6pt solid #cbd5e1;border-radius:4px;padding:2.2pt 2.5pt;overflow-wrap:anywhere">${esc(f.paterno)}</td>
                  <td style="border:0.6pt solid #cbd5e1;border-radius:4px;padding:2.2pt 2.5pt;overflow-wrap:anywhere">${esc(f.materno)}</td>
                  <td style="border:0.6pt solid #cbd5e1;border-radius:4px;padding:2.2pt 2.5pt;overflow-wrap:anywhere">${esc(f.nombres)}</td>
                  ${_state.incluirGenero ? `<td style="border:0.6pt solid #cbd5e1;border-radius:4px;padding:2.2pt 1pt;text-align:center">${esc(genTxt)}</td>` : ''}
                  <td style="border:0.6pt solid #cbd5e1;border-radius:4px;padding:2.2pt 1.5pt;text-align:center">${esc(f.ci)}</td>
                  <td style="border:0.6pt solid #cbd5e1;border-radius:4px;padding:2.2pt 1.5pt;text-align:center;color:#166534;font-weight:800;font-size:6.6pt;white-space:nowrap">${f.clasif.col === 'promovido' ? esc(f.clasif.texto) : ''}</td>
                  <td style="border:0.6pt solid #cbd5e1;border-radius:4px;padding:2.2pt 1.5pt;text-align:center;color:#991b1b;font-weight:800;font-size:6.6pt;white-space:nowrap">${f.clasif.col === 'postergado' ? esc(f.clasif.texto) : ''}</td>
                  <td style="border:0.6pt solid #cbd5e1;border-radius:4px;padding:2.2pt 1.5pt;text-align:center;color:#475569;font-weight:800;font-size:6.6pt;white-space:nowrap">${f.clasif.col === 'observacion' ? esc(f.clasif.texto) : ''}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>

        <!-- RESUMEN DE MATRÍCULA Y GÉNERO EN UNA SOLA FILA -->
        <div style="margin-top:4pt;border:0.8pt solid #cbd5e1;border-radius:6px;background:#fff;page-break-inside:avoid">
          <div style="background:#f8fafc;color:#063b17;border-bottom:0.8pt solid #cbd5e1;border-radius:6px 6px 0 0;text-align:center;font-weight:900;font-size:6.8pt;padding:1.8pt 4pt;text-transform:uppercase;letter-spacing:0.4px">
            RESUMEN DE MATRÍCULA Y CANTIDAD POR GÉNERO
          </div>
          <div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:6.6pt;line-height:0.95;font-weight:900;padding:2pt">
            <div style="border-right:0.5pt solid #cbd5e1;padding:1pt 2pt">
              <strong style="display:block;font-size:6pt;color:#475569;font-weight:900">N° INSCRITOS</strong>
              <span style="font-size:8.6pt;font-weight:900;color:#000">${stats.inscritos}</span>
            </div>
            <div style="border-right:0.5pt solid #cbd5e1;padding:1pt 2pt">
              <strong style="display:block;font-size:6pt;color:#166534;font-weight:900">PROMOVIDOS</strong>
              <span style="font-size:8.6pt;font-weight:900;color:#166534">${stats.promovidos}</span>
            </div>
            <div style="border-right:0.5pt solid #cbd5e1;padding:1pt 2pt">
              <strong style="display:block;font-size:6pt;color:#991b1b;font-weight:900">POSTERGADOS</strong>
              <span style="font-size:8.6pt;font-weight:900;color:#991b1b">${stats.postergados}</span>
            </div>
            <div style="border-right:0.5pt solid #cbd5e1;padding:1pt 2pt">
              <strong style="display:block;font-size:6pt;color:#475569;font-weight:900">RETIRADOS / OBS.</strong>
              <span style="font-size:8.6pt;font-weight:900;color:#475569">${stats.retiradosObs}</span>
            </div>
            <div style="border-right:0.5pt solid #cbd5e1;padding:1pt 2pt">
              <strong style="display:block;font-size:6pt;color:#0f172a;font-weight:900">HOMBRES</strong>
              <span style="font-size:8.6pt;font-weight:900;color:#0f172a">${stats.hombres}</span>
            </div>
            <div style="border-right:0.5pt solid #cbd5e1;padding:1pt 2pt">
              <strong style="display:block;font-size:6pt;color:#0f172a;font-weight:900">MUJERES</strong>
              <span style="font-size:8.6pt;font-weight:900;color:#0f172a">${stats.mujeres}</span>
            </div>
            <div style="padding:1pt 2pt">
              <strong style="display:block;font-size:6pt;color:#063b17;font-weight:900">TOTAL</strong>
              <span style="font-size:8.6pt;font-weight:900;color:#063b17">${stats.total}</span>
            </div>
          </div>
        </div>

        <!-- FIRMAS OFICIALES: DOCENTE Y DIRECTOR -->
        <div class="calif-print-signatures" style="display:flex;justify-content:space-around;align-items:start;break-inside:avoid;margin-top:4pt">
          ${typeof window.bloqueFirmaOficialCEA === 'function'
            ? window.bloqueFirmaOficialCEA(meta.docenteNom, 'DOCENTE', areaNombre, window.ceaFirmaDocente?.imagen?.(_state.areaKey, 'docente', {ampliada:true}) || firmaDocHtml) +
              window.bloqueFirmaOficialCEA(meta.directorNom, 'DIRECTOR', meta.centroNom, window.ceaFirmaDocente?.imagen?.(null, 'director', {ampliada:true}) || '')
            : `<div class="calif-print-signature-box" style="width:42%;text-align:center">
                <div class="calif-print-sello" style="height:20mm;display:flex;align-items:flex-end;justify-content:center">${firmaDocHtml}</div>
                <div class="calif-print-nombre" style="width:fit-content;max-width:100%;margin:0 auto;border-top:1pt solid #111;padding:2pt 0 0;font-size:8pt;font-weight:700;line-height:1.02;color:#111">${esc(formatNombrePropio(meta.docenteNom))}</div>
                <div class="calif-print-cargo" style="font-size:7.2pt;font-weight:700;line-height:1.02;color:#475569">DOCENTE</div>
                <div class="calif-print-detalle" style="font-size:7.2pt;line-height:1.02;color:#475569;text-transform:uppercase">${esc(areaNombre)}</div>
              </div>
              <div class="calif-print-signature-box" style="width:42%;text-align:center">
                <div class="calif-print-sello" style="height:20mm;display:flex;align-items:flex-end;justify-content:center">${window.ceaFirmaDocente?.imagen?.(null, 'director', {ampliada:true}) || ''}</div>
                <div class="calif-print-nombre" style="width:fit-content;max-width:100%;margin:0 auto;border-top:1pt solid #111;padding:2pt 0 0;font-size:8pt;font-weight:700;line-height:1.02;color:#111">${esc(formatNombrePropio(meta.directorNom))}</div>
                <div class="calif-print-cargo" style="font-size:7.2pt;font-weight:700;line-height:1.02;color:#475569">DIRECTOR</div>
                <div class="calif-print-detalle" style="font-size:7.2pt;line-height:1.02;color:#475569;text-transform:uppercase">${esc(meta.centroNom)}</div>
              </div>`}
        </div>
      </div>
    `;
  }

  function imprimirLista(datos, areaNombre) {
    if (!datos.filas.length) {
      alert('No hay estudiantes registrados en este curso.');
      return;
    }
    imprimirHtmlDirectoLista(generarHTMLImpresion(datos, areaNombre));
  }

  function imprimirHtmlDirectoLista(bodyHtml) {
    document.querySelectorAll('iframe.lreg-print-frame').forEach(f => f.remove());
    const frame = document.createElement('iframe');
    frame.className = 'lreg-print-frame';
    frame.style.cssText = 'position:fixed;left:-12000px;top:0;width:190.9mm;height:1000px;border:0;';
    frame.onload = () => {
      frame.contentWindow.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 100), { once: true });
      frame.contentWindow.focus();
      frame.contentWindow.print();
    };
    frame.srcdoc = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Lista de Estudiantes Registrados</title><base href="${esc(document.baseURI)}"><style>@page{size:letter portrait;margin:10mm 10mm 10mm 15mm}html,body{margin:0;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}tr{break-inside:avoid}</style></head><body>${bodyHtml}</body></html>`;
    document.body.appendChild(frame);
  }

  function buildPdfFromJpegs(jpegs, wMm, hMm) {
    const ptPerMm = 72 / 25.4;
    const wPt = (wMm * ptPerMm).toFixed(2);
    const hPt = (hMm * ptPerMm).toFixed(2);
    const enc = new TextEncoder();
    const chunks = [];
    const offsets = [0];
    let length = 0;
    const pushBytes = b => { chunks.push(b); length += b.length; };
    const pushStr = s => pushBytes(enc.encode(s));
    pushStr('%PDF-1.4\n');
    const objCount = 2 + jpegs.length * 3;
    const pageIds = [];
    for (let i = 0; i < jpegs.length; i++) pageIds.push((3 + i * 3) + ' 0 R');
    const addObj = (id, parts) => {
      offsets[id] = length;
      pushStr(`${id} 0 obj\n`);
      for (const p of parts) { if (typeof p === 'string') pushStr(p); else pushBytes(p); }
      pushStr('\nendobj\n');
    };
    addObj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    addObj(2, [`<< /Type /Pages /Count ${jpegs.length} /Kids [${pageIds.join(' ')}] >>`]);
    jpegs.forEach((jpg, i) => {
      const pId = 3 + i * 3, iId = pId + 1, cId = pId + 2;
      const cmd = `q ${wPt} 0 0 ${hPt} 0 0 cm /Im${i} Do Q`;
      addObj(pId, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im${i} ${iId} 0 R >> >> /Contents ${cId} 0 R >>`]);
      addObj(iId, [`<< /Type /XObject /Subtype /Image /Width ${jpg.width} /Height ${jpg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.bytes.length} >>\nstream\n`, jpg.bytes, '\nendstream']);
      addObj(cId, [`<< /Length ${cmd.length} >>\nstream\n${cmd}\nendstream`]);
    });
    const xrefPos = length;
    pushStr(`xref\n0 ${objCount + 1}\n0000000000 65535 f \n`);
    for (let id = 1; id <= objCount; id++) pushStr(String(offsets[id]).padStart(10, '0') + ' 00000 n \n');
    pushStr(`trailer\n<< /Size ${objCount + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  function wrapCanvas(ctx, txt, maxW) {
    const words = String(txt || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line || !lines.length) lines.push(line);
    return lines;
  }

  function drawRoundedBox(ctx, x, y, w, h, r, fill, stroke, lw = 0.25) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  async function descargarPDFLista(datos, areaNombre) {
    if (!datos.filas.length) {
      alert('No hay estudiantes registrados en este curso.');
      return;
    }
    const btnPdf = _host?.querySelector('#lreg-btn-pdf');
    const txtOrig = btnPdf ? btnPdf.textContent : '';
    if (btnPdf) { btnPdf.disabled = true; btnPdf.textContent = 'Generando PDF...'; }

    try {
      const logoImg = await new Promise(res => {
        const img = new Image(); img.crossOrigin = 'anonymous';
        img.onload = () => res(img); img.onerror = () => res(null);
        img.src = window.KARDEX_LOGO_BASE64 || 'logo.png';
      });
      let firmaImg = null;
      const firmaDireccion = window.ceaFirmaDocente?.imagen?.(null, 'director');
      const firmaHtml = firmaDireccion || window.ceaFirmaDocente?.imagen?.(_state.areaKey) || '';
      const srcMatch = firmaHtml.match(/src=["']([^"']+)["']/i);
      if (srcMatch) {
        firmaImg = await new Promise(res => {
          const img = new Image(); img.crossOrigin = 'anonymous';
          img.onload = () => res(img); img.onerror = () => res(null);
          img.src = srcMatch[1];
        });
      }

      const W = 215.9, H = 279.4, mL = 15, mR = 10, usableW = W - mL - mR;
      const pxPerMm = 15; // ~381 DPI alta nitidez
      const fontFam = 'Arial, Helvetica, sans-serif';
      const { filas, stats, meta } = datos;
      const incGen = _state.incluirGenero;
      const pcts = incGen
        ? [3.5, 11.5, 11.5, 15, 5.5, 10, 12.5, 10.5, 20]
        : [3.5, 12, 12, 16.5, 10.5, 13, 11.5, 21];
      const gap = 0.5;
      const colsW = pcts.map(p => (usableW - gap * (pcts.length - 1)) * (p / 100));

      const formatPropio = (nom) => {
        const limpio = String(nom || '').trim().replace(/\s+/g, ' ');
        if (!limpio) return '';
        const tit = /^(?:lic(?:enciado|enciada)?|ing(?:eniero|eniera)?|prof(?:esor|esora)?|dra?|msc|mgtr)(?:\.|\s)/i.test(limpio) ? limpio : 'Lic. ' + limpio;
        return tit.toLocaleLowerCase('es').replace(/(^|[\s’'-])(\p{L})/gu, (_, s, l) => s + l.toLocaleUpperCase('es'));
      };

      const startPage = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(W * pxPerMm);
        canvas.height = Math.round(H * pxPerMm);
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.scale(pxPerMm, pxPerMm);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);

        // Header (logo ajustado por alto máximo para no tocar la línea)
        if (logoImg) {
          const lh = 11.5;
          const lw = lh * ((logoImg.width || 1) / (logoImg.height || 1));
          ctx.drawImage(logoImg, mL, 9.5, lw, lh);
        }
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillStyle = '#063b17'; ctx.font = `900 4.0px ${fontFam}`;
        ctx.fillText('LISTA DE ESTUDIANTES REGISTRADOS', mL + usableW / 2, 10.5);
        ctx.fillStyle = '#0c5825'; ctx.font = `700 2.6px ${fontFam}`;
        ctx.fillText(`PRESENTACIÓN DE DOCUMENTOS · ${areaNombre.toUpperCase()} (${_state.nivel.toUpperCase()} · PARALELO ${_state.paralelo})`, mL + usableW / 2, 15.8);
        ctx.strokeStyle = '#063b17'; ctx.lineWidth = 0.55;
        ctx.beginPath(); ctx.moveTo(mL, 22.8); ctx.lineTo(W - mR, 22.8); ctx.stroke();

        // Meta box: etiquetas en verde negrita y valores en negro normal
        drawRoundedBox(ctx, mL, 24.5, usableW, 17, 1.5, '#ffffff', '#cbd5e1', 0.3);
        ctx.fillStyle = '#063b17';
        ctx.fillRect(mL + 2.5, 26, 0.9, 14);
        ctx.fillRect(mL + usableW * 0.57, 26, 0.9, 14);
        ctx.textAlign = 'left';
        const drawKV = (x, yy, lbl, val) => {
          ctx.fillStyle = '#063b17';
          ctx.font = `800 2.4px ${fontFam}`;
          ctx.fillText(lbl, x, yy);
          const lw = ctx.measureText(lbl).width;
          ctx.fillStyle = '#0f172a';
          ctx.font = `400 2.4px ${fontFam}`;
          ctx.fillText(String(val || ''), x + lw + 0.8, yy);
        };
        const izqKV = [
          ['NOMBRE DE LA U.E.:', meta.centroNom.toUpperCase()],
          ['NOMBRE DIRECTOR/A:', meta.directorNom.toUpperCase()],
          ['MAESTRO/A:', meta.docenteNom.toUpperCase()],
          ['ESPECIALIDAD / NIVEL:', `${areaNombre.toUpperCase()} · ${_state.nivel.toUpperCase()}`]
        ];
        const derKV = [
          ['CÓDIGO SIE:', meta.sie],
          ['DISTRITO:', meta.distrito],
          ['NRO. CELULAR:', meta.celularDoc],
          ['GESTIÓN:', `${_state.gestion} · ${_state.semestre}`]
        ];
        izqKV.forEach(([l, v], idx) => drawKV(mL + 5, 26.2 + idx * 3.4, l, v));
        derKV.forEach(([l, v], idx) => drawKV(mL + usableW * 0.57 + 2.5, 26.2 + idx * 3.4, l, v));

        // Table Header
        let y = 43.5;
        const wNom = colsW[0] + colsW[1] + colsW[2] + colsW[3] + gap * 3;
        const xGen = mL + wNom + gap;
        const xCi = incGen ? xGen + colsW[4] + gap : xGen;
        const idxDocsStart = incGen ? 6 : 5;
        const xDocs = xCi + colsW[idxDocsStart - 1] + gap;
        const wDocs = colsW[idxDocsStart] + colsW[idxDocsStart + 1] + colsW[idxDocsStart + 2] + gap * 2;

        const drawTh = (x, yy, w, h, txt, bg = '#f8fafc', col = '#063b17', fs = 2.3) => {
          drawRoundedBox(ctx, x, yy, w, h, 1.2, bg, '#063b17', 0.28);
          ctx.fillStyle = col; ctx.font = `800 ${fs}px ${fontFam}`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const lns = txt.split('\n');
          if (lns.length === 1) ctx.fillText(lns[0], x + w / 2, yy + h / 2);
          else { ctx.fillText(lns[0], x + w / 2, yy + h / 2 - 1.3); ctx.fillText(lns[1], x + w / 2, yy + h / 2 + 1.3); }
        };

        drawTh(mL, y, wNom, 5.2, 'NOMBRE COMPLETO DEL ESTUDIANTE');
        if (incGen) drawTh(xGen, y, colsW[4], 10.6, 'GÉN.', '#f8fafc', '#063b17', 2.1);
        drawTh(xCi, y, colsW[idxDocsStart - 1], 10.6, 'Nro. CÉDULA\nIDENTIDAD', '#f8fafc', '#063b17', 2.1);
        drawTh(xDocs, y, wDocs, 5.2, 'PRESENTACIÓN DE DOCUMENTOS', '#f4fbf6');

        const y2 = y + 5.6;
        let cx = mL;
        ['N°', 'PATERNO', 'MATERNO', 'NOMBRES'].forEach((lbl, k) => {
          drawTh(cx, y2, colsW[k], 5, lbl); cx += colsW[k] + gap;
        });
        drawTh(xDocs, y2, colsW[idxDocsStart], 5, 'PROMOVIDO', '#f0fdf4', '#166534', 2.1);
        drawTh(xDocs + colsW[idxDocsStart] + gap, y2, colsW[idxDocsStart + 1], 5, 'POSTERGADO', '#fef2f2', '#991b1b', 2.1);
        drawTh(xDocs + colsW[idxDocsStart] + colsW[idxDocsStart + 1] + gap * 2, y2, colsW[idxDocsStart + 2], 5, 'OBSERVACIÓN', '#f8fafc', '#334155', 2.1);

        return { canvas, ctx, y: y2 + 5.6 };
      };

      const pages = [];
      let cur = startPage();

      filas.forEach((f, idx) => {
        const fw = idx % 2 === 1 ? '700' : '400';
        cur.ctx.font = `${fw} 2.3px ${fontFam}`;
        const nombres = [f.paterno, f.materno, f.nombres].map((valor, i) => wrapCanvas(cur.ctx, valor, colsW[i + 1] - 1.6));
        const estH = Math.max(5.4, 1.6 + 2.7 * Math.max(...nombres.map(lineas => lineas.length)));
        if (cur.y + estH > H - 18) {
          pages.push(cur.canvas);
          cur = startPage();
        }
        const { ctx, y } = cur;
        const bg = idx % 2 === 1 ? '#eaf2fa' : '#ffffff';
        const genTxt = (f.genero === 'M' || f.genero === 'V' || f.genero === 'H' || f.genero === 'MASCULINO') ? 'M' : (f.genero ? 'F' : '');
        const vals = incGen
          ? [String(idx + 1), f.paterno, f.materno, f.nombres, genTxt, f.ci, f.clasif.col === 'promovido' ? f.clasif.texto : '', f.clasif.col === 'postergado' ? f.clasif.texto : '', f.clasif.col === 'observacion' ? f.clasif.texto : '']
          : [String(idx + 1), f.paterno, f.materno, f.nombres, f.ci, f.clasif.col === 'promovido' ? f.clasif.texto : '', f.clasif.col === 'postergado' ? f.clasif.texto : '', f.clasif.col === 'observacion' ? f.clasif.texto : ''];

        let cx = mL;
        vals.forEach((val, ci) => {
          const w = colsW[ci];
          drawRoundedBox(ctx, cx, y, w, estH, 1.0, bg, '#cbd5e1', 0.22);
          const isDocs = ci >= vals.length - 3;
          ctx.fillStyle = isDocs ? (ci === vals.length - 3 ? '#166534' : ci === vals.length - 2 ? '#991b1b' : '#475569') : '#0f172a';
          ctx.font = `${isDocs ? '800' : fw} ${isDocs ? 2.15 : 2.3}px ${fontFam}`;
          ctx.textBaseline = 'middle';
          if (ci >= 1 && ci <= 3) {
            ctx.textAlign = 'left';
            const lns = nombres[ci - 1];
            lns.forEach((linea, j) => ctx.fillText(linea, cx + 0.9, y + estH / 2 + (j - (lns.length - 1) / 2) * 2.7, w - 1.6));
          } else {
            ctx.textAlign = 'center';
            ctx.fillText(val, cx + w / 2, y + estH / 2);
          }
          cx += w + gap;
        });
        cur.y += estH + 0.5;
      });

      // Resumen + Firmas (38mm necesarios)
      if (cur.y + 39 > H - 10) {
        pages.push(cur.canvas);
        cur = startPage();
      }
      const { ctx } = cur;
      let sy = cur.y + 2;
      drawRoundedBox(ctx, mL, sy, usableW, 11.5, 1.5, '#ffffff', '#cbd5e1', 0.28);
      ctx.fillStyle = '#063b17'; ctx.font = `900 2.3px ${fontFam}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('RESUMEN DE MATRÍCULA Y CANTIDAD POR GÉNERO', mL + usableW / 2, sy + 1);
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 0.25;
      ctx.beginPath(); ctx.moveTo(mL, sy + 4); ctx.lineTo(W - mR, sy + 4); ctx.stroke();

      const sumItems = [
        ['N° INSCRITOS', stats.inscritos, '#000'],
        ['PROMOVIDOS', stats.promovidos, '#166534'],
        ['POSTERGADOS', stats.postergados, '#991b1b'],
        ['RETIRADOS / OBS.', stats.retiradosObs, '#475569'],
        ['HOMBRES', stats.hombres, '#0f172a'],
        ['MUJERES', stats.mujeres, '#0f172a'],
        ['TOTAL', stats.total, '#063b17']
      ];
      const sw = usableW / 7;
      sumItems.forEach(([lbl, val, col], i) => {
        const sx = mL + i * sw;
        if (i > 0) { ctx.beginPath(); ctx.moveTo(sx, sy + 4.5); ctx.lineTo(sx, sy + 11); ctx.stroke(); }
        ctx.fillStyle = col; ctx.font = `900 2.0px ${fontFam}`; ctx.fillText(lbl, sx + sw / 2, sy + 4.8);
        ctx.font = `900 2.9px ${fontFam}`; ctx.fillText(String(val), sx + sw / 2, sy + 7.5);
      });

      // Firmas
      const fy = sy + 14;
      const fx1 = mL + usableW * 0.25, fx2 = mL + usableW * 0.75;
      if (firmaImg) {
        const fw = 28, fh = Math.min(13, fw * (firmaImg.height / firmaImg.width || 0.4));
        ctx.drawImage(firmaImg, (firmaDireccion ? fx2 : fx1) - fw / 2, fy + 13 - fh, fw, fh);
      }
      ctx.strokeStyle = '#111111'; ctx.lineWidth = 0.35;
      ctx.beginPath(); ctx.moveTo(fx1 - 22, fy + 14); ctx.lineTo(fx1 + 22, fy + 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx2 - 22, fy + 14); ctx.lineTo(fx2 + 22, fy + 14); ctx.stroke();

      ctx.fillStyle = '#111111'; ctx.font = `800 2.5px ${fontFam}`;
      ctx.fillText(formatPropio(meta.docenteNom), fx1, fy + 15.2);
      ctx.fillText(formatPropio(meta.directorNom), fx2, fy + 15.2);
      ctx.fillStyle = '#475569'; ctx.font = `700 2.2px ${fontFam}`;
      ctx.fillText('FACILITADOR/A', fx1, fy + 18.2);
      ctx.fillText('DIRECTOR', fx2, fy + 18.2);
      ctx.font = `600 2.2px ${fontFam}`;
      ctx.fillText(areaNombre.toUpperCase(), fx1, fy + 20.8);
      ctx.fillText(meta.centroNom.toUpperCase(), fx2, fy + 20.8);

      pages.push(cur.canvas);

      const jpegs = pages.map(c => {
        const b64 = c.toDataURL('image/jpeg', 1.0).split(',')[1];
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j);
        return { width: c.width, height: c.height, bytes };
      });
      const blob = buildPdfFromJpegs(jpegs, W, H);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Lista_Registrados_${areaNombre}_${_state.nivel}_P${_state.paralelo}_${_state.gestion}.pdf`.replace(/[^a-zA-Z0-9_\-]+/g, '_');
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
    } catch (e) {
      console.error('Error PDF Lista:', e);
      imprimirLista(datos, areaNombre);
    } finally {
      window.limpiarCeaPrintFx?.();
      if (btnPdf) { btnPdf.disabled = false; btnPdf.textContent = txtOrig; }
    }
  }

  function renderUI() {
    if (!_host) return;
    const docInfo = (typeof window.obtenerDocenteLogueado === 'function')
      ? window.obtenerDocenteLogueado()
      : lsRead('cea_session', null);
    const areas = getAreas(_state.modoPanel, docInfo);
    if (!areas.some(a => a.key === _state.areaKey)) _state.areaKey = areas[0]?.key || '';
    const tecAreas = areas.filter(a => a.tipo === 'tecnica');
    const humAreas = areas.filter(a => a.tipo === 'humanistica');
    const opcionesAreaHtml = `
      ${tecAreas.length ? `<optgroup label="Área Técnica">
        ${tecAreas.map(a => `<option value="${esc(a.key)}" ${a.key === _state.areaKey ? 'selected' : ''}>${esc(a.nombre)}</option>`).join('')}
      </optgroup>` : ''}
      ${humAreas.length ? `<optgroup label="Área Humanística">
        ${humAreas.map(a => `<option value="${esc(a.key)}" ${a.key === _state.areaKey ? 'selected' : ''}>${esc(a.nombre.replace(/^Humanística\s*·\s*/i, ''))}</option>`).join('')}
      </optgroup>` : ''}
    `;
    const areaObj = areas.find(a => a.key === _state.areaKey) || { key: '', nombre: 'Especialidad' };

    const niveles = getNiveles(_state.areaKey);
    if (!niveles.includes(_state.nivel)) _state.nivel = niveles[0] || '';

    const paralelos = (typeof window.getParalelosDisponibles === 'function')
      ? window.getParalelosDisponibles(_state.areaKey, _state.nivel, _state.gestion, _state.semestre)
      : ['A'];
    if (!paralelos.includes(_state.paralelo)) _state.paralelo = paralelos[0] || 'A';

    const gestiones = (typeof window.getGestionesDisponibles === 'function')
      ? window.getGestionesDisponibles()
      : ['2026', '2025'];

    const datos = obtenerDatosCurso();
    const { filas, stats, meta } = datos;
    const logoSrc = window.KARDEX_LOGO_BASE64 || 'logo.png';

    _host.innerHTML = `
      <div class="lreg-wrap">
        <template class="calif-acciones-superiores">
          <div class="calif-topbar-selects">
            ${areas.length > 1 ? `
            <select class="calif-filter-select calif-topbar-select" aria-label="Carrera o Materia" onchange="const s=document.getElementById('lreg-sel-area');if(s){s.value=this.value;s.dispatchEvent(new Event('change'));}">
              ${opcionesAreaHtml}
            </select>` : ''}
            <select class="calif-filter-select calif-topbar-select" aria-label="Nivel" onchange="const s=document.getElementById('lreg-sel-nivel');if(s){s.value=this.value;s.dispatchEvent(new Event('change'));}">
              ${niveles.map(n => `<option value="${esc(n)}" ${n === _state.nivel ? 'selected' : ''}>${esc(n)}</option>`).join('')}
            </select>
            <select class="calif-filter-select calif-topbar-select calif-topbar-select-par" aria-label="Paralelo" onchange="const s=document.getElementById('lreg-sel-paralelo');if(s){s.value=this.value;s.dispatchEvent(new Event('change'));}">
              ${paralelos.map(p => `<option value="${esc(p)}" ${p === _state.paralelo ? 'selected' : ''}>Paralelo ${esc(p)}</option>`).join('')}
            </select>
            <label class="lreg-switch-label lreg-topbar-switch" style="display:inline-flex;align-items:center;gap:8px;margin-left:6px;white-space:nowrap;font-size:0.80rem;font-weight:700;cursor:pointer">
              <span class="lreg-switch">
                <input type="checkbox" role="switch" ${_state.incluirGenero ? 'checked' : ''} onchange="const c=document.getElementById('lreg-chk-genero');if(c){c.checked=this.checked;c.dispatchEvent(new Event('change'));}">
                <span class="lreg-slider"></span>
              </span>
              <span>Incluir Género</span>
            </label>
            <button type="button" class="btn-calif btn-calif-secondary" onclick="document.getElementById('lreg-btn-reset')?.click()" style="min-height:36px;height:36px;padding:0 14px;border-radius:9999px;font-size:0.78rem;font-weight:700;white-space:nowrap;margin-left:4px">Restablecer Automático</button>
          </div>
          <div class="calif-estado-planilla"></div>
          <button type="button" class="btn-calif btn-calif-secondary btn-topbar-pdf" ${_state.modoPanel === 'director' ? 'data-no-print-fx="1"' : ''} ${filas.length ? '' : 'hidden'} onclick="document.getElementById('lreg-btn-pdf')?.click()"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> PDF</button>
          <button type="button" class="btn-calif btn-calif-secondary btn-topbar-imprimir" ${_state.modoPanel === 'director' ? 'data-no-print-fx="1"' : ''} ${filas.length ? '' : 'hidden'} onclick="document.getElementById('lreg-btn-print')?.click()"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg> Imprimir</button>
        </template>
        <div class="lreg-toolbar-card" style="padding:10px 14px" hidden>
          <div class="lreg-toolbar-top" style="margin-bottom:0">
            ${areas.length > 1 ? `
            <div class="lreg-field" style="min-width:220px">
              <label>Carrera / Especialidad</label>
              <select id="lreg-sel-area">${opcionesAreaHtml}</select>
            </div>` : '<div></div>'}
            <div class="lreg-actions" hidden>
              <button type="button" class="lreg-btn lreg-btn-reset" id="lreg-btn-reset">Restablecer Automático</button>
              <button type="button" class="lreg-btn lreg-btn-print" id="lreg-btn-print" hidden>Imprimir</button>
              <button type="button" class="lreg-btn lreg-btn-pdf" id="lreg-btn-pdf" hidden>PDF</button>
            </div>
          </div>
          <div hidden>
            <select id="lreg-sel-nivel">${niveles.map(n => `<option value="${esc(n)}" ${n === _state.nivel ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
            <select id="lreg-sel-paralelo">${paralelos.map(p => `<option value="${esc(p)}" ${p === _state.paralelo ? 'selected' : ''}>Paralelo ${esc(p)}</option>`).join('')}</select>
            <select id="lreg-sel-gestion">${gestiones.map(g => `<option value="${esc(g)}" ${String(g) === String(_state.gestion) ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>
            <select id="lreg-sel-semestre">${['Primer Semestre', 'Segundo Semestre'].map(s => `<option value="${esc(s)}" ${s === _state.semestre ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
            <input type="checkbox" role="switch" id="lreg-chk-genero" ${_state.incluirGenero ? 'checked' : ''}>
          </div>
        </div>

        <div class="lreg-sheet">
          <div class="calif-thin-stats-bar lreg-summary-grid" role="group" aria-label="Resumen de participantes">
            <button type="button" class="calif-stat-pill lreg-stat-pill ${_state.filtroStat === 'todos' ? 'is-active' : ''}" data-lreg-filter="todos" style="background:transparent !important;border:1.5px solid transparent !important"><span style="color:#e2e8f0 !important;font-weight:600">N° Inscritos</span><strong style="color:#ffffff !important;font-weight:900;font-size:1rem">${stats.inscritos}</strong></button>
            <button type="button" class="calif-stat-pill lreg-stat-pill ${_state.filtroStat === 'promovido' ? 'is-active' : ''}" data-lreg-filter="promovido" style="background:transparent !important;border:1.5px solid transparent !important"><span style="color:#e2e8f0 !important;font-weight:600">Promovidos</span><strong style="color:#22c55e !important;font-weight:900;font-size:1rem">${stats.promovidos}</strong></button>
            <button type="button" class="calif-stat-pill lreg-stat-pill ${_state.filtroStat === 'postergado' ? 'is-active' : ''}" data-lreg-filter="postergado" style="background:transparent !important;border:1.5px solid transparent !important"><span style="color:#e2e8f0 !important;font-weight:600">Postergados</span><strong style="color:#ef4444 !important;font-weight:900;font-size:1rem">${stats.postergados}</strong></button>
            <button type="button" class="calif-stat-pill lreg-stat-pill ${_state.filtroStat === 'observacion' ? 'is-active' : ''}" data-lreg-filter="observacion" style="background:transparent !important;border:1.5px solid transparent !important"><span style="color:#e2e8f0 !important;font-weight:600">Retirados</span><strong style="color:#facc15 !important;font-weight:900;font-size:1rem">${stats.retiradosObs}</strong></button>
            <button type="button" class="calif-stat-pill lreg-stat-pill ${_state.filtroStat === 'hombres' ? 'is-active' : ''}" data-lreg-filter="hombres" style="background:transparent !important;border:1.5px solid transparent !important"><span style="color:#e2e8f0 !important;font-weight:600">Hombres</span><strong style="color:#38bdf8 !important;font-weight:900;font-size:1.06rem;text-shadow:0 2px 4px rgba(0,0,0,0.65)">${stats.hombres}</strong></button>
            <button type="button" class="calif-stat-pill lreg-stat-pill ${_state.filtroStat === 'mujeres' ? 'is-active' : ''}" data-lreg-filter="mujeres" style="background:transparent !important;border:1.5px solid transparent !important"><span style="color:#e2e8f0 !important;font-weight:600">Mujeres</span><strong style="color:#f472b6 !important;font-weight:900;font-size:1.06rem;text-shadow:0 2px 4px rgba(0,0,0,0.65)">${stats.mujeres}</strong></button>
            <button type="button" class="calif-stat-pill lreg-stat-pill ${_state.filtroStat === 'total' ? 'is-active' : ''}" data-lreg-filter="total" style="background:transparent !important;border:1.5px solid transparent !important"><span style="color:#e2e8f0 !important;font-weight:600">Total</span><strong style="color:#22d3ee !important;font-weight:900;font-size:1rem">${stats.total}</strong></button>
          </div>
          ${(() => {
            const filtroAct = _state.filtroStat || 'todos';
            const filasVisibles = filas.filter(f => {
              if (filtroAct === 'promovido') return f.clasif.col === 'promovido';
              if (filtroAct === 'postergado') return f.clasif.col === 'postergado';
              if (filtroAct === 'observacion') return f.clasif.col === 'observacion';
              if (filtroAct === 'hombres') return ['M', 'V', 'H', 'MASCULINO'].includes(String(f.genero || '').toUpperCase());
              if (filtroAct === 'mujeres') return ['F', 'FEMENINO', 'MUJER'].includes(String(f.genero || '').toUpperCase());
              return true;
            });
            const genInfo = (f) => {
              const esM = f.genero === 'M' || f.genero === 'V' || f.genero === 'H' || f.genero === 'MASCULINO';
              const letra = esM ? 'M' : (f.genero ? 'F' : '');
              return letra ? `<span class="lreg-gender-pill ${esM ? 'm' : 'f'}">${letra}</span>` : '';
            };
            const menuOpciones = (f, opciones) => {
              const autoLabel = 'Automático (' + f.autoEst + ')';
              const lista = [['__AUTO__', autoLabel], ...opciones];
              return lista.map(([val, lbl]) => {
                const pressed = val === '__AUTO__' ? !f.esManual : (f.esManual && f.clasif.texto === val);
                return `<button type="button" data-lreg-est="${esc(f.key)}" data-lreg-val="${esc(val)}" aria-pressed="${pressed}">${esc(lbl)}</button>`;
              }).join('');
            };
            const allOpts = [
              ['PROMOVIDO', 'Promovido'],
              ['PROMOVIDO EXCELENTE', 'Promovido excelente'],
              ['POSTERGADO', 'Postergado'],
              ['NO INCORPORADO', 'No incorporado'],
              ['RETIRADO', 'Retirado'],
              ['RETIRO ABANDONO', 'Retiro abandono'],
              ['RETIRO TRASLADO', 'Retiro traslado']
            ];
            const renderCellMenu = (f, colMatch, opciones, sufijoId) => {
              const popId = `lreg-pop-${sufijoId}`;
              const activo = colMatch ? f.clasif.col === colMatch : true;
              const txt = activo ? f.clasif.texto : '';
              const clsBadge = f.clasif.col === 'promovido' ? 'calif-obs-aprobado'
                : f.clasif.col === 'postergado' ? 'calif-obs-reprobado' : 'calif-obs-retirado';
              const inner = txt
                ? `<span class="calif-badge-obs ${clsBadge}">${esc(txt)}</span>`
                : `<span class="lreg-obs-empty">—</span>`;
              return `
                <button type="button" class="calif-obs-trigger lreg-obs-btn" popovertarget="${popId}" aria-label="Cambiar estado de ${esc(f.paterno)}">
                  ${inner}
                  <svg aria-hidden="true" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m4 6 4 4 4-4"/></svg>
                </button>
                <div id="${popId}" class="calif-obs-menu" popover role="group" onbeforetoggle="window.ubicarMenuObservacionCalif && window.ubicarMenuObservacionCalif(event, this)">
                  ${menuOpciones(f, opciones)}
                </div>
              `;
            };
            return `
          <div class="lreg-table-scroll">
            <table class="lreg-web-table">
              <thead>
                <tr>
                  <th colspan="4" class="lreg-th-nomina">NÓMINA DE PARTICIPANTES</th>
                  ${_state.incluirGenero ? '<th rowspan="2" class="th-sub-cat" style="width:62px">GÉNERO</th>' : ''}
                  <th rowspan="2" class="th-sub-cat" style="width:110px">C.I.</th>
                  <th colspan="3" class="lreg-th-docs">PRESENTACIÓN DE DOCUMENTOS</th>
                </tr>
                <tr>
                  <th class="th-sub-cat" style="width:46px">N°</th>
                  <th class="th-sub-cat">PATERNO</th>
                  <th class="th-sub-cat">MATERNO</th>
                  <th class="th-sub-cat">NOMBRES</th>
                  <th class="th-sub-cat" style="background:#14532d">PROMOVIDO</th>
                  <th class="th-sub-cat" style="background:#7f1d1d">POSTERGADO</th>
                  <th class="th-sub-cat" style="background:#334155">OBSERVACIÓN</th>
                </tr>
              </thead>
              <tbody>
                ${filasVisibles.length ? filasVisibles.map((f, i) => `
                  <tr data-lreg-row="${esc(f.key)}">
                    <td class="lreg-td-num">${i + 1}</td>
                    <td class="lreg-td-name">${esc(f.paterno)}</td>
                    <td class="lreg-td-name">${esc(f.materno)}</td>
                    <td class="lreg-td-name">${esc(f.nombres)}</td>
                    ${_state.incluirGenero ? `<td class="lreg-td-gen">${genInfo(f)}</td>` : ''}
                    <td class="lreg-td-ci">${esc(f.ci)}</td>
                    <td>${renderCellMenu(f, 'promovido', [['PROMOVIDO', 'Promovido'], ['PROMOVIDO EXCELENTE', 'Promovido excelente']], `d-p-${i}`)}</td>
                    <td>${renderCellMenu(f, 'postergado', [['POSTERGADO', 'Postergado']], `d-r-${i}`)}</td>
                    <td>${renderCellMenu(f, 'observacion', [['NO INCORPORADO', 'No incorporado'], ['RETIRADO', 'Retirado'], ['RETIRO ABANDONO', 'Retiro abandono'], ['RETIRO TRASLADO', 'Retiro traslado']], `d-o-${i}`)}</td>
                  </tr>
                `).join('') : `<tr><td colspan="${_state.incluirGenero ? 9 : 8}" style="text-align:center;padding:18px;color:#64748b">No hay estudiantes matriculados en este curso.</td></tr>`}
              </tbody>
            </table>
          </div>

          <div class="lreg-mobile-wrap">
            <table class="lreg-mobile-table">
              <thead>
                <tr>
                  <th style="width:1%;white-space:nowrap;background:#1e3a8a">N°</th>
                  <th style="background:#1e3a8a;text-align:left;padding-left:4px">ESTUDIANTES</th>
                  ${_state.incluirGenero ? '<th style="width:1%;white-space:nowrap;background:#1e3a8a">GÉN.</th>' : ''}
                  <th style="width:1%;white-space:nowrap;background:#1e3a8a">C.I.</th>
                  <th style="min-width:106px;background:#063b17">PRESENTACIÓN DE DOCS.</th>
                </tr>
              </thead>
              <tbody>
                ${filasVisibles.length ? filasVisibles.map((f, i) => `
                  <tr data-lreg-row="${esc(f.key)}">
                    <td class="lreg-mob-num">${i + 1}</td>
                    <td class="lreg-mob-est">${esc([f.paterno, f.materno, f.nombres].filter(Boolean).join(' '))}</td>
                    ${_state.incluirGenero ? `<td class="lreg-mob-gen">${genInfo(f)}</td>` : ''}
                    <td class="lreg-mob-ci">${esc(f.ci || '—')}</td>
                    <td class="lreg-mob-docs">${renderCellMenu(f, null, allOpts, `m-${i}`)}</td>
                  </tr>
                `).join('') : `<tr><td colspan="${_state.incluirGenero ? 5 : 4}" style="text-align:center;padding:18px;color:#64748b">No hay estudiantes matriculados en este curso.</td></tr>`}
              </tbody>
            </table>
          </div>`;
          })()}

        </div>
        <div id="lreg-dock-guardado" class="calif-dock-guardado" ${window._lregCambiosPendientes ? '' : 'hidden'}>
          <strong role="status">Cambios sin guardar</strong>
          <div>
            <button type="button" class="btn-calif" data-descartar-notas onclick="window._lregCambiosPendientes=false;document.getElementById('lreg-dock-guardado').hidden=true;">Descartar</button>
            <button type="button" class="btn-calif btn-calif-primary" onclick="window._lregCambiosPendientes=false;document.getElementById('lreg-dock-guardado').hidden=true;window.mostrarToastCalif?.('Lista de estudiantes guardada.', 'success');">Guardar</button>
          </div>
        </div>
      </div>
    `;

    const bind = (id, prop, resetPar) => {
      const el = _host.querySelector('#' + id);
      if (!el) return;
      el.onchange = () => {
        _state[prop] = el.value;
        if (resetPar) _state.paralelo = 'A';
        renderUI();
      };
    };
    bind('lreg-sel-area', 'areaKey', true);
    bind('lreg-sel-nivel', 'nivel', true);
    bind('lreg-sel-paralelo', 'paralelo', false);
    bind('lreg-sel-gestion', 'gestion', false);
    bind('lreg-sel-semestre', 'semestre', false);

    const chkGen = _host.querySelector('#lreg-chk-genero');
    if (chkGen) chkGen.onchange = () => {
      _state.incluirGenero = chkGen.checked;
      renderUI();
    };

    _host.querySelectorAll('[data-lreg-filter]').forEach(btn => {
      btn.onclick = () => {
        const f = btn.dataset.lregFilter || '';
        _state.filtroStat = (_state.filtroStat === f) ? '' : f;
        renderUI();
      };
    });

    _host.querySelectorAll('[data-lreg-row]').forEach(tr => {
      tr.onclick = () => {
        const k = tr.dataset.lregRow;
        _host.querySelectorAll('[data-lreg-row].lreg-row-active').forEach(r => r.classList.remove('lreg-row-active'));
        _host.querySelectorAll(`[data-lreg-row="${CSS.escape(k)}"]`).forEach(r => r.classList.add('lreg-row-active'));
      };
    });

    _host.querySelectorAll('.calif-obs-menu button[data-lreg-est]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const k = btn.dataset.lregEst;
        const val = btn.dataset.lregVal;
        btn.closest('.calif-obs-menu')?.hidePopover?.();
        const all = lsRead(STORAGE_OVERRIDES, {});
        if (!all[cursoKey()]) all[cursoKey()] = {};
        if (val === '__AUTO__') delete all[cursoKey()][k];
        else all[cursoKey()][k] = val;
        lsWrite(STORAGE_OVERRIDES, all);
        window._lregCambiosPendientes = true;
        renderUI();
      };
    });

    const inpH = _host.querySelector('#lreg-inp-hombres');
    const inpM = _host.querySelector('#lreg-inp-mujeres');
    const saveGender = () => {
      const all = lsRead(STORAGE_GENERO, {});
      all[cursoKey()] = {
        hombres: Math.max(0, parseInt(inpH?.value || '0', 10) || 0),
        mujeres: Math.max(0, parseInt(inpM?.value || '0', 10) || 0)
      };
      lsWrite(STORAGE_GENERO, all);
      window._lregCambiosPendientes = true;
      renderUI();
    };
    if (inpH) inpH.onchange = saveGender;
    if (inpM) inpM.onchange = saveGender;

    const btnReset = _host.querySelector('#lreg-btn-reset');
    if (btnReset) btnReset.onclick = () => {
      const all = lsRead(STORAGE_OVERRIDES, {});
      delete all[cursoKey()];
      lsWrite(STORAGE_OVERRIDES, all);
      const gen = lsRead(STORAGE_GENERO, {});
      delete gen[cursoKey()];
      lsWrite(STORAGE_GENERO, gen);
      renderUI();
    };

    const ejecutarListaDoc = (esPdf) => {
      if (_state.modoPanel !== 'director' || typeof window.abrirModalAlcanceImpresionDirector !== 'function') {
        return esPdf ? descargarPDFLista(datos, areaObj.nombre) : imprimirLista(datos, areaObj.nombre);
      }
      const ops = [
        { id: 'actual', label: 'Solo curso seleccionado', desc: `${areaObj.nombre} · ${_state.nivel} (Par. ${_state.paralelo})` },
        { id: 'carrera', label: `Todos los niveles de ${areaObj.nombre}`, desc: 'Incluye todos los niveles y paralelos de esta selección' },
        { id: 'tecnica', label: 'Toda el Área Técnica Tecnológica', desc: 'Todas las carreras técnicas y niveles con inscritos' },
        { id: 'humanistica', label: 'Toda el Área Educación Humanística', desc: 'Todas las materias y cursos con inscritos' },
        { id: 'general', label: 'Todo el CEA (General)', desc: 'Área Técnica y Humanística completas' }
      ];
      window.abrirModalAlcanceImpresionDirector('Lista de Estudiantes Registrados', esPdf, ops, (alc) => {
        if (alc === 'actual') {
          return esPdf ? descargarPDFLista(datos, areaObj.nombre) : imprimirLista(datos, areaObj.nombre);
        }
        const targetAreas = String(alc).startsWith('area:')
          ? areas.filter(a => a.key === String(alc).slice(5))
          : alc === 'carrera'
            ? [areaObj]
            : alc === 'tecnica'
              ? areas.filter(a => a.tipo === 'tecnica')
              : alc === 'humanistica'
                ? areas.filter(a => a.tipo === 'humanistica')
                : areas;
        const prevState = { areaKey: _state.areaKey, nivel: _state.nivel, paralelo: _state.paralelo };
        const paginasHtml = [];
        let primerDato = null;
        let primerAreaNombre = areaObj.nombre;
        try {
          targetAreas.forEach(ar => {
            getNiveles(ar.key).forEach(nv => {
              const pars = (typeof window.getParalelosDisponibles === 'function')
                ? window.getParalelosDisponibles(ar.key, nv, _state.gestion, _state.semestre)
                : ['A'];
              pars.forEach(pr => {
                _state.areaKey = ar.key;
                _state.nivel = nv;
                _state.paralelo = pr;
                const dCurso = obtenerDatosCurso();
                if (dCurso.filas.length) {
                  if (!primerDato) { primerDato = dCurso; primerAreaNombre = ar.nombre; }
                  paginasHtml.push(generarHTMLImpresion(dCurso, ar.nombre));
                }
              });
            });
          });
        } finally {
          _state.areaKey = prevState.areaKey;
          _state.nivel = prevState.nivel;
          _state.paralelo = prevState.paralelo;
        }
        if (!paginasHtml.length) {
          alert('No hay estudiantes registrados para el alcance seleccionado.');
          return;
        }
        if (esPdf) {
          if (typeof window.html2pdf === 'function') {
            const box = document.createElement('div');
            box.innerHTML = paginasHtml.join('<div style="page-break-after:always"></div>');
            window.html2pdf().set({
              margin: [10, 10, 10, 15],
              filename: `Lista_Registrados_${alc}_${_state.gestion}.pdf`,
              image: { type: 'jpeg', quality: 0.96 },
              html2canvas: { scale: 2, useCORS: true },
              jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' }
            }).from(box).save();
          } else {
            descargarPDFLista(primerDato, primerAreaNombre);
          }
        } else {
          imprimirHtmlDirectoLista(paginasHtml.join('<div style="page-break-after:always"></div>'));
        }
      });
    };

    const btnPrint = _host.querySelector('#lreg-btn-print');
    if (btnPrint) btnPrint.onclick = () => ejecutarListaDoc(false);

    const btnPdf = _host.querySelector('#lreg-btn-pdf');
    if (btnPdf) btnPdf.onclick = () => ejecutarListaDoc(true);
  }

  window.renderVistaListaRegistrados = function (container, modo = 'docente', opts = {}) {
    if (!container) return;
    _host = container;
    _state.modoPanel = modo;
    if (opts.areaKey) _state.areaKey = opts.areaKey;
    if (opts.gestion) _state.gestion = String(opts.gestion);
    if (opts.semestre) _state.semestre = String(opts.semestre);
    renderUI();
  };
})();
