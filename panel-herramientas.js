/* =========================================================
   HERRAMIENTAS ACADÉMICAS (DOCENTE Y DIRECCIÓN) — CEA MMP
   ========================================================= */
(function () {
  'use strict';

  const LS_TRABAJOS_KEY = 'cea_trabajos_tracker_v1';
  const LS_COMUNICADOS_KEY = 'cea_comunicados_hist_v1';
  const LS_DOCS_OVERRIDES = 'cea_lista_docs_overrides_v1';
  const LS_DOCS_FISICOS = 'cea_docs_fisicos_v1';
  const LS_DOCS_GENERO = 'cea_lista_docs_genero_v1';
  const LS_RIESGO_ESTADOS = 'cea_riesgo_estados_v1';

  const NIVELES_TEC_FALLBACK = [
    'Técnico Básico',
    'Técnico Auxiliar',
    'Técnico Medio I',
    'Técnico Medio II'
  ];

  const NIVELES_HUM_FALLBACK = [
    'Aprendizajes Aplicados',
    'Aprendizajes Complementarios',
    'Aprendizajes Especializados'
  ];

  function abrirCalendarioPanel(valor, tituloCal, confirmar, campo) {
    let dlg = document.getElementById('ph-as-cal-dlg');
    if (dlg) dlg.remove();
    dlg = document.createElement('dialog');
    dlg.id = 'ph-as-cal-dlg';
    dlg.className = 'ph-cal-dialog';
    dlg.innerHTML = `<header><h3>${esc(tituloCal)}</h3><button type="button" aria-label="Cerrar">&times;</button></header>
      <nav><button type="button" data-nav="-1">&lsaquo;</button><strong></strong><button type="button" data-nav="1">&rsaquo;</button></nav>
      <div class="ph-cal-dias"></div>
      <button type="button" class="ph-cal-aceptar">Confirmar selección</button>`;
    document.body.appendChild(dlg);
    let selIso = valor || todayIso();
    let mesCursor = new Date(selIso.slice(0, 7) + '-01T12:00:00');
    const hoyIso = todayIso();
    dlg.setAttribute('aria-label', tituloCal);
    dlg.querySelector('[data-nav="-1"]').setAttribute('aria-label', 'Mes anterior');
    dlg.querySelector('[data-nav="1"]').setAttribute('aria-label', 'Mes siguiente');
    const nacimiento = campo?.id === 'kardex-fecha-nac';
    if (nacimiento) {
      const etiqueta = document.createElement('label');
      etiqueta.className = 'cal-anio';
      etiqueta.textContent = 'Año de nacimiento';
      const anio = document.createElement('select');
      const actual = new Date().getFullYear();
      for (let y = Math.max(actual, mesCursor.getFullYear()); y >= Math.min(actual - 125, mesCursor.getFullYear()); y--) {
        anio.add(new Option(y, y));
      }
      etiqueta.append(anio);
      dlg.querySelector('nav').before(etiqueta);
      anio.onchange = () => {
        mesCursor.setFullYear(Number(anio.value));
        const mes = mesCursor.getMonth();
        const dia = Math.min(Number(selIso.slice(-2)), new Date(mesCursor.getFullYear(), mes + 1, 0).getDate());
        selIso = anio.value + '-' + String(mes + 1).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
        pintarCal();
      };
    }
    const pintarCal = () => {
      const y = mesCursor.getFullYear(), m = mesCursor.getMonth();
      dlg.querySelector('nav strong').textContent = mesCursor.toLocaleDateString('es-BO', { month: 'long', year: 'numeric' });
      if (nacimiento) dlg.querySelector('.cal-anio select').value = y;
      const grid = dlg.querySelector('.ph-cal-dias');
      grid.replaceChildren();
      ['L', 'M', 'Mi', 'J', 'V', 'S', 'D'].forEach(n => {
        const st = document.createElement('strong'); st.textContent = n; grid.append(st);
      });
      const firstDay = new Date(y, m, 1);
      for (let i = 0; i < (firstDay.getDay() + 6) % 7; i++) grid.append(document.createElement('span'));
      const totalDias = new Date(y, m + 1, 0).getDate();
      for (let n = 1; n <= totalDias; n++) {
        const val = `${y}-${String(m + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
        const b = document.createElement('button');
        b.type = 'button';
        b.disabled = !!campo && ((campo.min && val < campo.min) || (campo.max && val > campo.max));
        b.textContent = n;
        b.setAttribute('aria-pressed', val === selIso);
        if (val === hoyIso) { const sm = document.createElement('small'); sm.textContent = 'HOY'; b.append(sm); }
        b.onclick = () => { selIso = val; pintarCal(); grid.querySelector('[aria-pressed=true]')?.focus(); };
        grid.append(b);
      }
    };
    pintarCal();
    dlg.querySelector('header button').onclick = () => dlg.close();
    dlg.querySelectorAll('nav button').forEach(b => {
      b.onclick = () => { mesCursor.setMonth(mesCursor.getMonth() + Number(b.getAttribute('data-nav'))); pintarCal(); };
    });
    dlg.querySelector('.ph-cal-aceptar').onclick = () => {
      if (campo && ((campo.min && selIso < campo.min) || (campo.max && selIso > campo.max))) return;
      dlg.close();
      confirmar(selIso);
    };
    dlg.onclose = () => dlg.remove();
    dlg.showModal();
  }

  window.abrirCalendarioAcademico = abrirCalendarioPanel;

  function seleccionarFechaHora(evento) {
    const campo = evento.target;
    if (!(campo instanceof HTMLInputElement) || !['date', 'time'].includes(campo.type) ||
        campo.disabled || campo.readOnly || !document.body.matches('.docente-panel-active,.admin-panel-active')) return;
    if (evento.type === 'keydown' && !['Enter', ' '].includes(evento.key)) return;
    if (campo.type === 'time') {
      try { campo.showPicker(); evento.preventDefault(); } catch { /* El control nativo conserva la edición. */ }
      return;
    }
    evento.preventDefault();
    const titulo = campo.labels?.[0]?.textContent.trim() || campo.parentElement.querySelector('label')?.textContent.trim() || 'Seleccionar fecha';
    abrirCalendarioPanel(campo.value, titulo, valor => {
      if (campo.value === valor) return;
      campo.value = valor;
      campo.dispatchEvent(new Event('input', {bubbles:true}));
      campo.dispatchEvent(new Event('change', {bubbles:true}));
    }, campo);
  }

  document.addEventListener('click', seleccionarFechaHora);
  document.addEventListener('keydown', seleccionarFechaHora);
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normStr(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function getLogoSrc() {
    return window.KARDEX_LOGO_BASE64 || 'logo.png';
  }

  function getGestion() {
    const p = typeof window.obtenerPeriodoActivoCalif === 'function' ? window.obtenerPeriodoActivoCalif() : null;
    return String(p?.gestion || window._gestionGlobal || localStorage.getItem('cea_gestion_activa') || new Date().getFullYear());
  }

  function getSemestre() {
    const p = typeof window.obtenerPeriodoActivoCalif === 'function' ? window.obtenerPeriodoActivoCalif() : null;
    const raw = String(p?.semestre || window._semestreGlobal || localStorage.getItem('cea_semestre_activo') || '').trim();
    if (raw) {
      return (raw.includes('2') || normStr(raw).includes('segundo')) ? 'Segundo Semestre' : 'Primer Semestre';
    }
    return ((new Date().getMonth() + 1) >= 7) ? 'Segundo Semestre' : 'Primer Semestre';
  }

  function getDocenteActual(ctx) {
    if (ctx?.isDirector) {
      let docMap = {};
      try { docMap = JSON.parse(localStorage.getItem('cea_docentes') || '{}'); } catch (e) {}
      const ak = _docState.areaKey;
      let nom = (ak && docMap[ak]) || '';
      if (!nom && ak && typeof window.obtenerDatosCentralizadorNivel === 'function') {
        try {
          const cent = window.obtenerDatosCentralizadorNivel(ak, _docState.nivel, _docState.gestion, _docState.semestre, 'A');
          if (cent?.docenteNombre) nom = cent.docenteNombre;
        } catch (e) {}
      }
      return {
        areaKey: ak,
        name: nom || ctx?.docInfo?.name || 'Dirección',
        role: 'director'
      };
    }
    const fn = window.obtenerDocenteLogueadoCalif;
    const d = (typeof fn === 'function' ? fn() : null) || ctx?.docInfo || {};
    const nameFn = window.docenteImpresionCalif;
    const nombreReal = typeof nameFn === 'function' ? nameFn(d.name) : (d.name || 'Docente');
    return {
      areaKey: d.areaKey || ctx?.areaKey || window._docAreaKeyActiva || '',
      name: nombreReal,
      role: d.role || 'docente'
    };
  }

  function getAreasCatalog() {
    const out = [];
    const seen = new Set();
    if (typeof window.obtenerAreasTecnicasConfigCalif === 'function') {
      try {
        const arr = window.obtenerAreasTecnicasConfigCalif() || [];
        arr.forEach(c => {
          if (c && c.key && !seen.has(c.key)) {
            seen.add(c.key);
            out.push({ key: c.key, nombre: c.nombre || c.titulo || c.key, tipo: 'tecnica' });
          }
        });
      } catch (e) {}
    }
    if (out.length === 0) {
      let tec = null;
      try { tec = JSON.parse(localStorage.getItem('cea_areas_tec') || 'null'); } catch (e) { tec = null; }
      if (!tec && typeof window.AREAS_TEC_DEFAULT === 'object' && window.AREAS_TEC_DEFAULT) {
        tec = window.AREAS_TEC_DEFAULT;
      }
      if (tec && typeof tec === 'object') {
        Object.keys(tec).forEach(k => {
          if (!seen.has(k)) {
            seen.add(k);
            out.push({ key: k, nombre: tec[k]?.nombre || tec[k]?.titulo || k, tipo: 'tecnica' });
          }
        });
      }
    }
    const hum = (typeof window.MATERIAS_HUMANISTICA === 'object' && window.MATERIAS_HUMANISTICA)
      ? window.MATERIAS_HUMANISTICA
      : [
          { clase: 'hum-cn', area: 'Ciencias Naturales' },
          { clase: 'hum-mat', area: 'Matemática' },
          { clase: 'hum-cs', area: 'Ciencias Sociales' },
          { clase: 'hum-len', area: 'Lenguaje y Comunicación' }
        ];
    if (Array.isArray(hum)) {
      hum.forEach(m => {
        const k = m?.clase || m?.key;
        if (k && !seen.has(k)) {
          seen.add(k);
          out.push({ key: k, nombre: m.area || m.nombre || m.titulo || k, tipo: 'humanistica' });
        }
      });
    } else {
      Object.keys(hum).forEach(k => {
        if (!seen.has(k)) {
          seen.add(k);
          out.push({ key: k, nombre: hum[k]?.area || hum[k]?.nombre || hum[k]?.titulo || k, tipo: 'humanistica' });
        }
      });
    }
    return out;
  }

  function isAreaHumanistica(areaKey) {
    return areaKey === '__HUMANISTICA__' || String(areaKey || '').toLowerCase().startsWith('hum');
  }

  function getAreaLabel(areaKey) {
    if (areaKey === '__GENERAL__') return 'General (Todo el CEA)';
    if (areaKey === '__TECNICA__') return 'Área Técnica Tecnológica';
    if (areaKey === '__HUMANISTICA__') return 'Área Educación Humanística';
    const found = getAreasCatalog().find(a => a.key === areaKey);
    return found ? found.nombre : (areaKey || 'Área General');
  }

  function getTargetAreas(areaKey) {
    const all = getAreasCatalog();
    if (!areaKey || areaKey === '__GENERAL__') return all;
    if (areaKey === '__TECNICA__') return all.filter(a => a.tipo === 'tecnica');
    if (areaKey === '__HUMANISTICA__') return all.filter(a => a.tipo === 'humanistica');
    const found = all.find(a => a.key === areaKey);
    return found ? [found] : all;
  }

  function renderOpcionesAreasJerarquico(selectedKey, incluirGeneral = true) {
    const areas = getAreasCatalog();
    const tec = areas.filter(a => a.tipo === 'tecnica');
    const hum = areas.filter(a => a.tipo === 'humanistica');
    return `
      ${incluirGeneral ? `<option value="__GENERAL__" ${selectedKey === '__GENERAL__' ? 'selected' : ''}>General (Todo el CEA)</option>` : ''}
      ${tec.length ? `<optgroup label="Área Técnica Tecnológica">
        ${incluirGeneral ? `<option value="__TECNICA__" ${selectedKey === '__TECNICA__' ? 'selected' : ''}>Área Técnica (Todas las Carreras)</option>` : ''}
        ${tec.map(a => `<option value="${esc(a.key)}" ${a.key === selectedKey ? 'selected' : ''}>${esc(a.nombre)}</option>`).join('')}
      </optgroup>` : ''}
      ${hum.length ? `<optgroup label="Área Educación Humanística">
        ${incluirGeneral ? `<option value="__HUMANISTICA__" ${selectedKey === '__HUMANISTICA__' ? 'selected' : ''}>Área Humanística (Todas las Materias)</option>` : ''}
        ${hum.map(a => `<option value="${esc(a.key)}" ${a.key === selectedKey ? 'selected' : ''}>${esc(a.nombre)}</option>`).join('')}
      </optgroup>` : ''}
    `;
  }

  function getNivelesForArea(areaKey) {
    const humNivs = (Array.isArray(window.NIVELES_HUMANISTICA_OFICIALES) && window.NIVELES_HUMANISTICA_OFICIALES.length)
      ? window.NIVELES_HUMANISTICA_OFICIALES.map(n => n.nivel || n)
      : NIVELES_HUM_FALLBACK;
    const tecNivs = (Array.isArray(window.NIVELES_TECNICOS_OFICIALES) && window.NIVELES_TECNICOS_OFICIALES.length)
      ? window.NIVELES_TECNICOS_OFICIALES.map(n => n.nivel || n)
      : NIVELES_TEC_FALLBACK;
    if (areaKey === '__GENERAL__') return Array.from(new Set([...tecNivs, ...humNivs]));
    if (areaKey === '__TECNICA__') return tecNivs;
    if (isAreaHumanistica(areaKey)) return humNivs;
    return tecNivs;
  }

  function getCentralizador(areaKey, nivel, gestion, semestre, paralelo) {
    if (typeof window.obtenerDatosCentralizadorNivel !== 'function') {
      return { modulos: [], estudiantes: [] };
    }
    const nowTs = Date.now();
    if (!window._phFastCache || nowTs - window._phFastCache.ts > 2000) {
      window._phFastCache = { ts: nowTs, afil: null, cent: new Map(), curso: new Map() };
    }
    const centCacheKey = [areaKey, nivel, gestion || '', semestre || '', paralelo || 'TODOS'].join('|');
    if (window._phFastCache.cent.has(centCacheKey)) {
      return window._phFastCache.cent.get(centCacheKey);
    }

    const semRaw = String(semestre || getSemestre()).trim();
    const isSem2 = semRaw.includes('2') || normStr(semRaw).includes('segundo');
    const semVariants = [
      semRaw,
      isSem2 ? 'Segundo Semestre' : 'Primer Semestre',
      isSem2 ? '2° Semestre' : '1° Semestre',
      isSem2 ? '2' : '1'
    ].filter((v, i, a) => v && a.indexOf(v) === i);

    const paralelosActivos = (paralelo && paralelo !== 'TODOS')
      ? [paralelo]
      : ((typeof window.getParalelosDisponibles === 'function')
          ? (window.getParalelosDisponibles(areaKey, nivel, gestion, semRaw) || ['A'])
          : ['A', 'B']);

    const runQuery = (semVal) => {
      if (paralelosActivos.length === 1) {
        try {
          const res = window.obtenerDatosCentralizadorNivel(areaKey, nivel, gestion, semVal, paralelosActivos[0]);
          if (res && Array.isArray(res.estudiantes)) return res;
        } catch (e) {}
        return { modulos: [], estudiantes: [] };
      }
      let modulos = [];
      const ests = [];
      const seen = new Set();
      paralelosActivos.forEach(p => {
        try {
          const res = window.obtenerDatosCentralizadorNivel(areaKey, nivel, gestion, semVal, p);
          if (res) {
            if (!modulos.length && Array.isArray(res.modulos) && res.modulos.length) modulos = res.modulos;
            if (Array.isArray(res.estudiantes)) {
              res.estudiantes.forEach(e => {
                const k = normStr(e.ci || fullName(e)) + '|' + p;
                if (!seen.has(k)) { seen.add(k); ests.push(e); }
              });
            }
          }
        } catch (e) {}
      });
      return { modulos, estudiantes: ests };
    };

    let best = { modulos: [], estudiantes: [] };
    for (let i = 0; i < semVariants.length; i++) {
      const res = runQuery(semVariants[i]);
      const hasGrades = (res.estudiantes || []).some(e =>
        (typeof e.promedio === 'number' && !isNaN(e.promedio)) ||
        (Array.isArray(e.notas) && e.notas.some(n => typeof n === 'number' && !isNaN(n)))
      );
      if (hasGrades) {
        window._phFastCache.cent.set(centCacheKey, res);
        return res;
      }
      if ((res.estudiantes || []).length > (best.estudiantes || []).length) best = res;
      if (i === 0 && best.estudiantes.length > 0) break;
    }
    window._phFastCache.cent.set(centCacheKey, best);
    return best;
  }

  // Obtiene estudiantes directamente de Afiliación (unificado con Llenar Notas y Centralizador)
  function getEstudiantes(areaKey, nivel, paralelo, gestion, semestre) {
    const parArg = paralelo === 'TODOS' ? null : paralelo;
    let list = [];
    const nowTs = Date.now();
    if (!window._phFastCache || nowTs - window._phFastCache.ts > 2000) {
      window._phFastCache = { ts: nowTs, afil: null, cent: new Map(), curso: new Map() };
    }
    const cKey = [areaKey, nivel, parArg || '', gestion || '', semestre || ''].join('|');
    if (window._phFastCache.curso.has(cKey)) return window._phFastCache.curso.get(cKey);
    if (typeof window.obtenerEstudiantesParaCurso === 'function') {
      try {
        const res = window.obtenerEstudiantesParaCurso(areaKey, nivel, parArg, gestion, semestre);
        if (Array.isArray(res) && res.length) list = res;
      } catch (e) {}
    }
    if (list.length === 0) {
      let cent = window._phFastCache.cent.get(cKey);
      if (cent === undefined) {
        cent = getCentralizador(areaKey, nivel, gestion, semestre, paralelo);
        window._phFastCache.cent.set(cKey, cent || null);
      }
      if (cent && Array.isArray(cent.estudiantes) && cent.estudiantes.length) {
        list = cent.estudiantes;
      }
    }
    if (list.length === 0) {
      const fnAfil = window.obtenerEstudiantesAfiliacionCalif || window.obtenerEstudiantesAfiliacion;
      if (typeof fnAfil === 'function') {
        try {
          if (!window._phFastCache.afil) window._phFastCache.afil = fnAfil() || [];
          const all = window._phFastCache.afil;
          const targetArea = normStr(areaKey);
          const targetAreaNom = normStr(getAreaLabel(areaKey));
          const targetNiv = normStr(nivel);
          const targetPar = parArg ? normStr(parArg) : null;
          list = all.filter(a => {
            const ak = normStr(a.areaKey);
            const an = normStr(a.carreraNombre || a.carrera);
            const matchArea = !targetArea || ak === targetArea || (targetAreaNom && an === targetAreaNom) ||
              (targetArea.startsWith('hum') && (ak === 'humanistica' || ak.startsWith('hum')));
            const niv = normStr(a.nivel);
            const matchNiv = !targetNiv || niv === targetNiv || niv.includes(targetNiv) || targetNiv.includes(niv);
            const matchPar = !targetPar || normStr(a.paralelo || 'a') === targetPar;
            const matchGes = !gestion || !a.gestion || String(a.gestion).trim() === String(gestion).trim();
            return matchArea && matchNiv && matchPar && matchGes;
          });
        } catch (e) {}
      }
    }
    window._phFastCache?.curso?.set(cKey, list);
    return list;
  }

  function fullName(est) {
    if (!est) return '';
    return [est.paterno, est.materno, est.nombres].filter(Boolean).join(' ').trim() || est.nombre || 'Sin nombre';
  }

  function toTitleCase(str) {
    return String(str || '').trim().toLocaleLowerCase('es').replace(/(^|[\s’'-])(\p{L})/gu, (_, sep, ch) => sep + ch.toLocaleUpperCase('es'));
  }

  function toSentenceCase(str) {
    const s = String(str || '').trim().toLocaleLowerCase('es');
    return s ? s.charAt(0).toLocaleUpperCase('es') + s.slice(1) : '';
  }

  function buildRegistroObj(areaKey, nivel, paralelo, gestion, semestre, docName, moduloNombre) {
    return {
      tipo: isAreaHumanistica(areaKey) ? 'humanistica' : 'tecnica',
      areaKey: areaKey,
      carreraAreaKey: areaKey,
      carrera: getAreaLabel(areaKey),
      especialidad: getAreaLabel(areaKey),
      nivel: nivel,
      paralelo: paralelo === 'TODOS' ? 'A' : (paralelo || 'A'),
      gestion: gestion,
      semestre: semestre,
      docente: docName || 'Docente',
      modulo: moduloNombre || getAreaLabel(areaKey)
    };
  }

  function splitName2Lines(est) {
    if (!est) return { apellidos: '', nombres: '' };
    const ap = [est.paterno, est.materno].filter(Boolean).join(' ').trim();
    const nom = String(est.nombres || est.nombre || '').trim();
    if (ap || nom) return { apellidos: ap, nombres: nom };
    return { apellidos: fullName(est), nombres: '' };
  }

  // modoModulo: 'MODULO', 'ASUNTO', 'OCULTAR', 'PLANILLA_BLANCO'
  function getCabeceraOficialHTML(registro, titulo, subtitulo, modoModulo = 'MODULO') {
    if (typeof window.cabeceraRegistroCalif === 'function') {
      let html = window.cabeceraRegistroCalif(registro, titulo, subtitulo);
      if (modoModulo === 'ASUNTO') {
        html = html.replace(/<strong([^>]*)>MÓDULO:<\/strong>/gi, '<strong$1>ASUNTO:</strong>');
      } else if (modoModulo === 'OCULTAR') {
        html = html.replace(/<div><strong[^>]*>MÓDULO:<\/strong>[\s\S]*?<\/div>/i, '');
      } else if (modoModulo === 'PLANILLA_BLANCO') {
        const nivMatch = html.match(/<div><strong[^>]*>NIVEL\/ETAPA:<\/strong>[\s\S]*?<\/div>/i);
        if (nivMatch) {
          html = html.replace(nivMatch[0], '');
        }
        html = html
          .replace(/<div><strong[^>]*>MÓDULO:<\/strong>[\s\S]*?<\/div>/i, nivMatch ? nivMatch[0] : '')
          .replace(/<div><strong[^>]*>FECHA DE EMISIÓN:<\/strong>[\s\S]*?<\/div>/i, '')
          .replace(/\s*•\s*<strong[^>]*>PARALELO:<\/strong>[^<]*/i, '')
          .replace(/<div><strong[^>]*>GESTIÓN:<\/strong>([^<]*)<\/div>/i, '<div><strong style="color:#063b17">GESTIÓN:</strong>$1</div>');
      }
      return html;
    }
    return `
      <div class="ph-sheet-head">
        <img class="ph-sheet-logo" src="${esc(getLogoSrc())}" alt="Logo CEA">
        <div class="ph-sheet-inst">
          <div class="l1">CENTRO DE EDUCACIÓN ALTERNATIVA «MADRE MARIE POUSSEPIN»</div>
          <div class="l2">${esc(titulo)}</div>
          <div class="l3">${esc(subtitulo)}</div>
        </div>
      </div>`;
  }

  function getFirmasOficialesHTML(registro, cargo = 'DOCENTE') {
    if (typeof window.firmasRegistroCalif === 'function') {
      return window.firmasRegistroCalif(registro, cargo);
    }
    return `
      <div class="ph-sheet-signs">
        <div><div class="ph-sheet-sign-line">${esc(registro.docente || 'Docente')}<br><span style="font-weight:400;font-size:8.5pt">${esc(cargo)}</span></div></div>
        <div><div class="ph-sheet-sign-line">V° B° Dirección<br><span style="font-weight:400;font-size:8.5pt">C.E.A. Madre Marie Pousseppin</span></div></div>
      </div>`;
  }

  function sheetHeaderHtml(subtitle) {
    return `
      <div class="ph-sheet-head">
        <img class="ph-sheet-logo" src="${esc(getLogoSrc())}" alt="Logo CEA">
        <div class="ph-sheet-inst">
          <div class="l1">Ministerio de Educación — Educación Alternativa</div>
          <div class="l2">C.E.A. "MADRE MARIE POUSSEPÍN"</div>
          <div class="l3">${esc(subtitle || 'Centro de Educación Alternativa • Gestión ' + getGestion())}</div>
        </div>
      </div>`;
  }

  function paginarPlanillaExacto(singlePageInnerHtml) {
    const host = document.createElement('div');
    host.className = 'ph-sheet landscape';
    host.style.cssText = 'position:fixed;left:-15000px;top:0;width:269.4mm;min-height:auto;padding:0;margin:0;box-shadow:none;visibility:hidden;font-family:Lexend,Arial,sans-serif;background:#fff;';
    host.innerHTML = singlePageInnerHtml;
    document.body.appendChild(host);

    const med = document.createElement('div');
    med.style.cssText = 'position:absolute;visibility:hidden;height:174mm';
    host.appendChild(med);
    const maxPx = med.getBoundingClientRect().height;
    med.remove();

    const orig = host.querySelector('.criterios-print-pagina');
    const tbody = orig?.querySelector('.criterios-print-registro tbody');
    if (!orig || !tbody) {
      host.remove();
      return [singlePageInnerHtml];
    }

    const cierre = orig.querySelector('.criterios-print-cierre');
    if (cierre) cierre.remove();
    const footerOrig = orig.querySelector('footer');
    if (footerOrig) footerOrig.remove();

    const filas = [...tbody.children];
    tbody.replaceChildren();
    const molde = orig.cloneNode(true);
    const raiz = host.querySelector('.criterios-impresion');
    raiz.replaceChildren();

    const crearPag = () => {
      const p = molde.cloneNode(true);
      raiz.appendChild(p);
      return p;
    };

    let pagActual = crearPag();
    let cuerpo = pagActual.querySelector('tbody');
    for (const fila of filas) {
      cuerpo.appendChild(fila);
      if (cuerpo.children.length > 1 && pagActual.getBoundingClientRect().height > maxPx) {
        fila.remove();
        pagActual = crearPag();
        cuerpo = pagActual.querySelector('tbody');
        cuerpo.appendChild(fila);
      }
    }

    // Garantizar mínimo 4 estudiantes en la última hoja de tabla (si hay >= 2 hojas con filas)
    const tblPags = [...raiz.querySelectorAll(':scope > .criterios-print-pagina')].filter(p => p.querySelector('tbody'));
    if (tblPags.length >= 2) {
      const prevBody = tblPags[tblPags.length - 2].querySelector('tbody');
      const lastBody = tblPags[tblPags.length - 1].querySelector('tbody');
      while (lastBody.children.length > 0 && lastBody.children.length < 4 && prevBody.children.length > 4) {
        lastBody.insertBefore(prevBody.lastElementChild, lastBody.firstElementChild);
      }
    }

    if (cierre) {
      const lastPag = raiz.querySelector(':scope > .criterios-print-pagina:last-child') || pagActual;
      lastPag.appendChild(cierre);
      if (lastPag.getBoundingClientRect().height > maxPx) {
        cierre.remove();
        const pagCierre = crearPag();
        const tbl = pagCierre.querySelector('table');
        if (tbl) tbl.remove();
        pagCierre.appendChild(cierre);
      }
    }

    const pags = [...raiz.querySelectorAll(':scope > .criterios-print-pagina')];
    const total = pags.length;
    const htmlPages = pags.map((p, idx) => {
      const f = document.createElement('footer');
      f.style.cssText = 'text-align:right;font-size:7pt;margin-top:3mm;color:#94a3b8';
      f.innerHTML = `Página <strong>${idx + 1}</strong> de <strong>${total}</strong>`;
      p.appendChild(f);
      return p.outerHTML;
    });

    host.remove();
    return htmlPages;
  }

  async function downloadSheetPdf(title, sheetHtml, landscape, useCalifPrintCss, customPageMargin) {
    const pdfBtn = [...document.querySelectorAll('#docente-stage-topbar .btn-topbar-pdf, #admin-stage-topbar .btn-topbar-pdf')].find(b => b.getClientRects().length);
    window.activarCeaPrintFx?.('pdf', false, pdfBtn);
    try {
      if (typeof window.html2pdf !== 'function') {
        window.mostrarToastCalif?.('El generador de PDF no está disponible.', 'error');
        return;
      }
      const isPlanilla = customPageMargin === 'PLANILLA_BLANCO_MARGINS';
      const orient = landscape ? 'landscape' : 'portrait';
      const wMm = isPlanilla ? 269.4 : (landscape ? 259.4 : 192.9);
      const cont = document.createElement('div');
      cont.style.cssText = `position:fixed;left:-15000px;top:0;width:${wMm}mm;background:#fff;color:#0f172a;font-family:'Lexend',Arial,sans-serif;`;
      cont.innerHTML = `<style>.ph-sheet{box-shadow:none!important;margin:0!important;width:100%!important;padding:0!important}.criterios-print-pagina{break-after:page!important;page-break-after:always!important}.criterios-print-pagina:last-child{break-after:auto!important;page-break-after:auto!important}</style>${sheetHtml}`;
      document.body.appendChild(cont);
      try {
        const safeName = String(title || 'Documento').replace(/[^a-zA-Z0-9_-]+/g, '_') + '.pdf';
        await window.html2pdf().set({
          margin: isPlanilla ? [7, 5, 10, 5] : (landscape ? [10, 10, 10, 10] : [10, 12, 10, 14]),
          filename: safeName,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
          jsPDF: { unit: 'mm', format: 'letter', orientation: orient },
          pagebreak: { mode: ['css', 'legacy'] }
        }).from(cont).save();
      } finally {
        cont.remove();
      }
    } catch (err) {
      window.mostrarToastCalif?.('No se pudo generar el PDF.', 'error');
    } finally {
      window.limpiarCeaPrintFx?.();
    }
  }

  function printSheetHtml(title, sheetHtml, landscape, useCalifPrintCss, customPageMargin) {
    document.querySelectorAll('iframe.ph-print-frame').forEach(f => f.remove());
    const frame = document.createElement('iframe');
    frame.className = 'ph-print-frame';
    const isPlanilla = customPageMargin === 'PLANILLA_BLANCO_MARGINS';
    const wMm = isPlanilla ? 269.4 : (landscape ? 259.4 : 192.9);
    frame.style.cssText = `position:fixed;left:-12000px;top:0;width:${Math.ceil(wMm * 96 / 25.4)}px;height:1000px;border:0;`;
    frame.onload = async () => {
      try {
        const doc = frame.contentDocument;
        if (doc?.fonts?.ready) await Promise.race([doc.fonts.ready, new Promise(r => setTimeout(r, 1200))]);
      } catch (e) {}
      frame.contentWindow.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 120), { once: true });
      frame.contentWindow.focus();
      frame.contentWindow.print();
    };
    const orient = landscape ? 'landscape' : 'portrait';
    const extraCss = (useCalifPrintCss && !isPlanilla) ? '<link rel="stylesheet" href="calificaciones-impresion.css?v=74.01">' : '';
    const pageCss = isPlanilla
      ? `@page{size:letter landscape;margin:7mm 5mm 10mm 5mm}html,body{margin:0;padding:0;width:269.4mm;max-width:269.4mm}`
      : `@page{size:letter ${orient};margin:${customPageMargin || (landscape ? '10mm 10mm 10mm 10mm' : '10mm 12mm 10mm 14mm')}}html,body{margin:0;padding:0}`;
    const sheetReset = isPlanilla
      ? `.ph-sheet{padding:0!important;width:269.4mm!important;min-height:auto!important;box-shadow:none!important;margin:0!important}`
      : `.ph-sheet{padding:0!important;width:100%!important;min-height:auto!important;box-shadow:none!important;margin:0!important}`;
    frame.srcdoc = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>${esc(title)}</title><base href="${esc(document.baseURI)}"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lexend:wght@400;600;700;800;900&display=swap">${extraCss}<link rel="stylesheet" href="panel-herramientas.css?v=19"><style>${pageCss}html,body{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:'Lexend',Arial,sans-serif}${sheetReset}.criterios-print-pagina{break-after:page!important;page-break-after:always!important}.criterios-print-pagina:last-child{break-after:auto!important;page-break-after:auto!important}.ph-asist-section+.ph-asist-section{break-before:page;page-break-before:always}.criterios-print-registro tr:not(.criterios-print-par)>td.criterios-print-total{background:#fefce8!important;border-color:#ca8a04!important;color:#713f12!important}.criterios-print-registro tr.criterios-print-par>td{background:#e3f2e8!important;border-color:#3d8458!important;font-weight:700!important}.criterios-print-registro tr.criterios-print-par>td.nombre{background:#d5ecdd!important;border-left:2pt solid #3d8458!important}.criterios-print-registro tr.criterios-print-par>td.criterios-print-total{background:#fef08a!important;border-color:#ca8a04!important;color:#713f12!important}.criterios-print-registro th.criterios-print-total-th:last-child{background:#fde047!important;border-color:#ca8a04!important;color:#713f12!important}</style></head><body>${sheetHtml}</body></html>`;
    document.body.appendChild(frame);
  }

  function todayIso() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  function formatDateLong(iso) {
    if (!iso) return '';
    const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const parts = String(iso).split('-');
    if (parts.length !== 3) return iso;
    const y = parts[0], m = parseInt(parts[1], 10) - 1, d = parseInt(parts[2], 10);
    return `${d} de ${meses[m] || ''} de ${y}`;
  }

  /* =========================================================
     ESTADO LOCAL DE HERRAMIENTAS
     ========================================================= */
  const _docState = {
    areaKey: '',
    nivel: '',
    paralelo: 'TODOS',
    gestion: '',
    semestre: '',
    riesgoFiltro: 'todos',
    citacion: {
      nombre: '',
      ci: '',
      padre: '',
      fecha: todayIso(),
      hora: '19:00',
      lugar: 'Dirección / Aula del CEA Madre Marie Pousseppin',
      motivo: 'Seguimiento académico, revisión de calificaciones y asistencia del semestre en curso.'
    },
    planilla: {
      conNombres: true,
      filasBlanco: 20,
      cSer: 4,
      cSaber: 4,
      cHacer: 8,
      cProceso: 4,
      cProducto: 4,
      cDecidir: 4,
      cAuto: 2,
      mostrarPromedio: true,
      mostrarAsistencia: false,
      mostrarObservacion: true
    },
    asistencia: {
      conNombres: true,
      filasBlanco: 20,
      modoFechas: 'modulos',
      diasSemana: [3, 4, 5, 6],
      mesesSel: [],
      fechaInicio: '',
      fechaFin: '',
      ultimoPeriodo: '',
      segundaInstancia: 3,
      sobranteA: 'ultimo',
      moduloSel: 'TODOS'
    }
  };

  const _dirState = {
    gestion: '',
    semestre: '',
    areaKey: '__GENERAL__',
    avanceAreaFilter: 'todas',
    avanceExpanded: {},
    docFilter: 'todos',
    cert: {
      tipo: 'constancia',
      areaKey: '',
      nivel: '',
      paralelo: 'A',
      estKey: '',
      observacion: 'El/La participante cursa regularmente sus actividades académicas en esta institución.'
    },
    com: {
      cite: 'CEA-MMP/DIR/001/' + new Date().getFullYear(),
      fecha: todayIso(),
      dirigido: 'Plantel Docente y Participantes',
      asunto: 'Comunicado Institucional',
      cuerpo: 'Se comunica a todo el plantel docente y participantes del Centro de Educación Alternativa "Madre Marie Pousseppin" que deben regularizar sus evaluaciones y documentación correspondiente al presente semestre.',
      firma: 'Dirección — C.E.A. Madre Marie Pousseppin'
    }
  };

  function ensureDocDefaults(ctx) {
    const areas = getAreasCatalog();
    const doc = getDocenteActual(ctx);
    _docState.isDirector = Boolean(ctx?.isDirector || (typeof document !== 'undefined' && document.body.classList.contains('admin-panel-active') && !document.body.classList.contains('docente-panel-active')));
    if (!_docState.areaKey) {
      const match = areas.find(a => a.key === doc.areaKey);
      _docState.areaKey = match ? match.key : (doc.areaKey || areas[0]?.key || 'hum-mat');
    }
    const niveles = getNivelesForArea(_docState.areaKey);
    if (!_docState.nivel || !niveles.includes(_docState.nivel)) _docState.nivel = niveles[0] || 'Técnico Básico';
    if (!_docState.gestion) _docState.gestion = getGestion();
    if (!_docState.semestre) _docState.semestre = getSemestre();
  }

  function ensureDirDefaults() {
    const areas = getAreasCatalog();
    if (!_dirState.gestion) _dirState.gestion = getGestion();
    if (!_dirState.semestre) _dirState.semestre = getSemestre();
    if (!_dirState.cert.areaKey) _dirState.cert.areaKey = areas[0]?.key || 'sistemas';
    const nivs = getNivelesForArea(_dirState.cert.areaKey);
    if (!_dirState.cert.nivel || !nivs.includes(_dirState.cert.nivel)) _dirState.cert.nivel = nivs[0] || 'Técnico Básico';
  }

  /* =========================================================
     PANEL DOCENTE (5 HERRAMIENTAS)
     ========================================================= */
  const SVG_PRINT_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>';
  const SVG_DOWNLOAD_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
  function renderDocFilterBar(printBtnId) {
    const areas = getAreasCatalog();
    const niveles = getNivelesForArea(_docState.areaKey);
    const estsCurso = getEstudiantes(_docState.areaKey, _docState.nivel, 'TODOS', _docState.gestion, _docState.semestre) || [];
    const paralelosDisp = Array.from(new Set(estsCurso.map(e => String(e.paralelo || 'A').toUpperCase()))).sort();
    if (!paralelosDisp.length) paralelosDisp.push('A');
    const clickPrint = printBtnId ? `document.getElementById('${printBtnId}')?.click()` : '';
    return `
      <template class="calif-acciones-superiores">
        <div class="calif-topbar-selects">
          ${_docState.isDirector ? `
          <select class="calif-filter-select calif-topbar-select" aria-label="Carrera o Área" onchange="const s=document.getElementById('ph-doc-area');if(s){s.value=this.value;s.dispatchEvent(new Event('change'));}">
            ${renderOpcionesAreasJerarquico(_docState.areaKey, true)}
          </select>` : ''}
          <select class="calif-filter-select calif-topbar-select" aria-label="Nivel" onchange="const s=document.getElementById('ph-doc-nivel');if(s){s.value=this.value;s.dispatchEvent(new Event('change'));}">
            ${niveles.map(n => `<option value="${esc(n)}" ${n === _docState.nivel ? 'selected' : ''}>${esc(n)}</option>`).join('')}
          </select>
          <select class="calif-filter-select calif-topbar-select calif-topbar-select-par" aria-label="Paralelo" onchange="const s=document.getElementById('ph-doc-paralelo');if(s){s.value=this.value;s.dispatchEvent(new Event('change'));}">
            <option value="TODOS" ${_docState.paralelo === 'TODOS' ? 'selected' : ''}>Todos los Paralelos</option>
            ${paralelosDisp.map(p => `<option value="${p}" ${p === _docState.paralelo ? 'selected' : ''}>Paralelo ${p}</option>`).join('')}
          </select>
        </div>
        <div class="calif-estado-planilla"></div>
        ${printBtnId ? `
        <button type="button" class="btn-calif btn-calif-secondary btn-topbar-pdf" ${_docState.isDirector ? 'data-no-print-fx="1"' : ''} ${typeof window.html2pdf === 'function' ? '' : 'hidden'} onclick="this.closest('header')?.fuenteAccionesCalif?.descargarPdf?.()">${SVG_DOWNLOAD_ICON} PDF</button>
        <button type="button" class="btn-calif btn-calif-secondary btn-topbar-imprimir" ${_docState.isDirector ? 'data-no-print-fx="1"' : ''} onclick="document.getElementById('${printBtnId}')?.click()">${SVG_PRINT_ICON} Imprimir</button>
        ` : ''}
      </template>
      <div class="ph-filters" style="display:none !important" hidden>
        ${_docState.isDirector ? `
        <div class="ph-field">
          <label>Carrera / Área</label>
          <select id="ph-doc-area">
            ${renderOpcionesAreasJerarquico(_docState.areaKey, true)}
          </select>
        </div>` : ''}
        <div class="ph-field">
          <label>Nivel</label>
          <select id="ph-doc-nivel">
            ${niveles.map(n => `<option value="${esc(n)}" ${n === _docState.nivel ? 'selected' : ''}>${esc(n)}</option>`).join('')}
          </select>
        </div>
        <div class="ph-field" style="max-width:120px">
          <label>Paralelo</label>
          <select id="ph-doc-paralelo">
            <option value="TODOS" ${_docState.paralelo === 'TODOS' ? 'selected' : ''}>Todos</option>
            ${paralelosDisp.map(p => `<option value="${p}" ${p === _docState.paralelo ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="ph-field" style="max-width:110px">
          <label>Gestión</label>
          <select id="ph-doc-gestion">
            ${['2024', '2025', '2026', '2027'].map(g => `<option value="${g}" ${g === _docState.gestion ? 'selected' : ''}>${g}</option>`).join('')}
          </select>
        </div>
        <div class="ph-field" style="max-width:155px">
          <label>Semestre</label>
          <select id="ph-doc-semestre">
            <option value="Primer Semestre" ${_docState.semestre === 'Primer Semestre' ? 'selected' : ''}>Primer Semestre</option>
            <option value="Segundo Semestre" ${_docState.semestre === 'Segundo Semestre' ? 'selected' : ''}>Segundo Semestre</option>
          </select>
        </div>
      </div>`;
  }

  function bindDocFilterBar(container, rerender) {
    const sArea = container.querySelector('#ph-doc-area');
    const sNiv = container.querySelector('#ph-doc-nivel');
    const sPar = container.querySelector('#ph-doc-paralelo');
    const sGes = container.querySelector('#ph-doc-gestion');
    const sSem = container.querySelector('#ph-doc-semestre');
    if (sArea) sArea.onchange = () => { _docState.areaKey = sArea.value; _docState.nivel = getNivelesForArea(_docState.areaKey)[0] || ''; rerender(); };
    if (sNiv) sNiv.onchange = () => { _docState.nivel = sNiv.value; rerender(); };
    if (sPar) sPar.onchange = () => { _docState.paralelo = sPar.value; rerender(); };
    if (sGes) sGes.onchange = () => { _docState.gestion = sGes.value; rerender(); };
    if (sSem) sSem.onchange = () => { _docState.semestre = sSem.value; rerender(); };
  }

  function agruparPorCarreraYNivel(lista) {
    const cars = new Map();
    (lista || []).forEach(item => {
      const carNom = item.areaNombre || item.area || 'General';
      const nivNom = item.nivel || 'General';
      if (!cars.has(carNom)) cars.set(carNom, new Map());
      const nivs = cars.get(carNom);
      if (!nivs.has(nivNom)) nivs.set(nivNom, []);
      nivs.get(nivNom).push(item);
    });
    return cars;
  }

  function abrirModalAlcanceImpresionDirector(titulo, esPdf, opciones, onSelect) {
    window.limpiarCeaPrintFx?.();
    requestAnimationFrame(() => window.limpiarCeaPrintFx?.());
    document.getElementById('ph-dir-scope-modal')?.remove();
    const areasCat = getAreasCatalog();
    const tecList = areasCat.filter(a => a.tipo === 'tecnica');
    const humList = areasCat.filter(a => a.tipo === 'humanistica');
    const actualOp = (opciones || []).find(o => o.id === 'actual');
    let subGrupoAbierto = '';

    const modal = document.createElement('div');
    modal.id = 'ph-dir-scope-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(2,6,23,0.75);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px';

    const renderContenido = () => {
      const icono = esPdf ? SVG_DOWNLOAD_ICON : SVG_PRINT_ICON;
      const mainPillStyle = esPdf
        ? 'width:100%;display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 18px;border-radius:9999px;font-family:inherit;font-size:0.86rem;font-weight:800;cursor:pointer;border:1.5px solid #fca5a5;background:linear-gradient(135deg,#ef4444 0%,#dc2626 100%);color:#ffffff;box-shadow:0 4px 12px rgba(220,38,38,0.32);text-align:center;'
        : 'width:100%;display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 18px;border-radius:9999px;font-family:inherit;font-size:0.86rem;font-weight:800;cursor:pointer;border:1.5px solid #93c5fd;background:linear-gradient(135deg,#2563eb 0%,#1d4ed8 100%);color:#ffffff;box-shadow:0 4px 12px rgba(37,99,235,0.32);text-align:center;';
      const subBase = 'display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 13px;border-radius:9999px;font-family:inherit;font-size:0.78rem;font-weight:700;cursor:pointer;border:1.5px solid #3558a3;background:#13254b;color:#e2e8f0;white-space:nowrap;text-align:center;';
      const subTodos = 'display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 15px;border-radius:9999px;font-family:inherit;font-size:0.79rem;font-weight:900;cursor:pointer;border:1.5px solid #4ade80;background:linear-gradient(135deg,#16a34a 0%,#15803d 100%);color:#ffffff;box-shadow:0 3px 10px rgba(22,163,74,0.35);white-space:nowrap;text-align:center;';

      const renderSubBloque = (tipoSub, listaSub) => {
        if (subGrupoAbierto !== tipoSub) return '';
        return `
          <div style="margin:2px 0 6px;padding:10px 12px;border:1px solid ${esPdf ? 'rgba(248,113,113,0.4)' : 'rgba(96,165,250,0.4)'};background:#081229;border-radius:12px;display:flex;flex-wrap:wrap;gap:7px;align-items:center;justify-content:center">
            <button type="button" data-alcance="${tipoSub}" style="${subTodos}">${icono} Todos</button>
            ${listaSub.map(a => `<button type="button" data-alcance="area:${esc(a.key)}" style="${subBase}">${esc(a.nombre)}</button>`).join('')}
          </div>`;
      };

      modal.innerHTML = `
        <div style="width:fit-content;min-width:min(280px, 100%);max-width:min(92vw, 520px);max-height:88vh;overflow-y:auto;background:#0b1633;border:1.5px solid #3558a3;border-radius:18px;padding:18px 20px;box-shadow:0 24px 60px rgba(0,0,0,0.72);color:#f8fafc;font-family:'Lexend',sans-serif;text-align:center">
          <div style="position:relative;display:flex;justify-content:center;align-items:center;padding:0 36px;margin-bottom:8px">
            <strong style="font-size:1.0rem;color:#ffffff;text-align:center">${esc(titulo)} — ${esPdf ? 'PDF' : 'Imprimir'}</strong>
            <button type="button" data-close style="position:absolute;right:0;background:#13254b;border:1px solid #3558a3;color:#cbd5e1;width:30px;height:30px;border-radius:50%;cursor:pointer;font-weight:800;flex-shrink:0">×</button>
          </div>
          <p style="margin:0 0 14px;font-size:0.79rem;color:#93c5fd;text-align:center">${actualOp?.desc ? esc(actualOp.desc) : 'Selecciona una opción:'}</p>
          <div style="display:flex;flex-direction:column;gap:9px;width:fit-content;min-width:190px;max-width:100%;margin:0 auto">
            <button type="button" data-alcance="actual" style="${mainPillStyle}">${icono}<span>Actual</span></button>
            <button type="button" data-expand="tecnica" style="${mainPillStyle}">${icono}<span>Área Técnica</span></button>
            ${renderSubBloque('tecnica', tecList)}
            <button type="button" data-expand="humanistica" style="${mainPillStyle}">${icono}<span>Área Humanística</span></button>
            ${renderSubBloque('humanistica', humList)}
            <button type="button" data-alcance="general" style="${mainPillStyle}">${icono}<span>Todo</span></button>
          </div>
        </div>`;
    };

    renderContenido();
    document.body.appendChild(modal);
    modal.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (ev.target.closest('[data-close]')) { modal.remove(); return; }
      const expBtn = ev.target.closest('[data-expand]');
      if (expBtn) {
        const g = expBtn.getAttribute('data-expand');
        subGrupoAbierto = (subGrupoAbierto === g) ? '' : g;
        renderContenido();
        return;
      }
      const btn = ev.target.closest('[data-alcance]');
      if (btn) {
        const id = btn.getAttribute('data-alcance');
        modal.remove();
        window.activarCeaPrintFx?.(esPdf ? 'pdf' : 'imprimir', id !== 'actual', null);
        if (typeof onSelect === 'function') onSelect(id);
      }
    });
  }
  window.abrirModalAlcanceImpresionDirector = abrirModalAlcanceImpresionDirector;

  // 1. RESUMEN DE RIESGO ACADÉMICO (Integrado con Boletín Centralizador y Afiliación)
  function renderRiesgoAcademico(container, ctx) {
    const doc = getDocenteActual(ctx);
    const targetAreas = _docState.isDirector ? getTargetAreas(_docState.areaKey) : [{ key: _docState.areaKey, nombre: getAreaLabel(_docState.areaKey), tipo: isAreaHumanistica(_docState.areaKey) ? 'humanistica' : 'tecnica' }];
    const multiArea = targetAreas.length > 1;

    let riesgoMap = {};
    try { riesgoMap = JSON.parse(localStorage.getItem(LS_RIESGO_ESTADOS) || '{}'); } catch (e) { riesgoMap = {}; }

    const recopilarRiesgo = (areasList, nivelesList) => {
      const list = [];
      let modsOut = [];
      areasList.forEach(a => {
        const nivsArea = nivelesList || getNivelesForArea(a.key);
        const validNivs = getNivelesForArea(a.key);
        nivsArea.forEach(nv => {
          if (!validNivs.includes(nv)) return;
          const data = getCentralizador(a.key, nv, _docState.gestion, _docState.semestre, _docState.paralelo);
          const centEsts = data.estudiantes || [];
          const afilEsts = getEstudiantes(a.key, nv, _docState.paralelo, _docState.gestion, _docState.semestre);
          const mList = data.modulos || [];
          if (mList.length > modsOut.length) modsOut = mList;
          const ests = centEsts.length ? [...centEsts] : [...afilEsts];
          if (centEsts.length && afilEsts.length) {
            const seen = new Set(centEsts.map(e => normStr(e.ci || fullName(e))));
            afilEsts.forEach(af => {
              const k = normStr(af.ci || fullName(af));
              if (k && !seen.has(k)) { seen.add(k); ests.push(af); }
            });
          }
          const cKey = `${a.key}|${nv}|${_docState.gestion}|${_docState.semestre}`;
          ests.forEach((e, i) => {
            const notas = Array.isArray(e.notas) ? e.notas : [];
            const validas = notas.filter(Number.isFinite);
            const prom = typeof e.promedio === 'number' && !isNaN(e.promedio)
              ? Math.round(e.promedio)
              : (validas.length ? Math.round(validas.reduce((acc, b) => acc + b, 0) / validas.length) : null);
            const reprobados = [];
            const sinNota = [];
            mList.forEach((m, idx) => {
              const val = notas[idx];
              const mShort = `mod ${idx + 1}`;
              if (val == null || val === '') sinNota.push(mShort);
              else if (Number(val) < 51) reprobados.push(`${mShort} (${val})`);
            });
            const sid = normStr(e.ci || fullName(e));
            const manualEst = riesgoMap[`${cKey}|${sid}`];
            const calcEst = typeof window.estadoCentralizadorCalif === 'function' ? window.estadoCentralizadorCalif(e) : '';
            const estUpper = String(manualEst || calcEst || (prom == null ? 'PENDIENTE' : (prom >= 51 ? 'PROMOVIDO' : 'POSTERGADO'))).toUpperCase();
            const estado = toSentenceCase(estUpper);
            let cat = 'aprobado';
            let estCls = 'est-green';
            if (estUpper === 'NO INCORPORADO' || estUpper === 'RETIRADO' || estUpper === 'PENDIENTE') {
              cat = 'sin_nota';
              estCls = 'est-amber';
            } else if (estUpper === 'POSTERGADO' || estUpper === 'REPROBADO' || (!manualEst && (prom < 51 || reprobados.length > 0))) {
              cat = 'riesgo';
              estCls = 'est-red';
            }
            list.push({
              idx: i, est: e, sid, areaKey: a.key, areaNombre: a.nombre, nivel: nv, courseKey: cKey,
              nombre: fullName(e), ci: e.ci || 'S/N', notas, prom, reprobados, sinNota, estado, estUpper, cat, estCls
            });
          });
        });
      });
      return { rows: list, mods: modsOut };
    };

    const { rows, mods } = recopilarRiesgo(targetAreas, [_docState.nivel]);

    const enRiesgo = rows.filter(r => r.cat === 'riesgo');
    const sinNotas = rows.filter(r => r.cat === 'sin_nota');
    const aprobados = rows.filter(r => r.cat === 'aprobado');

    const visibles = rows.filter(r => {
      if (_docState.riesgoFiltro === 'riesgo') return r.cat === 'riesgo';
      if (_docState.riesgoFiltro === 'sin_nota') return r.cat === 'sin_nota';
      if (_docState.riesgoFiltro === 'aprobado') return r.cat === 'aprobado';
      return true;
    });

    const pctOf = n => rows.length ? Math.round((n / rows.length) * 100) + '%' : '0%';
    container.innerHTML = `
      <div class="ph-wrap">
        <button type="button" id="ph-riesgo-print" hidden>Imprimir Reporte</button>
        ${renderDocFilterBar('ph-riesgo-print')}
        <div class="calif-thin-stats-bar calif-resumen-fijo" role="group" aria-label="Resumen de riesgo" style="position:sticky;top:0;z-index:15;margin-bottom:8px;display:flex;flex-wrap:nowrap;align-items:center;justify-content:space-between;gap:10px;width:100%">
          <button type="button" class="calif-stat-pill" data-rf="todos" aria-pressed="${_docState.riesgoFiltro === 'todos'}" style="flex:1 1 0;justify-content:center">Total Curso <strong>${rows.length}</strong> <small>(${rows.length ? '100%' : '0%'})</small></button>
          <button type="button" class="calif-stat-pill pill-reprobados" data-rf="riesgo" aria-pressed="${_docState.riesgoFiltro === 'riesgo'}" style="flex:1 1 0;justify-content:center">Total en Riesgo <strong>${enRiesgo.length}</strong> <small>(${pctOf(enRiesgo.length)})</small></button>
          <button type="button" class="calif-stat-pill pill-pendientes" data-rf="sin_nota" aria-pressed="${_docState.riesgoFiltro === 'sin_nota'}" style="flex:1 1 0;justify-content:center">Sin Calificaciones <strong>${sinNotas.length}</strong> <small>(${pctOf(sinNotas.length)})</small></button>
          <button type="button" class="calif-stat-pill pill-aprobados" data-rf="aprobado" aria-pressed="${_docState.riesgoFiltro === 'aprobado'}" style="flex:1 1 0;justify-content:center">Promovidas <strong>${aprobados.length}</strong> <small>(${pctOf(aprobados.length)})</small></button>
        </div>
        <div class="ph-card" style="padding:0;overflow:hidden">
          ${rows.length === 0 ? '<div class="ph-empty">No hay participantes registrados en este curso/nivel en Afiliación.</div>' : `
          <div class="ph-table-wrap" style="max-height:calc(100vh - 235px);overflow-y:auto;overflow-x:auto">
            <table class="ph-table ph-table-solid-head">
              <thead>
                <tr>
                  <th style="position:sticky;top:0;z-index:20">N°</th>
                  <th style="position:sticky;top:0;z-index:20">Participante</th>
                  <th style="position:sticky;top:0;z-index:20">C.I.</th>
                  ${mods.map((m, idx) => `<th style="position:sticky;top:0;z-index:20" title="${esc(m?.nombre || m)}">M${idx + 1}</th>`).join('')}
                  <th style="position:sticky;top:0;z-index:20">Promedio</th>
                  <th style="position:sticky;top:0;z-index:20">Estado</th>
                  <th style="position:sticky;top:0;z-index:20">Detalle</th>
                  <th style="position:sticky;top:0;z-index:20">Acción</th>
                </tr>
              </thead>
              <tbody>
                ${visibles.map((r, i) => `
                  <tr>
                    <td>${i + 1}</td>
                    <td><strong>${esc(r.nombre)}</strong>${multiArea ? `<div style="font-size:0.72rem;color:#93c5fd">${esc(r.areaNombre)}</div>` : ''}</td>
                    <td>${esc(r.ci)}</td>
                    ${mods.map((_, idx) => {
                      const v = r.notas[idx];
                      const n = (v == null || v === '') ? '-' : Math.round(Number(v));
                      const c = n !== '-' && n < 51 ? 'color:#b91c1c;font-weight:800' : '';
                      return `<td style="text-align:center;${c}">${n}</td>`;
                    }).join('')}
                    <td style="text-align:center"><strong>${r.prom ?? '-'}</strong></td>
                    <td>
                      <select class="ph-riesgo-estado-sel ${r.estCls}" data-sid="${esc(r.sid)}" data-ckey="${esc(r.courseKey)}">
                        ${['Pendiente', 'Promovido', 'Promovido excelente', 'Postergado', 'No incorporado', 'Retirado'].map(op => `<option value="${esc(op)}" ${r.estado === op ? 'selected' : ''}>${esc(op)}</option>`).join('')}
                      </select>
                    </td>
                    <td style="font-size:0.78rem;color:#475569">
                      ${r.reprobados.length ? `<div>Bajos: ${esc(r.reprobados.join(', '))}</div>` : ''}
                      ${r.sinNota.length ? `<div>Pendientes: ${esc(r.sinNota.slice(0, 3).join(', '))}${r.sinNota.length > 3 ? '…' : ''}</div>` : ''}
                      ${!r.reprobados.length && !r.sinNota.length ? 'Al día' : ''}
                    </td>
                    <td>
                      <button type="button" class="ph-btn ph-btn-outline ph-btn-citar" data-nombre="${esc(r.nombre)}" data-ci="${esc(r.ci)}" style="padding:5px 10px;font-size:0.76rem">Citar</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>`}
        </div>
      </div>`;

    bindDocFilterBar(container, () => renderRiesgoAcademico(container, ctx));
    container.querySelectorAll('.ph-riesgo-estado-sel').forEach(sel => {
      sel.onchange = () => {
        const sid = sel.getAttribute('data-sid');
        const ck = sel.getAttribute('data-ckey') || courseKey;
        riesgoMap[`${ck}|${sid}`] = sel.value.toUpperCase();
        try { localStorage.setItem(LS_RIESGO_ESTADOS, JSON.stringify(riesgoMap)); } catch (e) {}
        renderRiesgoAcademico(container, ctx);
      };
    });
    container.querySelectorAll('.ph-table tbody tr').forEach(tr => {
      tr.style.cursor = 'pointer';
      tr.onclick = (ev) => {
        if (ev.target.closest('button,select,input,a')) return;
        const was = tr.classList.contains('ph-row-selected');
        container.querySelectorAll('.ph-table tbody tr.ph-row-selected').forEach(x => x.classList.remove('ph-row-selected'));
        if (!was) tr.classList.add('ph-row-selected');
      };
    });
    const selRF = container.querySelector('#ph-riesgo-filtro');
    if (selRF) selRF.onchange = () => { _docState.riesgoFiltro = selRF.value; renderRiesgoAcademico(container, ctx); };
    container.querySelectorAll('[data-rf]').forEach(k => {
      k.setAttribute('aria-pressed', String(k.dataset.rf === (_docState.riesgoFiltro || '')));
      k.onclick = () => {
        const rf = k.getAttribute('data-rf') || '';
        _docState.riesgoFiltro = (_docState.riesgoFiltro === rf) ? '' : rf;
        renderRiesgoAcademico(container, ctx);
      };
    });
    container.querySelectorAll('.ph-btn-citar').forEach(btn => {
      btn.onclick = () => {
        _docState.citacion.nombre = btn.getAttribute('data-nombre') || '';
        _docState.citacion.ci = btn.getAttribute('data-ci') || '';
        window.renderVistaHerramientaDocente(container, 'citacion_participante', ctx);
      };
    });
    const buildRiesgoHtmlAlcance = (alcance = 'actual') => {
      const allCat = getAreasCatalog();
      let areasPrint = targetAreas;
      let nivsPrint = [_docState.nivel];
      if (String(alcance).startsWith('area:')) {
        const ak = String(alcance).slice(5);
        areasPrint = allCat.filter(a => a.key === ak);
        nivsPrint = null;
      } else if (alcance === 'carrera') {
        areasPrint = targetAreas.slice(0, 1);
        nivsPrint = null;
      } else if (alcance === 'tecnica') {
        areasPrint = allCat.filter(a => a.tipo === 'tecnica');
        nivsPrint = null;
      } else if (alcance === 'humanistica') {
        areasPrint = allCat.filter(a => a.tipo === 'humanistica');
        nivsPrint = null;
      } else if (alcance === 'general') {
        areasPrint = allCat;
        nivsPrint = null;
      }
      const { rows: rPrint, mods: mPrint } = alcance === 'actual'
        ? { rows: visibles, mods }
        : recopilarRiesgo(areasPrint, nivsPrint);
      const areaParaSheet = areasPrint.length === 1 ? areasPrint[0].key : '__GENERAL__';
      const reg = buildRegistroObj(areaParaSheet, alcance === 'actual' ? _docState.nivel : 'Todos los Niveles', _docState.paralelo, _docState.gestion, _docState.semestre, doc.name, 'RESUMEN DE RIESGO ACADÉMICO');
      const gruposRiesgo = agruparPorCarreraYNivel(rPrint);
      const bloquesRiesgoHtml = gruposRiesgo.size
        ? [...gruposRiesgo.entries()].map(([carNom, nivsMap]) => `
            <div style="margin-top:10px;page-break-inside:avoid">
              <div style="background:#0b532f;color:#ffffff;padding:4px 8px;border-radius:5px;font-weight:800;font-size:8.6pt;margin-bottom:4px">${esc(carNom)}</div>
              ${[...nivsMap.entries()].map(([nivNom, listaNiv]) => `
                <div style="font-weight:800;font-size:8pt;color:#063b17;margin:5px 0 3px">${esc(nivNom)} (${listaNiv.length} participantes)</div>
                <table class="ph-sheet-table ph-sheet-table-green" style="margin-bottom:6px;font-size:7.8pt">
                  <thead><tr><th style="padding:2.5pt 3pt">N°</th><th style="padding:2.5pt 4pt">Apellidos y Nombres</th><th style="padding:2.5pt 3pt">C.I.</th>${mPrint.map((_, idx) => `<th style="padding:2.5pt 3pt">M${idx + 1}</th>`).join('')}<th style="padding:2.5pt 3pt">Prom.</th><th style="padding:2.5pt 4pt">Estado</th><th style="padding:2.5pt 4pt">Observaciones</th></tr></thead>
                  <tbody>
                    ${listaNiv.map((r, i) => `<tr><td style="text-align:center;padding:2pt 3pt">${i + 1}</td><td style="padding:2pt 4pt">${esc(toTitleCase(r.nombre))}</td><td style="text-align:center;padding:2pt 3pt">${esc(r.ci)}</td>${mPrint.map((_, idx) => {
                      const v = r.notas[idx];
                      const n = (v == null || v === '') ? '-' : Math.round(Number(v));
                      return `<td style="text-align:center;padding:2pt 3pt">${n}</td>`;
                    }).join('')}<td style="text-align:center;padding:2pt 3pt"><strong>${r.prom ?? '-'}</strong></td><td style="text-align:center;padding:2pt 4pt">${esc(r.estado)}</td><td style="padding:2pt 4pt">${esc([...r.reprobados, ...r.sinNota].join(', ') || 'al día')}</td></tr>`).join('')}
                  </tbody>
                </table>
              `).join('')}
            </div>`).join('')
        : '<p style="text-align:center;padding:12px">Sin registros.</p>';
      return `<div class="ph-sheet">
          ${getCabeceraOficialHTML(reg, 'RESUMEN DE RIESGO ACADÉMICO', 'SEGUIMIENTO ACADÉMICO —', 'ASUNTO')}
          ${bloquesRiesgoHtml}
          <div style="margin-top:12px">${getFirmasOficialesHTML(reg, 'DOCENTE')}</div>
        </div>`;
    };
    const ejecutarRiesgoDoc = (esPdf) => {
      if (!_docState.isDirector) {
        const h = buildRiesgoHtmlAlcance('actual');
        return esPdf ? downloadSheetPdf('Resumen_de_Riesgo_Academico', h, false, true, '10mm 10mm 10mm 15mm') : printSheetHtml('Resumen de Riesgo Académico', h, false, true, '10mm 10mm 10mm 15mm');
      }
      const ops = [
        { id: 'actual', label: 'Solo vista actual', desc: `${getAreaLabel(_docState.areaKey)} · ${_docState.nivel}` },
        ...(targetAreas.length === 1 ? [{ id: 'carrera', label: `Toda la Carrera / Materia (${targetAreas[0].nombre})`, desc: 'Todos los niveles de la selección actual' }] : []),
        { id: 'tecnica', label: 'Toda el Área Técnica Tecnológica', desc: 'Todas las carreras técnicas y niveles' },
        { id: 'humanistica', label: 'Toda el Área Educación Humanística', desc: 'Todas las materias y cursos' },
        { id: 'general', label: 'Todo el CEA (General)', desc: 'Área Técnica y Humanística completas' }
      ];
      abrirModalAlcanceImpresionDirector('Resumen de Riesgo', esPdf, ops, (alc) => {
        const h = buildRiesgoHtmlAlcance(alc);
        if (esPdf) downloadSheetPdf('Resumen_de_Riesgo_' + alc, h, false, true, '10mm 10mm 10mm 15mm');
        else printSheetHtml('Resumen de Riesgo Académico', h, false, true, '10mm 10mm 10mm 15mm');
      });
    };
    container.querySelector('template.calif-acciones-superiores').descargarPdf = () => ejecutarRiesgoDoc(true);
    const printBtn = container.querySelector('#ph-riesgo-print');
    if (printBtn) {
      printBtn.onclick = () => ejecutarRiesgoDoc(false);
    }
  }

  // 2. GENERADOR DE CITACIÓN A PARTICIPANTE
  function renderCitacionParticipante(container, ctx) {
    const doc = getDocenteActual(ctx);
    const targetAreas = _docState.isDirector ? getTargetAreas(_docState.areaKey) : [{ key: _docState.areaKey, nombre: getAreaLabel(_docState.areaKey) }];
    const estsMap = new Map();
    targetAreas.forEach(a => {
      const validNivs = getNivelesForArea(a.key);
      if (!validNivs.includes(_docState.nivel)) return;
      getEstudiantes(a.key, _docState.nivel, _docState.paralelo, _docState.gestion, _docState.semestre).forEach(e => {
        const k = `${fullName(e)}__${e.ci || ''}`;
        if (!estsMap.has(k)) estsMap.set(k, { ...e, _areaKey: a.key, _areaNombre: a.nombre });
      });
    });
    const ests = Array.from(estsMap.values());
    const c = _docState.citacion;

    function buildSheet() {
      const areaParaSheet = (targetAreas.length === 1 ? targetAreas[0].key : (ests[0]?._areaKey || _docState.areaKey));
      const reg = buildRegistroObj(areaParaSheet, _docState.nivel, _docState.paralelo, _docState.gestion, _docState.semestre, doc.name, '');
      return `
        <div class="ph-sheet">
          ${getCabeceraOficialHTML(reg, 'CITACIÓN ACADÉMICA OFICIAL', 'COMUNICACIÓN AL PARTICIPANTE / TUTOR —', 'OCULTAR')}
          <p style="text-align:right;font-size:10pt;margin:10px 0 14px">Chulumani, ${esc(formatDateLong(c.fecha))}</p>
          <div class="ph-sheet-meta" style="border-color:#063b17">
            <div><strong>Participante:</strong> ${esc(c.nombre || '________________________________________')}</div>
            <div><strong>C.I.:</strong> ${esc(c.ci || '_________________')}</div>
            <div><strong>Padre / Madre / Tutor:</strong> ${esc(c.padre || '________________________________________')}</div>
            <div><strong>Nivel / Paralelo:</strong> ${esc(_docState.nivel)} "${esc(_docState.paralelo === 'TODOS' ? 'A' : _docState.paralelo)}"</div>
          </div>
          <p style="margin:14px 0;text-align:justify">De mi mayor consideración:</p>
          <p style="margin:10px 0;text-align:justify">
            Por medio de la presente, se cita con carácter obligatorio al participante <strong>${esc(c.nombre || '__________________________')}</strong>
            ${c.padre ? `y/o a su Padre/Madre/Tutor <strong>${esc(c.padre)}</strong>` : '(y/o padre de familia o tutor en caso de corresponder)'}
            a apersonarse el día <strong>${esc(formatDateLong(c.fecha))}</strong>
            a horas <strong>${esc(c.hora)}</strong>, en <strong>${esc(c.lugar)}</strong>, para tratar el siguiente asunto:
          </p>
          <div style="border:1px solid #063b17;border-radius:6px;padding:10px 14px;background:#f8fafc;margin:12px 0;min-height:52px">
            <strong style="color:#063b17">Motivo:</strong> ${esc(c.motivo)}
          </div>
          <p style="margin:12px 0;text-align:justify">
            Agradeciendo de antemano su puntual asistencia en beneficio de la formación académica del participante, me despido con las consideraciones más distinguidas.
          </p>
          <div style="margin-top:26px">${getFirmasOficialesHTML(reg, 'DOCENTE')}</div>
          <div style="margin-top:28px;border-top:1px dashed #64748b;padding-top:10px;font-size:8.8pt">
            <strong>CONSTANCIA DE RECEPCIÓN:</strong> Yo, ____________________________________ con C.I. ________________ recibí la presente citación en fecha ____/____/_______. Firma: _______________________
          </div>
        </div>`;
    }

    container.innerHTML = `
      <div class="ph-wrap">
        <button type="button" id="ph-cit-print" hidden>Imprimir / PDF</button>
        ${renderDocFilterBar('ph-cit-print')}
        <div class="ph-split">
          <div class="ph-card">
            <h3 class="ph-card-title">Datos de la Citación (${ests.length} estudiantes)</h3>
            <div class="ph-field" style="margin-bottom:8px">
              <label>Buscar Estudiante</label>
              <div class="ph-search-wrap">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input type="text" id="ph-cit-search" placeholder="Buscar por apellido o nombre...">
              </div>
            </div>
            <div class="ph-field" style="margin-bottom:10px">
              <label>Seleccionar Estudiante</label>
              <select id="ph-cit-sel">
                <option value="">-- Elegir estudiante --</option>
                ${ests.map((e, idx) => `<option value="${idx}">${esc(fullName(e))}${targetAreas.length > 1 ? ` — ${esc(e._areaNombre)}` : ''}</option>`).join('')}
              </select>
            </div>
            <div class="ph-field" style="margin-bottom:10px">
              <label>Nombre Completo del Participante</label>
              <input type="text" id="ph-cit-nombre" value="${esc(c.nombre)}" placeholder="Apellidos y Nombres">
            </div>
            <div class="ph-field" style="margin-bottom:10px">
              <label>Nombre del Padre / Madre / Tutor</label>
              <input type="text" id="ph-cit-padre" value="${esc(c.padre)}" placeholder="Opcional: Nombre del padre o tutor">
            </div>
            <div class="ph-field" style="margin-bottom:10px">
              <label>Cédula de Identidad</label>
              <input type="text" id="ph-cit-ci" value="${esc(c.ci)}" placeholder="Ej. 12345678 LP">
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">
              <div class="ph-field">
                <label>Fecha de Citación</label>
                <input type="date" id="ph-cit-fecha" value="${esc(c.fecha)}">
              </div>
              <div class="ph-field">
                <label>Hora</label>
                <input type="time" id="ph-cit-hora" value="${esc(c.hora)}">
              </div>
            </div>
            <div class="ph-field" style="margin-bottom:10px">
              <label>Lugar</label>
              <input type="text" id="ph-cit-lugar" value="${esc(c.lugar)}">
            </div>
            <div class="ph-field">
              <label>Motivo de la Citación</label>
              <textarea id="ph-cit-motivo" rows="4">${esc(c.motivo)}</textarea>
            </div>
          </div>
          <div class="ph-sheet-stage" id="ph-cit-preview">${buildSheet()}</div>
        </div>
      </div>`;

    bindDocFilterBar(container, () => renderCitacionParticipante(container, ctx));
    const upd = () => {
      const prev = container.querySelector('#ph-cit-preview');
      if (prev) prev.innerHTML = buildSheet();
    };
    const sel = container.querySelector('#ph-cit-sel');
    const inSearch = container.querySelector('#ph-cit-search');
    const inNom = container.querySelector('#ph-cit-nombre');
    const inPad = container.querySelector('#ph-cit-padre');
    const inCi = container.querySelector('#ph-cit-ci');
    const inFec = container.querySelector('#ph-cit-fecha');
    const inHor = container.querySelector('#ph-cit-hora');
    const inLug = container.querySelector('#ph-cit-lugar');
    const inMot = container.querySelector('#ph-cit-motivo');

    if (inSearch && sel) {
      inSearch.oninput = () => {
        const q = normStr(inSearch.value);
        const filtered = ests.map((e, idx) => ({ e, idx })).filter(({ e }) => !q || normStr(fullName(e)).includes(q));
        sel.innerHTML = `<option value="">-- Elegir estudiante (${filtered.length}) --</option>` +
          filtered.map(({ e, idx }) => `<option value="${idx}">${esc(fullName(e))}${targetAreas.length > 1 ? ` — ${esc(e._areaNombre)}` : ''}</option>`).join('');
      };
    }
    if (sel) sel.onchange = () => {
      const e = ests[Number(sel.value)];
      if (e) {
        c.nombre = fullName(e);
        c.ci = e.ci || '';
        inNom.value = c.nombre;
        inCi.value = c.ci;
        upd();
      }
    };
    if (inNom) inNom.oninput = () => { c.nombre = inNom.value; upd(); };
    if (inPad) inPad.oninput = () => { c.padre = inPad.value; upd(); };
    if (inCi) inCi.oninput = () => { c.ci = inCi.value; upd(); };
    if (inFec) inFec.oninput = () => { c.fecha = inFec.value; upd(); };
    if (inHor) inHor.oninput = () => { c.hora = inHor.value; upd(); };
    if (inLug) inLug.oninput = () => { c.lugar = inLug.value; upd(); };
    if (inMot) inMot.oninput = () => { c.motivo = inMot.value; upd(); };

    const pBtn = container.querySelector('#ph-cit-print');
    container.querySelector('template.calif-acciones-superiores').descargarPdf = () => downloadSheetPdf('Citacion_Academica', buildSheet(), false, true, '10mm 15mm 15mm 20mm');
    if (pBtn) pBtn.onclick = () => printSheetHtml('Citación Académica', buildSheet(), false, true, '10mm 15mm 15mm 20mm');
  }

  // 3. PLANILLA EN BLANCO (DISEÑO EXACTO DE "LLENAR NOTAS CON CRITERIOS")
  function renderPlanillaBlanco(container, ctx) {
    const doc = getDocenteActual(ctx);
    const ests = getEstudiantes(_docState.areaKey, _docState.nivel, _docState.paralelo, _docState.gestion, _docState.semestre);
    const esTec = !isAreaHumanistica(_docState.areaKey);
    const pl = _docState.planilla;

    function buildCriteriosBlankHtml(forPrint) {
      const reg = buildRegistroObj(_docState.areaKey, _docState.nivel, _docState.paralelo, _docState.gestion, _docState.semestre, doc.name, getAreaLabel(_docState.areaKey));
      const dims = esTec
        ? [
            { id: 'ser', label: 'SER (10)', count: Math.max(0, Number(pl.cSer) || 0), max: 10 },
            { id: 'saber', label: 'SABER (30)', count: Math.max(0, Number(pl.cSaber) || 0), max: 30 },
            { id: 'decidir', label: 'DECIDIR (10)', count: Math.max(0, Number(pl.cDecidir) || 0), max: 10 },
            { id: 'proceso', label: 'PROC. (20)', count: Math.max(0, Number(pl.cProceso) || 0), max: 20 },
            { id: 'producto', label: 'PROD. (20)', count: Math.max(0, Number(pl.cProducto) || 0), max: 20 }
          ]
        : [
            { id: 'ser', label: 'SER (10)', count: Math.max(0, Number(pl.cSer) || 0), max: 10 },
            { id: 'saber', label: 'SABER (30)', count: Math.max(0, Number(pl.cSaber) || 0), max: 30 },
            { id: 'hacer', label: 'HACER (40)', count: Math.max(0, Number(pl.cHacer) || 0), max: 40 },
            { id: 'decidir', label: 'DECIDIR (10)', count: Math.max(0, Number(pl.cDecidir) || 0), max: 10 }
          ];

      const autoCount = Math.max(0, Number(pl.cAuto) || 0);
      const showProm = !!pl.mostrarPromedio;
      const showAsist = !!pl.mostrarAsistencia;
      const showObs = pl.mostrarObservacion !== false;

      const nHetero = dims.reduce((acc, d) => acc + d.count + (showProm ? 1 : 0), 0);
      const nAuto = autoCount + (showProm ? 1 : 0);

      const rowCount = pl.conNombres ? Math.max(ests.length, 1) : Math.max(1, Number(pl.filasBlanco) || 20);
      // Medir ancho máximo real de apellidos/nombres en 2 líneas para dar el máximo ancho posible a criterios
      const med = document.createElement('canvas').getContext('2d');
      const mmFromPx = px => (px * 25.4) / 96;
      let maxNameMm = 28;
      if (pl.conNombres && ests.length) {
        ests.forEach((e, idx) => {
          const { apellidos, nombres } = splitName2Lines(e);
          med.font = `${(idx + 1) % 2 === 0 ? '700' : '400'} 7.3pt Lexend, Arial, sans-serif`;
          const w1 = mmFromPx(med.measureText(apellidos).width);
          const w2 = mmFromPx(med.measureText(nombres).width);
          maxNameMm = Math.max(maxNameMm, Math.max(w1, w2) + 3.5);
        });
      }
      med.font = '800 7.1pt Lexend, Arial, sans-serif';
      const anchoNum = 6.2;
      const anchoNom = Math.min(46, Math.max(26, maxNameMm));
      const anchoFinal = showObs ? 6.5 : 7.2;
      const anchoObs = showObs ? Math.ceil(mmFromPx(med.measureText('OBSERVACIÓN').width) + 3.2) : 0;
      const anchoAsist = showAsist ? 6.5 : 0;
      const totalCrit = dims.reduce((a, d) => a + d.count, 0) + autoCount;
      const totalProm = showProm ? (dims.length + (autoCount > 0 || showProm ? 1 : 0)) : 0;
      const totalCols = 2 + totalCrit + totalProm + (showAsist ? 1 : 0) + 1 + (showObs ? 1 : 0);
      const spacingMm = (totalCols + 1) * 1.5 * 25.4 / 96;
      const colPromW = 5.8; // Ancho justo para 2 dígitos
      const disp = Math.max(20, 269.4 - spacingMm - anchoNum - anchoNom - anchoFinal - anchoObs - anchoAsist - (totalProm * colPromW));
      const colCritW = totalCrit > 0 ? Math.max(4.2, disp / totalCrit).toFixed(3) : '6.000';
      const colPromWStr = colPromW.toFixed(2);

      let colgroup = `<col style="width:${anchoNum}mm"><col style="width:${anchoNom.toFixed(2)}mm">`;
      dims.forEach(d => {
        for (let i = 0; i < d.count; i++) colgroup += `<col style="width:${colCritW}mm">`;
        if (showProm) colgroup += `<col style="width:${colPromWStr}mm">`;
      });
      for (let i = 0; i < autoCount; i++) colgroup += `<col style="width:${colCritW}mm">`;
      if (showProm) colgroup += `<col style="width:${colPromWStr}mm">`;
      if (showAsist) colgroup += `<col style="width:${anchoAsist}mm">`;
      colgroup += `<col style="width:${anchoFinal}mm">` + (showObs ? `<col style="width:${anchoObs}mm">` : '');

      const dimHeaders = dims.map(d => {
        const span = d.count + (showProm ? 1 : 0);
        if (span === 0) return '';
        return `<th colspan="${span}">${d.count ? esc(d.label) : `<span class="criterios-print-dimension-vertical">${esc(d.label)}</span>`}</th>`;
      }).join('');

      const makeCritHeaders = (count, dimId, maxPts, customNames) => {
        let html = '';
        for (let i = 0; i < count; i++) {
          const lbl = (customNames && customNames[i]) ? customNames[i] : '';
          html += `<th class="criterios-print-criterio" data-dimension="${dimId}" style="height:18mm">${lbl ? `<span class="criterios-print-nombre"><span>${esc(lbl)}</span></span>` : ''}</th>`;
        }
        if (showProm) {
          html += `<th class="criterios-print-promedio"><span class="criterios-print-vertical">PROMEDIO (${maxPts})</span></th>`;
        }
        return html;
      };

      const row3Headers = dims.map(d => makeCritHeaders(d.count, d.id, d.max)).join('') +
        makeCritHeaders(autoCount, 'autoevaluacion', 10, ['Ser', 'Decidir']);

      let dimCells = '';
      dims.forEach(d => {
        dimCells += '<td></td>'.repeat(d.count) + (showProm ? '<td class="criterios-print-prom-cell"></td>' : '');
      });
      dimCells += '<td></td>'.repeat(autoCount) + (showProm ? '<td class="criterios-print-prom-cell"></td>' : '');
      const emptyCells = dimCells + (showAsist ? '<td></td>' : '') + '<td class="criterios-print-total"></td>' + (showObs ? '<td></td>' : '');

      let tbody = '';
      for (let i = 0; i < rowCount; i++) {
        const e = pl.conNombres ? ests[i] : null;
        const { apellidos, nombres } = splitName2Lines(e);
        const parClass = (i + 1) % 2 === 0 ? 'criterios-print-par' : '';
        const nomHtml = e ? `<span>${esc(apellidos)}</span>${nombres ? `<span>${esc(nombres)}</span>` : ''}` : '<span>&nbsp;</span><span>&nbsp;</span>';
        tbody += `<tr class="${parClass}"><td>${i + 1}</td><td class="nombre">${nomHtml}</td>${emptyCells}</tr>`;
      }

      const cabecera = getCabeceraOficialHTML(reg, 'VALORACIÓN DEL MÓDULO', 'REGISTRO DE EVALUACIÓN — BOLETÍN', 'PLANILLA_BLANCO');
      const firmas = getFirmasOficialesHTML(reg, 'DOCENTE');

      const buildTableHtml = (rowsHtml) => `
        <table class="criterios-print-registro" style="width:100%">
          <colgroup>${colgroup}</colgroup>
          <thead>
            <tr>
              <th rowspan="3">N°</th>
              <th rowspan="3">APELLIDOS Y NOMBRES</th>
              ${nHetero > 0 ? `<th colspan="${nHetero}" style="padding:1.5pt 2pt">HETEROEVALUACIÓN (90 PUNTOS)</th>` : ''}
              ${nAuto > 0 ? `<th colspan="${nAuto}" rowspan="2">${nAuto === 1 ? '<span class="criterios-print-auto-vertical">AUTOEVAL. (10)</span>' : 'AUTOEVAL.<br>(10 PUNTOS)'}</th>` : ''}
              ${showAsist ? '<th rowspan="3"><span class="criterios-print-vertical">ASIST. (%)</span></th>' : ''}
              ${showObs
                ? '<th colspan="2" style="padding:1.5pt 2pt;line-height:1.05">CALIFICACIÓN<br>FINAL</th>'
                : '<th rowspan="3" class="criterios-print-total-th" style="padding:1.5pt"><span class="criterios-print-vertical" style="height:22mm;line-height:1.05;text-align:center">CALIFICACIÓN<br>FINAL (100)</span></th>'}
            </tr>
            <tr>
              ${dimHeaders}
              ${showObs ? '<th rowspan="2" class="criterios-print-total-th"><span class="criterios-print-vertical">NUMERAL (100)</span></th><th rowspan="2" style="white-space:nowrap">OBSERVACIÓN</th>' : ''}
            </tr>
            <tr>
              ${row3Headers}
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>`;

      const singleInner = `
        <div class="criterios-impresion" style="font-family:'Lexend',Arial,sans-serif">
          <section class="criterios-print-pagina">
            ${cabecera}
            ${buildTableHtml(tbody)}
            <div class="criterios-print-cierre" style="margin-top:8mm">
              ${firmas}
            </div>
            <footer>Página <strong>1</strong></footer>
          </section>
        </div>`;

      const pagesHtml = paginarPlanillaExacto(singleInner);

      if (forPrint) {
        return `<div class="ph-sheet landscape" style="padding:0;width:269.4mm;min-height:auto"><div class="criterios-impresion" style="font-family:'Lexend',Arial,sans-serif">${pagesHtml.join('')}</div></div>`;
      }

      return pagesHtml.map(pHtml => `
        <div class="ph-sheet landscape" style="padding:7mm 5mm 10mm 5mm">
          <div class="criterios-impresion" style="font-family:'Lexend',Arial,sans-serif">${pHtml}</div>
        </div>`).join('');
    }

    container.innerHTML = `
      <div class="ph-wrap">
        <button type="button" id="ph-pb-print" hidden>Imprimir / PDF</button>
        ${renderDocFilterBar('ph-pb-print')}
        <div class="ph-card" style="padding:12px 16px">
          <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end">
            <div class="ph-field" style="max-width:190px">
              <label>Nómina</label>
              <select id="ph-pb-nombres">
                <option value="1" ${pl.conNombres ? 'selected' : ''}>Con nombres (${ests.length})</option>
                <option value="0" ${!pl.conNombres ? 'selected' : ''}>Sin nombres (en blanco)</option>
              </select>
            </div>
            ${!pl.conNombres ? `
            <div class="ph-field" style="max-width:95px">
              <label>Filas</label>
              <input type="number" id="ph-pb-filas" min="5" max="60" value="${pl.filasBlanco}">
            </div>` : ''}
            <div class="ph-field" style="max-width:80px"><label>Ser</label><input type="number" id="ph-pb-ser" min="0" max="10" value="${pl.cSer}"></div>
            <div class="ph-field" style="max-width:80px"><label>Saber</label><input type="number" id="ph-pb-saber" min="0" max="10" value="${pl.cSaber}"></div>
            ${esTec ? `
              <div class="ph-field" style="max-width:85px"><label>Proceso</label><input type="number" id="ph-pb-proc" min="0" max="12" value="${pl.cProceso}"></div>
              <div class="ph-field" style="max-width:85px"><label>Producto</label><input type="number" id="ph-pb-prod" min="0" max="12" value="${pl.cProducto}"></div>
            ` : `
              <div class="ph-field" style="max-width:80px"><label>Hacer</label><input type="number" id="ph-pb-hacer" min="0" max="16" value="${pl.cHacer}"></div>
            `}
            <div class="ph-field" style="max-width:80px"><label>Decidir</label><input type="number" id="ph-pb-dec" min="0" max="10" value="${pl.cDecidir}"></div>
            <div class="ph-field" style="max-width:85px"><label>Autoeval.</label><input type="number" id="ph-pb-auto" min="0" max="6" value="${pl.cAuto}"></div>
            <label class="lreg-switch-label" style="display:inline-flex;align-items:center;gap:8px;font-size:0.82rem;font-weight:700;padding-bottom:6px;cursor:pointer">
              <span class="lreg-switch"><input type="checkbox" role="switch" id="ph-pb-prom" ${pl.mostrarPromedio ? 'checked' : ''}><span class="lreg-slider"></span></span>
              <span>Promedio</span>
            </label>
            <label class="lreg-switch-label" style="display:inline-flex;align-items:center;gap:8px;font-size:0.82rem;font-weight:700;padding-bottom:6px;cursor:pointer">
              <span class="lreg-switch"><input type="checkbox" role="switch" id="ph-pb-obs" ${pl.mostrarObservacion !== false ? 'checked' : ''}><span class="lreg-slider"></span></span>
              <span>Observación</span>
            </label>
            <label class="lreg-switch-label" style="display:inline-flex;align-items:center;gap:8px;font-size:0.82rem;font-weight:700;padding-bottom:6px;cursor:pointer">
              <span class="lreg-switch"><input type="checkbox" role="switch" id="ph-pb-asist" ${pl.mostrarAsistencia ? 'checked' : ''}><span class="lreg-slider"></span></span>
              <span>Asistencia</span>
            </label>
          </div>
        </div>
        <div class="ph-sheet-stage" id="ph-pb-preview">${buildCriteriosBlankHtml(false)}</div>
      </div>`;

    bindDocFilterBar(container, () => renderPlanillaBlanco(container, ctx));
    const rerenderPreview = () => {
      const prev = container.querySelector('#ph-pb-preview');
      if (prev) prev.innerHTML = buildCriteriosBlankHtml(false);
    };
    const sNom = container.querySelector('#ph-pb-nombres');
    if (sNom) sNom.onchange = () => { pl.conNombres = sNom.value === '1'; renderPlanillaBlanco(container, ctx); };
    const bindNum = (id, key) => {
      const el = container.querySelector(id);
      if (el) el.oninput = () => { pl[key] = Math.max(0, Number(el.value) || 0); rerenderPreview(); };
    };
    bindNum('#ph-pb-filas', 'filasBlanco');
    bindNum('#ph-pb-ser', 'cSer');
    bindNum('#ph-pb-saber', 'cSaber');
    bindNum('#ph-pb-hacer', 'cHacer');
    bindNum('#ph-pb-proc', 'cProceso');
    bindNum('#ph-pb-prod', 'cProducto');
    bindNum('#ph-pb-dec', 'cDecidir');
    bindNum('#ph-pb-auto', 'cAuto');
    const cProm = container.querySelector('#ph-pb-prom');
    if (cProm) cProm.onchange = () => { pl.mostrarPromedio = cProm.checked; rerenderPreview(); };
    const cObs = container.querySelector('#ph-pb-obs');
    if (cObs) cObs.onchange = () => { pl.mostrarObservacion = cObs.checked; rerenderPreview(); };
    const cAsist = container.querySelector('#ph-pb-asist');
    if (cAsist) cAsist.onchange = () => { pl.mostrarAsistencia = cAsist.checked; rerenderPreview(); };

    container.querySelector('template.calif-acciones-superiores').descargarPdf = () => downloadSheetPdf('Planilla_en_Blanco', buildCriteriosBlankHtml(true), true, true, 'PLANILLA_BLANCO_MARGINS');
    const pBtn = container.querySelector('#ph-pb-print');
    if (pBtn) pBtn.onclick = () => {
      printSheetHtml('Valoración del Módulo', buildCriteriosBlankHtml(true), true, true, 'PLANILLA_BLANCO_MARGINS');
    };
  }

  // 4. ASISTENCIA EN BLANCO (REFERENCIA EXACTA DE ASISTENCIA EN MIS CLASES Y CALIFICACIONES)
  function renderAsistenciaBlanco(container, ctx) {
    const doc = getDocenteActual(ctx);
    const ests = getEstudiantes(_docState.areaKey, _docState.nivel, _docState.paralelo, _docState.gestion, _docState.semestre);
    const esTec = !isAreaHumanistica(_docState.areaKey);
    const as = _docState.asistencia;

    // Calendario oficial Ministerio de Educación Bolivia (Educación Alternativa CEA):
    // 1er Semestre: 2 de febrero al 29 de junio | 2do Semestre (tras descanso pedagógico): 13 de julio al 1 de diciembre
    const periodoKey = `${_docState.gestion}|${_docState.semestre}`;
    const isSem2 = String(_docState.semestre).includes('2') || normStr(_docState.semestre).includes('segundo');
    if (as.ultimoPeriodo !== periodoKey) {
      as.ultimoPeriodo = periodoKey;
      as.fechaInicio = isSem2 ? `${_docState.gestion}-07-13` : `${_docState.gestion}-02-02`;
      as.fechaFin = isSem2 ? `${_docState.gestion}-12-01` : `${_docState.gestion}-06-29`;
      as.mesesSel = isSem2 ? [7, 8, 9, 10, 11] : [2, 3, 4, 5, 6];
    }

    const DIAS_NOMBRES = [
      { id: 1, lbl: 'Lun' }, { id: 2, lbl: 'Mar' }, { id: 3, lbl: 'Mié' },
      { id: 4, lbl: 'Jue' }, { id: 5, lbl: 'Vie' }, { id: 6, lbl: 'Sáb' }, { id: 0, lbl: 'Dom' }
    ];
    const MESES_NOMBRES = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    const DIAS_FULL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

    const diasSet = new Set(as.diasSemana);

    function parseLocalIso(iso) {
      const p = String(iso || '').split('-').map(Number);
      if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return null;
      return new Date(p[0], p[1] - 1, p[2]);
    }
    function toIso(dt) {
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    }
    function iterarFechas(d1, d2) {
      if (!d1 || !d2 || d1 > d2 || diasSet.size === 0) return [];
      const out = [];
      const cur = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate());
      while (cur <= d2) {
        if (diasSet.has(cur.getDay())) {
          out.push({
            iso: toIso(cur),
            dt: new Date(cur.getTime()),
            mes: cur.getMonth(),
            numero: String(cur.getDate()).padStart(2, '0'),
            nombreDia: DIAS_FULL[cur.getDay()],
            nombreMes: MESES_CORTOS[cur.getMonth()],
            nombreMesLargo: MESES_NOMBRES[cur.getMonth()].toLowerCase()
          });
        }
        cur.setDate(cur.getDate() + 1);
      }
      return out;
    }

    // Obtener módulos del curso (5 en Técnica, según malla en Humanística)
    const cent = getCentralizador(_docState.areaKey, _docState.nivel, _docState.gestion, _docState.semestre, _docState.paralelo);
    let modNames = (cent.modulos || []).map((m, idx) => m?.nombre || m?.titulo || `Módulo ${idx + 1}`);
    if (esTec) {
      while (modNames.length < 5) modNames.push(`Módulo ${modNames.length + 1}`);
      modNames = modNames.slice(0, 5);
    } else if (!modNames.length) {
      modNames = ['Módulo 1', 'Módulo 2'];
    }

    let bloquesImpresion = []; // [{ tituloMod, fechas: [...] }]
    let resumenModulos = [];
    let totalValidas = 0;

    if (as.modoFechas === 'meses') {
      const y = Number(_docState.gestion) || new Date().getFullYear();
      const sortedMonths = [...as.mesesSel].sort((a, b) => a - b);
      const fechasMeses = [];
      sortedMonths.forEach(mNum => {
        const d1 = new Date(y, mNum - 1, 1);
        const d2 = new Date(y, mNum, 0);
        fechasMeses.push(...iterarFechas(d1, d2));
      });
      totalValidas = fechasMeses.length;
      const fullMeses = sortedMonths.map(m => MESES_NOMBRES[m - 1]).join(', ');
      const shortMeses = sortedMonths.map(m => MESES_CORTOS[m - 1].charAt(0).toUpperCase() + MESES_CORTOS[m - 1].slice(1)).join(', ');
      const labelMeses = (sortedMonths.length > 3 || fullMeses.length > 26) ? (shortMeses || 'Sin meses') : (fullMeses || 'Sin meses');
      bloquesImpresion.push({ tituloMod: labelMeses, fechas: fechasMeses, esMeses: true });
    } else {
      const d1 = parseLocalIso(as.fechaInicio);
      const d2 = parseLocalIso(as.fechaFin);
      const todas = iterarFechas(d1, d2);
      const seg = Math.max(0, Number(as.segundaInstancia) || 0);
      const efectivas = seg > 0 ? todas.slice(0, Math.max(0, todas.length - seg)) : todas;
      totalValidas = efectivas.length;
      const nMod = modNames.length;
      const base = nMod ? Math.floor(efectivas.length / nMod) : 0;
      const rem = nMod ? (efectivas.length % nMod) : 0;
      let cursor = 0;
      resumenModulos = modNames.map((mNom, idx) => {
        const extra = (as.sobranteA === 'primero' && idx === 0) || (as.sobranteA === 'ultimo' && idx === nMod - 1) ? rem : 0;
        const cnt = base + extra;
        const slice = efectivas.slice(cursor, cursor + cnt);
        cursor += cnt;
        return { idx, nombre: mNom, fechas: slice };
      });
      if (as.moduloSel === 'TODOS') {
        bloquesImpresion = resumenModulos.map(rm => ({ tituloMod: rm.nombre, fechas: rm.fechas }));
      } else {
        const rm = resumenModulos[Number(as.moduloSel)] || resumenModulos[0];
        if (rm) bloquesImpresion = [{ tituloMod: rm.nombre, fechas: rm.fechas }];
      }
    }

    function buildAsistenciaSectionsHtml(forPrint) {
      const regBase = buildRegistroObj(_docState.areaKey, _docState.nivel, _docState.paralelo, _docState.gestion, _docState.semestre, doc.name, '');
      const rowCount = as.conNombres ? Math.max(ests.length, 1) : Math.max(1, Number(as.filasBlanco) || 20);
      const CAPACIDAD_DIAS = 28;
      const ANCHO_NUM = 6.5;
      const ANCHO_NOM = 52;
      const ANCHO_RESTANTE = 261.4 - ANCHO_NUM - ANCHO_NOM;
      const resumenTitulos = ['Presente', 'Falta', 'Atraso', 'Licencia', 'Días trabajados'];
      const sections = [];

      bloquesImpresion.forEach(blq => {
        const fechas = blq.fechas || [];
        for (let ini = 0; ini < Math.max(1, fechas.length); ini += CAPACIDAD_DIAS) {
          const slice = fechas.slice(ini, ini + CAPACIDAD_DIAS);
          const nDias = Math.max(1, slice.length);
          const colW = +(ANCHO_RESTANTE / (nDias + 5)).toFixed(3);

          const mesesGrupos = [];
          slice.forEach((d, idx) => {
            const prev = idx > 0 ? slice[idx - 1] : null;
            d._primera = !prev || d.dt.getDay() <= prev.dt.getDay() || ((d.dt - prev.dt) > 5 * 86400000);
            const ult = mesesGrupos[mesesGrupos.length - 1];
            if (!ult || ult.mes !== d.mes) mesesGrupos.push({ mes: d.mes, nombreCorto: d.nombreMes, nombreCompleto: d.nombreMesLargo, span: 1 });
            else ult.span++;
          });

          const reg = { ...regBase, modulo: blq.tituloMod };
          let cab = getCabeceraOficialHTML(reg, 'REGISTRO DE ASISTENCIA', as.modoFechas === 'meses' ? 'ASISTENCIA POR MESES —' : 'ASISTENCIA POR MÓDULO —', 'MODULO')
            .replace(/FECHA DE EMISI[ÓO]N:/gi, 'FECHA:');
          if (blq.esMeses) {
            cab = cab.replace(/<div><strong([^>]*)>MÓDULO:<\/strong>([\s\S]*?)<\/div>/i, '<div style="white-space:nowrap"><strong style="color:#063b17;font-weight:800">MESES:</strong>$2</div>');
          }
          const firmas = getFirmasOficialesHTML(reg, 'DOCENTE');

          let colgroup = `<col style="width:${ANCHO_NUM}mm"><col style="width:${ANCHO_NOM}mm">`;
          for (let k = 0; k < nDias + 5; k++) colgroup += `<col style="width:${colW}mm">`;

          const thMeses = slice.length
            ? mesesGrupos.map(g => `<th class="mes" colspan="${g.span}">${esc(g.span >= 3 ? g.nombreCompleto : g.nombreCorto)}</th>`).join('')
            : '<th class="mes">Sin fechas</th>';
          const thNums = slice.length ? slice.map(d => `<th>${esc(d.numero)}</th>`).join('') : '<th>-</th>';
          const thDias = slice.length
            ? slice.map(d => `<th class="dia-vertical${d._primera ? ' semana' : ''}"><div class="rotar-wrap"><span>${esc(d.nombreDia)}</span></div></th>`).join('')
            : '<th class="dia-vertical"><div class="rotar-wrap"><span>-</span></div></th>';
          const thResumen = resumenTitulos.map(t => `<th class="dia-vertical resumen-vertical" rowspan="3"><div class="rotar-wrap"><span>${esc(t)}</span></div></th>`).join('');

          const emptyDayCells = '<td></td>'.repeat(nDias + 5);
          let tbody = '';
          for (let i = 0; i < rowCount; i++) {
            const e = as.conNombres ? ests[i] : null;
            const nom = e ? esc(fullName(e)) : '';
            tbody += `<tr><td>${i + 1}</td><td>${nom}</td>${emptyDayCells}</tr>`;
          }

          const secHtml = `
            <section class="ph-asist-section">
              ${cab}
              <table class="ph-asist-table">
                <colgroup>${colgroup}</colgroup>
                <thead>
                  <tr>
                    <th rowspan="3">N.º</th>
                    <th rowspan="3">Apellidos y nombres</th>
                    ${thMeses}
                    ${thResumen}
                  </tr>
                  <tr>${thNums}</tr>
                  <tr>${thDias}</tr>
                </thead>
                <tbody>${tbody}</tbody>
              </table>
              <div style="margin-top:6mm">${firmas}</div>
            </section>`;
          sections.push(forPrint ? secHtml : `<div class="ph-sheet landscape" style="padding:8mm 9mm">${secHtml}</div>`);
        }
      });

      return sections.join('');
    }

    const rolLabel = ctx?.isDirector ? 'Dirección · Todas las áreas' : 'Docente · Registro oficial';
    container.innerHTML = `
      <div class="ph-wrap as-blanco-studio">
        <button type="button" id="ph-as-print" hidden>Imprimir / PDF</button>
        <div class="asb-filter-slot">${renderDocFilterBar('ph-as-print')}</div>

        <div class="asb-workspace">
          <aside class="asb-config-panel" aria-label="Configuración de planilla">
            <section class="asb-group">
              <h3 class="asb-group-title">1. Nómina y formato</h3>
              <div class="asb-grid-2">
                <div class="ph-field">
                  <label for="ph-as-nombres">Nómina</label>
                  <select id="ph-as-nombres">
                    <option value="1" ${as.conNombres ? 'selected' : ''}>Con nombres (${ests.length})</option>
                    <option value="0" ${!as.conNombres ? 'selected' : ''}>Sin nombres (en blanco)</option>
                  </select>
                </div>
                ${!as.conNombres ? `
                <div class="ph-field">
                  <label for="ph-as-filas">Filas en blanco</label>
                  <input type="number" id="ph-as-filas" min="5" max="60" value="${as.filasBlanco}">
                </div>` : `
                <div class="ph-field">
                  <label for="ph-as-modo">Modo de Fechas</label>
                  <select id="ph-as-modo">
                    <option value="modulos" ${as.modoFechas === 'modulos' ? 'selected' : ''}>Por Módulos (Automático)</option>
                    <option value="meses" ${as.modoFechas === 'meses' ? 'selected' : ''}>Por Meses</option>
                  </select>
                </div>`}
              </div>
              ${!as.conNombres ? `
              <div class="ph-field" style="margin-top:10px">
                <label for="ph-as-modo">Modo de Fechas</label>
                <select id="ph-as-modo">
                  <option value="modulos" ${as.modoFechas === 'modulos' ? 'selected' : ''}>Por Módulos (Automático)</option>
                  <option value="meses" ${as.modoFechas === 'meses' ? 'selected' : ''}>Por Meses Seleccionados</option>
                </select>
              </div>` : ''}
            </section>

            <section class="asb-group">
              <h3 class="asb-group-title">2. Días de clases</h3>
              <div class="ph-chip-group asb-dias-group">
                ${DIAS_NOMBRES.map(d => {
                  const chk = diasSet.has(d.id);
                  return `<label class="ph-chip ${chk ? 'checked' : ''}"><input type="checkbox" class="ph-as-dia" value="${d.id}" ${chk ? 'checked' : ''}>${d.lbl}</label>`;
                }).join('')}
              </div>
            </section>

            <section class="asb-group">
              ${as.modoFechas === 'meses' ? `
              <h3 class="asb-group-title">3. Meses (${totalValidas} días efectivos)</h3>
              <div class="ph-chip-group asb-meses-group">
                ${MESES_NOMBRES.map((mNom, idx) => {
                  const mId = idx + 1;
                  const chk = as.mesesSel.includes(mId);
                  return `<label class="ph-chip ${chk ? 'checked' : ''}"><input type="checkbox" class="ph-as-mes" value="${mId}" ${chk ? 'checked' : ''}>${mNom}</label>`;
                }).join('')}
              </div>
              ` : `
              <h3 class="asb-group-title">3. Periodo y módulos</h3>
              <div class="asb-grid-2">
                <div class="ph-field">
                  <label>Inicio de Clases</label>
                  <button type="button" class="ph-fecha-larga" id="ph-as-ini-btn">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/></svg>
                    <span>${esc(as.fechaInicio)}</span>
                  </button>
                </div>
                <div class="ph-field">
                  <label>Fin de Clases</label>
                  <button type="button" class="ph-fecha-larga" id="ph-as-fin-btn">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/></svg>
                    <span>${esc(as.fechaFin)}</span>
                  </button>
                </div>
                <div class="ph-field">
                  <label for="ph-as-seg">2da Instancia (días)</label>
                  <input type="number" id="ph-as-seg" min="0" max="20" value="${as.segundaInstancia}">
                </div>
                <div class="ph-field">
                  <label for="ph-as-sobrante">Sobrantes al</label>
                  <select id="ph-as-sobrante">
                    <option value="ultimo" ${as.sobranteA === 'ultimo' ? 'selected' : ''}>Último módulo</option>
                    <option value="primero" ${as.sobranteA === 'primero' ? 'selected' : ''}>Primer módulo</option>
                  </select>
                </div>
              </div>
              <div class="ph-field" style="margin-top:10px">
                <label for="ph-as-mod">Módulo a imprimir</label>
                <select id="ph-as-mod">
                  <option value="TODOS" ${as.moduloSel === 'TODOS' ? 'selected' : ''}>Todos los módulos (${modNames.length})</option>
                  ${modNames.map((mn, idx) => `<option value="${idx}" ${String(as.moduloSel) === String(idx) ? 'selected' : ''}>M${idx + 1}: ${esc(mn)}</option>`).join('')}
                </select>
              </div>
              <div class="asb-badges">
                <span class="ph-badge ph-badge-blue">Total efectivos: ${totalValidas} días (−${as.segundaInstancia} de 2da Inst.)</span>
                ${resumenModulos.map(rm => {
                  const iniTxt = rm.fechas[0]?.iso ? rm.fechas[0].iso.slice(5) : '-';
                  const finTxt = rm.fechas[rm.fechas.length - 1]?.iso ? rm.fechas[rm.fechas.length - 1].iso.slice(5) : '-';
                  return `<span class="ph-badge ph-badge-green">M${rm.idx + 1}: ${rm.fechas.length} días (${iniTxt} a ${finTxt})</span>`;
                }).join('')}
              </div>
              `}
            </section>
          </aside>

          <div class="asb-preview-panel">
            <div class="asb-preview-bar">
              <span>Vista previa de impresión · Carta Horizontal</span>
              <span class="asb-preview-count">${ests.length} estudiantes</span>
            </div>
            <div class="ph-sheet-stage" id="ph-as-preview">${buildAsistenciaSectionsHtml(false)}</div>
          </div>
        </div>
      </div>`;

    bindDocFilterBar(container, () => renderAsistenciaBlanco(container, ctx));
    const sNom = container.querySelector('#ph-as-nombres');
    if (sNom) sNom.onchange = () => { as.conNombres = sNom.value === '1'; renderAsistenciaBlanco(container, ctx); };
    const inFil = container.querySelector('#ph-as-filas');
    if (inFil) inFil.oninput = () => { as.filasBlanco = Math.max(1, Number(inFil.value) || 20); renderAsistenciaBlanco(container, ctx); };
    const sModo = container.querySelector('#ph-as-modo');
    if (sModo) sModo.onchange = () => { as.modoFechas = sModo.value; renderAsistenciaBlanco(container, ctx); };

    container.querySelectorAll('.ph-as-dia').forEach(cb => {
      cb.onchange = () => {
        const val = Number(cb.value);
        if (cb.checked) { if (!as.diasSemana.includes(val)) as.diasSemana.push(val); }
        else { as.diasSemana = as.diasSemana.filter(x => x !== val); }
        renderAsistenciaBlanco(container, ctx);
      };
    });
    container.querySelectorAll('.ph-as-mes').forEach(cb => {
      cb.onchange = () => {
        const val = Number(cb.value);
        if (cb.checked) { if (!as.mesesSel.includes(val)) as.mesesSel.push(val); }
        else { as.mesesSel = as.mesesSel.filter(x => x !== val); }
        renderAsistenciaBlanco(container, ctx);
      };
    });

    function abrirCalAsistencia(targetKey, titulo) {
      abrirCalendarioPanel(as[targetKey], titulo, valor => {
        as[targetKey] = valor;
        renderAsistenciaBlanco(container, ctx);
      });
    }

    const bIni = container.querySelector('#ph-as-ini-btn');
    const bFin = container.querySelector('#ph-as-fin-btn');
    const inSeg = container.querySelector('#ph-as-seg');
    const sSob = container.querySelector('#ph-as-sobrante');
    const sMod = container.querySelector('#ph-as-mod');
    if (bIni) bIni.onclick = () => abrirCalAsistencia('fechaInicio', 'Inicio de clases');
    if (bFin) bFin.onclick = () => abrirCalAsistencia('fechaFin', 'Fin de clases');
    if (inSeg) inSeg.oninput = () => { as.segundaInstancia = Math.max(0, Number(inSeg.value) || 0); renderAsistenciaBlanco(container, ctx); };
    if (sSob) sSob.onchange = () => { as.sobranteA = sSob.value; renderAsistenciaBlanco(container, ctx); };
    if (sMod) sMod.onchange = () => { as.moduloSel = sMod.value; renderAsistenciaBlanco(container, ctx); };

    container.querySelector('template.calif-acciones-superiores').descargarPdf = () => downloadSheetPdf('Asistencia_en_Blanco', buildAsistenciaSectionsHtml(true), true, false, '8mm 9mm');
    const pBtn = container.querySelector('#ph-as-print');
    if (pBtn) pBtn.onclick = () => {
      printSheetHtml('Registro de Asistencia en Blanco', buildAsistenciaSectionsHtml(true), true, false, '8mm 9mm');
    };
    const tPrev = container.querySelector('#ph-as-toggle-preview');
    const prevPanel = container.querySelector('.asb-preview-panel');
    if (tPrev && prevPanel) {
      tPrev.onclick = () => {
        const oculto = prevPanel.classList.toggle('is-collapsed');
        tPrev.setAttribute('aria-expanded', String(!oculto));
        tPrev.textContent = oculto ? 'Ver vista previa' : 'Ocultar vista previa';
      };
    }
    if (window.gsap && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      const studio = container.querySelector('.as-blanco-studio');
      if (studio) window.gsap.fromTo(studio, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out', clearProps: 'transform,opacity' });
    }
  }

  // 5. ACTA DE NOTAS / CIERRE DE MÓDULO (DISEÑO BOLETÍN CENTRALIZADOR CON BORDES REDONDEADOS)
  function renderActaNotas(container, ctx) {
    const doc = getDocenteActual(ctx);

    const buildActaCursoHtml = (areaKeyArg, nivelArg, paraleloArg) => {
      const data = getCentralizador(areaKeyArg, nivelArg, _docState.gestion, _docState.semestre, paraleloArg);
      let ests = data.estudiantes || [];
      if (ests.length === 0) {
        ests = getEstudiantes(areaKeyArg, nivelArg, paraleloArg, _docState.gestion, _docState.semestre);
      }

      let promovidos = 0, postergados = 0, sinNota = 0, retirados = 0;
      const rows = ests.map((e, i) => {
        const prom = typeof e.promedio === 'number' && !isNaN(e.promedio) ? Math.round(e.promedio) : null;
        const calcEst = typeof window.estadoCentralizadorCalif === 'function' ? window.estadoCentralizadorCalif(e) : '';
        let estTxt = String(calcEst || (prom >= 51 ? 'PROMOVIDO' : (prom != null ? 'POSTERGADO' : 'PENDIENTE'))).toUpperCase();
        if (estTxt === 'APROBADO') estTxt = 'PROMOVIDO';
        const estColor = typeof window.colorEstadoCalif === 'function'
          ? window.colorEstadoCalif(estTxt)
          : (estTxt.startsWith('PROMOVIDO') ? '#166534' : (estTxt === 'POSTERGADO' ? '#991b1b' : '#64748b'));
        let estBg = '#f1f5f9';
        let estBorder = '#94a3b8';
        if (estTxt.startsWith('PROMOVIDO')) { estBg = '#dcfce7'; estBorder = '#22c55e'; promovidos++; }
        else if (estTxt === 'POSTERGADO' || estTxt === 'REPROBADO') { estBg = '#fee2e2'; estBorder = '#ef4444'; postergados++; }
        else if (estTxt === 'RETIRADO') retirados++;
        else { sinNota++; }
        return { n: i + 1, nombre: fullName(e), ci: e.ci || 'S/N', prom, estTxt, estColor, estBg, estBorder };
      });

      const reg = buildRegistroObj(areaKeyArg, nivelArg, paraleloArg, _docState.gestion, _docState.semestre, doc.name, 'ACTA OFICIAL DE CIERRE DE NOTAS');
      return {
        tieneEsts: rows.length > 0,
        html: `
        <div class="ph-sheet">
          ${getCabeceraOficialHTML(reg, 'ACTA OFICIAL DE CIERRE DE NOTAS', 'CENTRALIZADOR DE CIERRE —', 'ASUNTO')}
          <div class="ph-acta-resumen" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:8px 0 8px;font-size:8.4pt;text-align:center">
            <div style="border:0.8pt solid #063b17;background:#f8fafc;padding:5px;border-radius:6px"><strong style="color:#063b17">Inscritos:</strong> ${rows.length}</div>
            <div style="border:0.8pt solid #166534;background:#f0fdf4;padding:5px;border-radius:6px;color:#166534"><strong>Promovidos:</strong> ${promovidos}</div>
            <div style="border:0.8pt solid #991b1b;background:#fef2f2;padding:5px;border-radius:6px;color:#991b1b"><strong>Postergados:</strong> ${postergados}</div>
            <div style="border:0.8pt solid #64748b;background:#f8fafc;padding:5px;border-radius:6px;color:#475569"><strong>Pendientes:</strong> ${sinNota} · <strong>Retirados:</strong> ${retirados}</div>
          </div>
          <table class="cen-main-table" style="width:100%;table-layout:fixed;border-collapse:separate;border-spacing:2.5px 2.5px;font-size:7.6pt;margin-bottom:8pt;border:none">
            <colgroup>
              <col style="width:7%">
              <col style="width:45%">
              <col style="width:15%">
              <col style="width:13%">
              <col style="width:20%">
            </colgroup>
            <thead>
              <tr style="background-color:transparent;color:#14532d">
                <th style="background:#f0fdf4;color:#14532d;border:0.75pt solid #4d9b6a;border-radius:6px;padding:4pt 2pt;text-align:center;font-weight:800">N°</th>
                <th style="background:#f0fdf4;color:#14532d;border:0.75pt solid #4d9b6a;border-radius:6px;padding:4pt 6pt;text-align:left;font-weight:800">PARTICIPANTE / APELLIDOS Y NOMBRES</th>
                <th style="background:#f0fdf4;color:#14532d;border:0.75pt solid #4d9b6a;border-radius:6px;padding:4pt 3pt;text-align:center;font-weight:800">C.I.</th>
                <th style="background:#fef08a;color:#713f12;border:0.85pt solid #ca8a04;border-radius:6px;padding:4pt 2pt;text-align:center;font-weight:900">NOTA FINAL</th>
                <th style="background:#f0fdf4;color:#14532d;border:0.75pt solid #4d9b6a;border-radius:6px;padding:4pt 3pt;text-align:center;font-weight:800">ESTADO</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, i) => {
                const esPar = i % 2 === 1;
                const bg = esPar ? '#f0fdf4' : '#ffffff';
                const numFmt = r.n < 10 ? `0${r.n}` : `${r.n}`;
                return `<tr data-resultado="${r.estTxt.startsWith('PROMOVIDO') ? 'promovido' : ['POSTERGADO', 'REPROBADO'].includes(r.estTxt) ? 'postergado' : 'pendiente'}" style="background:${bg}">
                  <td style="border:0.6pt solid #86efac;border-radius:4px;padding:3pt;text-align:center;font-weight:${esPar ? '700' : '400'}">${numFmt}</td>
                  <td style="border:0.6pt solid #86efac;border-radius:4px;padding:3pt 6pt;text-align:left;font-weight:${esPar ? '700' : '400'}">${esc(r.nombre)}</td>
                  <td style="border:0.6pt solid #86efac;border-radius:4px;padding:3pt;text-align:center;font-weight:${esPar ? '700' : '400'}">${esc(r.ci)}</td>
                  <td style="border:0.8pt solid ${r.estBorder};border-radius:4px;padding:3pt;text-align:center;background:${r.estBg};color:${r.estColor};font-weight:900">${r.prom ?? '-'}</td>
                  <td style="border:0.6pt solid ${r.estBorder};border-radius:4px;padding:3pt;text-align:center;background:${r.estBg};font-weight:800;color:${r.estColor}">${esc(r.estTxt)}</td>
                </tr>`;
              }).join('') || '<tr><td colspan="5" style="text-align:center;padding:12pt">No hay participantes registrados.</td></tr>'}
            </tbody>
          </table>
          <div style="margin-top:18px">${getFirmasOficialesHTML(reg, 'DOCENTE')}</div>
        </div>`
      };
    };

    const targetAreas = _docState.isDirector ? getTargetAreas(_docState.areaKey) : [{ key: _docState.areaKey, nombre: getAreaLabel(_docState.areaKey) }];
    const buildPreviewHtml = () => {
      const sheets = [];
      targetAreas.forEach(a => {
        if (!getNivelesForArea(a.key).includes(_docState.nivel)) return;
        const res = buildActaCursoHtml(a.key, _docState.nivel, _docState.paralelo);
        if (res.tieneEsts || targetAreas.length === 1) sheets.push(res.html);
      });
      return sheets.join('<div style="page-break-after:always;height:14px"></div>') || buildActaCursoHtml(_docState.areaKey, _docState.nivel, _docState.paralelo).html;
    };

    const buildActaAlcanceHtml = (alcance = 'actual') => {
      if (alcance === 'actual') return buildPreviewHtml();
      const allCat = getAreasCatalog();
      let areasList = [];
      let soloNivelActual = false;
      if (String(alcance).startsWith('area:')) {
        const ak = String(alcance).slice(5);
        areasList = allCat.filter(a => a.key === ak);
      } else if (alcance === 'carrera') {
        areasList = targetAreas.slice(0, 1);
      } else if (alcance === 'tecnica') {
        areasList = allCat.filter(a => a.tipo === 'tecnica');
      } else if (alcance === 'humanistica') {
        areasList = allCat.filter(a => a.tipo === 'humanistica');
      } else {
        areasList = allCat;
      }
      const sheets = [];
      areasList.forEach(a => {
        const nivs = soloNivelActual ? [_docState.nivel] : getNivelesForArea(a.key);
        nivs.forEach(nv => {
          const res = buildActaCursoHtml(a.key, nv, _docState.paralelo);
          if (res.tieneEsts) sheets.push(res.html);
        });
      });
      return sheets.join('<div style="page-break-after:always"></div>') || buildPreviewHtml();
    };

    container.innerHTML = `
      <div class="ph-wrap">
        <button type="button" id="ph-acta-print" hidden>Imprimir / PDF</button>
        ${renderDocFilterBar('ph-acta-print')}
        <div class="ph-sheet-stage" id="ph-acta-preview">${buildPreviewHtml()}</div>
      </div>`;

    bindDocFilterBar(container, () => renderActaNotas(container, ctx));
    const ejecutarActaDoc = (esPdf) => {
      if (!_docState.isDirector) {
        const h = buildPreviewHtml();
        return esPdf ? downloadSheetPdf('Acta_de_Notas', h, false, true, '10mm 15mm 10mm 20mm') : printSheetHtml('Acta de Notas', h, false, true, '10mm 15mm 10mm 20mm');
      }
      const ops = [
        { id: 'actual', label: 'Solo curso seleccionado', desc: `${getAreaLabel(_docState.areaKey)} · ${_docState.nivel}` },
        ...(targetAreas.length === 1 ? [{ id: 'carrera', label: `Todos los niveles de ${targetAreas[0].nombre}`, desc: 'Incluye todos los niveles/cursos de esta carrera o materia' }] : []),
        { id: 'tecnica', label: 'Todos los niveles — Área Técnica Tecnológica', desc: 'Todas las carreras técnicas y niveles con inscritos' },
        { id: 'humanistica', label: 'Todos los niveles — Área Educación Humanística', desc: 'Todas las materias y cursos humanísticos con inscritos' },
        { id: 'general', label: 'Todo el CEA (General)', desc: 'Área Técnica y Humanística completas' }
      ];
      abrirModalAlcanceImpresionDirector('Acta de Notas / Cierre', esPdf, ops, (alc) => {
        const h = buildActaAlcanceHtml(alc);
        if (esPdf) downloadSheetPdf('Acta_de_Notas_' + alc, h, false, true, '10mm 15mm 10mm 20mm');
        else printSheetHtml('Acta de Notas', h, false, true, '10mm 15mm 10mm 20mm');
      });
    };
    const pBtn = container.querySelector('#ph-acta-print');
    container.querySelector('template.calif-acciones-superiores').descargarPdf = () => ejecutarActaDoc(true);
    if (pBtn) pBtn.onclick = () => ejecutarActaDoc(false);
  }

  // 5. SEGUIMIENTO DE TRABAJOS
  function renderSeguimientoTrabajos(container, ctx) {
    const doc = getDocenteActual(ctx);
    const ests = getEstudiantes(_docState.areaKey, _docState.nivel, _docState.paralelo, _docState.gestion, _docState.semestre);
    const courseKey = `${_docState.areaKey}|${_docState.nivel}|${_docState.paralelo}|${_docState.gestion}|${_docState.semestre}`;

    let store = {};
    try { store = JSON.parse(localStorage.getItem(LS_TRABAJOS_KEY) || '{}'); } catch (e) { store = {}; }
    if (!store[courseKey]) {
      store[courseKey] = {
        tareas: ['Práctica 1', 'Trabajo Grupal', 'Evaluación Parcial'],
        estados: {}
      };
    }
    const courseData = store[courseKey];
    const saveStore = () => { try { localStorage.setItem(LS_TRABAJOS_KEY, JSON.stringify(store)); } catch (e) {} };

    container.innerHTML = `
      <div class="ph-wrap">
        <div class="ph-header">
          <div>
            <h2 class="ph-header-title">Seguimiento de Trabajos y Actividades</h2>
            <p class="ph-header-sub">Lista de participantes integrada desde Afiliación • Crea columnas de tareas y registra entregas</p>
          </div>
          <div class="ph-actions">
            <button type="button" class="ph-btn ph-btn-ghost-white" id="ph-trk-print">Imprimir</button>
          </div>
        </div>
        ${renderDocFilterBar()}
        <div class="ph-card" style="padding:12px 16px">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end">
            <div class="ph-field" style="max-width:300px">
              <label>Nueva Actividad / Práctica</label>
              <input type="text" id="ph-trk-new-name" placeholder="Ej. Práctica 2, Exposición, Carpeta...">
            </div>
            <button type="button" class="ph-btn ph-btn-primary" id="ph-trk-add">+ Agregar Actividad</button>
            <div style="font-size:0.8rem;color:#475569;padding-bottom:6px">
              Actividades actuales: <strong>${courseData.tareas.map(t => esc(t)).join(' • ')}</strong>
            </div>
          </div>
        </div>
        <div class="ph-card">
          <div class="ph-card-title">
            <span>Control de Entregas (${ests.length} participantes)</span>
            <span class="ph-badge ph-badge-blue">${courseData.tareas.length} actividades</span>
          </div>
          ${ests.length === 0 ? '<div class="ph-empty">No hay participantes registrados en Afiliación para este curso/nivel.</div>' : `
          <div class="ph-table-wrap">
            <table class="ph-table">
              <thead>
                <tr>
                  <th>N°</th>
                  <th>Participante</th>
                  ${courseData.tareas.map((t, ti) => `
                    <th>
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                        <span>${esc(t)}</span>
                        ${courseData.tareas.length > 1 ? `<button type="button" class="ph-trk-del" data-ti="${ti}" title="Quitar actividad" style="background:none;border:none;color:#dc2626;cursor:pointer;font-weight:800">&times;</button>` : ''}
                      </div>
                    </th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${ests.map((e, ei) => {
                  const sid = e.ci || fullName(e);
                  if (!courseData.estados[sid]) courseData.estados[sid] = {};
                  let entregados = 0;
                  courseData.tareas.forEach((_, ti) => { if (courseData.estados[sid][ti] === 'entregado') entregados++; });
                  return `
                    <tr>
                      <td>${ei + 1}</td>
                      <td>
                        <strong>${esc(fullName(e))}</strong>
                        <div style="font-size:0.72rem;color:#64748b">${entregados}/${courseData.tareas.length} entregados</div>
                      </td>
                      ${courseData.tareas.map((t, ti) => {
                        const val = courseData.estados[sid][ti] || 'pendiente';
                        return `<td>
                          <div class="ph-trk-pills" data-sid="${esc(sid)}" data-ti="${ti}">
                            <button type="button" class="ph-trk-pill ${val === 'entregado' ? 'active-ok' : ''}" data-val="entregado" title="Entregado">&#10003; Ent.</button>
                            <button type="button" class="ph-trk-pill ${val === 'pendiente' ? 'active-pend' : ''}" data-val="pendiente" title="Pendiente">Pend.</button>
                            <button type="button" class="ph-trk-pill ${val === 'no' ? 'active-no' : ''}" data-val="no" title="No presentó">&#10005; No</button>
                          </div>
                        </td>`;
                      }).join('')}
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>`}
        </div>
      </div>`;

    bindDocFilterBar(container, () => renderSeguimientoTrabajos(container, ctx));
    container.querySelectorAll('.ph-table tbody tr').forEach(tr => {
      tr.style.cursor = 'pointer';
      tr.onclick = (ev) => {
        if (ev.target.closest('button,select,input,a')) return;
        const was = tr.classList.contains('ph-row-selected');
        container.querySelectorAll('.ph-table tbody tr.ph-row-selected').forEach(x => x.classList.remove('ph-row-selected'));
        if (!was) tr.classList.add('ph-row-selected');
      };
    });
    const addBtn = container.querySelector('#ph-trk-add');
    const addInp = container.querySelector('#ph-trk-new-name');
    if (addBtn) {
      addBtn.onclick = () => {
        const nom = (addInp?.value || '').trim() || `Actividad ${courseData.tareas.length + 1}`;
        courseData.tareas.push(nom);
        saveStore();
        renderSeguimientoTrabajos(container, ctx);
      };
    }
    container.querySelectorAll('.ph-trk-del').forEach(btn => {
      btn.onclick = () => {
        const ti = Number(btn.getAttribute('data-ti'));
        courseData.tareas.splice(ti, 1);
        saveStore();
        renderSeguimientoTrabajos(container, ctx);
      };
    });
    container.querySelectorAll('.ph-trk-pill').forEach(btn => {
      btn.onclick = () => {
        const wrap = btn.closest('.ph-trk-pills');
        const sid = wrap.getAttribute('data-sid');
        const ti = Number(wrap.getAttribute('data-ti'));
        const val = btn.getAttribute('data-val');
        if (!courseData.estados[sid]) courseData.estados[sid] = {};
        courseData.estados[sid][ti] = val;
        saveStore();
        renderSeguimientoTrabajos(container, ctx);
      };
    });
    const printBtn = container.querySelector('#ph-trk-print');
    if (printBtn) {
      printBtn.onclick = () => {
        const reg = buildRegistroObj(_docState.areaKey, _docState.nivel, _docState.paralelo, _docState.gestion, _docState.semestre, doc.name, 'SEGUIMIENTO DE TRABAJOS');
        const html = `<div class="ph-sheet landscape">
          ${getCabeceraOficialHTML(reg, 'CONTROL DE SEGUIMIENTO DE TRABAJOS', 'ACTIVIDADES Y PRÁCTICAS —', 'ASUNTO')}
          <table class="ph-sheet-table ph-sheet-table-green" style="margin-top:8px">
            <thead><tr><th>N°</th><th>Participante</th>${courseData.tareas.map(t => `<th>${esc(t)}</th>`).join('')}</tr></thead>
            <tbody>
              ${ests.map((e, i) => {
                const sid = e.ci || fullName(e);
                return `<tr><td style="text-align:center">${i + 1}</td><td>${esc(fullName(e))}</td>${courseData.tareas.map((_, ti) => {
                  const v = courseData.estados[sid]?.[ti] || 'pendiente';
                  return `<td style="text-align:center">${v === 'entregado' ? 'Entregado' : (v === 'no' ? 'No presentó' : 'Pendiente')}</td>`;
                }).join('')}</tr>`;
              }).join('')}
            </tbody>
          </table>
          <div style="margin-top:16px">${getFirmasOficialesHTML(reg, 'DOCENTE')}</div>
        </div>`;
        printSheetHtml('Seguimiento de Trabajos', html, true, true);
      };
    }
  }

  window.renderVistaHerramientaDocente = function (container, subTab, ctx) {
    if (!container) return;
    ensureDocDefaults(ctx);
    const map = {
      riesgo_academico: renderRiesgoAcademico,
      citacion_participante: renderCitacionParticipante,
      planilla_blanco: renderPlanillaBlanco,
      asistencia_blanco: renderAsistenciaBlanco,
      acta_notas: renderActaNotas,
      entrega_docs: (cont) => renderDirEntregaDocs(cont, ctx)
    };
    const fn = map[subTab] || renderRiesgoAcademico;
    fn(container, ctx);
  };

  /* =========================================================
     PANEL DIRECTOR (5 HERRAMIENTAS)
     ========================================================= */
  function renderDirPeriodBar() {
    return `
      <div class="ph-filters">
        <div class="ph-field" style="max-width:150px">
          <label>Gestión</label>
          <select id="ph-dir-gestion">
            ${['2024', '2025', '2026', '2027'].map(g => `<option value="${g}" ${g === _dirState.gestion ? 'selected' : ''}>${g}</option>`).join('')}
          </select>
        </div>
        <div class="ph-field" style="max-width:170px">
          <label>Semestre</label>
          <select id="ph-dir-semestre">
            <option value="Primer Semestre" ${_dirState.semestre === 'Primer Semestre' ? 'selected' : ''}>Primer Semestre</option>
            <option value="Segundo Semestre" ${_dirState.semestre === 'Segundo Semestre' ? 'selected' : ''}>Segundo Semestre</option>
          </select>
        </div>
      </div>`;
  }

  function bindDirPeriodBar(container, rerender) {
    const g = container.querySelector('#ph-dir-gestion');
    const s = container.querySelector('#ph-dir-semestre');
    if (g) g.onchange = () => { _dirState.gestion = g.value; rerender(); };
    if (s) s.onchange = () => { _dirState.semestre = s.value; rerender(); };
  }

  // 1. TABLA DE AVANCE DOCENTE JERÁRQUICA POR CARRERA / ÁREA Y NIVELES
  function renderDirAvance(container) {
    const areas = getAreasCatalog();
    const grupos = [];
    let totEst = 0, totConNota = 0, totNivelesActivos = 0;

    areas.forEach(a => {
      if (_dirState.avanceAreaFilter === 'tecnica' && a.tipo !== 'tecnica') return;
      if (_dirState.avanceAreaFilter === 'humanistica' && a.tipo !== 'humanistica') return;
      const nivelesRows = [];
      let areaEst = 0, areaConNota = 0;
      getNivelesForArea(a.key).forEach(n => {
        const data = getCentralizador(a.key, n, _dirState.gestion, _dirState.semestre, 'TODOS');
        const ests = data.estudiantes || [];
        if (ests.length === 0) return;
        let conNota = 0;
        ests.forEach(e => {
          const validas = (e.notas || []).filter(Number.isFinite);
          if (validas.length > 0 || Number.isFinite(e.promedio)) conNota++;
        });
        const pct = ests.length ? Math.round((conNota / ests.length) * 100) : 0;
        areaEst += ests.length;
        areaConNota += conNota;
        totNivelesActivos++;
        nivelesRows.push({ nivel: n, total: ests.length, conNota, pendientes: ests.length - conNota, pct });
      });
      if (areaEst === 0) return;
      totEst += areaEst;
      totConNota += areaConNota;
      grupos.push({
        key: a.key,
        nombre: a.nombre,
        tipo: a.tipo,
        total: areaEst,
        conNota: areaConNota,
        pendientes: areaEst - areaConNota,
        pct: areaEst ? Math.round((areaConNota / areaEst) * 100) : 0,
        niveles: nivelesRows
      });
    });

    const pctGlobal = totEst ? Math.round((totConNota / totEst) * 100) : 0;
    const gruposTec = grupos.filter(g => g.tipo === 'tecnica');
    const gruposHum = grupos.filter(g => g.tipo === 'humanistica');

    const renderTablaGrupo = (lista, tituloGrupo) => {
      if (!lista.length) return '';
      return `
        <div class="ph-card">
          <h3 class="ph-card-title">
            <span>${esc(tituloGrupo)}</span>
            <span style="font-size:0.76rem;color:#93c5fd;font-weight:700">Haz clic en una carrera/materia para ver sus niveles</span>
          </h3>
          <div class="ph-table-wrap">
            <table class="ph-table ph-table-avance-jer">
              <thead><tr><th>Carrera / Área y Nivel</th><th style="text-align:center">Niveles</th><th style="text-align:center">Inscritos</th><th style="text-align:center">Con Nota</th><th style="text-align:center">Pendientes</th><th>Avance</th></tr></thead>
              <tbody>
                ${lista.map(g => {
                  const abierto = !!_dirState.avanceExpanded[g.key];
                  const cls = g.pct < 40 ? 'low' : (g.pct < 80 ? 'mid' : '');
                  const parentRow = `
                    <tr class="ph-av-parent-row ${abierto ? 'is-open' : ''}" data-av-key="${esc(g.key)}" style="cursor:pointer">
                      <td>
                        <span class="ph-av-caret">${abierto ? '−' : '+'}</span>
                        <strong>${esc(g.nombre)}</strong>
                      </td>
                      <td style="text-align:center"><span class="ph-badge ph-badge-blue">${g.niveles.length}</span></td>
                      <td style="text-align:center"><strong>${g.total}</strong></td>
                      <td style="text-align:center"><strong>${g.conNota}</strong></td>
                      <td style="text-align:center"><strong>${g.pendientes}</strong></td>
                      <td>
                        <div style="display:flex;align-items:center;gap:8px">
                          <div class="ph-prog"><div class="ph-prog-fill ${cls}" style="width:${g.pct}%"></div></div>
                          <strong>${g.pct}%</strong>
                        </div>
                      </td>
                    </tr>`;
                  const childRows = abierto ? g.niveles.map(nv => {
                    const nCls = nv.pct < 40 ? 'low' : (nv.pct < 80 ? 'mid' : '');
                    return `
                      <tr class="ph-av-child-row">
                        <td style="padding-left:32px">└ ${esc(nv.nivel)}</td>
                        <td style="text-align:center">—</td>
                        <td style="text-align:center">${nv.total}</td>
                        <td style="text-align:center">${nv.conNota}</td>
                        <td style="text-align:center">${nv.pendientes}</td>
                        <td>
                          <div style="display:flex;align-items:center;gap:8px">
                            <div class="ph-prog"><div class="ph-prog-fill ${nCls}" style="width:${nv.pct}%"></div></div>
                            <span>${nv.pct}%</span>
                          </div>
                        </td>
                      </tr>`;
                  }).join('') : '';
                  return parentRow + childRows;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
    };

    container.innerHTML = `
      <div class="ph-wrap">
        <div class="ph-header ph-header-dir">
          <div>
            <h2 class="ph-header-title">Tabla de Avance de Calificaciones</h2>
            <p class="ph-header-sub">Avance general por carrera/materia; selecciona una fila para desplegar sus niveles</p>
          </div>
          <div class="ph-actions">
            <button type="button" class="ph-btn ph-btn-ghost-white" id="ph-av-print">Imprimir Tabla</button>
          </div>
        </div>
        <div class="ph-filters">
          <div class="ph-field" style="max-width:150px">
            <label>Gestión</label>
            <select id="ph-dir-gestion">
              ${['2024', '2025', '2026', '2027'].map(g => `<option value="${g}" ${g === _dirState.gestion ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
          <div class="ph-field" style="max-width:170px">
            <label>Semestre</label>
            <select id="ph-dir-semestre">
              <option value="Primer Semestre" ${_dirState.semestre === 'Primer Semestre' ? 'selected' : ''}>Primer Semestre</option>
              <option value="Segundo Semestre" ${_dirState.semestre === 'Segundo Semestre' ? 'selected' : ''}>Segundo Semestre</option>
            </select>
          </div>
          <div class="ph-field" style="max-width:230px">
            <label>Área</label>
            <select id="ph-av-area-filter">
              <option value="todas" ${_dirState.avanceAreaFilter === 'todas' ? 'selected' : ''}>General (Técnica y Humanística)</option>
              <option value="tecnica" ${_dirState.avanceAreaFilter === 'tecnica' ? 'selected' : ''}>Solo Área Técnica Tecnológica</option>
              <option value="humanistica" ${_dirState.avanceAreaFilter === 'humanistica' ? 'selected' : ''}>Solo Área Educación Humanística</option>
            </select>
          </div>
        </div>
        <div class="ph-kpis">
          <div class="ph-kpi"><div class="ph-kpi-label">Carreras / Materias</div><div class="ph-kpi-val">${grupos.length}</div></div>
          <div class="ph-kpi"><div class="ph-kpi-label">Cursos Activos</div><div class="ph-kpi-val">${totNivelesActivos}</div></div>
          <div class="ph-kpi"><div class="ph-kpi-label">Total Participantes</div><div class="ph-kpi-val">${totEst}</div></div>
          <div class="ph-kpi ph-kpi-green"><div class="ph-kpi-label">Con Notas</div><div class="ph-kpi-val">${totConNota}</div></div>
          <div class="ph-kpi ph-kpi-blue"><div class="ph-kpi-label">Avance Global</div><div class="ph-kpi-val">${pctGlobal}%</div></div>
        </div>
        ${grupos.length === 0 ? '<div class="ph-card"><div class="ph-empty">No se encontraron estudiantes registrados en esta gestión/semestre.</div></div>' : (
          renderTablaGrupo(gruposTec, 'Área Técnica Tecnológica') +
          renderTablaGrupo(gruposHum, 'Área Educación Humanística')
        )}
      </div>`;

    bindDirPeriodBar(container, () => renderDirAvance(container));
    const avFilter = container.querySelector('#ph-av-area-filter');
    if (avFilter) avFilter.onchange = () => { _dirState.avanceAreaFilter = avFilter.value; renderDirAvance(container); };
    container.querySelectorAll('.ph-av-parent-row[data-av-key]').forEach(tr => {
      tr.onclick = () => {
        const k = tr.getAttribute('data-av-key');
        if (!k) return;
        _dirState.avanceExpanded[k] = !_dirState.avanceExpanded[k];
        renderDirAvance(container);
      };
    });
    const pBtn = container.querySelector('#ph-av-print');
    if (pBtn) pBtn.onclick = () => {
      const printRows = grupos.flatMap(g => [
        `<tr style="background:#f1f5f9"><td><strong>${esc(g.nombre)}</strong></td><td>General (${g.niveles.length} niveles)</td><td style="text-align:center"><strong>${g.total}</strong></td><td style="text-align:center"><strong>${g.conNota}</strong></td><td style="text-align:center"><strong>${g.pendientes}</strong></td><td style="text-align:center"><strong>${g.pct}%</strong></td></tr>`,
        ...g.niveles.map(nv => `<tr><td style="padding-left:18px">—</td><td>${esc(nv.nivel)}</td><td style="text-align:center">${nv.total}</td><td style="text-align:center">${nv.conNota}</td><td style="text-align:center">${nv.pendientes}</td><td style="text-align:center">${nv.pct}%</td></tr>`)
      ]).join('');
      const html = `<div class="ph-sheet">
        ${sheetHeaderHtml('Control de Avance de Calificaciones — Gestión ' + _dirState.gestion + ' / Sem. ' + _dirState.semestre)}
        <div class="ph-sheet-doc-title">TABLA DE AVANCE DE REGISTRO DE NOTAS</div>
        <table class="ph-sheet-table ph-sheet-table-green">
          <thead><tr><th>Carrera / Área</th><th>Nivel</th><th>Inscritos</th><th>Con Nota</th><th>Pendientes</th><th>Avance</th></tr></thead>
          <tbody>${printRows}</tbody>
        </table>
      </div>`;
      printSheetHtml('Tabla de Avance', html, false, false);
    };
  }

  // 2. ESTADÍSTICAS CONSOLIDADAS POR CARRERA
  function renderDirEstadisticas(container) {
    const areas = getAreasCatalog();
    let genMap = {};
    try { genMap = JSON.parse(localStorage.getItem(LS_DOCS_GENERO) || '{}'); } catch (e) { genMap = {}; }

    const stats = [];
    let tIns = 0, tHom = 0, tMuj = 0, tProm = 0, tPost = 0, tSin = 0;

    areas.forEach(a => {
      let ins = 0, hom = 0, muj = 0, prom = 0, post = 0, sin = 0;
      getNivelesForArea(a.key).forEach(n => {
        const data = getCentralizador(a.key, n, _dirState.gestion, _dirState.semestre, 'TODOS');
        (data.estudiantes || []).forEach(e => {
          ins++;
          const g = String(e.genero || genMap[e.ci] || '').toUpperCase();
          if (g.startsWith('M') || g === 'H' || g === 'MASCULINO') hom++;
          else if (g.startsWith('F') || g === 'MUJER' || g === 'FEMENINO') muj++;
          const avg = typeof e.promedio === 'number' && !isNaN(e.promedio) ? Math.round(e.promedio) : null;
          if (avg >= 51) prom++;
          else if (avg > 0) post++;
          else sin++;
        });
      });
      if (ins > 0) {
        const pctProm = Math.round((prom / ins) * 100);
        stats.push({ nombre: a.nombre, ins, hom, muj, prom, post, sin, pctProm });
        tIns += ins; tHom += hom; tMuj += muj; tProm += prom; tPost += post; tSin += sin;
      }
    });

    container.innerHTML = `
      <div class="ph-wrap">
        <div class="ph-header ph-header-dir">
          <div>
            <h2 class="ph-header-title">Estadísticas Consolidadas por Carrera</h2>
            <p class="ph-header-sub">Resumen institucional de inscritos, género y promoción académica</p>
          </div>
          <div class="ph-actions">
            <button type="button" class="ph-btn ph-btn-ghost-white" id="ph-st-print">Imprimir Estadísticas</button>
          </div>
        </div>
        ${renderDirPeriodBar()}
        <div class="ph-kpis">
          <div class="ph-kpi"><div class="ph-kpi-label">Total Inscritos</div><div class="ph-kpi-val">${tIns}</div></div>
          <div class="ph-kpi ph-kpi-green"><div class="ph-kpi-label">Promovidos (&ge; 51)</div><div class="ph-kpi-val">${tProm}</div></div>
          <div class="ph-kpi ph-kpi-red"><div class="ph-kpi-label">Postergados (&lt; 51)</div><div class="ph-kpi-val">${tPost}</div></div>
          <div class="ph-kpi ph-kpi-amber"><div class="ph-kpi-label">Sin Nota</div><div class="ph-kpi-val">${tSin}</div></div>
        </div>
        <div class="ph-card">
          ${stats.length === 0 ? '<div class="ph-empty">No hay datos consolidados para esta gestión/semestre.</div>' : `
          <div class="ph-table-wrap">
            <table class="ph-table">
              <thead><tr><th>Carrera / Área</th><th>Inscritos</th><th>Hombres</th><th>Mujeres</th><th>Promovidos</th><th>Postergados</th><th>Sin Nota</th><th>% Promoción</th></tr></thead>
              <tbody>
                ${stats.map(s => `<tr>
                  <td><strong>${esc(s.nombre)}</strong></td>
                  <td>${s.ins}</td><td>${s.hom}</td><td>${s.muj}</td>
                  <td><span class="ph-badge ph-badge-green">${s.prom}</span></td>
                  <td><span class="ph-badge ph-badge-red">${s.post}</span></td>
                  <td><span class="ph-badge ph-badge-amber">${s.sin}</span></td>
                  <td><strong>${s.pctProm}%</strong></td>
                </tr>`).join('')}
                <tr style="background:#f1f5f9;font-weight:800">
                  <td>TOTAL INSTITUCIONAL</td><td>${tIns}</td><td>${tHom}</td><td>${tMuj}</td>
                  <td>${tProm}</td><td>${tPost}</td><td>${tSin}</td>
                  <td>${tIns ? Math.round((tProm / tIns) * 100) : 0}%</td>
                </tr>
              </tbody>
            </table>
          </div>`}
        </div>
      </div>`;

    bindDirPeriodBar(container, () => renderDirEstadisticas(container));
    const pBtn = container.querySelector('#ph-st-print');
    if (pBtn) pBtn.onclick = () => {
      const html = `<div class="ph-sheet">
        ${sheetHeaderHtml('Estadísticas Institucionales por Carrera — Gestión ' + _dirState.gestion)}
        <div class="ph-sheet-doc-title">CUADRO ESTADÍSTICO POR CARRERA</div>
        <table class="ph-sheet-table ph-sheet-table-green">
          <thead><tr><th>Carrera / Área</th><th>Inscritos</th><th>Hombres</th><th>Mujeres</th><th>Promovidos</th><th>Postergados</th><th>Sin Nota</th><th>% Prom.</th></tr></thead>
          <tbody>
            ${stats.map(s => `<tr><td>${esc(s.nombre)}</td><td style="text-align:center">${s.ins}</td><td style="text-align:center">${s.hom}</td><td style="text-align:center">${s.muj}</td><td style="text-align:center">${s.prom}</td><td style="text-align:center">${s.post}</td><td style="text-align:center">${s.sin}</td><td style="text-align:center">${s.pctProm}%</td></tr>`).join('')}
          </tbody>
        </table>
      </div>`;
      printSheetHtml('Estadísticas por Carrera', html, false, false);
    };
  }

  // 3. ENTREGA DE DOCUMENTOS INSTITUCIONAL (DIRECTOR Y DOCENTE)
  function renderDirEntregaDocs(container, ctx = null) {
    const esDocente = !!(ctx && !ctx.isDirector);
    const gest = esDocente ? _docState.gestion : _dirState.gestion;
    const sem = esDocente ? _docState.semestre : _dirState.semestre;
    const areaSel = esDocente ? (_docState.areaKey || '') : (_dirState.areaKey || '__GENERAL__');

    let overrides = {};
    try { overrides = JSON.parse(localStorage.getItem(LS_DOCS_FISICOS) || '{}'); } catch (e) { overrides = {}; }

    const recopilarDocs = (areasList) => {
      const list = [];
      areasList.forEach(a => {
        getNivelesForArea(a.key).forEach(n => {
          const ests = getEstudiantes(a.key, n, esDocente ? _docState.paralelo : 'TODOS', gest, sem);
          ests.forEach(e => {
            const ci = e.ci || '';
            const sid = normStr(ci || fullName(e));
            const ov = overrides[sid] || overrides[ci] || overrides[fullName(e)] || {};
            const ciOk = ov.ci !== undefined ? !!ov.ci : !!ci;
            const certOk = ov.certNacimiento !== undefined ? !!ov.certNacimiento : !!e.certNacimiento;
            const fotoOk = ov.foto !== undefined ? !!ov.foto : !!e.foto;
            const completo = ciOk && certOk && fotoOk;
            list.push({
              sid, areaKey: a.key, area: a.nombre, nivel: n, nombre: fullName(e), ci: ci || 'S/N',
              ciOk, certOk, fotoOk, completo
            });
          });
        });
      });
      return list;
    };

    const areas = getTargetAreas(areaSel);
    const allRows = recopilarDocs(areas);
    const filtered = allRows.filter(r => {
      if (_dirState.docFilter === 'completo') return r.completo;
      if (_dirState.docFilter === 'pendiente') return !r.completo;
      return true;
    });
    const compCount = allRows.filter(r => r.completo).length;
    const pendCount = allRows.length - compCount;
    const pctComp = allRows.length ? Math.round((compCount / allRows.length) * 100) : 0;

    container.innerHTML = `
      <div class="ph-wrap">
        <template class="calif-acciones-superiores">
          <div class="calif-topbar-selects">
            ${!esDocente ? `
            <select class="calif-filter-select calif-topbar-select" aria-label="Carrera o Materia" onchange="const s=document.getElementById('ph-docs-area');if(s){s.value=this.value;s.dispatchEvent(new Event('change'));}">
              ${renderOpcionesAreasJerarquico(areaSel, true)}
            </select>` : ''}
            <select class="calif-filter-select calif-topbar-select" aria-label="Estado Documental" onchange="const s=document.getElementById('ph-docs-status');if(s){s.value=this.value;s.dispatchEvent(new Event('change'));}">
              <option value="todos" ${_dirState.docFilter === 'todos' ? 'selected' : ''}>Todos (${allRows.length})</option>
              <option value="completo" ${_dirState.docFilter === 'completo' ? 'selected' : ''}>Completos (${compCount})</option>
              <option value="pendiente" ${_dirState.docFilter === 'pendiente' ? 'selected' : ''}>Pendientes (${pendCount})</option>
            </select>
          </div>
          <div class="calif-estado-planilla"></div>
          <button type="button" class="btn-calif btn-calif-secondary btn-topbar-pdf" ${!esDocente ? 'data-no-print-fx="1"' : ''} onclick="window.__phDocsPdf?.()">${SVG_DOWNLOAD_ICON} PDF</button>
          <button type="button" class="btn-calif btn-calif-secondary btn-topbar-imprimir" ${!esDocente ? 'data-no-print-fx="1"' : ''} onclick="document.getElementById('ph-doc-print')?.click()">${SVG_PRINT_ICON} Imprimir</button>
        </template>
        <div class="ph-header ph-header-dir">
          <div>
            <h2 class="ph-header-title">Control de Entrega de Documentos</h2>
            <p class="ph-header-sub">Haz clic en cualquier fila para resaltarla y en cada pastilla (C.I., Cert. Nac., Foto) para cambiar su estado</p>
          </div>
          <div class="ph-actions">
            <button type="button" class="ph-btn ph-btn-ghost-white" id="ph-doc-print" ${!esDocente ? 'data-no-print-fx="1"' : ''}>Imprimir Reporte</button>
          </div>
        </div>
        <div class="ph-filters">
          ${!esDocente ? `
          <div class="ph-field">
            <label>Área / Carrera / Materia</label>
            <select id="ph-docs-area">
              ${renderOpcionesAreasJerarquico(areaSel, true)}
            </select>
          </div>` : ''}
          <div class="ph-field" style="max-width:210px">
            <label>Estado Documental</label>
            <select id="ph-docs-status">
              <option value="todos" ${_dirState.docFilter === 'todos' ? 'selected' : ''}>Todos (${allRows.length})</option>
              <option value="completo" ${_dirState.docFilter === 'completo' ? 'selected' : ''}>Completos (${compCount})</option>
              <option value="pendiente" ${_dirState.docFilter === 'pendiente' ? 'selected' : ''}>Pendientes (${pendCount})</option>
            </select>
          </div>
        </div>
        <div class="ph-kpis">
          <div class="ph-kpi"><div class="ph-kpi-label">Total Revisados</div><div class="ph-kpi-val">${allRows.length}</div></div>
          <div class="ph-kpi ph-kpi-green"><div class="ph-kpi-label">Completos</div><div class="ph-kpi-val">${compCount}</div></div>
          <div class="ph-kpi ph-kpi-amber"><div class="ph-kpi-label">Pendientes</div><div class="ph-kpi-val">${pendCount}</div></div>
          <div class="ph-kpi ph-kpi-blue"><div class="ph-kpi-label">Cumplimiento</div><div class="ph-kpi-val">${pctComp}%</div></div>
        </div>
        <div class="ph-card">
          ${filtered.length === 0 ? '<div class="ph-empty">No hay registros para los filtros seleccionados.</div>' : `
          <div class="ph-table-wrap">
            <table class="ph-table">
              <thead><tr><th>N°</th><th>Participante</th><th>C.I.</th><th>Carrera / Nivel</th><th>Fotoc. C.I.</th><th>Cert. Nac.</th><th>Foto</th><th>Estado</th></tr></thead>
              <tbody>
                ${filtered.map((r, i) => `
                  <tr class="${_dirState.docSelectedSid === r.sid ? 'ph-row-selected' : ''}" data-doc-row="${esc(r.sid)}" style="cursor:pointer">
                    <td>${i + 1}</td>
                    <td><strong>${esc(r.nombre)}</strong></td>
                    <td>${esc(r.ci)}</td>
                    <td>${esc(r.area)} <span class="ph-doc-nivel-sub">(${esc(r.nivel)})</span></td>
                    <td><button type="button" class="ph-badge ph-badge-toggle ${r.ciOk ? 'ph-badge-green' : 'ph-badge-red'}" data-doc-sid="${esc(r.sid)}" data-doc-field="ci" data-doc-def="${r.ciOk ? '1' : '0'}" title="Clic para cambiar Fotocopia C.I.">${r.ciOk ? 'Sí' : 'Falta'}</button></td>
                    <td><button type="button" class="ph-badge ph-badge-toggle ${r.certOk ? 'ph-badge-green' : 'ph-badge-red'}" data-doc-sid="${esc(r.sid)}" data-doc-field="certNacimiento" data-doc-def="${r.certOk ? '1' : '0'}" title="Clic para cambiar Certificado de Nacimiento">${r.certOk ? 'Sí' : 'Falta'}</button></td>
                    <td><button type="button" class="ph-badge ph-badge-toggle ${r.fotoOk ? 'ph-badge-green' : 'ph-badge-red'}" data-doc-sid="${esc(r.sid)}" data-doc-field="foto" data-doc-def="${r.fotoOk ? '1' : '0'}" title="Clic para cambiar Fotografía">${r.fotoOk ? 'Sí' : 'Falta'}</button></td>
                    <td>${r.completo ? '<span class="ph-badge ph-badge-green">Completo</span>' : '<span class="ph-badge ph-badge-amber">Pendiente</span>'}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>`}
        </div>
      </div>`;

    const sA = container.querySelector('#ph-docs-area');
    const sF = container.querySelector('#ph-docs-status');
    if (sA) sA.onchange = () => { _dirState.areaKey = sA.value; renderDirEntregaDocs(container, ctx); };
    if (sF) sF.onchange = () => { _dirState.docFilter = sF.value; renderDirEntregaDocs(container, ctx); };

    container.querySelectorAll('tr[data-doc-row]').forEach(tr => {
      tr.onclick = (ev) => {
        if (ev.target.closest('button[data-doc-field]')) return;
        const sid = tr.getAttribute('data-doc-row') || '';
        _dirState.docSelectedSid = (_dirState.docSelectedSid === sid) ? '' : sid;
        container.querySelectorAll('tr[data-doc-row]').forEach(row => {
          row.classList.toggle('ph-row-selected', row.getAttribute('data-doc-row') === _dirState.docSelectedSid);
        });
      };
    });

    container.querySelectorAll('button[data-doc-field]').forEach(btn => {
      btn.onclick = (ev) => {
        ev.stopPropagation();
        const sid = btn.getAttribute('data-doc-sid');
        const field = btn.getAttribute('data-doc-field');
        if (!sid || !field) return;
        const curVal = btn.getAttribute('data-doc-def') === '1';
        const rowMatch = allRows.find(x => x.sid === sid);
        const curObj = overrides[sid] || {
          ci: rowMatch ? rowMatch.ciOk : false,
          certNacimiento: rowMatch ? rowMatch.certOk : false,
          foto: rowMatch ? rowMatch.fotoOk : false
        };
        curObj[field] = !curVal;
        overrides[sid] = curObj;
        _dirState.docSelectedSid = sid;
        try { localStorage.setItem(LS_DOCS_FISICOS, JSON.stringify(overrides)); } catch (e) {}
        renderDirEntregaDocs(container, ctx);
      };
    });

    const buildDocsPrintHtml = (alcance = 'actual') => {
      const allCat = getAreasCatalog();
      let listaPrint = filtered;
      if (alcance !== 'actual') {
        const arList = String(alcance).startsWith('area:')
          ? allCat.filter(a => a.key === String(alcance).slice(5))
          : alcance === 'tecnica'
            ? allCat.filter(a => a.tipo === 'tecnica')
            : alcance === 'humanistica'
              ? allCat.filter(a => a.tipo === 'humanistica')
              : alcance === 'carrera'
                ? areas.slice(0, 1)
                : allCat;
        listaPrint = recopilarDocs(arList).filter(r => {
          if (_dirState.docFilter === 'completo') return r.completo;
          if (_dirState.docFilter === 'pendiente') return !r.completo;
          return true;
        });
      }
      const gruposDocs = agruparPorCarreraYNivel(listaPrint);
      const bloquesDocsHtml = gruposDocs.size
        ? [...gruposDocs.entries()].map(([carNom, nivsMap]) => `
            <div style="margin-top:10px">
              <div style="background:#0b532f;color:#ffffff;padding:4px 8px;border-radius:5px;font-weight:800;font-size:8.8pt;margin-bottom:4px">${esc(carNom)}</div>
              ${[...nivsMap.entries()].map(([nivNom, listaNiv]) => `
                <div style="font-weight:800;font-size:8.1pt;color:#063b17;margin:5px 0 3px">${esc(nivNom)} (${listaNiv.length} participantes)</div>
                <table class="ph-sheet-table ph-sheet-table-green" style="margin-bottom:6px">
                  <thead><tr><th>N°</th><th>Participante</th><th>C.I.</th><th>Fotoc. C.I.</th><th>Cert. Nac.</th><th>Foto</th><th>Estado</th></tr></thead>
                  <tbody>${listaNiv.map((r, i) => `<tr><td style="text-align:center">${i + 1}</td><td>${esc(r.nombre)}</td><td style="text-align:center">${esc(r.ci)}</td><td style="text-align:center">${r.ciOk ? 'Sí' : 'No'}</td><td style="text-align:center">${r.certOk ? 'Sí' : 'No'}</td><td style="text-align:center">${r.fotoOk ? 'Sí' : 'No'}</td><td style="text-align:center">${r.completo ? 'Completo' : 'Pendiente'}</td></tr>`).join('')}</tbody>
                </table>
              `).join('')}
            </div>`).join('')
        : '<p style="text-align:center;padding:12px">Sin registros.</p>';
      return `<div class="ph-sheet">
        ${sheetHeaderHtml('Control Institucional de Documentos — Gestión ' + gest)}
        <div class="ph-sheet-doc-title">REPORTE DE ENTREGA DE DOCUMENTOS</div>
        ${bloquesDocsHtml}
      </div>`;
    };

    const ejecutarDocsPrint = (esPdf) => {
      if (esDocente) {
        const h = buildDocsPrintHtml('actual');
        return esPdf ? downloadSheetPdf('Entrega_de_Documentos', h, false, false) : printSheetHtml('Entrega de Documentos', h, false, false);
      }
      const ops = [
        { id: 'actual', label: 'Solo vista / filtro actual', desc: `${getAreaLabel(areaSel)} (${filtered.length} registros)` },
        ...(areas.length === 1 ? [{ id: 'carrera', label: `Toda la Carrera / Materia (${areas[0].nombre})`, desc: 'Todos los niveles de la selección actual' }] : []),
        { id: 'tecnica', label: 'Toda el Área Técnica Tecnológica', desc: 'Todas las carreras técnicas' },
        { id: 'humanistica', label: 'Toda el Área Educación Humanística', desc: 'Todas las materias humanísticas' },
        { id: 'general', label: 'Todo el CEA (General)', desc: 'Todos los participantes de Técnica y Humanística' }
      ];
      abrirModalAlcanceImpresionDirector('Entrega de Documentos', esPdf, ops, (alc) => {
        const h = buildDocsPrintHtml(alc);
        if (esPdf) downloadSheetPdf('Entrega_de_Documentos_' + alc, h, false, false);
        else printSheetHtml('Entrega de Documentos', h, false, false);
      });
    };
    window.__phDocsPdf = () => ejecutarDocsPrint(true);
    const pBtn = container.querySelector('#ph-doc-print');
    if (pBtn) pBtn.onclick = () => ejecutarDocsPrint(false);
  }

  // 4. GENERADOR DE CERTIFICADOS Y CONSTANCIAS
  function renderDirCertificados(container) {
    const cs = _dirState.cert;
    if (!cs.areaKey) cs.areaKey = '__GENERAL__';
    const nivs = getNivelesForArea(cs.areaKey);
    if (!nivs.includes(cs.nivel)) cs.nivel = nivs[0] || '';
    const targetAreas = getTargetAreas(cs.areaKey);
    const estsMap = new Map();
    let modsRef = [];
    targetAreas.forEach(a => {
      const validNivs = getNivelesForArea(a.key);
      if (!validNivs.includes(cs.nivel)) return;
      const data = getCentralizador(a.key, cs.nivel, _dirState.gestion, _dirState.semestre, 'TODOS');
      let lista = data.estudiantes || [];
      if (lista.length === 0) lista = getEstudiantes(a.key, cs.nivel, 'TODOS', _dirState.gestion, _dirState.semestre);
      if (!modsRef.length && data.modulos?.length) modsRef = data.modulos;
      lista.forEach(e => {
        const k = `${fullName(e)}__${e.ci || ''}`;
        if (!estsMap.has(k)) {
          estsMap.set(k, {
            ...e,
            _areaKey: a.key,
            _areaNombre: a.nombre,
            _modulos: data.modulos || []
          });
        }
      });
    });
    const ests = Array.from(estsMap.values());
    const selEst = ests[Number(cs.estKey)] || ests[0] || null;
    const mods = selEst?._modulos?.length ? selEst._modulos : modsRef;
    const areaNombreCert = selEst?._areaNombre || getAreaLabel(cs.areaKey);

    const titulos = {
      constancia: 'CONSTANCIA DE ESTUDIOS',
      conclusion: 'CERTIFICADO DE CONCLUSIÓN DE NIVEL',
      calificaciones: 'CERTIFICADO OFICIAL DE CALIFICACIONES'
    };

    function buildSheet() {
      const nom = selEst ? fullName(selEst) : '________________________________________';
      const ci = selEst?.ci || '_____________';
      const fotoHtml = selEst?.foto ? `<img class="ph-cert-photo" src="${esc(selEst.foto)}" alt="Foto">` : '';
      let notasHtml = '';
      if (cs.tipo === 'calificaciones' && selEst) {
        notasHtml = `
          <table class="ph-sheet-table ph-sheet-table-green" style="margin-top:16px">
            <thead><tr><th>N°</th><th>Módulo / Asignatura</th><th style="width:90px">Nota Final</th><th style="width:110px">Estado</th></tr></thead>
            <tbody>
              ${(selEst.notas || []).map((val, idx) => {
                const mName = mods[idx]?.nombre || mods[idx]?.titulo || mods[idx] || `Módulo ${idx + 1}`;
                const n = Number(val) || 0;
                return `<tr><td style="text-align:center">${idx + 1}</td><td>${esc(mName)}</td><td style="text-align:center"><strong>${n}</strong></td><td style="text-align:center">${n >= 51 ? 'Aprobado' : 'Pendiente'}</td></tr>`;
              }).join('')}
            </tbody>
          </table>`;
      }
      return `
        <div class="ph-sheet">
          <div class="ph-cert-frame">
            ${sheetHeaderHtml('Documento Académico Oficial — Gestión ' + _dirState.gestion)}
            <div style="display:flex;justify-content:space-between;align-items:center;margin:14px 0">
              <div class="ph-sheet-doc-title" style="flex:1;margin:0">${esc(titulos[cs.tipo] || titulos.constancia)}</div>
              ${fotoHtml}
            </div>
            <p style="margin:18px 0;text-align:justify">
              La Dirección del Centro de Educación Alternativa <strong>"MADRE MARIE POUSSEPÍN"</strong>, legalmente autorizado por el Ministerio de Educación,
              <strong>CERTIFICA</strong> que el/la participante:
            </p>
            <div style="text-align:center;font-size:14pt;font-weight:900;color:#0b532f;margin:14px 0;text-transform:uppercase">${esc(nom)}</div>
            <p style="text-align:center;margin:0 0 16px">Con Cédula de Identidad N° <strong>${esc(ci)}</strong></p>
            <p style="margin:12px 0;text-align:justify">
              ${cs.tipo === 'conclusion'
                ? `Ha concluido satisfactoriamente el nivel <strong>${esc(cs.nivel)}</strong> en la especialidad/área de <strong>${esc(areaNombreCert)}</strong> durante la Gestión <strong>${esc(_dirState.gestion)}</strong>.`
                : `Se encuentra legalmente inscrito(a) en la especialidad/área de <strong>${esc(areaNombreCert)}</strong>, nivel <strong>${esc(cs.nivel)}</strong>, correspondiente al <strong>${esc(_dirState.semestre)}° Semestre — Gestión ${esc(_dirState.gestion)}</strong>.`}
            </p>
            <p style="margin:10px 0;text-align:justify">${esc(cs.observacion)}</p>
            ${notasHtml}
            <p style="text-align:right;margin-top:26px;font-size:9.5pt">Chulumani, ${esc(formatDateLong(todayIso()))}</p>
            <div class="ph-sheet-signs" style="margin-top:62px">
              <div><div class="ph-sheet-sign-line">Secretaría / Kardex</div></div>
              <div><div class="ph-sheet-sign-line">Dirección<br><span style="font-weight:400;font-size:8.5pt">C.E.A. Madre Marie Pousseppin</span></div></div>
            </div>
          </div>
        </div>`;
    }

    container.innerHTML = `
      <div class="ph-wrap">
        <div class="ph-header ph-header-dir">
          <div>
            <h2 class="ph-header-title">Generador de Certificados y Constancias</h2>
            <p class="ph-header-sub">Emisión oficial con datos reales del participante y calificaciones</p>
          </div>
          <div class="ph-actions">
            <button type="button" class="ph-btn ph-btn-ghost-white" id="ph-cert-print">Imprimir / PDF</button>
          </div>
        </div>
        <div class="ph-split">
          <div class="ph-card">
            <h3 class="ph-card-title">Configuración del Documento</h3>
            <div class="ph-field" style="margin-bottom:10px">
              <label>Tipo de Documento</label>
              <select id="ph-cert-tipo">
                <option value="constancia" ${cs.tipo === 'constancia' ? 'selected' : ''}>Constancia de Estudios</option>
                <option value="conclusion" ${cs.tipo === 'conclusion' ? 'selected' : ''}>Certificado de Conclusión</option>
                <option value="calificaciones" ${cs.tipo === 'calificaciones' ? 'selected' : ''}>Certificado de Calificaciones</option>
              </select>
            </div>
            <div class="ph-field" style="margin-bottom:10px">
              <label>Carrera / Área</label>
              <select id="ph-cert-area">
                ${renderOpcionesAreasJerarquico(cs.areaKey, true)}
              </select>
            </div>
            <div class="ph-field" style="margin-bottom:10px">
              <label>Nivel</label>
              <select id="ph-cert-nivel">
                ${nivs.map(n => `<option value="${esc(n)}" ${n === cs.nivel ? 'selected' : ''}>${esc(n)}</option>`).join('')}
              </select>
            </div>
            <div class="ph-field" style="margin-bottom:10px">
              <label>Participante</label>
              <select id="ph-cert-est">
                ${ests.length ? ests.map((e, i) => `<option value="${i}" ${String(i) === String(cs.estKey) ? 'selected' : ''}>${esc(fullName(e))} (${esc(e.ci || 'S/N')})</option>`).join('') : '<option value="">Sin participantes en este curso</option>'}
              </select>
            </div>
            <div class="ph-field">
              <label>Texto Adicional / Observación</label>
              <textarea id="ph-cert-obs" rows="3">${esc(cs.observacion)}</textarea>
            </div>
          </div>
          <div class="ph-sheet-stage" id="ph-cert-preview">${buildSheet()}</div>
        </div>
      </div>`;

    const sTipo = container.querySelector('#ph-cert-tipo');
    const sArea = container.querySelector('#ph-cert-area');
    const sNiv = container.querySelector('#ph-cert-nivel');
    const sEst = container.querySelector('#ph-cert-est');
    const inObs = container.querySelector('#ph-cert-obs');

    if (sTipo) sTipo.onchange = () => { cs.tipo = sTipo.value; renderDirCertificados(container); };
    if (sArea) sArea.onchange = () => { cs.areaKey = sArea.value; cs.nivel = getNivelesForArea(cs.areaKey)[0] || ''; cs.estKey = '0'; renderDirCertificados(container); };
    if (sNiv) sNiv.onchange = () => { cs.nivel = sNiv.value; cs.estKey = '0'; renderDirCertificados(container); };
    if (sEst) sEst.onchange = () => { cs.estKey = sEst.value; renderDirCertificados(container); };
    if (inObs) inObs.oninput = () => {
      cs.observacion = inObs.value;
      const prev = container.querySelector('#ph-cert-preview');
      if (prev) prev.innerHTML = buildSheet();
    };
    const pBtn = container.querySelector('#ph-cert-print');
    if (pBtn) pBtn.onclick = () => printSheetHtml(titulos[cs.tipo] || 'Certificado', buildSheet(), false, false);
  }

  // 5. COMUNICADOS Y CIRCULARES CON MEMBRETADO
  function renderDirComunicados(container) {
    const m = _dirState.com;
    let hist = [];
    try { hist = JSON.parse(localStorage.getItem(LS_COMUNICADOS_KEY) || '[]'); } catch (e) { hist = []; }

    function buildSheet() {
      return `
        <div class="ph-sheet">
          ${sheetHeaderHtml('Dirección — Comunicación Oficial')}
          <div style="display:flex;justify-content:space-between;align-items:center;margin:14px 0 8px;font-size:9.5pt">
            <strong>CITE: ${esc(m.cite)}</strong>
            <span>Chulumani, ${esc(formatDateLong(m.fecha))}</span>
          </div>
          <div class="ph-sheet-doc-title" style="margin:12px 0">COMUNICADO / CIRCULAR</div>
          <div class="ph-sheet-meta" style="grid-template-columns:1fr">
            <div><strong>DIRIGIDO A:</strong> ${esc(m.dirigido)}</div>
            <div><strong>ASUNTO:</strong> ${esc(m.asunto)}</div>
          </div>
          <div style="margin:18px 0;text-align:justify;white-space:pre-line;min-height:190px;line-height:1.6">${esc(m.cuerpo)}</div>
          <div class="ph-sheet-signs" style="grid-template-columns:1fr;margin-top:68px">
            <div style="max-width:300px;margin:0 auto"><div class="ph-sheet-sign-line">${esc(m.firma)}</div></div>
          </div>
        </div>`;
    }

    container.innerHTML = `
      <div class="ph-wrap">
        <div class="ph-header ph-header-dir">
          <div>
            <h2 class="ph-header-title">Comunicados y Circulares</h2>
            <p class="ph-header-sub">Redacción con CITE institucional, historial guardado y exportación inmediata</p>
          </div>
          <div class="ph-actions">
            <button type="button" class="ph-btn ph-btn-primary" id="ph-com-save">Guardar en Historial</button>
            <button type="button" class="ph-btn ph-btn-ghost-white" id="ph-com-print">Imprimir / PDF</button>
          </div>
        </div>
        <div class="ph-split">
          <div>
            <div class="ph-card">
              <h3 class="ph-card-title">Redacción del Comunicado</h3>
              <div style="display:grid;grid-template-columns:1fr 140px;gap:10px;margin-bottom:10px">
                <div class="ph-field"><label>CITE</label><input type="text" id="ph-com-cite" value="${esc(m.cite)}"></div>
                <div class="ph-field"><label>Fecha</label><input type="date" id="ph-com-fecha" value="${esc(m.fecha)}"></div>
              </div>
              <div class="ph-field" style="margin-bottom:10px"><label>Dirigido a</label><input type="text" id="ph-com-dir" value="${esc(m.dirigido)}"></div>
              <div class="ph-field" style="margin-bottom:10px"><label>Asunto</label><input type="text" id="ph-com-asu" value="${esc(m.asunto)}"></div>
              <div class="ph-field" style="margin-bottom:10px"><label>Cuerpo del Comunicado</label><textarea id="ph-com-cue" rows="6">${esc(m.cuerpo)}</textarea></div>
              <div class="ph-field"><label>Pie de Firma</label><input type="text" id="ph-com-fir" value="${esc(m.firma)}"></div>
            </div>
            <div class="ph-card">
              <h3 class="ph-card-title">Historial Guardado (${hist.length})</h3>
              ${hist.length === 0 ? '<div style="font-size:0.82rem;color:#64748b">Aún no hay comunicados guardados.</div>' : `
                <div style="display:flex;flex-direction:column;gap:8px;max-height:220px;overflow-y:auto">
                  ${hist.map((h, i) => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px;border:1px solid #e2e8f0;border-radius:8px;font-size:0.8rem">
                      <div style="cursor:pointer;flex:1" class="ph-com-load" data-i="${i}">
                        <strong>${esc(h.cite)}</strong> — ${esc(h.asunto)}
                        <div style="font-size:0.72rem;color:#64748b">${esc(h.fecha)}</div>
                      </div>
                      <button type="button" class="ph-com-del" data-i="${i}" style="background:none;border:none;color:#dc2626;font-weight:800;cursor:pointer">&times;</button>
                    </div>`).join('')}
                </div>`}
            </div>
          </div>
          <div class="ph-sheet-stage" id="ph-com-preview">${buildSheet()}</div>
        </div>
      </div>`;

    const upd = () => {
      const p = container.querySelector('#ph-com-preview');
      if (p) p.innerHTML = buildSheet();
    };
    const bind = (id, key) => {
      const el = container.querySelector(id);
      if (el) el.oninput = () => { m[key] = el.value; upd(); };
    };
    bind('#ph-com-cite', 'cite');
    bind('#ph-com-fecha', 'fecha');
    bind('#ph-com-dir', 'dirigido');
    bind('#ph-com-asu', 'asunto');
    bind('#ph-com-cue', 'cuerpo');
    bind('#ph-com-fir', 'firma');

    const saveBtn = container.querySelector('#ph-com-save');
    if (saveBtn) saveBtn.onclick = () => {
      hist.unshift({ ...m });
      if (hist.length > 30) hist.length = 30;
      try { localStorage.setItem(LS_COMUNICADOS_KEY, JSON.stringify(hist)); } catch (e) {}
      renderDirComunicados(container);
    };
    container.querySelectorAll('.ph-com-load').forEach(el => {
      el.onclick = () => {
        const item = hist[Number(el.getAttribute('data-i'))];
        if (item) { Object.assign(m, item); renderDirComunicados(container); }
      };
    });
    container.querySelectorAll('.ph-com-del').forEach(el => {
      el.onclick = () => {
        hist.splice(Number(el.getAttribute('data-i')), 1);
        try { localStorage.setItem(LS_COMUNICADOS_KEY, JSON.stringify(hist)); } catch (e) {}
        renderDirComunicados(container);
      };
    });
    const pBtn = container.querySelector('#ph-com-print');
    if (pBtn) pBtn.onclick = () => printSheetHtml(m.cite || 'Comunicado', buildSheet(), false, false);
  }

  window.renderVistaHerramientaDirector = function (container, subTab) {
    if (!container) return;
    ensureDirDefaults();
    const map = {
      dir_avance_docente: renderDirAvance,
      dir_entrega_docs: renderDirEntregaDocs,
      dir_certificados: renderDirCertificados,
      dir_comunicados: renderDirComunicados
    };
    const fn = map[subTab] || renderDirAvance;
    fn(container);
  };
})();
