(() => {
  'use strict';

  const LS_ITEMS = 'cea_inventario_items_v1';
  const LS_AMBIENTES = 'cea_inventario_ambientes_v1';
  const LS_PERMISOS = 'cea_inventario_permisos_v1';
  const LS_SOLICITUDES = 'cea_inventario_solicitudes_v1';

  const AMBIENTES_DEFAULT = [
    { id: 'amb-sistemas', nombre: 'Sistemas Informáticos', prefijo: 'SIS', areaKey: 'tec-sis', tipo: 'carrera' },
    { id: 'amb-secretariado', nombre: 'Secretariado Ejecutivo', prefijo: 'SEC', areaKey: 'tec-sec', tipo: 'carrera' },
    { id: 'amb-agropecuaria', nombre: 'Agropecuaria', prefijo: 'AGR', areaKey: 'tec-agr', tipo: 'carrera' },
    { id: 'amb-belleza', nombre: 'Belleza Integral', prefijo: 'BEL', areaKey: 'tec-bel', tipo: 'carrera' },
    { id: 'amb-textil', nombre: 'Textil y Confección', prefijo: 'TEX', areaKey: 'tec-tex', tipo: 'carrera' },
    { id: 'amb-gastronomia', nombre: 'Gastronomía', prefijo: 'GAS', areaKey: 'tec-gas', tipo: 'carrera' },
    { id: 'amb-humanistica', nombre: 'Área Humanística', prefijo: 'HUM', areaKey: 'hum-', tipo: 'carrera' },
    { id: 'amb-audiovisual', nombre: 'Sala Audiovisual', prefijo: 'AUD', areaKey: '', tipo: 'comun' },
    { id: 'amb-direccion', nombre: 'Dirección y Secretaría', prefijo: 'DIR', areaKey: '', tipo: 'comun' },
    { id: 'amb-biblioteca', nombre: 'Biblioteca', prefijo: 'BIB', areaKey: '', tipo: 'comun' },
    { id: 'amb-porteria', nombre: 'Portería / Regencia', prefijo: 'POR', areaKey: '', tipo: 'comun' },
    { id: 'amb-deposito', nombre: 'Depósito General', prefijo: 'DEP', areaKey: '', tipo: 'comun' }
  ];

  // Tabla estándar Code 128B (ASCII 32..126 + Start B=104 + Stop=106) para códigos de barras 100% escaneables
  const CODE128_PATTERNS = [
    '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
    '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
    '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
    '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
    '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
    '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
    '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
    '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
    '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
    '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
    '114131','311141','411131','211412','211214','211232','2331112'
  ];

  function generarSvgCodigoBarras(texto, opts = {}) {
    const clean = String(texto || 'CEA-001')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\x20-\x7E]/g, '').trim() || 'CEA-001';
    const codes = [104]; // Start Code B
    let checksum = 104;
    for (let i = 0; i < clean.length; i++) {
      const val = clean.charCodeAt(i) - 32;
      if (val < 0 || val > 94) continue;
      codes.push(val);
      checksum += val * (i + 1);
    }
    codes.push(checksum % 103);
    codes.push(106); // Stop

    const quiet = 10;
    let x = quiet;
    const h = opts.height || 46;
    const rects = [];
    for (const code of codes) {
      const pat = CODE128_PATTERNS[code];
      if (!pat) continue;
      for (let i = 0; i < pat.length; i++) {
        const w = Number(pat[i]);
        if (i % 2 === 0) rects.push(`<rect x="${x}" y="0" width="${w}" height="${h}" fill="#0f172a"/>`);
        x += w;
      }
    }
    const totalW = x + quiet;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${h + 14}" width="100%" height="${h + 14}" preserveAspectRatio="xMidYMid meet">
      <rect width="${totalW}" height="${h + 14}" fill="#ffffff"/>
      ${rects.join('')}
      <text x="${totalW / 2}" y="${h + 11}" text-anchor="middle" font-family="monospace" font-size="10" font-weight="700" fill="#0f172a">${esc(clean)}</text>
    </svg>`;
  }

  const SVG = {
    box: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    plus: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    qr: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v3h-1M14 20h6v-1"/></svg>',
    barcode: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 5v14M7 5v14M10 5v14M14 5v14M17 5v14M21 5v14"/></svg>',
    print: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    pdf: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6m-3 3 3 3 3-3"/></svg>',
    shield: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    bell: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    edit: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    trash: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/></svg>',
    search: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    check: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>'
  };

  function leerLS(key, fb) {
    try {
      if (typeof window.lsGet === 'function') return window.lsGet(key, fb);
      const r = localStorage.getItem(key);
      return r ? JSON.parse(r) : fb;
    } catch (_) { return fb; }
  }

  function guardarLS(key, val) {
    try {
      if (typeof window.lsSet === 'function') window.lsSet(key, val);
      else localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function normalizar(str) {
    return String(str || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  }

  function hoyIso() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function horaExacta() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function dmy(iso) {
    if (!iso || iso.length < 10) return '—';
    const [y, m, d] = iso.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }

  function calcularAntiguedad(fechaIso) {
    if (!fechaIso || fechaIso.length < 10) return 'Sin fecha';
    const ini = new Date(fechaIso.slice(0, 10) + 'T12:00:00');
    const hoy = new Date();
    const diffDias = Math.floor((hoy - ini) / 86400000);
    if (isNaN(diffDias) || diffDias < 0) return 'Próximo ingreso';
    if (diffDias === 0) return 'Hoy (Nuevo)';
    if (diffDias === 1) return '1 día';
    if (diffDias < 30) return `${diffDias} días`;
    const mesesTot = Math.floor(diffDias / 30.4375);
    if (mesesTot < 12) return mesesTot === 1 ? '1 mes' : `${mesesTot} meses`;
    const anios = Math.floor(mesesTot / 12);
    const remMes = mesesTot % 12;
    const aTxt = anios === 1 ? '1 año' : `${anios} años`;
    if (!remMes) return aTxt;
    return `${aTxt} y ${remMes === 1 ? '1 mes' : `${remMes} meses`}`;
  }

  function beepInv(ok = true) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      const t = ctx.currentTime;
      osc.frequency.setValueAtTime(ok ? 780 : 320, t);
      if (ok) osc.frequency.setValueAtTime(1080, t + 0.08);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.start(t); osc.stop(t + 0.24);
      setTimeout(() => ctx.close().catch(() => {}), 350);
    } catch (_) {}
  }

  /* ─── Ambientes, Docentes y Permisos ─── */
  function obtenerAmbientes() {
    let amb = leerLS(LS_AMBIENTES, null);
    if (!Array.isArray(amb) || !amb.length) {
      amb = AMBIENTES_DEFAULT.map(a => ({ ...a }));
      guardarLS(LS_AMBIENTES, amb);
    }
    // Sincronizar carreras técnicas adicionales creadas en el sistema
    const areasTec = leerLS('cea_areas_tec', []);
    if (Array.isArray(areasTec)) {
      let added = false;
      areasTec.forEach(a => {
        if (!a?.key || !a?.nombre) return;
        const existe = amb.some(x => x.areaKey === a.key || normalizar(x.nombre) === normalizar(a.nombre));
        if (!existe) {
          const pref = normalizar(a.nombre).replace(/[^a-z]/g, '').slice(0, 3).toUpperCase() || 'CAR';
          amb.push({ id: 'amb-' + a.key, nombre: a.nombre, prefijo: pref, areaKey: a.key, tipo: 'carrera' });
          added = true;
        }
      });
      if (added) guardarLS(LS_AMBIENTES, amb);
    }
    return amb;
  }

  function obtenerDocentesSistema() {
    const map = leerLS('cea_docentes', typeof window.DOCENTES_DEFAULT !== 'undefined' ? window.DOCENTES_DEFAULT : {
      'hum-cn': 'Lic. Edmar Callisaya Tapia',
      'hum-mat': 'Lic. Marcela Choque Mamani',
      'hum-cs': 'Lic. María Estela Laura Tenorio',
      'hum-len': 'Lic. Efraina Pajarito Ventura',
      'tec-sis': 'Lic. Gualberto Choque',
      'tec-sec': 'Lic. Ofelia Flores',
      'tec-bel': 'Lic. Maritza Ojeda Conde',
      'tec-tex': 'Lic. Maritza Ojeda Conde',
      'tec-gas': 'Lic. Lourdes Chambi',
      'tec-agr': 'Lic. Macario Ticonipa'
    });
    const agrup = new Map();
    Object.entries(map || {}).forEach(([k, nom]) => {
      const clean = String(nom || '').trim();
      if (!clean || clean === '—' || clean === '-') return;
      const n = normalizar(clean);
      if (!agrup.has(n)) {
        agrup.set(n, { id: 'doc-' + n.replace(/[^a-z0-9]+/g, '-'), nombre: clean, areaKeys: [k] });
      } else if (!agrup.get(n).areaKeys.includes(k)) {
        agrup.get(n).areaKeys.push(k);
      }
    });
    return [...agrup.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  function obtenerPermisosDocente(docInfo) {
    const ambTodos = obtenerAmbientes();
    const permisosDB = leerLS(LS_PERMISOS, {}) || {};
    const nomNorm = normalizar(docInfo?.name || docInfo?.nombre || '');
    const docId = 'doc-' + nomNorm.replace(/[^a-z0-9]+/g, '-');
    if (Array.isArray(permisosDB[docId])) return permisosDB[docId];

    // Permiso por defecto: sus propias carreras/materias asignadas
    const ak = String(docInfo?.areaKey || '');
    const permitidos = ambTodos.filter(a => {
      if (!a.areaKey) return false;
      if (ak && (a.areaKey === ak || (ak.startsWith('hum-') && a.areaKey === 'hum-'))) return true;
      return false;
    }).map(a => a.id);
    return permitidos;
  }

  function leerItems() {
    return leerLS(LS_ITEMS, []) || [];
  }

  function guardarItems(lista) {
    guardarLS(LS_ITEMS, lista);
  }

  function leerSolicitudes() {
    return leerLS(LS_SOLICITUDES, []) || [];
  }

  function guardarSolicitudes(lista) {
    guardarLS(LS_SOLICITUDES, lista);
  }

  function siguienteCodigoItem(ambienteObj, items) {
    const pref = (ambienteObj?.prefijo || 'CEA').toUpperCase().slice(0, 4);
    const prefix = `CEA-${pref}-`;
    let maxNum = 0;
    items.forEach(it => {
      if (String(it.codigo || '').startsWith(prefix)) {
        const num = parseInt(String(it.codigo).slice(prefix.length), 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
    });
    return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
  }

  function cargarJsQRInv() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'vendor/jsqr-1.4.0.min.js';
      s.onload = () => window.jsQR ? resolve(window.jsQR) : reject(new Error('jsQR no disponible'));
      s.onerror = () => reject(new Error('No se pudo cargar lector QR'));
      document.head.appendChild(s);
    });
  }

  /* ─── Render Principal: Control de Inventario ─── */
  window.mostrarControlInventario = function (stage, opts = {}) {
    if (!stage) return;
    const esDirector = opts.rol === 'director';
    const docInfo = opts.docInfo || leerLS('cea_session', {}) || {};
    const gestion = String(opts.gestion || new Date().getFullYear());
    const usuarioNombre = esDirector
      ? (leerLS('cea_textos', {})?.director_nombre || document.getElementById('display-director-nombre')?.textContent?.trim() || 'Director(a)')
      : (docInfo.name || docInfo.nombre || 'Docente');

    let ambienteActivo = 'TODOS';
    let filtroEstado = 'ACTIVOS'; // 'ACTIVOS' | 'TODOS' | 'Bueno' | 'Regular' | 'Malo' | 'Baja'
    let filtroVerif = 'TODOS';    // 'TODOS' | 'VERIFICADO' | 'PENDIENTE'
    let busqueda = '';
    const seleccionados = new Set();

    let streamScan = null;
    let rafScan = 0;
    function detenerScanner() {
      if (rafScan) { cancelAnimationFrame(rafScan); rafScan = 0; }
      if (streamScan) { streamScan.getTracks().forEach(t => t.stop()); streamScan = null; }
    }

    stage.innerHTML = `
      <section class="inv-shell">
        <template class="calif-acciones-superiores">
          <div class="calif-topbar-selects">
            <span class="calif-contexto-superior" style="font-weight:800;color:#dbeafe;padding:0 8px">Control de Inventario · Gestión ${esc(gestion)}</span>
          </div>
          <button type="button" class="btn-calif btn-calif-secondary btn-liquido" style="background:#059669;border-color:#6ee7b7;color:#fff" onclick="document.querySelector('#inv-btn-new')?.click()">+ Nuevo Ítem</button>
          <button type="button" class="btn-calif btn-calif-secondary btn-liquido" style="background:#1d4ed8;border-color:#93c5fd;color:#fff" onclick="document.querySelector('#inv-btn-scan')?.click()">Escanear QR/Barras</button>
          <button type="button" class="btn-calif btn-calif-secondary btn-topbar-imprimir btn-liquido" onclick="document.querySelector('#inv-btn-print')?.click()">Imprimir</button>
          <button type="button" class="btn-calif btn-calif-secondary btn-topbar-pdf btn-liquido" onclick="document.querySelector('#inv-btn-pdf')?.click()">PDF</button>
        </template>

        <header class="inv-header">
          <div>
            <div class="inv-title-row">
              <h2>Control de Inventario Institucional</h2>
              <span class="inv-role-pill ${esDirector ? '' : 'is-docente'}">${esDirector ? 'Modo Director · Acceso Total' : 'Modo Docente · Ambientes Asignados'}</span>
            </div>
            <p class="inv-subtitle">Gestión ${esc(gestion)} · Registro anual de bienes, etiquetas QR/Código de Barras, verificación física y actas oficiales</p>
          </div>
          <div class="inv-actions">
            <button type="button" class="inv-btn is-primary" id="inv-btn-new">${SVG.plus}<span>Añadir Ítem</span></button>
            <button type="button" class="inv-btn is-scan" id="inv-btn-scan">${SVG.qr}<span>Escanear / Verificar</span></button>
            <button type="button" class="inv-btn" id="inv-btn-labels-all">${SVG.barcode}<span>Etiquetas QR/Barras</span></button>
            ${esDirector ? `
              <button type="button" class="inv-btn is-warn" id="inv-btn-solicitudes">${SVG.bell}<span>Solicitudes de Baja</span><span class="inv-badge-count" id="inv-req-badge" hidden>0</span></button>
              <button type="button" class="inv-btn" id="inv-btn-permisos">${SVG.shield}<span>Permisos Docentes</span></button>
              <button type="button" class="inv-btn" id="inv-btn-ambientes">${SVG.box}<span>Ambientes</span></button>
            ` : `
              <button type="button" class="inv-btn is-warn" id="inv-btn-req-baja" hidden>${SVG.trash}<span>Solicitar Baja (<b id="inv-sel-cnt">0</b>)</span></button>
            `}
            <button type="button" class="inv-btn" id="inv-btn-print">${SVG.print}<span>Imprimir</span></button>
            <button type="button" class="inv-btn" id="inv-btn-pdf">${SVG.pdf}<span>PDF</span></button>
          </div>
        </header>

        <div class="inv-kpi-grid" id="inv-kpis"></div>

        <div class="inv-progress-bar-box">
          <div style="font-size:0.78rem;font-weight:800;color:#e2e8f0">Conteo y Verificación Física Anual (${esc(gestion)})</div>
          <div class="inv-prog-track"><div class="inv-prog-fill" id="inv-prog-fill" style="width:0%"></div></div>
          <span id="inv-prog-txt" style="font-size:0.76rem;font-weight:800;color:#86efac">0% verificado</span>
        </div>

        <div class="inv-rooms-bar" id="inv-rooms-bar"></div>

        <div class="inv-toolbar">
          <div class="inv-search">
            ${SVG.search}
            <input type="search" id="inv-search" placeholder="Buscar por código, nombre, marca, procedencia, encargado…" autocomplete="off">
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
            <select id="inv-fil-estado" class="inv-select">
              <option value="ACTIVOS">Activos (sin bajas)</option>
              <option value="TODOS">Todos (incluye bajas)</option>
              <option value="Bueno">Estado: Bueno</option>
              <option value="Regular">Estado: Regular</option>
              <option value="Malo">Estado: Malo / Reparar</option>
              <option value="Baja">Dados de Baja</option>
            </select>
            <select id="inv-fil-verif" class="inv-select">
              <option value="TODOS">Verificación: Todos</option>
              <option value="VERIFICADO">Verificados ${esc(gestion)}</option>
              <option value="PENDIENTE">Pendientes de conteo</option>
            </select>
            ${esDirector ? `<button type="button" class="inv-btn is-danger" id="inv-btn-dir-baja-sel" hidden>Dar de baja / Eliminar (<b id="inv-dir-sel-cnt">0</b>)</button>` : ''}
          </div>
        </div>

        <div id="inv-status" style="font-size:0.76rem;color:#86efac;font-weight:700;min-height:14px"></div>
        <div id="inv-table-host"></div>

        <!-- MODAL AÑADIR / EDITAR ÍTEM -->
        <dialog class="inv-modal" id="inv-modal-item">
          <div class="inv-modal-head">
            <h3 id="inv-item-modal-title">${SVG.box} Nuevo Ítem de Inventario</h3>
            <button type="button" class="inv-modal-close" data-inv-close>&times;</button>
          </div>
          <div class="inv-modal-body">
            <input type="hidden" id="inv-f-id">
            <div class="inv-form-grid">
              <div class="inv-field">
                <label for="inv-f-amb">Ambiente / Carrera / Aula *</label>
                <select id="inv-f-amb"></select>
              </div>
              <div class="inv-field">
                <label for="inv-f-cod">N.° de Ítem / Código *</label>
                <input type="text" id="inv-f-cod" placeholder="Ej. CEA-SIS-001">
              </div>
              <div class="inv-field" style="grid-column:1 / -1">
                <label for="inv-f-nom">Nombre / Descripción del artículo *</label>
                <input type="text" id="inv-f-nom" placeholder="Ej. Computadora de escritorio Core i5 con monitor 22 pulgadas">
              </div>
              <div class="inv-field">
                <label for="inv-f-cant">Cantidad *</label>
                <input type="number" id="inv-f-cant" min="1" value="1">
              </div>
              <div class="inv-field">
                <label for="inv-f-uni">Unidad</label>
                <select id="inv-f-uni">
                  <option value="Unidades">Unidades</option>
                  <option value="Juegos">Juegos</option>
                  <option value="Pares">Pares</option>
                  <option value="Cajas">Cajas</option>
                  <option value="Metros">Metros</option>
                  <option value="Global">Global</option>
                </select>
              </div>
              <div class="inv-field">
                <label for="inv-f-est">Estado físico</label>
                <select id="inv-f-est">
                  <option value="Bueno">Bueno</option>
                  <option value="Regular">Regular</option>
                  <option value="Malo">Malo / Para reparar</option>
                  ${esDirector ? '<option value="Baja">Dado de Baja</option>' : ''}
                </select>
              </div>
              <div class="inv-field">
                <label for="inv-f-fecha">Fecha de ingreso / integración *</label>
                <input type="date" id="inv-f-fecha">
              </div>
              <div class="inv-field">
                <label for="inv-f-proc">¿Quién lo entregó? / Procedencia</label>
                <input type="text" id="inv-f-proc" placeholder="Ej. Alcaldía, Ministerio, Donación, Compra CEA">
              </div>
              <div class="inv-field">
                <label for="inv-f-enc">Encargado / Responsable</label>
                <input type="text" id="inv-f-enc" placeholder="Ej. Lic. Gualberto Choque">
              </div>
              <div class="inv-field">
                <label for="inv-f-marca">Marca / Modelo / Serie</label>
                <input type="text" id="inv-f-marca" placeholder="Opcional (ej. HP ProDesk · S/N 1234)">
              </div>
              <div class="inv-field">
                <label for="inv-f-valor">Valor estimado (Bs.)</label>
                <input type="number" id="inv-f-valor" min="0" step="0.5" placeholder="Opcional">
              </div>
              <div class="inv-field">
                <label for="inv-f-foto">Fotografía del artículo (opcional)</label>
                <input type="file" id="inv-f-foto" accept="image/*">
              </div>
              <div class="inv-field" style="grid-column:1 / -1">
                <label for="inv-f-obs">Observaciones / Detalles adicionales</label>
                <textarea id="inv-f-obs" rows="2" placeholder="Estado de accesorios, ubicación exacta, garantía…"></textarea>
              </div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
              <div id="inv-f-antig-preview" style="font-size:0.76rem;color:#86efac;font-weight:700"></div>
              <label class="inv-perm-chip">
                <input type="checkbox" id="inv-f-print-after" checked>
                <span>Imprimir etiqueta QR / Código de Barras al guardar</span>
              </label>
            </div>
            <div class="inv-modal-foot">
              <button type="button" class="inv-btn" data-inv-close>Cancelar</button>
              <button type="button" class="inv-btn is-primary" id="inv-f-save-btn">Guardar Ítem</button>
            </div>
          </div>
        </dialog>

        <!-- MODAL ETIQUETAS QR Y CÓDIGO DE BARRAS (INDIVIDUAL O LOTE) -->
        <dialog class="inv-modal" id="inv-modal-label">
          <div class="inv-modal-head">
            <h3 id="inv-lbl-title">${SVG.qr} Etiqueta QR y Código de Barras</h3>
            <button type="button" class="inv-modal-close" data-inv-close>&times;</button>
          </div>
          <div class="inv-modal-body">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">
              <div class="inv-field" style="min-width:220px">
                <label for="inv-lbl-tipo">Formato de etiqueta</label>
                <select id="inv-lbl-tipo">
                  <option value="ambos">QR + Código de Barras juntos</option>
                  <option value="qr">Solo Código QR</option>
                  <option value="barcode">Solo Código de Barras (Code 128)</option>
                </select>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="inv-btn is-primary" id="inv-lbl-print-btn">${SVG.print} Imprimir</button>
                <button type="button" class="inv-btn is-scan" id="inv-lbl-pdf-btn">${SVG.pdf} Descargar PDF</button>
              </div>
            </div>
            <div id="inv-lbl-preview-host"></div>
          </div>
        </dialog>

        <!-- MODAL ESCÁNER QR / CÓDIGO DE BARRAS PARA VERIFICACIÓN FÍSICA -->
        <dialog class="inv-modal is-wide" id="inv-modal-scan">
          <div class="inv-modal-head">
            <h3>${SVG.qr} Escáner de Inventario (QR y Código de Barras)</h3>
            <button type="button" class="inv-modal-close" data-inv-close>&times;</button>
          </div>
          <div class="inv-modal-body">
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px">
              <div>
                <div class="inv-scan-stage">
                  <video id="inv-scan-video" playsinline muted autoplay></video>
                  <div class="inv-scan-reticle"></div>
                </div>
                <div id="inv-scan-hud" style="margin-top:8px;font-size:0.78rem;color:#93c5fd;font-weight:700">Iniciando cámara…</div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px">
                <div class="inv-field">
                  <label for="inv-scan-manual">Lector USB de Código de Barras / QR o código manual</label>
                  <div style="display:flex;gap:6px">
                    <input type="text" id="inv-scan-manual" placeholder="Escanea o escribe CEA-SIS-001…" style="flex:1">
                    <button type="button" class="inv-btn is-primary" id="inv-scan-manual-btn">Buscar</button>
                  </div>
                </div>
                <div id="inv-scan-result" style="padding:12px;border-radius:12px;background:#0f1d3d;border:1px solid #254078;min-height:160px;font-size:0.8rem;color:#cbd5e1">
                  Apunta al código QR o Código de Barras de un artículo para verificarlo en el inventario anual o registrarlo si es nuevo.
                </div>
              </div>
            </div>
          </div>
        </dialog>

        <!-- MODAL SOLICITAR BAJA / ELIMINACIÓN (DOCENTE) -->
        <dialog class="inv-modal" id="inv-modal-req-baja" style="width:min(540px,94vw)">
          <div class="inv-modal-head">
            <h3>${SVG.trash} Solicitar Baja / Eliminación a Dirección</h3>
            <button type="button" class="inv-modal-close" data-inv-close>&times;</button>
          </div>
          <div class="inv-modal-body">
            <p style="margin:0;font-size:0.8rem;color:#cbd5e1">Los ítems seleccionados quedarán en estado <strong>Pendiente de aprobación</strong> hasta que Dirección apruebe su baja o eliminación.</p>
            <div id="inv-req-baja-lista" style="font-size:0.78rem;color:#fde68a;font-weight:700"></div>
            <div class="inv-field">
              <label for="inv-req-baja-tipo">Acción solicitada</label>
              <select id="inv-req-baja-tipo">
                <option value="baja">Dar de baja (mantener en historial de bajas)</option>
                <option value="eliminar">Eliminar definitivamente del inventario</option>
              </select>
            </div>
            <div class="inv-field">
              <label for="inv-req-baja-motivo">Motivo / Justificación *</label>
              <textarea id="inv-req-baja-motivo" rows="3" placeholder="Ej. Equipo obsoleto sin reparación, daño irreparable, extravío con informe…"></textarea>
            </div>
            <div class="inv-modal-foot">
              <button type="button" class="inv-btn" data-inv-close>Cancelar</button>
              <button type="button" class="inv-btn is-warn" id="inv-req-baja-send">Enviar Solicitud a Dirección</button>
            </div>
          </div>
        </dialog>

        <!-- MODAL SOLICITUDES PENDIENTES DE BAJA (SOLO DIRECTOR) -->
        <dialog class="inv-modal is-wide" id="inv-modal-solicitudes">
          <div class="inv-modal-head">
            <h3>${SVG.bell} Solicitudes de Baja / Eliminación de Docentes</h3>
            <button type="button" class="inv-modal-close" data-inv-close>&times;</button>
          </div>
          <div class="inv-modal-body">
            <div id="inv-solicitudes-list" style="display:flex;flex-direction:column;gap:10px"></div>
          </div>
        </dialog>

        <!-- MODAL PERMISOS DE DOCENTES (SOLO DIRECTOR) -->
        <dialog class="inv-modal is-wide" id="inv-modal-permisos">
          <div class="inv-modal-head">
            <h3>${SVG.shield} Permisos de Acceso a Inventario por Docente</h3>
            <button type="button" class="inv-modal-close" data-inv-close>&times;</button>
          </div>
          <div class="inv-modal-body">
            <p style="margin:0;font-size:0.8rem;color:#cbd5e1">Marca los ambientes, aulas o carreras que cada docente podrá gestionar en su panel.</p>
            <div id="inv-permisos-list" style="display:flex;flex-direction:column;gap:10px"></div>
            <div class="inv-modal-foot">
              <button type="button" class="inv-btn is-primary" data-inv-close>Listo</button>
            </div>
          </div>
        </dialog>

        <!-- MODAL GESTIONAR AMBIENTES / AULAS (SOLO DIRECTOR) -->
        <dialog class="inv-modal" id="inv-modal-ambientes" style="width:min(620px,94vw)">
          <div class="inv-modal-head">
            <h3>${SVG.box} Ambientes, Carreras y Aulas del CEA</h3>
            <button type="button" class="inv-modal-close" data-inv-close>&times;</button>
          </div>
          <div class="inv-modal-body">
            <div class="inv-form-grid">
              <div class="inv-field">
                <label for="inv-amb-nom">Nuevo ambiente / aula</label>
                <input type="text" id="inv-amb-nom" placeholder="Ej. Laboratorio de Computación 2">
              </div>
              <div class="inv-field">
                <label for="inv-amb-pref">Prefijo de código (3 letras)</label>
                <input type="text" id="inv-amb-pref" maxlength="4" placeholder="Ej. LAB">
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end">
              <button type="button" class="inv-btn is-primary" id="inv-amb-add-btn">+ Agregar Ambiente</button>
            </div>
            <div id="inv-amb-list" style="display:flex;flex-direction:column;gap:7px"></div>
          </div>
        </dialog>

        <!-- MODAL IMPRIMIR / EXPORTAR PDF CON 3 FIRMAS OFICIALES -->
        <dialog class="inv-modal" id="inv-modal-export" style="width:min(600px,94vw)">
          <div class="inv-modal-head">
            <h3 id="inv-exp-title">${SVG.print} Acta Oficial de Inventario (Imprimir / PDF)</h3>
            <button type="button" class="inv-modal-close" data-inv-close>&times;</button>
          </div>
          <div class="inv-modal-body">
            <div class="inv-form-grid">
              <div class="inv-field">
                <label for="inv-exp-alcance">Tipo de reporte</label>
                <select id="inv-exp-alcance">
                  <option value="activos">Inventario Oficial Activo (Fin de Año / Vigente)</option>
                  <option value="todos">Inventario Completo (Activos + Bajas)</option>
                  <option value="bajas">Acta de Bajas de Inventario</option>
                </select>
              </div>
              <div class="inv-field">
                <label for="inv-exp-amb">Ambiente / Carrera</label>
                <select id="inv-exp-amb"></select>
              </div>
            </div>
            <div style="font-size:0.76rem;font-weight:800;color:#93c5fd;margin-top:4px">Espacios de Firma Oficial en el Documento:</div>
            <div class="inv-form-grid">
              <div class="inv-field">
                <label for="inv-exp-f-dir">1. Director(a) del CEA</label>
                <input type="text" id="inv-exp-f-dir">
              </div>
              <div class="inv-field">
                <label for="inv-exp-f-doc">2. Docente / Encargado(a)</label>
                <input type="text" id="inv-exp-f-doc">
              </div>
              <div class="inv-field">
                <label for="inv-exp-f-rec">3. Recibido por (Portero / Conserje / Regente)</label>
                <input type="text" id="inv-exp-f-rec">
              </div>
            </div>
            <div class="inv-modal-foot">
              <button type="button" class="inv-btn" id="inv-exp-csv-btn">Exportar CSV (Excel)</button>
              <button type="button" class="inv-btn" data-inv-close>Cancelar</button>
              <button type="button" class="inv-btn is-primary" id="inv-exp-run-btn">Generar Documento</button>
            </div>
          </div>
        </dialog>
      </section>
    `;

    const root = stage.querySelector('.inv-shell');
    const q = sel => root.querySelector(sel);
    const qa = sel => [...root.querySelectorAll(sel)];

    qa('[data-inv-close]').forEach(b => {
      b.onclick = () => { const d = b.closest('dialog'); if (d?.open) d.close(); detenerScanner(); };
    });
    qa('dialog.inv-modal').forEach(d => d.addEventListener('close', () => detenerScanner()));

    function setStatus(msg) {
      const el = q('#inv-status');
      if (el) el.textContent = msg || '';
    }

    function obtenerAmbientesVisibles() {
      const todos = obtenerAmbientes();
      if (esDirector) return todos;
      const permIds = obtenerPermisosDocente(docInfo);
      return todos.filter(a => permIds.includes(a.id));
    }

    function obtenerItemsVisibles() {
      const ambVis = obtenerAmbientesVisibles();
      const ambIds = new Set(ambVis.map(a => a.id));
      const all = leerItems().filter(it => esDirector || ambIds.has(it.ambienteId));
      const bq = normalizar(busqueda);
      return all.filter(it => {
        if (ambienteActivo !== 'TODOS' && it.ambienteId !== ambienteActivo) return false;
        if (filtroEstado === 'ACTIVOS' && it.estado === 'Baja') return false;
        if (!['ACTIVOS', 'TODOS'].includes(filtroEstado) && it.estado !== filtroEstado) return false;
        const verifOk = String(it.ultimaVerificacionGestion || '') === gestion;
        if (filtroVerif === 'VERIFICADO' && !verifOk) return false;
        if (filtroVerif === 'PENDIENTE' && verifOk) return false;
        if (bq) {
          const txt = normalizar(`${it.codigo} ${it.nombre} ${it.marca} ${it.procedencia} ${it.encargado} ${it.observaciones}`);
          if (!txt.includes(bq)) return false;
        }
        return true;
      });
    }

    function renderTodo() {
      const ambVis = obtenerAmbientesVisibles();
      const ambMap = new Map(obtenerAmbientes().map(a => [a.id, a]));
      const ambIds = new Set(ambVis.map(a => a.id));
      const itemsPermitidos = leerItems().filter(it => esDirector || ambIds.has(it.ambienteId));
      const filtrados = obtenerItemsVisibles();
      const solicitudes = leerSolicitudes();
      const pendSol = solicitudes.filter(s => s.estado === 'PENDIENTE');
      const itemsEnSolicitud = new Set(pendSol.flatMap(s => s.itemIds || []));

      if (esDirector) {
        const b = q('#inv-req-badge');
        if (b) { b.textContent = String(pendSol.length); b.hidden = pendSol.length === 0; }
      }

      // KPIs
      const activos = itemsPermitidos.filter(i => i.estado !== 'Baja');
      const totalUnid = activos.reduce((acc, i) => acc + (Number(i.cantidad) || 0), 0);
      const nBueno = activos.filter(i => i.estado === 'Bueno').length;
      const nReg = activos.filter(i => i.estado === 'Regular').length;
      const nMalo = activos.filter(i => i.estado === 'Malo').length;
      const nBaja = itemsPermitidos.filter(i => i.estado === 'Baja').length;
      const valorTot = activos.reduce((acc, i) => acc + ((Number(i.valor) || 0) * (Number(i.cantidad) || 1)), 0);
      const nVerif = activos.filter(i => String(i.ultimaVerificacionGestion || '') === gestion).length;
      const pctVerif = activos.length ? Math.round((nVerif / activos.length) * 100) : 0;

      q('#inv-kpis').innerHTML = `
        <div class="inv-kpi-card"><span>Ítems Activos</span><strong>${activos.length}</strong></div>
        <div class="inv-kpi-card"><span>Total Unidades</span><strong>${totalUnid}</strong></div>
        <div class="inv-kpi-card is-ok"><span>Buen Estado</span><strong>${nBueno}</strong></div>
        <div class="inv-kpi-card is-warn"><span>Regular</span><strong>${nReg}</strong></div>
        <div class="inv-kpi-card is-bad"><span>Malo / Reparar</span><strong>${nMalo}</strong></div>
        <div class="inv-kpi-card is-baja"><span>Dados de Baja</span><strong>${nBaja}</strong></div>
        <div class="inv-kpi-card"><span>Valor Est. (Bs.)</span><strong>${valorTot.toLocaleString('es-BO', { maximumFractionDigits: 0 })}</strong></div>
      `;

      q('#inv-prog-fill').style.width = `${pctVerif}%`;
      q('#inv-prog-txt').textContent = `${pctVerif}% verificado (${nVerif}/${activos.length} ítems)`;

      // Barra de ambientes
      const pills = [['TODOS', 'Todos mis ambientes', itemsPermitidos.filter(i => i.estado !== 'Baja').length],
        ...ambVis.map(a => [a.id, a.nombre, itemsPermitidos.filter(i => i.ambienteId === a.id && i.estado !== 'Baja').length])];
      q('#inv-rooms-bar').innerHTML = pills.map(([id, nom, cnt]) =>
        `<button type="button" class="inv-room-pill" data-amb="${esc(id)}" aria-pressed="${ambienteActivo === id}">${esc(nom)}<span class="cnt">${cnt}</span></button>`
      ).join('');
      qa('#inv-rooms-bar .inv-room-pill').forEach(b => {
        b.onclick = () => { ambienteActivo = b.dataset.amb; renderTodo(); };
      });

      // Botones de selección múltiple
      const actualizarSeleccionUI = () => {
        if (esDirector) {
          const btn = q('#inv-btn-dir-baja-sel');
          if (btn) { btn.hidden = seleccionados.size === 0; q('#inv-dir-sel-cnt').textContent = String(seleccionados.size); }
        } else {
          const btn = q('#inv-btn-req-baja');
          if (btn) { btn.hidden = seleccionados.size === 0; q('#inv-sel-cnt').textContent = String(seleccionados.size); }
        }
      };
      actualizarSeleccionUI();

      const host = q('#inv-table-host');
      if (!ambVis.length && !esDirector) {
        host.innerHTML = `<div class="inv-perm-card" style="text-align:center;padding:28px;color:#cbd5e1">Aún no tienes ambientes de inventario asignados. Solicita al Director que te habilite el acceso a tu aula o taller en <strong>Control de Inventario → Permisos Docentes</strong>.</div>`;
        return;
      }

      if (!filtrados.length) {
        host.innerHTML = `<div class="inv-perm-card" style="text-align:center;padding:28px;color:#94a3b8">No hay ítems registrados con los filtros actuales. Haz clic en <strong>+ Añadir Ítem</strong> para comenzar.</div>`;
        return;
      }

      const estBadge = (est, enSol) => {
        const cls = est === 'Bueno' ? 'inv-st-bueno' : (est === 'Regular' ? 'inv-st-regular' : (est === 'Malo' ? 'inv-st-malo' : 'inv-st-baja'));
        return `<span class="inv-st-pill ${cls}">${esc(est)}</span>` + (enSol ? `<div style="margin-top:3px"><span class="inv-st-pill inv-st-pend">Baja solicitada</span></div>` : '');
      };

      host.innerHTML = `
        <div class="inv-table-wrap">
          <table class="inv-table">
            <thead>
              <tr>
                <th style="width:34px"><input type="checkbox" id="inv-chk-all" title="Seleccionar todos"></th>
                <th style="width:36px">N°</th>
                <th>Código</th>
                <th style="min-width:210px">Artículo / Descripción</th>
                <th>Ambiente</th>
                <th>Cant.</th>
                <th>Estado</th>
                <th>Ingreso / Antigüedad</th>
                <th>Procedencia / Encargado</th>
                <th>Conteo ${esc(gestion)}</th>
                <th style="width:120px">Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${filtrados.map((it, idx) => {
                const ambNom = ambMap.get(it.ambienteId)?.nombre || 'General';
                const verif = String(it.ultimaVerificacionGestion || '') === gestion;
                const enSol = itemsEnSolicitud.has(it.id);
                return `
                  <tr class="${it.estado === 'Baja' ? 'is-baja' : ''}">
                    <td><input type="checkbox" class="inv-row-chk" data-id="${esc(it.id)}" ${seleccionados.has(it.id) ? 'checked' : ''}></td>
                    <td style="color:#94a3b8;font-weight:700">${idx + 1}</td>
                    <td><span class="inv-code-tag">${esc(it.codigo)}</span></td>
                    <td>
                      <div class="inv-item-cell">
                        <div class="inv-thumb">${it.foto ? `<img src="${it.foto}" alt="">` : SVG.box}</div>
                        <div style="min-width:0">
                          <div style="font-weight:800;color:#ffffff;font-size:0.83rem">${esc(it.nombre)}</div>
                          ${it.marca ? `<div style="font-size:0.71rem;color:#93c5fd">${esc(it.marca)}</div>` : ''}
                          ${it.observaciones ? `<div style="font-size:0.69rem;color:#94a3b8">${esc(it.observaciones.slice(0, 65))}</div>` : ''}
                        </div>
                      </div>
                    </td>
                    <td style="font-weight:700;color:#dbeafe">${esc(ambNom)}</td>
                    <td><strong style="color:#fff">${esc(it.cantidad)}</strong><div style="font-size:0.68rem;color:#94a3b8">${esc(it.unidad || 'Unid.')}</div></td>
                    <td>${estBadge(it.estado, enSol)}</td>
                    <td>
                      <div style="font-weight:700;color:#e2e8f0">${esc(dmy(it.fechaIngreso))}</div>
                      <div style="font-size:0.69rem;color:#86efac;font-weight:700">${esc(calcularAntiguedad(it.fechaIngreso))}</div>
                    </td>
                    <td style="text-align:left">
                      <div style="font-size:0.74rem;color:#e2e8f0"><strong>Entregó:</strong> ${esc(it.procedencia || '—')}</div>
                      <div style="font-size:0.71rem;color:#93c5fd"><strong>Encargado:</strong> ${esc(it.encargado || '—')}</div>
                    </td>
                    <td>
                      <button type="button" class="inv-st-pill ${verif ? 'inv-st-bueno' : 'inv-st-baja'}" data-toggle-verif="${esc(it.id)}" title="Marcar / desmarcar verificación física ${esc(gestion)}">
                        ${verif ? '✓ Verificado' : 'Pendiente'}
                      </button>
                    </td>
                    <td>
                      <div class="inv-row-actions">
                        <button type="button" class="inv-icon-btn" data-act-label="${esc(it.id)}" title="Imprimir / Reimprimir QR y Código de Barras">${SVG.qr}</button>
                        <button type="button" class="inv-icon-btn" data-act-edit="${esc(it.id)}" title="Editar ítem">${SVG.edit}</button>
                        <button type="button" class="inv-icon-btn is-del" data-act-del="${esc(it.id)}" title="${esDirector ? 'Dar de baja / Eliminar' : 'Solicitar baja a Dirección'}">${SVG.trash}</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;

      const chkAll = q('#inv-chk-all');
      if (chkAll) {
        chkAll.onchange = () => {
          filtrados.forEach(it => { if (chkAll.checked) seleccionados.add(it.id); else seleccionados.delete(it.id); });
          renderTodo();
        };
      }
      qa('.inv-row-chk').forEach(ch => {
        ch.onchange = () => {
          if (ch.checked) seleccionados.add(ch.dataset.id); else seleccionados.delete(ch.dataset.id);
          actualizarSeleccionUI();
        };
      });
      qa('[data-toggle-verif]').forEach(btn => {
        btn.onclick = () => {
          const lista = leerItems();
          const it = lista.find(x => x.id === btn.dataset.toggleVerif);
          if (!it) return;
          if (String(it.ultimaVerificacionGestion || '') === gestion) {
            it.ultimaVerificacionGestion = '';
            it.ultimaVerificacionFecha = '';
          } else {
            it.ultimaVerificacionGestion = gestion;
            it.ultimaVerificacionFecha = `${hoyIso()} ${horaExacta()}`;
          }
          guardarItems(lista);
          renderTodo();
        };
      });
      qa('[data-act-label]').forEach(btn => {
        btn.onclick = () => {
          const it = leerItems().find(x => x.id === btn.dataset.actLabel);
          if (it) abrirModalEtiquetas([it]);
        };
      });
      qa('[data-act-edit]').forEach(btn => {
        btn.onclick = () => {
          const it = leerItems().find(x => x.id === btn.dataset.actEdit);
          if (it) abrirModalItem(it);
        };
      });
      qa('[data-act-del]').forEach(btn => {
        btn.onclick = () => {
          const it = leerItems().find(x => x.id === btn.dataset.actDel);
          if (!it) return;
          if (esDirector) {
            const accion = window.confirm(`¿Eliminar definitivamente "${it.nombre}" (${it.codigo})?\n\nPulsa ACEPTAR para eliminar definitivamente, o CANCELAR para solo marcarlo como Dado de Baja.`);
            const lista = leerItems();
            if (accion) {
              guardarItems(lista.filter(x => x.id !== it.id));
              seleccionados.delete(it.id);
              setStatus(`Ítem ${it.codigo} eliminado definitivamente.`);
            } else {
              const target = lista.find(x => x.id === it.id);
              if (target) { target.estado = 'Baja'; target.fechaBaja = hoyIso(); }
              guardarItems(lista);
              setStatus(`Ítem ${it.codigo} marcado como Dado de Baja.`);
            }
            renderTodo();
          } else {
            abrirModalSolicitarBaja([it.id]);
          }
        };
      });
    }

    /* ─── Modal Añadir / Editar Ítem ─── */
    let fotoTempDataUrl = '';
    function abrirModalItem(itemEdit = null, codigoPrellenado = '') {
      const dlg = q('#inv-modal-item');
      const ambVis = obtenerAmbientesVisibles();
      if (!ambVis.length) {
        setStatus('No tiene ambientes asignados para registrar ítems.');
        return;
      }
      const selAmb = q('#inv-f-amb');
      selAmb.innerHTML = ambVis.map(a => `<option value="${esc(a.id)}">${esc(a.nombre)}</option>`).join('');

      fotoTempDataUrl = itemEdit?.foto || '';
      q('#inv-item-modal-title').innerHTML = itemEdit ? `${SVG.edit} Editar Ítem ${esc(itemEdit.codigo)}` : `${SVG.plus} Añadir Nuevo Ítem al Inventario`;
      q('#inv-f-id').value = itemEdit?.id || '';
      selAmb.value = itemEdit?.ambienteId || (ambienteActivo !== 'TODOS' && ambVis.some(a => a.id === ambienteActivo) ? ambienteActivo : ambVis[0].id);
      const itemsAll = leerItems();
      const ambObj = ambVis.find(a => a.id === selAmb.value) || ambVis[0];
      q('#inv-f-cod').value = itemEdit?.codigo || codigoPrellenado || siguienteCodigoItem(ambObj, itemsAll);
      q('#inv-f-nom').value = itemEdit?.nombre || '';
      q('#inv-f-cant').value = itemEdit?.cantidad || 1;
      q('#inv-f-uni').value = itemEdit?.unidad || 'Unidades';
      q('#inv-f-est').value = itemEdit?.estado || 'Bueno';
      q('#inv-f-fecha').value = itemEdit?.fechaIngreso || hoyIso();
      q('#inv-f-proc').value = itemEdit?.procedencia || '';
      q('#inv-f-enc').value = itemEdit?.encargado || usuarioNombre;
      q('#inv-f-marca').value = itemEdit?.marca || '';
      q('#inv-f-valor').value = itemEdit?.valor || '';
      q('#inv-f-obs').value = itemEdit?.observaciones || '';
      q('#inv-f-print-after').checked = !itemEdit;
      q('#inv-f-foto').value = '';

      const actAntig = () => {
        q('#inv-f-antig-preview').textContent = `Antigüedad calculada: ${calcularAntiguedad(q('#inv-f-fecha').value)}`;
      };
      q('#inv-f-fecha').oninput = actAntig;
      actAntig();

      selAmb.onchange = () => {
        if (!itemEdit && !codigoPrellenado) {
          const aNew = ambVis.find(a => a.id === selAmb.value);
          q('#inv-f-cod').value = siguienteCodigoItem(aNew, leerItems());
        }
      };

      q('#inv-f-foto').onchange = (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          const im = new Image();
          im.onload = () => {
            const c = document.createElement('canvas');
            const s = Math.min(1, 240 / Math.max(im.width, im.height));
            c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            fotoTempDataUrl = c.toDataURL('image/jpeg', 0.78);
          };
          im.src = rd.result;
        };
        rd.readAsDataURL(f);
      };

      q('#inv-f-save-btn').onclick = () => {
        const nom = q('#inv-f-nom').value.trim();
        const cod = q('#inv-f-cod').value.trim().toUpperCase();
        if (!nom || !cod) { setStatus('Completa el código y la descripción del ítem.'); return; }
        const lista = leerItems();
        const idExist = q('#inv-f-id').value;
        const obj = {
          id: idExist || ('inv-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6)),
          codigo: cod,
          nombre: nom,
          ambienteId: selAmb.value,
          cantidad: Math.max(1, Number(q('#inv-f-cant').value || 1)),
          unidad: q('#inv-f-uni').value,
          estado: q('#inv-f-est').value,
          fechaIngreso: q('#inv-f-fecha').value || hoyIso(),
          procedencia: q('#inv-f-proc').value.trim(),
          encargado: q('#inv-f-enc').value.trim() || usuarioNombre,
          marca: q('#inv-f-marca').value.trim(),
          valor: Number(q('#inv-f-valor').value || 0),
          observaciones: q('#inv-f-obs').value.trim(),
          foto: fotoTempDataUrl,
          ultimaVerificacionGestion: gestion,
          ultimaVerificacionFecha: `${hoyIso()} ${horaExacta()}`,
          registradoPor: usuarioNombre
        };
        if (idExist) {
          const i = lista.findIndex(x => x.id === idExist);
          if (i >= 0) lista[i] = { ...lista[i], ...obj };
        } else {
          lista.unshift(obj);
        }
        guardarItems(lista);
        const abrirEtiq = q('#inv-f-print-after').checked;
        dlg.close();
        renderTodo();
        setStatus(`✓ Ítem ${obj.codigo} guardado correctamente.`);
        if (abrirEtiq) abrirModalEtiquetas([obj]);
      };

      dlg.showModal();
    }
    q('#inv-btn-new').onclick = () => abrirModalItem(null);

    /* ─── Modal Etiquetas QR y Código de Barras (Individual o Lote + Imprimir/PDF) ─── */
    function abrirModalEtiquetas(listaItems) {
      if (!listaItems || !listaItems.length) { setStatus('No hay ítems para generar etiquetas.'); return; }
      const dlg = q('#inv-modal-label');
      const host = q('#inv-lbl-preview-host');
      const selTipo = q('#inv-lbl-tipo');
      const ambMap = new Map(obtenerAmbientes().map(a => [a.id, a.nombre]));
      q('#inv-lbl-title').innerHTML = listaItems.length === 1
        ? `${SVG.qr} Etiqueta — ${esc(listaItems[0].codigo)}`
        : `${SVG.barcode} Etiquetas QR / Barras (${listaItems.length} ítems)`;

      const renderPreview = () => {
        const tipo = selTipo.value;
        const muestra = listaItems.slice(0, 12);
        host.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px">${muestra.map(it => `
          <div class="inv-label-preview" data-lbl-item="${esc(it.id)}">
            <div style="font-size:0.65rem;font-weight:800;color:#15803d">CEA MADRE MARIE POUSSEPIN</div>
            <div style="font-size:0.8rem;font-weight:800;color:#0f172a;line-height:1.2">${esc(it.nombre)}</div>
            <div style="font-size:0.68rem;color:#475569;font-weight:700">${esc(ambMap.get(it.ambienteId) || '')} · Cant: ${esc(it.cantidad)}</div>
            ${tipo !== 'barcode' ? `<div class="inv-lbl-qr" id="inv-qr-${esc(it.id)}"></div>` : ''}
            ${tipo !== 'qr' ? `<div class="inv-lbl-bar">${generarSvgCodigoBarras(it.codigo)}</div>` : `<div style="font-family:monospace;font-weight:800;font-size:0.78rem">${esc(it.codigo)}</div>`}
          </div>
        `).join('')}</div>${listaItems.length > 12 ? `<p style="text-align:center;font-size:0.76rem;color:#93c5fd">Mostrando 12 de ${listaItems.length} etiquetas en vista previa. Al imprimir/PDF saldrán todas.</p>` : ''}`;

        if (tipo !== 'barcode' && typeof window.QRCode === 'function') {
          muestra.forEach(it => {
            const box = host.querySelector(`#inv-qr-${CSS.escape(it.id)}`);
            if (!box) return;
            box.innerHTML = '';
            new window.QRCode(box, { text: `CEA-INV|${it.codigo}`, width: 96, height: 96, colorDark: '#0f172a', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M });
          });
        }
      };

      const exportarEtiquetas = async (descargarPdf) => {
        const tipo = selTipo.value;
        const qrImgs = new Map();
        if (tipo !== 'barcode' && typeof window.QRCode === 'function') {
          const tmp = document.createElement('div');
          tmp.style.cssText = 'position:fixed;left:-9999px;top:0';
          document.body.append(tmp);
          listaItems.forEach(it => {
            const box = document.createElement('div');
            tmp.append(box);
            new window.QRCode(box, { text: `CEA-INV|${it.codigo}`, width: 110, height: 110, colorDark: '#0f172a', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M });
            const cv = box.querySelector('canvas');
            if (cv) qrImgs.set(it.id, cv.toDataURL('image/png'));
          });
          tmp.remove();
        }

        const cardsHtml = listaItems.map(it => `
          <div class="lbl">
            <div class="inst">CEA MADRE MARIE POUSSEPIN</div>
            <div class="nom">${esc(it.nombre)}</div>
            <div class="amb">${esc(ambMap.get(it.ambienteId) || '')} · Cant: ${esc(it.cantidad)}</div>
            ${tipo !== 'barcode' && qrImgs.get(it.id) ? `<img class="qr" src="${qrImgs.get(it.id)}" alt="QR">` : ''}
            ${tipo !== 'qr' ? `<div class="bar">${generarSvgCodigoBarras(it.codigo, { height: 38 })}</div>` : `<div class="cod">${esc(it.codigo)}</div>`}
          </div>
        `).join('');

        const frame = document.createElement('iframe');
        frame.style.cssText = 'position:fixed;left:-15000px;top:0;width:210mm;height:297mm;border:0';
        document.body.append(frame);
        const w = frame.contentWindow;
        w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Etiquetas Inventario</title><style>
          @page{size:letter portrait;margin:8mm}
          *{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}
          body{font-family:Arial,sans-serif;margin:0;background:#fff}
          .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm}
          .lbl{border:1pt solid #166534;border-radius:4pt;padding:5pt;text-align:center;break-inside:avoid;display:flex;flex-direction:column;align-items:center;gap:3pt}
          .inst{font-size:6pt;font-weight:800;color:#15803d}
          .nom{font-size:7.6pt;font-weight:800;color:#0f172a;line-height:1.15}
          .amb{font-size:6.2pt;color:#475569}
          .qr{width:22mm;height:22mm}
          .bar{width:100%;max-width:52mm}
          .cod{font-family:monospace;font-size:7.5pt;font-weight:800}
        </style></head><body><div class="grid">${cardsHtml}</div></body></html>`);
        w.document.close();
        await Promise.all([...w.document.images].map(i => i.decode().catch(() => {})));

        if (descargarPdf) {
          try {
            const loadS = (d, s) => new Promise((res, rej) => { const el = d.createElement('script'); el.src = new URL(s, document.baseURI).href; el.onload = res; el.onerror = rej; d.head.append(el); });
            await loadS(w.document, 'vendor/html2canvas-1.4.1.min.js');
            if (!window.jspdf?.jsPDF) await loadS(document, 'vendor/jspdf-3.0.4.umd.min.js');
            const canvas = await w.html2canvas(w.document.querySelector('.grid'), { scale: 2.5, backgroundColor: '#ffffff', logging: false });
            const pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
            const maxW = 196;
            const hMm = Math.min(262, maxW * canvas.height / canvas.width);
            pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 10, 10, maxW, hMm);
            pdf.save(listaItems.length === 1 ? `Etiqueta_${listaItems[0].codigo}.pdf` : `Etiquetas_Inventario_${gestion}.pdf`);
          } finally { frame.remove(); }
        } else {
          w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), { once: true });
          setTimeout(() => { w.focus(); w.print(); }, 180);
        }
      };

      selTipo.onchange = renderPreview;
      q('#inv-lbl-print-btn').onclick = () => exportarEtiquetas(false);
      q('#inv-lbl-pdf-btn').onclick = () => exportarEtiquetas(true);
      renderPreview();
      dlg.showModal();
    }
    q('#inv-btn-labels-all').onclick = () => abrirModalEtiquetas(obtenerItemsVisibles());

    /* ─── Modal Escáner QR / Código de Barras ─── */
    async function abrirEscanerInventario() {
      const dlg = q('#inv-modal-scan');
      const video = q('#inv-scan-video');
      const hud = q('#inv-scan-hud');
      const inp = q('#inv-scan-manual');
      const resBox = q('#inv-scan-result');
      dlg.showModal();

      const ambMap = new Map(obtenerAmbientes().map(a => [a.id, a.nombre]));
      const procesarCodigo = (raw) => {
        const clean = String(raw || '').trim();
        if (!clean) return;
        const cod = clean.startsWith('CEA-INV|') ? clean.slice(8).trim().toUpperCase() : clean.toUpperCase();
        const lista = leerItems();
        const it = lista.find(x => String(x.codigo || '').toUpperCase() === cod);
        if (it) {
          it.ultimaVerificacionGestion = gestion;
          it.ultimaVerificacionFecha = `${hoyIso()} ${horaExacta()}`;
          guardarItems(lista);
          beepInv(true);
          renderTodo();
          resBox.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
              <span class="inv-st-pill inv-st-bueno">✓ VERIFICADO EN INVENTARIO ${esc(gestion)}</span>
              <span class="inv-code-tag">${esc(it.codigo)}</span>
            </div>
            <div style="font-size:0.95rem;font-weight:800;color:#fff">${esc(it.nombre)}</div>
            <div style="font-size:0.77rem;color:#93c5fd;margin-top:3px">${esc(ambMap.get(it.ambienteId) || '')} · Cant: ${esc(it.cantidad)} ${esc(it.unidad || '')} · Antigüedad: ${esc(calcularAntiguedad(it.fechaIngreso))}</div>
            <div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">
              ${['Bueno', 'Regular', 'Malo'].map(st => `<button type="button" class="inv-btn" style="min-height:30px;font-size:0.73rem" data-scan-set-st="${st}">Marcar ${st}</button>`).join('')}
            </div>
          `;
          resBox.querySelectorAll('[data-scan-set-st]').forEach(b => {
            b.onclick = () => {
              const l2 = leerItems();
              const t = l2.find(x => x.id === it.id);
              if (t) { t.estado = b.dataset.scanSetSt; guardarItems(l2); renderTodo(); hud.textContent = `Estado actualizado a ${b.dataset.scanSetSt}.`; }
            };
          });
        } else {
          beepInv(false);
          resBox.innerHTML = `
            <div style="color:#fde68a;font-weight:800;margin-bottom:6px">Código no encontrado: ${esc(cod)}</div>
            <p style="margin:0 0 10px;font-size:0.77rem">Este código aún no está registrado en el inventario. ¿Deseas registrarlo ahora?</p>
            <button type="button" class="inv-btn is-primary" id="inv-scan-reg-new">+ Registrar como nuevo ítem</button>
          `;
          resBox.querySelector('#inv-scan-reg-new').onclick = () => {
            dlg.close();
            abrirModalItem(null, cod);
          };
        }
      };

      q('#inv-scan-manual-btn').onclick = () => { procesarCodigo(inp.value); inp.value = ''; inp.focus(); };
      inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); procesarCodigo(inp.value); inp.value = ''; } };

      try {
        await cargarJsQRInv().catch(() => {});
        streamScan = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        video.srcObject = streamScan;
        await video.play();
        hud.textContent = 'Apunte al QR o Código de Barras del artículo…';
        const detNativo = ('BarcodeDetector' in window) ? new window.BarcodeDetector({ formats: ['qr_code', 'code_128', 'code_39', 'ean_13'] }) : null;
        const off = document.createElement('canvas');
        const octx = off.getContext('2d', { willReadFrequently: true });
        let lastTs = 0, lastCode = '', lastHit = 0;

        const loop = async (ts) => {
          if (!dlg.open || !streamScan) return;
          if (ts - lastTs > 200 && video.readyState >= 2) {
            lastTs = ts;
            let code = null;
            if (detNativo) {
              try { const r = await detNativo.detect(video); if (r?.length) code = r[0].rawValue; } catch (_) {}
            }
            if (!code && window.jsQR) {
              off.width = Math.min(480, video.videoWidth || 480);
              off.height = Math.round(off.width * ((video.videoHeight || 360) / (video.videoWidth || 480)));
              octx.drawImage(video, 0, 0, off.width, off.height);
              const hit = window.jsQR(octx.getImageData(0, 0, off.width, off.height).data, off.width, off.height, { inversionAttempts: 'dontInvert' });
              if (hit?.data) code = hit.data;
            }
            if (code && (code !== lastCode || Date.now() - lastHit > 3500)) {
              lastCode = code; lastHit = Date.now();
              procesarCodigo(code);
            }
          }
          rafScan = requestAnimationFrame(loop);
        };
        rafScan = requestAnimationFrame(loop);
      } catch (err) {
        hud.textContent = 'Cámara no disponible: use lector USB o escriba el código manualmente.';
      }
    }
    q('#inv-btn-scan').onclick = abrirEscanerInventario;

    /* ─── Solicitar Baja (Docente) & Aprobar/Rechazar Solicitudes (Director) ─── */
    function abrirModalSolicitarBaja(itemIds) {
      const dlg = q('#inv-modal-req-baja');
      const itemsSel = leerItems().filter(x => itemIds.includes(x.id));
      if (!itemsSel.length) return;
      q('#inv-req-baja-lista').textContent = `Artículos (${itemsSel.length}): ` + itemsSel.map(x => `${x.codigo} (${x.nombre})`).join(', ');
      q('#inv-req-baja-motivo').value = '';
      q('#inv-req-baja-send').onclick = () => {
        const motivo = q('#inv-req-baja-motivo').value.trim();
        if (!motivo) { setStatus('Escribe el motivo de la solicitud.'); return; }
        const sols = leerSolicitudes();
        sols.unshift({
          id: 'sol-' + Date.now().toString(36),
          fecha: `${hoyIso()} ${horaExacta()}`,
          solicitante: usuarioNombre,
          accion: q('#inv-req-baja-tipo').value,
          motivo,
          itemIds: itemsSel.map(x => x.id),
          itemsSnap: itemsSel.map(x => ({ codigo: x.codigo, nombre: x.nombre })),
          estado: 'PENDIENTE'
        });
        guardarSolicitudes(sols);
        seleccionados.clear();
        dlg.close();
        renderTodo();
        setStatus('✓ Solicitud enviada a Dirección para su aprobación.');
      };
      dlg.showModal();
    }
    if (q('#inv-btn-req-baja')) q('#inv-btn-req-baja').onclick = () => abrirModalSolicitarBaja([...seleccionados]);

    if (esDirector && q('#inv-btn-dir-baja-sel')) {
      q('#inv-btn-dir-baja-sel').onclick = () => {
        const ids = [...seleccionados];
        if (!ids.length) return;
        const eliminar = window.confirm(`Seleccionaste ${ids.length} ítem(s).\n\nPulsa ACEPTAR para eliminarlos definitivamente, o CANCELAR para marcarlos como Dados de Baja.`);
        const lista = leerItems();
        if (eliminar) {
          guardarItems(lista.filter(x => !ids.includes(x.id)));
        } else {
          lista.forEach(x => { if (ids.includes(x.id)) { x.estado = 'Baja'; x.fechaBaja = hoyIso(); } });
          guardarItems(lista);
        }
        seleccionados.clear();
        renderTodo();
      };
    }

    if (esDirector && q('#inv-btn-solicitudes')) {
      q('#inv-btn-solicitudes').onclick = () => {
        const dlg = q('#inv-modal-solicitudes');
        const listEl = q('#inv-solicitudes-list');
        const renderSols = () => {
          const sols = leerSolicitudes();
          if (!sols.length) {
            listEl.innerHTML = `<div style="text-align:center;color:#94a3b8;padding:24px">No hay solicitudes de baja o eliminación registradas.</div>`;
            return;
          }
          listEl.innerHTML = sols.map(s => `
            <div class="inv-req-card">
              <div style="flex:1;min-width:240px">
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                  <strong style="color:#fff">${esc(s.solicitante)}</strong>
                  <span class="inv-st-pill ${s.estado === 'PENDIENTE' ? 'inv-st-pend' : (s.estado === 'APROBADA' ? 'inv-st-bueno' : 'inv-st-malo')}">${esc(s.estado)}</span>
                  <small style="color:#93c5fd">${esc(s.fecha)} · ${s.accion === 'eliminar' ? 'Eliminación definitiva' : 'Dar de Baja'}</small>
                </div>
                <div style="font-size:0.78rem;color:#fde68a;margin-top:4px">${(s.itemsSnap || []).map(x => `${esc(x.codigo)} — ${esc(x.nombre)}`).join(' · ')}</div>
                <div style="font-size:0.76rem;color:#cbd5e1;margin-top:3px"><strong>Motivo:</strong> ${esc(s.motivo)}</div>
              </div>
              ${s.estado === 'PENDIENTE' ? `
                <div style="display:flex;gap:6px">
                  <button type="button" class="inv-btn is-primary" style="min-height:32px;font-size:0.74rem" data-sol-ok="${esc(s.id)}">Aprobar</button>
                  <button type="button" class="inv-btn is-danger" style="min-height:32px;font-size:0.74rem" data-sol-no="${esc(s.id)}">Rechazar</button>
                </div>
              ` : ''}
            </div>
          `).join('');

          listEl.querySelectorAll('[data-sol-ok]').forEach(b => {
            b.onclick = () => {
              const allS = leerSolicitudes();
              const s = allS.find(x => x.id === b.dataset.solOk);
              if (!s) return;
              const items = leerItems();
              if (s.accion === 'eliminar') {
                guardarItems(items.filter(x => !(s.itemIds || []).includes(x.id)));
              } else {
                items.forEach(x => { if ((s.itemIds || []).includes(x.id)) { x.estado = 'Baja'; x.fechaBaja = hoyIso(); x.motivoBaja = s.motivo; } });
                guardarItems(items);
              }
              s.estado = 'APROBADA';
              s.fechaResolucion = `${hoyIso()} ${horaExacta()}`;
              guardarSolicitudes(allS);
              renderSols();
              renderTodo();
            };
          });
          listEl.querySelectorAll('[data-sol-no]').forEach(b => {
            b.onclick = () => {
              const allS = leerSolicitudes();
              const s = allS.find(x => x.id === b.dataset.solNo);
              if (!s) return;
              s.estado = 'RECHAZADA';
              s.fechaResolucion = `${hoyIso()} ${horaExacta()}`;
              guardarSolicitudes(allS);
              renderSols();
              renderTodo();
            };
          });
        };
        renderSols();
        dlg.showModal();
      };
    }

    /* ─── Permisos por Docente (Solo Director) ─── */
    if (esDirector && q('#inv-btn-permisos')) {
      q('#inv-btn-permisos').onclick = () => {
        const dlg = q('#inv-modal-permisos');
        const listEl = q('#inv-permisos-list');
        const docs = obtenerDocentesSistema();
        const ambs = obtenerAmbientes();
        const permDB = leerLS(LS_PERMISOS, {}) || {};

        listEl.innerHTML = docs.map(d => {
          const asignados = Array.isArray(permDB[d.id])
            ? permDB[d.id]
            : ambs.filter(a => a.areaKey && d.areaKeys.some(k => k === a.areaKey || (k.startsWith('hum-') && a.areaKey === 'hum-'))).map(a => a.id);
          return `
            <div class="inv-perm-card">
              <strong style="color:#fff;font-size:0.86rem">${esc(d.nombre)}</strong>
              <div class="inv-perm-chips">
                ${ambs.map(a => `
                  <label class="inv-perm-chip">
                    <input type="checkbox" data-perm-doc="${esc(d.id)}" data-perm-amb="${esc(a.id)}" ${asignados.includes(a.id) ? 'checked' : ''}>
                    <span>${esc(a.nombre)}</span>
                  </label>
                `).join('')}
              </div>
            </div>
          `;
        }).join('');

        listEl.querySelectorAll('[data-perm-doc]').forEach(ch => {
          ch.onchange = () => {
            const db = leerLS(LS_PERMISOS, {}) || {};
            const did = ch.dataset.permDoc;
            const checkedAmbs = [...listEl.querySelectorAll(`[data-perm-doc="${CSS.escape(did)}"]:checked`)].map(x => x.dataset.permAmb);
            db[did] = checkedAmbs;
            guardarLS(LS_PERMISOS, db);
          };
        });
        dlg.showModal();
      };
    }

    /* ─── Gestionar Ambientes (Solo Director) ─── */
    if (esDirector && q('#inv-btn-ambientes')) {
      q('#inv-btn-ambientes').onclick = () => {
        const dlg = q('#inv-modal-ambientes');
        const listEl = q('#inv-amb-list');
        const renderAmbs = () => {
          const ambs = obtenerAmbientes();
          listEl.innerHTML = ambs.map((a, idx) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-radius:10px;background:#0f1d3d;border:1px solid #254078">
              <div><strong style="color:#fff;font-size:0.83rem">${esc(a.nombre)}</strong> <span class="inv-code-tag">${esc(a.prefijo)}</span></div>
              ${a.tipo === 'custom' ? `<button type="button" class="inv-btn is-danger" style="min-height:28px;font-size:0.72rem" data-del-amb="${idx}">Quitar</button>` : `<small style="color:#64748b">Oficial</small>`}
            </div>
          `).join('');
          listEl.querySelectorAll('[data-del-amb]').forEach(b => {
            b.onclick = () => {
              const arr = obtenerAmbientes();
              arr.splice(Number(b.dataset.delAmb), 1);
              guardarLS(LS_AMBIENTES, arr);
              renderAmbs(); renderTodo();
            };
          });
        };
        q('#inv-amb-add-btn').onclick = () => {
          const nom = q('#inv-amb-nom').value.trim();
          const pref = (q('#inv-amb-pref').value.trim() || nom.replace(/[^a-zA-Z]/g, '').slice(0, 3) || 'AMB').toUpperCase();
          if (!nom) return;
          const arr = obtenerAmbientes();
          arr.push({ id: 'amb-' + Date.now().toString(36), nombre: nom, prefijo: pref, areaKey: '', tipo: 'custom' });
          guardarLS(LS_AMBIENTES, arr);
          q('#inv-amb-nom').value = ''; q('#inv-amb-pref').value = '';
          renderAmbs(); renderTodo();
        };
        renderAmbs();
        dlg.showModal();
      };
    }

    /* ─── Acta Oficial de Inventario (Imprimir / PDF con 3 Firmas + CSV) ─── */
    let expModoPdf = false;
    function abrirExportarInventario(descargarPdf) {
      expModoPdf = descargarPdf;
      const dlg = q('#inv-modal-export');
      const ambVis = obtenerAmbientesVisibles();
      const selAmb = q('#inv-exp-amb');
      selAmb.innerHTML = `<option value="TODOS">Todos los ambientes visibles</option>` + ambVis.map(a => `<option value="${esc(a.id)}">${esc(a.nombre)}</option>`).join('');
      selAmb.value = ambienteActivo;

      const textos = leerLS('cea_textos', {}) || {};
      const admins = leerLS('cea_asistencia_docente_admin_v1', []) || [];
      const regenteOPortero = admins.find(a => /regente|portero|conserje/i.test(a.cargo || ''));

      q('#inv-exp-f-dir').value = textos.director_nombre || document.getElementById('display-director-nombre')?.textContent?.trim() || 'DIRECTOR(A) CEA';
      q('#inv-exp-f-doc').value = esDirector ? 'DOCENTE / ENCARGADO(A) DE AMBIENTE' : usuarioNombre;
      q('#inv-exp-f-rec').value = regenteOPortero ? `${regenteOPortero.nombre} (${regenteOPortero.cargo})` : 'PORTERO / CONSERJE / REGENTE';
      q('#inv-exp-title').innerHTML = descargarPdf ? `${SVG.pdf} Descargar Acta Oficial de Inventario en PDF` : `${SVG.print} Imprimir Acta Oficial de Inventario`;
      q('#inv-exp-run-btn').textContent = descargarPdf ? 'Descargar PDF' : 'Imprimir Acta';

      const obtenerFiltradosExport = () => {
        const alc = q('#inv-exp-alcance').value;
        const ambId = selAmb.value;
        const ambIds = new Set(ambVis.map(a => a.id));
        return leerItems().filter(it => {
          if (!esDirector && !ambIds.has(it.ambienteId)) return false;
          if (ambId !== 'TODOS' && it.ambienteId !== ambId) return false;
          if (alc === 'activos' && it.estado === 'Baja') return false;
          if (alc === 'bajas' && it.estado !== 'Baja') return false;
          return true;
        });
      };

      q('#inv-exp-csv-btn').onclick = () => {
        const ambMap = new Map(obtenerAmbientes().map(a => [a.id, a.nombre]));
        const rows = obtenerFiltradosExport();
        const cols = ['N°', 'Código', 'Descripción', 'Marca/Serie', 'Ambiente', 'Cantidad', 'Unidad', 'Estado', 'Fecha Ingreso', 'Antigüedad', 'Entregado por', 'Encargado', 'Valor Bs.', 'Verificado'];
        const csv = [cols.join(','), ...rows.map((r, i) => [
          i + 1, r.codigo, r.nombre, r.marca || '', ambMap.get(r.ambienteId) || '', r.cantidad, r.unidad || '', r.estado,
          dmy(r.fechaIngreso), calcularAntiguedad(r.fechaIngreso), r.procedencia || '', r.encargado || '', r.valor || 0,
          String(r.ultimaVerificacionGestion || '') === gestion ? 'Sí' : 'No'
        ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\r\n');
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `Inventario_CEA_${gestion}.csv`;
        document.body.append(a); a.click(); a.remove();
      };

      q('#inv-exp-run-btn').onclick = async () => {
        const rows = obtenerFiltradosExport();
        const alc = q('#inv-exp-alcance').value;
        const ambMap = new Map(obtenerAmbientes().map(a => [a.id, a.nombre]));
        const ambTitulo = selAmb.value === 'TODOS' ? 'TODOS LOS AMBIENTES' : (ambMap.get(selAmb.value) || 'AMBIENTE');
        const logoSrc = (location.protocol === 'file:' && window.KARDEX_LOGO_BASE64) ? window.KARDEX_LOGO_BASE64 : 'logo.png';
        const tituloDoc = alc === 'bajas' ? 'ACTA OFICIAL DE BAJAS DE INVENTARIO' : 'ACTA OFICIAL DE CONTROL DE INVENTARIO';
        const totUnid = rows.reduce((a, r) => a + (Number(r.cantidad) || 0), 0);
        const totVal = rows.reduce((a, r) => a + ((Number(r.valor) || 0) * (Number(r.cantidad) || 1)), 0);

        const fDir = q('#inv-exp-f-dir').value.trim() || 'DIRECTOR(A)';
        const fDoc = q('#inv-exp-f-doc').value.trim() || 'DOCENTE ENCARGADO(A)';
        const fRec = q('#inv-exp-f-rec').value.trim() || 'PORTERO / CONSERJE / REGENTE';

        dlg.close();
        setStatus(expModoPdf ? 'Generando PDF institucional de inventario…' : 'Preparando impresión…');

        const filasHtml = rows.length ? rows.map((r, i) => `
          <tr>
            <td>${i + 1}</td>
            <td style="font-family:monospace;font-weight:700">${esc(r.codigo)}</td>
            <td style="text-align:left"><strong>${esc(r.nombre)}</strong>${r.marca ? `<div style="font-size:6.4pt;color:#475569">${esc(r.marca)}</div>` : ''}</td>
            <td>${esc(ambMap.get(r.ambienteId) || '')}</td>
            <td style="font-weight:700">${esc(r.cantidad)} ${esc(r.unidad || '')}</td>
            <td class="st-${esc(r.estado)}">${esc(r.estado)}</td>
            <td>${esc(dmy(r.fechaIngreso))}<div style="font-size:6.2pt;color:#475569">${esc(calcularAntiguedad(r.fechaIngreso))}</div></td>
            <td style="text-align:left">${esc(r.procedencia || '—')}${r.encargado ? `<div style="font-size:6.2pt;color:#475569">Enc: ${esc(r.encargado)}</div>` : ''}</td>
            <td>${String(r.ultimaVerificacionGestion || '') === gestion ? '✓ Verif.' : 'Pend.'}</td>
            <td style="text-align:left;font-size:6.6pt">${esc(r.observaciones || r.motivoBaja || '')}</td>
          </tr>
        `).join('') : '<tr><td colspan="10" style="padding:14pt;color:#64748b">No existen ítems en este reporte.</td></tr>';

        const htmlDoc = `
          <section>
            <div class="calif-print-header" style="display:flex;align-items:center;justify-content:space-between;border-bottom:2pt solid #063b17;padding-bottom:5pt;margin-bottom:6pt">
              <div style="display:flex;align-items:center;gap:8pt">
                <img src="${logoSrc}" alt="CEA" style="height:15mm;width:auto">
                <div>
                  <div style="font-size:7.4pt;font-weight:700;color:#0c5825">CENTRO DE EDUCACIÓN ALTERNATIVA</div>
                  <h1 style="margin:0;font-size:12pt;color:#063b17">CEA "MADRE MARIE POUSSEPIN"</h1>
                  <div style="font-size:7.2pt;color:#334155">Chulumani – Sud Yungas – La Paz · Bolivia</div>
                </div>
              </div>
              <div style="text-align:right">
                <div style="font-size:10pt;font-weight:800;color:#063b17">${tituloDoc}</div>
                <div style="font-size:8pt;font-weight:700;color:#0c5825">AMBIENTE: ${esc(ambTitulo)} · GESTIÓN ${esc(gestion)}</div>
                <div style="font-size:7pt;color:#475569">Emitido: ${dmy(hoyIso())} ${horaExacta()}</div>
              </div>
            </div>

            <div class="calif-print-meta-grid" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8pt;background:#f1f7f2;border:0.7pt solid #acc3b2;border-radius:4pt;padding:4pt 8pt;margin-bottom:6pt;font-size:7.6pt">
              <div><strong>TOTAL ÍTEMS:</strong> ${rows.length}</div>
              <div><strong>TOTAL UNIDADES:</strong> ${totUnid}</div>
              <div><strong>BUENOS:</strong> ${rows.filter(r => r.estado === 'Bueno').length}</div>
              <div><strong>REGULARES:</strong> ${rows.filter(r => r.estado === 'Regular').length}</div>
              <div><strong>MALOS:</strong> ${rows.filter(r => r.estado === 'Malo').length}</div>
              <div><strong>VALOR ESTIMADO:</strong> Bs. ${totVal.toLocaleString('es-BO', { maximumFractionDigits: 2 })}</div>
            </div>

            <table>
              <thead>
                <tr>
                  <th style="width:20pt">N°</th>
                  <th style="width:54pt">Código</th>
                  <th>Descripción / Marca - Serie</th>
                  <th style="width:68pt">Ambiente</th>
                  <th style="width:42pt">Cant.</th>
                  <th style="width:44pt">Estado</th>
                  <th style="width:54pt">Ingreso / Tiempo</th>
                  <th style="width:76pt">Procedencia / Enc.</th>
                  <th style="width:36pt">Conteo</th>
                  <th style="width:68pt">Observaciones</th>
                </tr>
              </thead>
              <tbody>${filasHtml}</tbody>
            </table>

            <div class="calif-print-signatures" style="display:grid;grid-template-columns:repeat(3,1fr);gap:14mm;margin-top:16mm;text-align:center;break-inside:avoid">
              <div>
                <div style="height:14mm"></div>
                <div style="border-top:1pt solid #0f172a;padding-top:2pt;font-weight:700;font-size:7.6pt">${esc(fDir)}</div>
                <div style="font-size:6.6pt;color:#475569;font-weight:700">DIRECTOR(A) DEL CEA</div>
              </div>
              <div>
                <div style="height:14mm"></div>
                <div style="border-top:1pt solid #0f172a;padding-top:2pt;font-weight:700;font-size:7.6pt">${esc(fDoc)}</div>
                <div style="font-size:6.6pt;color:#475569;font-weight:700">DOCENTE / ENCARGADO(A)</div>
              </div>
              <div>
                <div style="height:14mm"></div>
                <div style="border-top:1pt solid #0f172a;padding-top:2pt;font-weight:700;font-size:7.6pt">${esc(fRec)}</div>
                <div style="font-size:6.6pt;color:#475569;font-weight:700">RECIBIDO / CONFORMIDAD (PORTERO / REGENTE)</div>
              </div>
            </div>
          </section>
        `;

        const frame = document.createElement('iframe');
        frame.style.cssText = 'position:fixed;left:-15000px;top:0;width:261.4mm;height:199.9mm;border:0';
        document.body.append(frame);
        const w = frame.contentWindow;
        w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Inventario CEA</title><style>
          @page{size:letter landscape;margin:8mm 9mm}
          *{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}
          body{font:8pt Arial,sans-serif;color:#0f172a;margin:0;background:#fff}
          section{display:flow-root;width:261.4mm;background:#fff}
          table{border-collapse:collapse;width:100%;font-size:7.2pt}
          th,td{border:0.6pt solid #acc3b2;padding:2.4pt 3pt;text-align:center}
          th{background:#e7f3ea;color:#063b17;font-weight:700}
          tbody tr:nth-child(even) td{background:#f8fbf9}
          tr{break-inside:avoid}
          .st-Bueno{background:#dcfce7!important;color:#14532d;font-weight:700}
          .st-Regular{background:#fef3c7!important;color:#92400e;font-weight:700}
          .st-Malo{background:#fee2e2!important;color:#991b1b;font-weight:700}
          .st-Baja{background:#e2e8f0!important;color:#475569;font-weight:700}
        </style></head><body>${htmlDoc}</body></html>`);
        w.document.close();

        try {
          if (expModoPdf && typeof window.prepararHojasAsistencia === 'function' && typeof window.crearPdfAsistencia === 'function') {
            const hojas = await window.prepararHojasAsistencia(w.document, 'landscape');
            const pdf = await window.crearPdfAsistencia(hojas, 'landscape');
            const blob = pdf.output('blob');
            const nomArch = `Inventario_CEA_${ambTitulo.replace(/[^a-zA-Z0-9]+/g, '_')}_${gestion}.pdf`;
            frame.remove();
            if (typeof window.presentarPdfListoCEA === 'function') window.presentarPdfListoCEA(blob, nomArch);
            else {
              const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nomArch;
              document.body.append(a); a.click(); a.remove();
            }
            setStatus('✓ PDF de inventario descargado.');
          } else {
            if (typeof window.paginarHojasAsistencia === 'function') await window.paginarHojasAsistencia(w.document);
            w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), { once: true });
            setTimeout(() => { w.focus(); w.print(); }, 180);
            setStatus('');
          }
        } catch (err) {
          frame.remove();
          setStatus('Error al generar acta: ' + (err.message || err));
        }
      };

      dlg.showModal();
    }
    q('#inv-btn-print').onclick = () => abrirExportarInventario(false);
    q('#inv-btn-pdf').onclick = () => abrirExportarInventario(true);

    q('#inv-search').oninput = (e) => { busqueda = e.target.value; renderTodo(); };
    q('#inv-fil-estado').onchange = (e) => { filtroEstado = e.target.value; renderTodo(); };
    q('#inv-fil-verif').onchange = (e) => { filtroVerif = e.target.value; renderTodo(); };

    renderTodo();
    window.refrescarTopbarCalif?.();
  };
})();
