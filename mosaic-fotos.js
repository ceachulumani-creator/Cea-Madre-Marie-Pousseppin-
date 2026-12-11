/* ═══════════════════════════════════════════════════════════════════════════
   MÓDULO: MOSAICO DE FOTOGRAFÍAS 4x4 CM PARA CERTIFICADOS (SIN PEGAMENTO)
   Genera vista previa, impresión directa y PDF vectorial exacto en Carta y Oficio.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const MATERIAS_HUM_FALLBACK = [
    { area: 'CIENCIAS NATURALES', clase: 'hum-cn' },
    { area: 'MATEMÁTICA Y ESTADÍSTICA', clase: 'hum-mat' },
    { area: 'CIENCIAS SOCIALES', clase: 'hum-cs' },
    { area: 'LENGUAJE Y LITERATURA', clase: 'hum-len' }
  ];

  const PAPER_CONFIG = {
    carta: {
      id: 'carta',
      nombre: 'Tamaño Carta',
      desc: '21.59 × 27.94 cm · 16 fotos/hoja (4×4)',
      wMm: 215.9,
      hMm: 279.4,
      cols: 4,
      rows: 4,
      perPage: 16
    },
    oficio: {
      id: 'oficio',
      nombre: 'Tamaño Oficio',
      desc: '21.59 × 33.00 cm · 20 fotos/hoja (4×5)',
      wMm: 215.9,
      hMm: 330.0,
      cols: 4,
      rows: 5,
      perPage: 20
    }
  };

  let _state = {
    modoPanel: 'docente', // 'docente' | 'director'
    modoSeleccion: 'automatico', // 'automatico' | 'manual'
    paper: 'carta', // 'carta' | 'oficio'
    filtroEstado: 'aprobados', // 'todos' | 'aprobados'
    areaKey: '',
    nivel: '__TODOS__',
    paralelo: '__TODOS__',
    gestion: '2026',
    semestre: 'Segundo Semestre',
    busquedaManual: '',
    seleccionadosMap: new Map(), // key -> studentObj
    extrasManuales: [] // nombres agregados manualmente
  };

  let _hostContainer = null;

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

  function getAreasDisponibles(modoPanel, docInfo) {
    const areasTec = lsRead('cea_areas_tec', typeof AREAS_TEC_DEFAULT !== 'undefined' ? AREAS_TEC_DEFAULT : []);
    const matsHum = typeof MATERIAS_HUMANISTICA !== 'undefined' ? MATERIAS_HUMANISTICA : MATERIAS_HUM_FALLBACK;

    const todas = [
      ...areasTec.map(a => ({ key: a.key, nombre: a.nombre, tipo: 'tecnica' })),
      ...matsHum.map(m => ({ key: m.clase, nombre: `Humanística · ${m.area}`, tipo: 'humanistica' }))
    ];

    if (modoPanel === 'docente' && docInfo && docInfo.areaKey) {
      const match = todas.find(a => a.key === docInfo.areaKey);
      if (match) return [match];
      return [{ key: docInfo.areaKey, nombre: docInfo.carrera || docInfo.areaKey, tipo: String(docInfo.areaKey).startsWith('hum-') ? 'humanistica' : 'tecnica' }];
    }
    return todas;
  }

  function getNivelesParaArea(areaKey) {
    const hum = (window.NIVELES_HUMANISTICA_OFICIALES || [
      { nivel: 'Aprendizajes Aplicados' },
      { nivel: 'Aprendizajes Complementarios' },
      { nivel: 'Aprendizajes Especializados' }
    ]).map(n => n.nivel || n);
    const tec = window.NIVELES_TECNICOS_OFICIALES || [
      'Técnico Básico', 'Técnico Auxiliar', 'Técnico Medio I', 'Técnico Medio II'
    ];
    if (areaKey === '__GENERAL__') return Array.from(new Set([...tec, ...hum]));
    if (areaKey === '__TECNICA__') return tec;
    if (areaKey === '__HUMANISTICA__' || String(areaKey).startsWith('hum-')) return hum;
    return tec;
  }

  function esAprobadoEst(est) {
    const manual = String(est.estadoManual || '').trim().toUpperCase();
    if (manual === 'APROBADO' || manual === 'PROMOVIDO' || manual === 'PROMOVIDO EXCELENTE') return true;
    if (manual === 'REPROBADO' || manual === 'POSTERGADO' || manual === 'RETIRADO') return false;
    return Number.isFinite(est.promedio) && est.promedio >= 51;
  }

  function nombreCompletoEst(est) {
    const pat = String(est.paterno || '').trim();
    const mat = String(est.materno || '').trim();
    const nom = String(est.nombres || est.nombre || '').trim();
    const unido = [pat, mat, nom].filter(Boolean).join(' ').trim();
    return (unido || est.nombreCompleto || 'ESTUDIANTE').toUpperCase();
  }

  function keyEst(est) {
    return String(est.ci || est.rude || nombreCompletoEst(est)).trim().toUpperCase();
  }

  function compararAlfabetico(a, b) {
    return nombreCompletoEst(a).localeCompare(nombreCompletoEst(b), 'es-BO', { sensitivity: 'base' }) ||
      String(a.ci || '').localeCompare(String(b.ci || ''));
  }

  function obtenerEstudiantesFiltrados() {
    const docInfo = (typeof window.obtenerDocenteLogueado === 'function')
      ? window.obtenerDocenteLogueado()
      : lsRead('cea_session', null);
    const areas = getAreasDisponibles(_state.modoPanel, docInfo);
    let targetKeys = [];
    if (_state.areaKey === '__GENERAL__') {
      targetKeys = areas.map(a => a.key);
    } else if (_state.areaKey === '__TECNICA__') {
      targetKeys = areas.filter(a => a.tipo === 'tecnica').map(a => a.key);
    } else if (_state.areaKey === '__HUMANISTICA__') {
      targetKeys = areas.filter(a => a.tipo === 'humanistica').map(a => a.key);
    } else if (_state.areaKey) {
      targetKeys = [_state.areaKey];
    }
    if (!targetKeys.length) return [];

    const mapa = new Map();
    for (const areaKey of targetKeys) {
      const nivelesBase = getNivelesParaArea(areaKey);
      const nivelesConsultar = (_state.nivel === '__TODOS__')
        ? nivelesBase
        : nivelesBase.filter(n => n === _state.nivel);

      for (const niv of nivelesConsultar) {
        let paralelos = ['A'];
        if (_state.paralelo === '__TODOS__') {
          paralelos = (typeof window.getParalelosDisponibles === 'function')
            ? window.getParalelosDisponibles(areaKey, niv, _state.gestion, _state.semestre)
            : ['A'];
        } else {
          paralelos = [_state.paralelo];
        }

        for (const par of paralelos) {
          if (typeof window.obtenerDatosCentralizadorNivel === 'function') {
            const datos = window.obtenerDatosCentralizadorNivel(areaKey, niv, _state.gestion, _state.semestre, par);
            if (datos && Array.isArray(datos.estudiantes)) {
              for (const est of datos.estudiantes) {
                const aprobado = esAprobadoEst(est);
                const k = `${keyEst(est)}__${niv}__${par}`;
                if (!mapa.has(k)) {
                  const aNom = areas.find(a => a.key === areaKey)?.nombre || '';
                  mapa.set(k, {
                    key: k,
                    areaKey,
                    areaNombre: aNom,
                    nombreCompleto: nombreCompletoEst(est),
                    paterno: est.paterno || '',
                    materno: est.materno || '',
                    nombres: est.nombres || '',
                    ci: est.ci || '',
                    nivel: niv,
                    paralelo: par,
                    promedio: est.promedio,
                    estadoManual: est.estadoManual || '',
                    aprobado
                  });
                }
              }
            }
          }
        }
      }
    }

    const lista = Array.from(mapa.values()).sort(compararAlfabetico);
    return lista;
  }

  function obtenerListaParaImprimir() {
    const base = obtenerEstudiantesFiltrados();
    if (_state.modoSeleccion === 'automatico') {
      return _state.filtroEstado === 'aprobados'
        ? base.filter(e => e.aprobado)
        : base;
    }
    // Modo manual: seleccionados del padrón + extras agregados manualmente
    const elegidos = base.filter(e => _state.seleccionadosMap.has(e.key));
    const extras = _state.extrasManuales.map((nom, idx) => ({
      key: `manual_extra_${idx}`,
      nombreCompleto: String(nom).trim().toUpperCase(),
      ci: '',
      nivel: _state.nivel === '__TODOS__' ? '' : _state.nivel,
      paralelo: _state.paralelo === '__TODOS__' ? '' : _state.paralelo,
      aprobado: true
    }));
    return [...elegidos, ...extras];
  }

  function chunkArray(arr, size) {
    const out = [];
    for (let i = 0; i < arr.length; i += size) {
      out.push(arr.slice(i, i + size));
    }
    return out;
  }

  function renderCardSVG() {
    // Caja de 44 x 44 mm. Líneas segmentadas verdes a 45° a 10 mm de cada esquina
    // para insertar fotografías físicas de 4x4 cm.
    return `
      <svg class="mosaic-card-cut-svg" viewBox="0 0 44 44" preserveAspectRatio="none" aria-hidden="true">
        <!-- Guía sutil interna 4x4 cm (40x40mm centrada en 44x44mm) -->
        <rect x="2" y="2" width="40" height="40" fill="none" stroke="#e2e8f0" stroke-width="0.25" stroke-dasharray="1.2 1.2"/>
        <!-- 4 líneas segmentadas verdes de corte en las esquinas -->
        <line x1="0" y1="10" x2="10" y2="0" stroke="#15803d" stroke-width="0.58" stroke-dasharray="1.6 1.0" stroke-linecap="round"/>
        <line x1="34" y1="0" x2="44" y2="10" stroke="#15803d" stroke-width="0.58" stroke-dasharray="1.6 1.0" stroke-linecap="round"/>
        <line x1="0" y1="34" x2="10" y2="44" stroke="#15803d" stroke-width="0.58" stroke-dasharray="1.6 1.0" stroke-linecap="round"/>
        <line x1="34" y1="44" x2="44" y2="34" stroke="#15803d" stroke-width="0.58" stroke-dasharray="1.6 1.0" stroke-linecap="round"/>
      </svg>
    `;
  }

  function getLogoSrc() {
    if (window.KARDEX_LOGO_BASE64) return window.KARDEX_LOGO_BASE64;
    return 'logo.png';
  }

  function generarHTMLHojas(lista, areaNombre) {
    const cfg = PAPER_CONFIG[_state.paper] || PAPER_CONFIG.carta;
    const paginas = chunkArray(lista, cfg.perPage);
    if (!paginas.length) return '';

    const nivelTxt = _state.nivel === '__TODOS__' ? 'TODOS LOS NIVELES' : String(_state.nivel).toUpperCase();
    const parTxt = (_state.paralelo && _state.paralelo !== '__TODOS__') ? ` · Paralelo ${_state.paralelo}` : '';
    const tituloMosaico = `MOSAICO - ${String(areaNombre || 'ESPECIALIDAD').toUpperCase()}`;
    const logoSrc = getLogoSrc();

    return paginas.map((grupo, idx) => `
      <div class="mosaic-sheet-outer">
        <section class="mosaic-sheet ${cfg.id}">
          <header class="mosaic-sheet-header">
            <div class="mosaic-sheet-top-row">
              <img src="${esc(logoSrc)}" alt="Logo CEA" class="mosaic-sheet-logo" onerror="this.style.display='none'">
              <div class="mosaic-sheet-center-head">
                <div class="mosaic-sheet-centro">CENTRO DE EDUCACIÓN ALTERNATIVA "MADRE MARIE POUSSEPÍN"</div>
                <div class="mosaic-sheet-title">${esc(tituloMosaico)}</div>
              </div>
              <div class="mosaic-sheet-page-info">Hoja ${idx + 1}/${paginas.length}</div>
            </div>
            <div class="mosaic-sheet-nivel-bar">
              <div class="mosaic-sheet-nivel">${esc(nivelTxt)}</div>
              <div class="mosaic-sheet-meta">
                Gestión ${esc(_state.gestion)} · ${esc(_state.semestre)}${esc(parTxt)}
              </div>
            </div>
          </header>

          <div class="mosaic-cards-grid">
            ${grupo.map(est => `
              <article class="mosaic-card">
                <div class="mosaic-card-header">
                  <div class="mosaic-card-name">${esc(est.nombreCompleto)}</div>
                </div>
                <div class="mosaic-card-photo-area">
                  ${renderCardSVG()}
                  <span class="mosaic-card-4x4-label">4 × 4 cm</span>
                </div>
              </article>
            `).join('')}
          </div>

          <div class="mosaic-sheet-footer">
            <span>CEA "Madre Marie Poussepín" · Chulumani · Registro Académico de Certificación</span>
            <span>Total en hoja: ${grupo.length} estudiante${grupo.length === 1 ? '' : 's'}</span>
          </div>
        </section>
      </div>
    `).join('');
  }

  /* ── GENERADOR PDF VECTORIAL PURO (EXACTO EN MILÍMETROS PARA CARTA Y OFICIO) ── */
  function crearPDFMosaico(lista, areaNombre) {
    const cfg = PAPER_CONFIG[_state.paper] || PAPER_CONFIG.carta;
    const paginas = chunkArray(lista, cfg.perPage);
    if (!paginas.length) throw new Error('No hay estudiantes seleccionados para generar el PDF.');

    const escala = 72 / 25.4;
    const num = n => Number(n).toFixed(2);
    const W = cfg.wMm;
    const H = cfg.hMm;

    const cp1252 = {
      '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137,
      'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149,
      '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159
    };

    function literal(valor) {
      let salida = '';
      for (const c of String(valor ?? '').normalize('NFC').replace(/[\r\n\t]+/g, ' ')) {
        let codigo = c.codePointAt(0);
        if (codigo > 255) codigo = cp1252[c] || c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').charCodeAt(0);
        if (codigo > 255 || codigo < 32) codigo = 63;
        salida += codigo > 126
          ? '\\' + codigo.toString(8).padStart(3, '0')
          : /[()\\]/.test(String.fromCharCode(codigo)) ? '\\' + String.fromCharCode(codigo) : String.fromCharCode(codigo);
      }
      return '(' + salida + ')';
    }

    const rgb = hex => hex.replace('#', '').match(/../g).map(v => num(parseInt(v, 16) / 255)).join(' ');
    const anchoTexto = (t, pt) => {
      let w = 0;
      for (const c of String(t)) w += /[ilI.,'!:;| ]/.test(c) ? 0.29 : /[MW@%]/.test(c) ? 0.9 : /[A-ZÁÉÍÓÚÑ]/.test(c) ? 0.68 : 0.56;
      return w * pt / escala;
    };

    function dividir(texto, anchoMaxMm, pt) {
      const lineas = [];
      let linea = '';
      for (const pal of String(texto || '').split(/\s+/).filter(Boolean)) {
        if (linea && anchoTexto(linea + ' ' + pal, pt) > anchoMaxMm) {
          lineas.push(linea);
          linea = '';
        }
        if (anchoTexto(pal, pt) > anchoMaxMm) {
          for (const ch of pal) {
            if (anchoTexto(linea + ch, pt) > anchoMaxMm && linea) {
              lineas.push(linea);
              linea = '';
            }
            linea += ch;
          }
        } else {
          linea += (linea ? ' ' : '') + pal;
        }
      }
      if (linea || !lineas.length) lineas.push(linea);
      return lineas;
    }

    const nivelTxt = _state.nivel === '__TODOS__' ? 'Todos los Niveles' : _state.nivel;
    const parTxt = _state.paralelo === '__TODOS__' ? 'Todos los Paralelos' : `Paralelo ${_state.paralelo}`;
    const tituloMosaico = `MOSAICO - ${String(areaNombre || 'ESPECIALIDAD').toUpperCase()}`;

    const pdfPaginas = [];

    paginas.forEach((grupo, pageIdx) => {
      const cmds = [];
      const rectFill = (x, top, w, h, hex) => {
        cmds.push(`${rgb(hex)} rg ${num(x * escala)} ${num((H - top - h) * escala)} ${num(w * escala)} ${num(h * escala)} re f`);
      };
      const rectStroke = (x, top, w, h, hex, lw = 0.35) => {
        cmds.push(`${num(lw * escala)} w ${rgb(hex)} RG ${num(x * escala)} ${num((H - top - h) * escala)} ${num(w * escala)} ${num(h * escala)} re S`);
      };
      const line = (x1, y1, x2, y2, hex, lw = 0.5, dash = '') => {
        cmds.push(`q ${dash ? dash + ' d ' : ''}${num(lw * escala)} w 1 J ${rgb(hex)} RG ${num(x1 * escala)} ${num((H - y1) * escala)} m ${num(x2 * escala)} ${num((H - y2) * escala)} l S Q`);
      };
      const text = (val, x, top, pt = 8, bold = false, hex = '#0f172a') => {
        cmds.push(`BT /${bold ? 'F2' : 'F1'} ${pt} Tf ${rgb(hex)} rg 1 0 0 1 ${num(x * escala)} ${num((H - top) * escala)} Tm ${literal(val)} Tj ET`);
      };

      // Encabezado de hoja
      text(tituloMosaico, 10, 12.8, 12.5, true, '#063b17');
      text(`${nivelTxt} · ${parTxt} · Gestión ${_state.gestion} (${_state.semestre})`, 10, 17.3, 7.5, false, '#334155');
      text(`${cfg.nombre} · Hoja ${pageIdx + 1} de ${paginas.length}`, W - 52, 14.5, 7.5, true, '#1e293b');
      rectFill(10, 19.5, W - 20, 0.6, '#14532d');

      // Grilla de tarjetas 44 x 54 mm (4 columnas)
      const marginX = 10;
      const cardW = 44;
      const cardH = 54;
      const headerH = 10;
      const photoH = 44;
      const usableW = W - 2 * marginX;
      const gapX = (usableW - cfg.cols * cardW) / (cfg.cols - 1);
      const startY = 23.5;
      const gapY = cfg.id === 'oficio' ? 4.2 : 4.2;

      grupo.forEach((est, i) => {
        const col = i % cfg.cols;
        const row = Math.floor(i / cfg.cols);
        const cx = marginX + col * (cardW + gapX);
        const cy = startY + row * (cardH + gapY);

        // Fondo de cabecera + borde verde superior
        rectFill(cx, cy, cardW, headerH, '#f1f5f9');
        rectFill(cx, cy, cardW, 1.1, '#14532d');
        line(cx, cy + headerH, cx + cardW, cy + headerH, '#94a3b8', 0.25);

        // Nombre del estudiante centrado (máx 2 líneas)
        let pt = 7.3;
        let lineas = dividir(est.nombreCompleto, cardW - 2.6, pt);
        while (lineas.length * pt * 0.45 > headerH - 1.5 && pt > 1) {
          pt -= 0.25;
          lineas = dividir(est.nombreCompleto, cardW - 2.6, pt);
        }
        const totalTxtH = lineas.length * (pt * 0.42);
        const baseTop = cy + 1.1 + ((headerH - 1.1 - totalTxtH) / 2) + (pt * 0.34);
        lineas.forEach((ln, li) => {
          const wLn = anchoTexto(ln, pt);
          const tx = cx + Math.max(1.2, (cardW - wLn) / 2);
          text(ln, tx, baseTop + li * (pt * 0.45), pt, true, '#0f172a');
        });

        // Área de foto 44 x 44 mm
        const py = cy + headerH;

        // Guía sutil interna 40 x 40 mm centrada
        cmds.push(`q [1.2 1.2] 0 d ${num(0.22 * escala)} w ${rgb('#e2e8f0')} RG ${num((cx + 2) * escala)} ${num((H - (py + 2) - 40) * escala)} ${num(40 * escala)} ${num(40 * escala)} re S Q`);

        // Etiqueta central sutil 4 x 4 cm
        const lbl = '4 x 4 cm';
        const wLbl = anchoTexto(lbl, 6.5);
        text(lbl, cx + (cardW - wLbl) / 2, py + photoH / 2 + 1, 6.5, true, '#cbd5e1');

        // 4 líneas segmentadas verdes de corte en las esquinas (10 mm)
        const cutDash = '[4.5 2.8] 0';
        line(cx, py + 10, cx + 10, py, '#15803d', 0.58, cutDash);
        line(cx + cardW - 10, py, cx + cardW, py + 10, '#15803d', 0.58, cutDash);
        line(cx, py + photoH - 10, cx + 10, py + photoH, '#15803d', 0.58, cutDash);
        line(cx + cardW - 10, py + photoH, cx + cardW, py + photoH - 10, '#15803d', 0.58, cutDash);

        // Borde exterior de la tarjeta
        rectStroke(cx, cy, cardW, cardH, '#334155', 0.35);
      });

      // Pie de página formal académico
      line(10, H - 10.5, W - 10, H - 10.5, '#cbd5e1', 0.25);
      text('CEA Madre Marie Poussepín · Registro Académico de Certificación', 10, H - 6.5, 6.5, false, '#64748b');
      const totTxt = `Total en hoja: ${grupo.length} estudiante${grupo.length === 1 ? '' : 's'}`;
      text(totTxt, W - 10 - anchoTexto(totTxt, 6.5), H - 6.5, 6.5, false, '#64748b');

      pdfPaginas.push(cmds);
    });

    const wPt = num(W * escala);
    const hPt = num(H * escala);
    const objetos = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      `<< /Type /Pages /Count ${pdfPaginas.length} /Kids [${pdfPaginas.map((_, i) => (5 + i * 2) + ' 0 R').join(' ')}] >>`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
    ];
    pdfPaginas.forEach((p, i) => {
      const contenido = p.join('\n');
      objetos.push(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`,
        `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`
      );
    });
    const infoIdx = objetos.length + 1;
    objetos.push(`<< /Title ${literal('Mosaico Fotografías 4x4 - ' + areaNombre)} /Author ${literal('CEA Madre Marie Poussepín')} >>`);

    let pdf = '%PDF-1.4\n';
    const pos = [0];
    objetos.forEach((obj, i) => {
      pos.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n` +
      pos.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') +
      `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info ${infoIdx} 0 R >>\nstartxref\n${xref}\n%%EOF`;

    return new Blob([pdf], { type: 'application/pdf' });
  }

  function imprimirMosaico(lista, areaNombre, htmlPrebuilt = '') {
    if (!htmlPrebuilt && !lista.length) {
      alert('No hay estudiantes seleccionados para imprimir.');
      return;
    }
    const cfg = PAPER_CONFIG[_state.paper] || PAPER_CONFIG.carta;
    const htmlHojas = htmlPrebuilt || generarHTMLHojas(lista, areaNombre);

    document.querySelectorAll('iframe.mosaic-print-frame').forEach(f => f.remove());
    const frame = document.createElement('iframe');
    frame.className = 'mosaic-print-frame';
    frame.style.cssText = 'position:fixed;left:-12000px;top:0;width:220mm;height:340mm;border:0;';

    frame.onload = () => {
      try {
        frame.contentWindow.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 100), { once: true });
        frame.contentWindow.focus();
        frame.contentWindow.print();
      } catch (e) {
        alert('No se pudo abrir el diálogo de impresión. Usa el botón "Descargar PDF".');
      }
    };

    const baseHref = esc(document.baseURI);
    frame.srcdoc = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Mosaico de Fotografías 4x4 cm</title>
  <base href="${baseHref}">
  <link rel="stylesheet" href="mosaic-fotos.css?v=7">
  <style>
    @page { size: ${cfg.wMm}mm ${cfg.hMm}mm; margin: 0; }
    html, body { margin: 0; padding: 0; background: #ffffff; font-family: 'Lexend', 'Inter', system-ui, sans-serif; }
    .mosaic-sheet-outer { display: block; page-break-after: always; break-after: page; }
    .mosaic-sheet-outer:last-child { page-break-after: auto; break-after: auto; }
    .mosaic-sheet { box-shadow: none !important; margin: 0 !important; transform: none !important; }
  </style>
</head>
<body>${htmlHojas}</body>
</html>`;
    document.body.appendChild(frame);
  }

  /* ── GENERADOR PDF DE ALTA RESOLUCIÓN VÍA CANVAS (IDÉNTICO A IMPRESIÓN, NUNCA EN BLANCO) ── */
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function wrapCanvasText(ctx, text, maxW) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line || !lines.length) lines.push(line);
    return lines;
  }

  function buildPdfFromJpegs(jpegs, wMm, hMm) {
    const ptPerMm = 72 / 25.4;
    const wPt = (wMm * ptPerMm).toFixed(2);
    const hPt = (hMm * ptPerMm).toFixed(2);
    const enc = new TextEncoder();
    const chunks = [];
    const offsets = [0];
    let length = 0;

    const pushBytes = (bytes) => {
      chunks.push(bytes);
      length += bytes.length;
    };
    const pushStr = (s) => pushBytes(enc.encode(s));

    pushStr('%PDF-1.4\n');
    const objCount = 2 + jpegs.length * 3;
    const pageIds = [];
    for (let i = 0; i < jpegs.length; i++) pageIds.push((3 + i * 3) + ' 0 R');

    const addObj = (id, bodyParts) => {
      offsets[id] = length;
      pushStr(`${id} 0 obj\n`);
      for (const part of bodyParts) {
        if (typeof part === 'string') pushStr(part);
        else pushBytes(part);
      }
      pushStr('\nendobj\n');
    };

    addObj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    addObj(2, [`<< /Type /Pages /Count ${jpegs.length} /Kids [${pageIds.join(' ')}] >>`]);

    jpegs.forEach((jpg, i) => {
      const pageId = 3 + i * 3;
      const imgId = pageId + 1;
      const contId = pageId + 2;
      const streamCmd = `q ${wPt} 0 0 ${hPt} 0 0 cm /Im${i} Do Q`;

      addObj(pageId, [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im${i} ${imgId} 0 R >> >> /Contents ${contId} 0 R >>`
      ]);
      addObj(imgId, [
        `<< /Type /XObject /Subtype /Image /Width ${jpg.width} /Height ${jpg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.bytes.length} >>\nstream\n`,
        jpg.bytes,
        '\nendstream'
      ]);
      addObj(contId, [
        `<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}\nendstream`
      ]);
    });

    const xrefPos = length;
    pushStr(`xref\n0 ${objCount + 1}\n0000000000 65535 f \n`);
    for (let id = 1; id <= objCount; id++) {
      pushStr(String(offsets[id]).padStart(10, '0') + ' 00000 n \n');
    }
    pushStr(`trailer\n<< /Size ${objCount + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  async function descargarPDFMosaico(lista, areaNombre) {
    if (!lista.length) {
      alert('No hay estudiantes seleccionados para generar el PDF.');
      return;
    }
    const cfg = PAPER_CONFIG[_state.paper] || PAPER_CONFIG.carta;
    const paginas = chunkArray(lista, cfg.perPage);
    const nombreArchivo = `Mosaico_Fotos_4x4_${areaNombre}_${cfg.id}_${_state.gestion}.pdf`
      .replace(/[^a-zA-Z0-9_\-]+/g, '_');

    const btnPdf = _hostContainer?.querySelector('#mosaic-btn-pdf');
    const textoOrig = btnPdf ? btnPdf.innerHTML : '';
    if (btnPdf) {
      btnPdf.disabled = true;
      btnPdf.textContent = 'Generando PDF...';
    }

    try {
      if (document.fonts && document.fonts.ready) {
        await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2000))]);
      }

      const logoImg = await new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = getLogoSrc();
      });

      const pxPerMm = 12; // ~305 DPI alta nitidez para impresión y lectura
      const W = cfg.wMm;
      const H = cfg.hMm;
      const nivelTxt = _state.nivel === '__TODOS__' ? 'TODOS LOS NIVELES' : String(_state.nivel).toUpperCase();
      const parTxt = (_state.paralelo && _state.paralelo !== '__TODOS__') ? ` · Paralelo ${_state.paralelo}` : '';
      const tituloMosaico = `MOSAICO - ${String(areaNombre || 'ESPECIALIDAD').toUpperCase()}`;
      const fontFam = 'Lexend, Inter, system-ui, sans-serif';

      const jpegs = [];
      for (let pageIdx = 0; pageIdx < paginas.length; pageIdx++) {
        const grupo = paginas[pageIdx];
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(W * pxPerMm);
        canvas.height = Math.round(H * pxPerMm);
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.scale(pxPerMm, pxPerMm);

        // Fondo blanco
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);

        // Logo a la izquierda
        if (logoImg) {
          ctx.drawImage(logoImg, 10, 6.5, 12, 12);
        }

        // Hoja X/N a la derecha
        ctx.fillStyle = '#334155';
        ctx.font = `700 2.5px ${fontFam}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(`Hoja ${pageIdx + 1}/${paginas.length}`, W - 10, 6.5);

        // Centro: nombre institución + título centrado en negrita
        ctx.textAlign = 'center';
        ctx.fillStyle = '#334155';
        ctx.font = `700 2.5px ${fontFam}`;
        ctx.fillText('CENTRO DE EDUCACIÓN ALTERNATIVA "MADRE MARIE POUSSEPÍN"', W / 2, 7.2);

        ctx.fillStyle = '#063b17';
        ctx.font = `900 4.6px ${fontFam}`;
        ctx.fillText(tituloMosaico, W / 2, 11.2);

        // Línea divisoria sutil debajo de MOSAICO - ...
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.35;
        ctx.beginPath();
        ctx.moveTo(10, 19.2);
        ctx.lineTo(W - 10, 19.2);
        ctx.stroke();

        // Nivel / Curso centrado en negrita del mismo tamaño + gestión/semestre
        ctx.fillStyle = '#0f172a';
        ctx.font = `900 4.6px ${fontFam}`;
        ctx.fillText(nivelTxt, W / 2, 20.8);

        ctx.fillStyle = '#475569';
        ctx.font = `600 2.5px ${fontFam}`;
        ctx.fillText(`Gestión ${_state.gestion} · ${_state.semestre}${parTxt}`, W / 2, 26.2);

        // Grilla de tarjetas 44 x 54 mm (4 columnas)
        const marginX = 10;
        const cardW = 44;
        const cardH = 54;
        const headerH = 10;
        const photoH = 44;
        const usableW = W - 2 * marginX;
        const gapX = (usableW - cfg.cols * cardW) / (cfg.cols - 1);
        const startY = 30.5;
        const gapY = cfg.id === 'oficio' ? 1.8 : 2.4;

        grupo.forEach((est, i) => {
          const col = i % cfg.cols;
          const row = Math.floor(i / cfg.cols);
          const cx = marginX + col * (cardW + gapX);
          const cy = startY + row * (cardH + gapY);

          ctx.save();
          roundRectPath(ctx, cx, cy, cardW, cardH, 1.6);
          ctx.clip();

          // Cabecera de tarjeta
          ctx.fillStyle = '#f1f5f9';
          ctx.fillRect(cx, cy, cardW, headerH);
          ctx.fillStyle = '#14532d';
          ctx.fillRect(cx, cy, cardW, 1.1);

          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 0.3;
          ctx.beginPath();
          ctx.moveTo(cx, cy + headerH);
          ctx.lineTo(cx + cardW, cy + headerH);
          ctx.stroke();

          // Nombre del estudiante
          ctx.fillStyle = '#0f172a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          let fSize = 2.65;
          ctx.font = `800 ${fSize}px ${fontFam}`;
          let lines = wrapCanvasText(ctx, est.nombreCompleto, cardW - 3);
          while (lines.length * fSize * 1.18 > headerH - 1.5 && fSize > 0.5) {
            fSize -= 0.1;
            ctx.font = `800 ${fSize}px ${fontFam}`;
            lines = wrapCanvasText(ctx, est.nombreCompleto, cardW - 3);
          }
          const lineH = fSize * 1.18;
          const midY = cy + 1.1 + (headerH - 1.1) / 2;
          lines.forEach((linea, j) => ctx.fillText(linea, cx + cardW / 2, midY + (j - (lines.length - 1) / 2) * lineH, cardW - 3));

          // Área de foto 44 x 44 mm
          const py = cy + headerH;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx, py, cardW, photoH);

          // Guía sutil interna 4x4 cm (40 x 40 mm)
          ctx.save();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 0.25;
          ctx.setLineDash([1.2, 1.2]);
          ctx.strokeRect(cx + 2, py + 2, 40, 40);
          ctx.restore();

          // Etiqueta central 4 x 4 cm
          ctx.fillStyle = '#cbd5e1';
          ctx.font = `700 2.3px ${fontFam}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('4 × 4 cm', cx + cardW / 2, py + photoH / 2);

          // 4 líneas segmentadas verdes de corte en las esquinas
          ctx.save();
          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 0.58;
          ctx.lineCap = 'round';
          ctx.setLineDash([1.6, 1.0]);
          const corners = [
            [cx, py + 10, cx + 10, py],
            [cx + cardW - 10, py, cx + cardW, py + 10],
            [cx, py + photoH - 10, cx + 10, py + photoH],
            [cx + cardW - 10, py + photoH, cx + cardW, py + photoH - 10]
          ];
          corners.forEach(([x1, y1, x2, y2]) => {
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          });
          ctx.restore();

          ctx.restore();

          // Borde exterior redondeado de la tarjeta
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 0.35;
          roundRectPath(ctx, cx, cy, cardW, cardH, 1.6);
          ctx.stroke();
        });

        // Pie de página formal
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.4;
        ctx.beginPath();
        ctx.moveTo(10, H - 12);
        ctx.lineTo(W - 10, H - 12);
        ctx.stroke();

        ctx.fillStyle = '#1e293b';
        ctx.font = `700 2.6px ${fontFam}`;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        ctx.fillText('CEA "Madre Marie Poussepín" · Chulumani · Registro Académico de Certificación', 10, H - 9.8);
        ctx.textAlign = 'right';
        ctx.fillText(`Total en hoja: ${grupo.length} estudiante${grupo.length === 1 ? '' : 's'}`, W - 10, H - 9.8);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.99);
        const b64 = dataUrl.split(',')[1];
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j);
        jpegs.push({ width: canvas.width, height: canvas.height, bytes });
      }

      const blob = buildPdfFromJpegs(jpegs, W, H);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nombreArchivo;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
      }, 1500);
    } catch (err) {
      console.error('Error generando PDF de mosaico:', err);
      alert('No se pudo descargar el PDF directamente. Se abrirá el diálogo de impresión.');
      imprimirMosaico(lista, areaNombre);
    } finally {
      window.limpiarCeaPrintFx?.();
      if (btnPdf) {
        btnPdf.disabled = false;
        btnPdf.innerHTML = textoOrig;
      }
    }
  }

  function ajustarEscalaMovil() {
    if (!_hostContainer) return;
    const sheets = _hostContainer.querySelectorAll('.mosaic-sheet');
    if (!sheets.length) return;
    const isMobile = window.innerWidth <= 900;
    sheets.forEach(sheet => {
      const outer = sheet.parentElement;
      if (!isMobile) {
        sheet.style.transform = '';
        if (outer) outer.style.height = '';
        return;
      }
      const availW = Math.max(240, (_hostContainer.querySelector('.mosaic-preview-stage')?.clientWidth || window.innerWidth - 32) - 20);
      const sheetW = sheet.offsetWidth || 816;
      const sheetH = sheet.offsetHeight || 1056;
      const scale = Math.min(1, availW / sheetW);
      sheet.style.transform = `scale(${scale.toFixed(3)})`;
      if (outer) outer.style.height = `${Math.ceil(sheetH * scale)}px`;
    });
  }

  function renderUI() {
    if (!_hostContainer) return;

    const docInfo = (typeof window.obtenerDocenteLogueado === 'function')
      ? window.obtenerDocenteLogueado()
      : lsRead('cea_session', null);
    const areas = getAreasDisponibles(_state.modoPanel, docInfo);
    const especiales = ['__GENERAL__', '__TECNICA__', '__HUMANISTICA__'];
    if (!areas.some(a => a.key === _state.areaKey) && !(areas.length > 1 && especiales.includes(_state.areaKey))) {
      _state.areaKey = areas[0]?.key || '';
    }
    const tecAreas = areas.filter(a => a.tipo === 'tecnica');
    const humAreas = areas.filter(a => a.tipo === 'humanistica');
    const areaObj = _state.areaKey === '__GENERAL__'
      ? { key: '__GENERAL__', nombre: 'General (Todo el CEA)' }
      : _state.areaKey === '__TECNICA__'
        ? { key: '__TECNICA__', nombre: 'Área Técnica Tecnológica' }
        : _state.areaKey === '__HUMANISTICA__'
          ? { key: '__HUMANISTICA__', nombre: 'Área Educación Humanística' }
          : (areas.find(a => a.key === _state.areaKey) || { key: '', nombre: 'Especialidad' });
    const opcionesAreaHtml = `
      <option value="__GENERAL__" ${_state.areaKey === '__GENERAL__' ? 'selected' : ''}>General</option>
      ${tecAreas.length ? `<optgroup label="Área Técnica">
        <option value="__TECNICA__" ${_state.areaKey === '__TECNICA__' ? 'selected' : ''}>Área Técnica (Todas)</option>
        ${tecAreas.map(a => `<option value="${esc(a.key)}" ${a.key === _state.areaKey ? 'selected' : ''}>${esc(a.nombre)}</option>`).join('')}
      </optgroup>` : ''}
      ${humAreas.length ? `<optgroup label="Área Humanística">
        <option value="__HUMANISTICA__" ${_state.areaKey === '__HUMANISTICA__' ? 'selected' : ''}>Área Humanística (Todas)</option>
        ${humAreas.map(a => `<option value="${esc(a.key)}" ${a.key === _state.areaKey ? 'selected' : ''}>${esc(a.nombre.replace(/^Humanística\s*·\s*/i, ''))}</option>`).join('')}
      </optgroup>` : ''}
    `;
    const niveles = getNivelesParaArea(_state.areaKey);
    const gestiones = (typeof window.getGestionesDisponibles === 'function')
      ? window.getGestionesDisponibles()
      : ['2026', '2025'];

    let paralelosOpts = ['A'];
    if (_state.nivel !== '__TODOS__' && typeof window.getParalelosDisponibles === 'function') {
      paralelosOpts = window.getParalelosDisponibles(_state.areaKey, _state.nivel, _state.gestion, _state.semestre);
    } else {
      paralelosOpts = ['A', 'B', 'C'];
    }

    const todosEst = obtenerEstudiantesFiltrados();
    const listaImprimir = obtenerListaParaImprimir();
    const cfg = PAPER_CONFIG[_state.paper] || PAPER_CONFIG.carta;
    const numHojas = Math.ceil(listaImprimir.length / cfg.perPage);

    const q = _state.busquedaManual.trim().toUpperCase();
    const estManualFiltrados = q
      ? todosEst.filter(e => e.nombreCompleto.includes(q) || String(e.ci).includes(q))
      : todosEst;

    _hostContainer.innerHTML = `
      <div class="mosaic-wrap">
        <template class="calif-acciones-superiores">
          <div class="calif-topbar-selects">
            ${areas.length > 1 ? `
            <select class="calif-filter-select calif-topbar-select" aria-label="Área o Especialidad" onchange="const s=document.getElementById('mosaic-sel-area');if(s){s.value=this.value;s.dispatchEvent(new Event('change'));}">
              ${opcionesAreaHtml}
            </select>` : ''}
            <select class="calif-filter-select calif-topbar-select" aria-label="Nivel" onchange="const s=document.getElementById('mosaic-sel-nivel');if(s){s.value=this.value;s.dispatchEvent(new Event('change'));}">
              <option value="__TODOS__" ${_state.nivel === '__TODOS__' ? 'selected' : ''}>Todos los Niveles</option>
              ${niveles.map(n => `<option value="${esc(n)}" ${n === _state.nivel ? 'selected' : ''}>${esc(n)}</option>`).join('')}
            </select>
            <select class="calif-filter-select calif-topbar-select calif-topbar-select-par" aria-label="Paralelo" onchange="const s=document.getElementById('mosaic-sel-paralelo');if(s){s.value=this.value;s.dispatchEvent(new Event('change'));}">
              <option value="__TODOS__" ${_state.paralelo === '__TODOS__' ? 'selected' : ''}>Todos los Paralelos</option>
              ${paralelosOpts.map(p => `<option value="${esc(p)}" ${p === _state.paralelo ? 'selected' : ''}>Paralelo ${esc(p)}</option>`).join('')}
            </select>
            ${_state.modoSeleccion === 'automatico' ? `
              <select class="calif-filter-select calif-topbar-select" aria-label="Estudiantes a incluir" onchange="const s=document.getElementById('mosaic-sel-estado');if(s){s.value=this.value;s.dispatchEvent(new Event('change'));}">
                <option value="aprobados" ${_state.filtroEstado === 'aprobados' ? 'selected' : ''}>Solo Aprobados (Orden Alfabético)</option>
                <option value="todos" ${_state.filtroEstado === 'todos' ? 'selected' : ''}>Todos los Estudiantes del Curso</option>
              </select>
            ` : ''}
          </div>
          <div class="calif-estado-planilla"></div>
          <button type="button" class="btn-calif btn-calif-secondary btn-topbar-pdf" ${_state.modoPanel === 'director' ? 'data-no-print-fx="1"' : ''} ${listaImprimir.length ? '' : 'hidden'} onclick="document.getElementById('mosaic-btn-pdf')?.click()"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> PDF</button>
          <button type="button" class="btn-calif btn-calif-secondary btn-topbar-imprimir" ${_state.modoPanel === 'director' ? 'data-no-print-fx="1"' : ''} ${listaImprimir.length ? '' : 'hidden'} onclick="document.getElementById('mosaic-btn-imprimir')?.click()"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg> Imprimir</button>
        </template>

        <div class="mosaic-controls-card">
          <div class="mosaic-mode-tabs">
            <button type="button" class="mosaic-mode-btn ${_state.modoSeleccion === 'automatico' ? 'active' : ''}" data-mosaic-mode="automatico">
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2l3 7h7l-5.5 4.2 2 7L12 16l-6.5 4.2 2-7L2 9h7z"/></svg>
              Automático (Por Nivel / Curso)
            </button>
            <button type="button" class="mosaic-mode-btn ${_state.modoSeleccion === 'manual' ? 'active' : ''}" data-mosaic-mode="manual">
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
              Selección Manual de Estudiantes
            </button>
          </div>

          <div class="mosaic-grid-filters" hidden>
            ${areas.length > 1 ? `
            <div class="mosaic-field">
              <label>Carrera / Especialidad</label>
              <select id="mosaic-sel-area">
                ${opcionesAreaHtml}
              </select>
            </div>` : ''}
            <div hidden>
              <select id="mosaic-sel-nivel">
                <option value="__TODOS__" ${_state.nivel === '__TODOS__' ? 'selected' : ''}>Todos los Niveles</option>
                ${niveles.map(n => `<option value="${esc(n)}" ${n === _state.nivel ? 'selected' : ''}>${esc(n)}</option>`).join('')}
              </select>
              <select id="mosaic-sel-paralelo">
                <option value="__TODOS__" ${_state.paralelo === '__TODOS__' ? 'selected' : ''}>Todos los Paralelos</option>
                ${paralelosOpts.map(p => `<option value="${esc(p)}" ${p === _state.paralelo ? 'selected' : ''}>Paralelo ${esc(p)}</option>`).join('')}
              </select>
              <select id="mosaic-sel-gestion">
                ${gestiones.map(g => `<option value="${esc(g)}" ${String(g) === String(_state.gestion) ? 'selected' : ''}>${esc(g)}</option>`).join('')}
              </select>
              <select id="mosaic-sel-semestre">
                ${['Primer Semestre', 'Segundo Semestre'].map(s => `<option value="${esc(s)}" ${s === _state.semestre ? 'selected' : ''}>${esc(s)}</option>`).join('')}
              </select>
              <select id="mosaic-sel-estado">
                <option value="aprobados" ${_state.filtroEstado === 'aprobados' ? 'selected' : ''}>Solo Aprobados (Orden Alfabético)</option>
                <option value="todos" ${_state.filtroEstado === 'todos' ? 'selected' : ''}>Todos los Estudiantes del Curso</option>
              </select>
            </div>
          </div>

          ${_state.modoSeleccion === 'manual' ? `
          <div class="mosaic-manual-box">
            <div class="mosaic-manual-toolbar">
              <input type="text" id="mosaic-manual-search" value="${esc(_state.busquedaManual)}" placeholder="Buscar estudiante por nombre o C.I..." style="flex:1 1 220px;padding:8px 11px;border-radius:8px;border:1.5px solid #cbd5e1;font-size:0.84rem;">
              <div class="mosaic-manual-btns">
                <button type="button" class="mosaic-mini-btn" id="mosaic-btn-sel-aprobados">Solo Aprobados</button>
                <button type="button" class="mosaic-mini-btn" id="mosaic-btn-sel-todos">Seleccionar Todos</button>
                <button type="button" class="mosaic-mini-btn" id="mosaic-btn-sel-limpiar">Limpiar</button>
              </div>
            </div>
            <div class="mosaic-manual-list">
              ${estManualFiltrados.length ? estManualFiltrados.map(e => {
                const checked = _state.seleccionadosMap.has(e.key);
                return `
                  <label class="mosaic-student-item ${checked ? 'selected' : ''}">
                    <input type="checkbox" data-mosaic-check="${esc(e.key)}" ${checked ? 'checked' : ''}>
                    <div class="mosaic-student-meta">
                      <div class="mosaic-student-name" title="${esc(e.nombreCompleto)}">${esc(e.nombreCompleto)}</div>
                      <div class="mosaic-student-sub">
                        <span>${esc(e.nivel)} · ${esc(e.paralelo)}</span>
                        <span class="mosaic-status-pill ${e.aprobado ? 'aprobado' : 'otro'}">${e.aprobado ? 'Aprobado' : (Number.isFinite(e.promedio) ? `Prom: ${e.promedio}` : 'Pendiente')}</span>
                      </div>
                    </div>
                  </label>
                `;
              }).join('') : `<div style="grid-column:1/-1;text-align:center;padding:18px;color:#64748b;font-size:0.85rem;">No se encontraron estudiantes en este filtro.</div>`}
            </div>
            <div class="mosaic-manual-add-row">
              <input type="text" id="mosaic-extra-input" placeholder="¿Falta alguien? Escribe APELLIDOS Y NOMBRES para agregarlo manualmente...">
              <button type="button" class="mosaic-mini-btn" id="mosaic-btn-add-extra" style="background:#063b17;color:#fff;border-color:#063b17;padding:8px 14px;">+ Agregar</button>
            </div>
            ${_state.extrasManuales.length ? `
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">
              ${_state.extrasManuales.map((nom, i) => `
                <span style="display:inline-flex;align-items:center;gap:6px;background:#ecfdf5;border:1px solid #86efac;color:#14532d;padding:4px 9px;border-radius:999px;font-size:0.75rem;font-weight:700;">
                  ${esc(nom)}
                  <button type="button" data-mosaic-del-extra="${i}" style="border:none;background:none;color:#dc2626;font-weight:900;cursor:pointer;padding:0;line-height:1;">&times;</button>
                </span>
              `).join('')}
            </div>` : ''}
          </div>` : ''}

          <div class="mosaic-paper-row">
            <div class="mosaic-paper-group">
              <button type="button" class="mosaic-paper-option ${_state.paper === 'carta' ? 'active' : ''}" data-mosaic-paper="carta">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#1d4ed8" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="7" x2="16" y2="7"/><line x1="8" y1="11" x2="16" y2="11"/></svg>
                <div>
                  <strong>Tamaño Carta</strong>
                  <span>21.59 × 27.94 cm · 16 fotos/hoja</span>
                </div>
              </button>
              <button type="button" class="mosaic-paper-option ${_state.paper === 'oficio' ? 'active' : ''}" data-mosaic-paper="oficio">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#1d4ed8" stroke-width="2"><rect x="4" y="1" width="16" height="22" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="16" y2="14"/></svg>
                <div>
                  <strong>Tamaño Oficio</strong>
                  <span>21.59 × 33.00 cm · 20 fotos/hoja</span>
                </div>
              </button>
            </div>

            <div class="mosaic-actions-group">
              <button type="button" class="mosaic-btn-print" id="mosaic-btn-imprimir" ${!listaImprimir.length ? 'disabled' : ''}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                Imprimir
              </button>
              <button type="button" class="mosaic-btn-pdf" id="mosaic-btn-pdf" ${!listaImprimir.length ? 'disabled' : ''}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                PDF
              </button>
            </div>
          </div>
        </div>

        <div class="mosaic-summary-bar">
          <span>
            ${listaImprimir.length
              ? `Listos para imprimir: <strong>${listaImprimir.length}</strong> estudiante${listaImprimir.length === 1 ? '' : 's'} · <strong>${numHojas}</strong> hoja${numHojas === 1 ? '' : 's'} (${esc(cfg.nombre)})`
              : 'No hay estudiantes en la selección actual.'}
          </span>
          <span style="font-size:0.76rem;color:#475569;">Al imprimir, selecciona escala <strong>100% / Tamaño real</strong> para conservar los 4 × 4 cm exactos.</span>
        </div>

        <div class="mosaic-preview-stage">
          ${listaImprimir.length
            ? generarHTMLHojas(listaImprimir, areaObj.nombre)
            : `<div style="padding:40px 20px;text-align:center;color:#475569;font-weight:700;">
                ${_state.modoSeleccion === 'automatico' && _state.filtroEstado === 'aprobados'
                  ? 'No se encontraron estudiantes aprobados en este filtro. Cambia a "Todos los Estudiantes" o usa "Selección Manual".'
                  : 'Selecciona al menos un estudiante para previsualizar el mosaico.'}
              </div>`}
        </div>
        <div id="mosaic-dock-guardado" class="calif-dock-guardado" ${window._mosaicCambiosPendientes ? '' : 'hidden'}>
          <strong role="status">Cambios sin guardar</strong>
          <div>
            <button type="button" class="btn-calif" data-descartar-notas onclick="window._mosaicCambiosPendientes=false;document.getElementById('mosaic-dock-guardado').hidden=true;">Descartar</button>
            <button type="button" class="btn-calif btn-calif-primary" onclick="window._mosaicCambiosPendientes=false;document.getElementById('mosaic-dock-guardado').hidden=true;window.mostrarToastCalif?.('Configuración de mosaico guardada.', 'success');">Guardar</button>
          </div>
        </div>
      </div>
    `;

    // Listeners
    _hostContainer.querySelectorAll('[data-mosaic-mode]').forEach(btn => {
      btn.onclick = () => {
        _state.modoSeleccion = btn.dataset.mosaicMode;
        if (_state.modoSeleccion === 'manual' && _state.seleccionadosMap.size === 0) {
          todosEst.filter(e => e.aprobado).forEach(e => _state.seleccionadosMap.set(e.key, e));
        }
        window._mosaicCambiosPendientes = true;
        renderUI();
      };
    });

    _hostContainer.querySelectorAll('[data-mosaic-paper]').forEach(btn => {
      btn.onclick = () => {
        _state.paper = btn.dataset.mosaicPaper;
        window._mosaicCambiosPendientes = true;
        renderUI();
      };
    });

    const bindSel = (id, prop, resetNivelPar) => {
      const el = _hostContainer.querySelector('#' + id);
      if (!el) return;
      el.onchange = () => {
        _state[prop] = el.value;
        if (resetNivelPar) {
          _state.nivel = '__TODOS__';
          _state.paralelo = '__TODOS__';
        }
        renderUI();
      };
    };
    bindSel('mosaic-sel-area', 'areaKey', true);
    bindSel('mosaic-sel-nivel', 'nivel', false);
    bindSel('mosaic-sel-paralelo', 'paralelo', false);
    bindSel('mosaic-sel-gestion', 'gestion', false);
    bindSel('mosaic-sel-semestre', 'semestre', false);
    bindSel('mosaic-sel-estado', 'filtroEstado', false);

    const searchEl = _hostContainer.querySelector('#mosaic-manual-search');
    if (searchEl) {
      searchEl.oninput = () => {
        _state.busquedaManual = searchEl.value;
        const pos = searchEl.selectionStart;
        renderUI();
        const nextSearch = _hostContainer.querySelector('#mosaic-manual-search');
        if (nextSearch) {
          nextSearch.focus();
          nextSearch.setSelectionRange(pos, pos);
        }
      };
    }

    _hostContainer.querySelectorAll('[data-mosaic-check]').forEach(chk => {
      chk.onchange = () => {
        const k = chk.dataset.mosaicCheck;
        if (chk.checked) {
          const obj = todosEst.find(e => e.key === k);
          if (obj) _state.seleccionadosMap.set(k, obj);
        } else {
          _state.seleccionadosMap.delete(k);
        }
        renderUI();
      };
    });

    const btnSelAprob = _hostContainer.querySelector('#mosaic-btn-sel-aprobados');
    if (btnSelAprob) btnSelAprob.onclick = () => {
      _state.seleccionadosMap.clear();
      todosEst.filter(e => e.aprobado).forEach(e => _state.seleccionadosMap.set(e.key, e));
      renderUI();
    };

    const btnSelTodos = _hostContainer.querySelector('#mosaic-btn-sel-todos');
    if (btnSelTodos) btnSelTodos.onclick = () => {
      todosEst.forEach(e => _state.seleccionadosMap.set(e.key, e));
      renderUI();
    };

    const btnSelLimpiar = _hostContainer.querySelector('#mosaic-btn-sel-limpiar');
    if (btnSelLimpiar) btnSelLimpiar.onclick = () => {
      _state.seleccionadosMap.clear();
      _state.extrasManuales = [];
      renderUI();
    };

    const btnAddExtra = _hostContainer.querySelector('#mosaic-btn-add-extra');
    const extraInput = _hostContainer.querySelector('#mosaic-extra-input');
    if (btnAddExtra && extraInput) {
      const agregar = () => {
        const val = extraInput.value.trim();
        if (!val) return;
        _state.extrasManuales.push(val.toUpperCase());
        renderUI();
      };
      btnAddExtra.onclick = agregar;
      extraInput.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); agregar(); } };
    }

    _hostContainer.querySelectorAll('[data-mosaic-del-extra]').forEach(btn => {
      btn.onclick = () => {
        _state.extrasManuales.splice(Number(btn.dataset.mosaicDelExtra), 1);
        renderUI();
      };
    });

    const ejecutarMosaicoDoc = (esPdf) => {
      if (_state.modoPanel !== 'director' || typeof window.abrirModalAlcanceImpresionDirector !== 'function') {
        return esPdf ? descargarPDFMosaico(listaImprimir, areaObj.nombre) : imprimirMosaico(listaImprimir, areaObj.nombre);
      }
      const esAreaUnica = !['__GENERAL__', '__TECNICA__', '__HUMANISTICA__'].includes(_state.areaKey);
      const ops = [
        { id: 'actual', label: 'Solo vista actual', desc: `${areaObj.nombre} (${listaImprimir.length} participantes)` },
        ...(esAreaUnica ? [{ id: 'carrera', label: `Todos los niveles de ${areaObj.nombre}`, desc: 'Todos los niveles y paralelos de esta carrera/materia' }] : []),
        { id: 'tecnica', label: 'Toda el Área Técnica Tecnológica', desc: 'Todas las carreras técnicas' },
        { id: 'humanistica', label: 'Toda el Área Educación Humanística', desc: 'Todas las materias humanísticas' },
        { id: 'general', label: 'Todo el CEA (General)', desc: 'Área Técnica y Humanística completas' }
      ];
      window.abrirModalAlcanceImpresionDirector('Mosaico de Fotografías', esPdf, ops, (alc) => {
        if (alc === 'actual') {
          return esPdf ? descargarPDFMosaico(listaImprimir, areaObj.nombre) : imprimirMosaico(listaImprimir, areaObj.nombre);
        }
        const prev = { areaKey: _state.areaKey, nivel: _state.nivel, paralelo: _state.paralelo };
        let listaAlc = [];
        let tituloAlc = areaObj.nombre;
        try {
          if (String(alc).startsWith('area:')) {
            const ak = String(alc).slice(5);
            _state.areaKey = ak;
            _state.nivel = '__TODOS__';
            _state.paralelo = '__TODOS__';
            tituloAlc = areas.find(a => a.key === ak)?.nombre || areaObj.nombre;
          } else if (alc === 'carrera') {
            _state.nivel = '__TODOS__';
            _state.paralelo = '__TODOS__';
            tituloAlc = areaObj.nombre;
          } else if (alc === 'tecnica') {
            _state.areaKey = '__TECNICA__';
            _state.nivel = '__TODOS__';
            _state.paralelo = '__TODOS__';
            tituloAlc = 'Área Técnica Tecnológica';
          } else if (alc === 'humanistica') {
            _state.areaKey = '__HUMANISTICA__';
            _state.nivel = '__TODOS__';
            _state.paralelo = '__TODOS__';
            tituloAlc = 'Área Educación Humanística';
          } else {
            _state.areaKey = '__GENERAL__';
            _state.nivel = '__TODOS__';
            _state.paralelo = '__TODOS__';
            tituloAlc = 'General (Todo el CEA)';
          }
          const baseAlc = obtenerEstudiantesFiltrados();
          listaAlc = (_state.modoSeleccion === 'automatico' && _state.filtroEstado === 'aprobados')
            ? baseAlc.filter(e => e.aprobado)
            : baseAlc;
        } finally {
          _state.areaKey = prev.areaKey;
          _state.nivel = prev.nivel;
          _state.paralelo = prev.paralelo;
        }
        if (!listaAlc.length) {
          alert('No hay estudiantes registrados para el alcance seleccionado.');
          return;
        }
        const gruposM = new Map();
        listaAlc.forEach(est => {
          const cNom = est.areaNombre || tituloAlc;
          const nNom = est.nivel || 'General';
          const gk = `${cNom}|||${nNom}`;
          if (!gruposM.has(gk)) gruposM.set(gk, { areaNombre: cNom, nivel: nNom, lista: [] });
          gruposM.get(gk).lista.push(est);
        });
        const prevNiv = _state.nivel;
        const hojasArr = [];
        try {
          gruposM.forEach(g => {
            _state.nivel = g.nivel;
            hojasArr.push(generarHTMLHojas(g.lista, g.areaNombre));
          });
        } finally {
          _state.nivel = prevNiv;
        }
        const htmlCombinado = hojasArr.join('');
        if (esPdf) {
          if (typeof window.html2pdf === 'function' && htmlCombinado) {
            const cfgP = PAPER_CONFIG[_state.paper] || PAPER_CONFIG.carta;
            const box = document.createElement('div');
            box.innerHTML = htmlCombinado;
            window.html2pdf().set({
              margin: 0,
              filename: `Mosaico_Fotos_4x4_${tituloAlc}_${cfgP.id}_${_state.gestion}.pdf`.replace(/[^a-zA-Z0-9_\-]+/g, '_'),
              image: { type: 'jpeg', quality: 0.96 },
              html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
              jsPDF: { unit: 'mm', format: [cfgP.wMm, cfgP.hMm], orientation: 'portrait' },
              pagebreak: { mode: ['css', 'legacy'] }
            }).from(box).save().finally(() => window.limpiarCeaPrintFx?.());
          } else {
            descargarPDFMosaico(listaAlc, tituloAlc);
          }
        } else {
          imprimirMosaico(listaAlc, tituloAlc, htmlCombinado);
        }
      });
    };

    const btnPrint = _hostContainer.querySelector('#mosaic-btn-imprimir');
    if (btnPrint) btnPrint.onclick = () => ejecutarMosaicoDoc(false);

    const btnPdf = _hostContainer.querySelector('#mosaic-btn-pdf');
    if (btnPdf) btnPdf.onclick = () => ejecutarMosaicoDoc(true);

    requestAnimationFrame(ajustarEscalaMovil);
  }

  window.addEventListener('resize', ajustarEscalaMovil);

  window.renderVistaMosaicoFotos = function (container, modo = 'docente', opts = {}) {
    if (!container) return;
    _hostContainer = container;
    _state.modoPanel = modo;
    if (opts.gestion) _state.gestion = String(opts.gestion);
    if (opts.semestre) _state.semestre = String(opts.semestre);
    if (opts.areaKey) _state.areaKey = opts.areaKey;
    renderUI();
  };
})();
