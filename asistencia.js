(() => {
const borradores = new Map();
let cuentaCache, gestionPrecargada;
const cursosEnMemoria = new Map();

function activarCuenta(token) {
  if (cuentaCache !== token) {
    cuentaCache = token;
    gestionPrecargada = null;
    cursosEnMemoria.clear();
    borradores.clear();
  }
}

window.precargarAsistencia = (token, periodo) => {
  activarCuenta(token);
  if (!token || !periodo) return;
  gestionPrecargada = String(periodo.gestion);
  for (const clave of cursosEnMemoria.keys()) {
    if (JSON.parse(clave)[3] === gestionPrecargada) cursosEnMemoria.delete(clave);
  }
  for (const [clave, historial] of Object.entries(periodo.cursos)) cursosEnMemoria.set(clave, historial);
};

function claveCurso(c) {
  return JSON.stringify([c.areaKey, c.nivel, c.modulo, c.gestion, c.semestre, c.paralelo].map(String));
}

function leerHorasTomaAsis() {
  try {
    if (typeof window.lsGet === 'function') return window.lsGet('cea_asistencia_horas_toma', {}) || {};
    return JSON.parse(localStorage.getItem('cea_asistencia_horas_toma') || '{}') || {};
  } catch (_) {
    return {};
  }
}

function guardarHoraTomaAsis(c, fIso, estId, estado) {
  if (!c || !fIso || !estId) return;
  const mapa = leerHorasTomaAsis();
  const k = [claveCurso(c), String(fIso), String(estId).trim()].join('|');
  if (estado) {
    const ahora = new Date();
    const pad = n => String(n).padStart(2, '0');
    mapa[k] = `${pad(ahora.getHours())}:${pad(ahora.getMinutes())}:${pad(ahora.getSeconds())}`;
  } else {
    delete mapa[k];
  }
  try {
    if (typeof window.lsSet === 'function') window.lsSet('cea_asistencia_horas_toma', mapa);
    else localStorage.setItem('cea_asistencia_horas_toma', JSON.stringify(mapa));
  } catch (_) {}
}

function historialLocal(c) {
  return cursosEnMemoria.get(claveCurso(c)) || (String(c.gestion) === gestionPrecargada ? {} : null);
}

const lecturas = new Map();
function leerCurso(c, token) {
  const clave = claveCurso(c), solicitud = JSON.stringify([token, clave]);
  if (!lecturas.has(solicitud)) {
    const datos = { ...c, action: 'obtener-asistencia', historial: true, token };
    const lectura = window.ceaPersistencia?.request ? window.ceaPersistencia.request(datos) : enviarGoogleSheet(datos);
    lecturas.set(solicitud, lectura.then(r => {
      if (!r.historial) throw Error('Registro incompleto.');
      if (cuentaCache === token) cursosEnMemoria.set(clave, r.historial);
      return historialLocal(c) || r.historial;
    }).finally(() => lecturas.delete(solicitud)));
  }
  return lecturas.get(solicitud);
}

window.anticiparAsistencia = (cursos, gestion, semestre) => {
  const token = lsGet('cea_session', null)?.token;
  if (!token || !navigator.onLine || !cursos.length) return;
  activarCuenta(token);
  const anterior = window.panelLocal?.modulo('asistencia', gestion, semestre);
  const hoyIso = new Date().toISOString().slice(0, 10);
  const cola = [];
  const primero = cursos.find(a => a.nivel === anterior?.nivel && a.areaKey === anterior.areaKey && a.moduloCodigo === anterior.modulo) || cursos[0];
  if (primero) cola.push(primero);
  for (const a of cursos) { if (a !== primero) cola.push(a); }
  const pendientes = cola.map(a => ({
    areaKey: a.areaKey, nivel: a.nivel, modulo: a.moduloCodigo, gestion, semestre,
    paralelo: (a === primero && anterior?.paralelo) ? anterior.paralelo : 'A', fecha: hoyIso
  })).filter(c => !historialLocal(c));
  if (!pendientes.length) return;
  let idx = 0;
  const correr = async () => {
    while (idx < pendientes.length) {
      const c = pendientes[idx++];
      if (!historialLocal(c)) await leerCurso(c, token).catch(() => {});
    }
  };
  for (let i = 0; i < Math.min(3, pendientes.length); i++) void correr();
};

function reduceMotion() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function iniciales(nombre) {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return 'E';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function desplazarIso(iso, delta) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + delta);
  if (d.getDay() === 0) d.setDate(d.getDate() + (delta >= 0 ? 1 : -1));
  return d.toISOString().slice(0, 10);
}

let limpiarDisposicionAsistencia;
window.mostrarAsistencia = function(stage, cursos, gestion, semestre, cabeceraRegistro, firmasRegistro, opts = {}) {
  limpiarDisposicionAsistencia?.();
  const estados = [
    ['P', 'Presente', 'Presentes'],
    ['A', 'Atraso', 'Atrasos'],
    ['F', 'Falta', 'Faltas'],
    ['L', 'Licencia', 'Licencias']
  ];

  const trazos = {
    P: '<path d="m5 12 4 4L19 6"/>',
    A: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    F: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
    L: '<path d="M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6"/>',
    lista: '<path d="M3 6h14M3 11h10M3 16h6m4 0 3 3 5-6"/>',
    grupo: '<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2m0-14a3 3 0 0 1 0 6m3 2a6 6 0 0 1 3 5"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    imprimir: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6m-3 3 3 3 3-3"/>',
    guardar: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    matriz: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    tarjetas: '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/>',
    densidad: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    limpiar: '<path d="M3 6h18M8 6V4h8v2m-1 0v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6"/>',
    stats: '<rect x="4" y="10" width="4" height="10" rx="1"/><rect x="10" y="5" width="4" height="15" rx="1"/><rect x="16" y="13" width="4" height="7" rx="1"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/>'
  };

  const svg = (k, cls = '') =>
    `<svg aria-hidden="true" class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${trazos[k] || ''}</svg>`;

  let vistaDesktop = localStorage.getItem('cea_asis_vista') === 'lista' ? 'lista' : 'matriz';
  let densidad = localStorage.getItem('cea_asis_densidad') === 'compacta' ? 'compacta' : 'comoda';
  let filtroEstado = 'TODOS';
  let filtroBusqueda = '';
  let filtroMes = 'TODOS';

  if (!document.getElementById('svg-motor-agua')) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svgEl = document.createElementNS(svgNS, 'svg');
    svgEl.id = 'svg-motor-agua';
    svgEl.setAttribute('aria-hidden', 'true');
    svgEl.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1;';
    svgEl.innerHTML = `<defs><filter id="filtro-inmersion-c2" filterUnits="userSpaceOnUse" x="0" y="0" width="1440" height="900" color-interpolation-filters="sRGB"><feImage id="fe-mapa-normal" href="" x="0" y="0" width="1440" height="900" preserveAspectRatio="none" result="mapaNormal" /><feDisplacementMap id="fe-desplazamiento" in="SourceGraphic" in2="mapaNormal" scale="0" xChannelSelector="R" yChannelSelector="G" /></filter></defs>`;
    document.body.append(svgEl);
  }

  if (!document.getElementById('svg-clip-asistencia')) {
    const svgClipNS = 'http://www.w3.org/2000/svg';
    const clipSvg = document.createElementNS(svgClipNS, 'svg');
    clipSvg.id = 'svg-clip-asistencia';
    clipSvg.setAttribute('width', '0');
    clipSvg.setAttribute('height', '0');
    clipSvg.style.cssText = 'position:absolute; pointer-events:none;';
    clipSvg.innerHTML = `<defs>
      <clipPath id="clipBack_5" clipPathUnits="objectBoundingBox"><path id="rutaBack_5" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      <clipPath id="clipMid_5" clipPathUnits="objectBoundingBox"><path id="rutaMid_5" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      <clipPath id="clipFront_5" clipPathUnits="objectBoundingBox"><path id="rutaFront_5" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
    </defs>`;
    document.body.append(clipSvg);
  }

  const panelActivo = stage.closest('#admin-panel, #docente-panel') || document.getElementById('docente-panel');
  const topbarId = panelActivo?.id === 'admin-panel' ? 'admin-stage-topbar' : 'docente-stage-topbar';
  const getTopbar = () => document.getElementById(topbarId);

  let fluidActual = 0, fluidObjetivo = 0, fluidFase = 5.75, fluidImpulso = 0;
  const pantallaMovil = matchMedia('(max-width:900px)');
  let fluidRaf = 0, fluidLastTs = 0;

  function lanzarBurbujasPill(cantidad) {
    if (fluidObjetivo <= 0.02) return;
    const pills = [
      getTopbar()?.querySelector('.asis-top-fecha.pastilla-asistencia'),
      root?.querySelector('.fecha-larga.pastilla-asistencia')
    ].filter(b => b && b.offsetWidth > 0);
    const maxFill = Math.max(8, Math.min(96, fluidObjetivo * 96));
    pills.forEach(btn => {
      const maxRise = Math.max(18, (btn.offsetHeight || 44) - 8);
      for (let i = 0; i < cantidad; i++) {
        const b = document.createElement('span');
        b.className = 'soda-bubble-5';
        const size = 3.2 + Math.random() * 3.4;
        const dur = 1.1 + Math.random() * 0.6;
        b.style.width = size.toFixed(1) + 'px';
        b.style.height = size.toFixed(1) + 'px';
        b.style.left = (2 + Math.random() * (maxFill - 3)).toFixed(1) + '%';
        b.style.setProperty('--drift', ((Math.random() - 0.5) * 12).toFixed(1) + 'px');
        b.style.setProperty('--rise', maxRise + 'px');
        b.style.setProperty('--dur', dur.toFixed(2) + 's');
        b.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
        btn.appendChild(b);
        setTimeout(() => b.remove(), (dur + 0.45) * 1000);
      }
    });
  }

  function actualizarFluidoObjetivo(pct) {
    const nuevo = Math.max(0, Math.min(1, (pct || 0) / 100));
    if (Math.abs(nuevo - fluidObjetivo) > 0.002) {
      const subio = nuevo > fluidObjetivo;
      fluidObjetivo = nuevo;
      if (subio && nuevo > 0) {
        lanzarBurbujasPill(10);
        setTimeout(() => { if (fluidObjetivo > 0.02) lanzarBurbujasPill(5); }, 420);
      }
    }
  }

  function frenteX5(y, env, kAncho, kAlto, layerType) {
    const p = fluidActual;
    const isBack = layerType === 'Back';
    const isMid = layerType === 'Mid';
    const layerLead = (isBack ? 0.075 : isMid ? 0.038 : 0) * env * kAncho;
    const f = fluidFase + (isBack ? 2.1 : isMid ? 1.05 : 0);
    const uprightSlope = (y - 0.5) * 0.09 * env * kAncho;
    const balancedGravity = (Math.pow(y, 1.45) - 0.42) * 0.09 * env * kAncho;
    const topTrickle = 0.018 * Math.pow(1 - y, 1.65) * kAncho;
    const deepWave = (Math.sin(y * Math.PI * 2.2 * kAlto + f * 0.90) * 0.022 + Math.cos(y * Math.PI * 3.8 * kAlto - f * 0.58) * 0.009) * env * kAncho;
    return p + layerLead + uprightSlope + balancedGravity + (isBack ? 0 : topTrickle) + deepWave;
  }

  function animarFluido(ts = performance.now()) {
    if (!root?.isConnected && fluidRaf) {
      cancelAnimationFrame(fluidRaf);
      fluidRaf = 0;
      fluidLastTs = 0;
      return;
    }
    const dt = fluidLastTs ? Math.min(0.05, Math.max(0.001, (ts - fluidLastTs) / 1000)) : 0.016;
    fluidLastTs = ts;
    const visiblePill = [
      getTopbar()?.querySelector('.asis-top-fecha.pastilla-asistencia'),
      root?.querySelector('.fecha-larga.pastilla-asistencia')
    ].find(b => b && b.offsetWidth > 0);
    const wReal = visiblePill?.offsetWidth || 260;
    const hReal = visiblePill?.offsetHeight || 40;
    const kAncho = Math.max(0.30, Math.min(1.25, 320 / wReal));
    const kAlto = Math.max(0.65, Math.min(1.45, hReal / 68));

    fluidActual += (fluidObjetivo - fluidActual) * (1 - Math.exp(-3.6 * dt));
    fluidFase += dt * 1.15;

    const rutaFront = document.getElementById('rutaFront_5');
    const rutaMid = document.getElementById('rutaMid_5');
    const rutaBack = document.getElementById('rutaBack_5');
    if (rutaFront && rutaMid && rutaBack) {
      if (fluidActual <= 0.001) {
        const empty = 'M 0,0 L 0,0 L 0,1 L 0,1 Z';
        rutaFront.setAttribute('d', empty);
        rutaMid.setAttribute('d', empty);
        rutaBack.setAttribute('d', empty);
      } else if (fluidActual >= 0.999) {
        const full = 'M 0,0 L 1,0 L 1,1 L 0,1 Z';
        rutaFront.setAttribute('d', full);
        rutaMid.setAttribute('d', full);
        rutaBack.setAttribute('d', full);
      } else {
        const env = Math.sin(fluidActual * Math.PI);
        let dF = 'M 0,0 ', dM = 'M 0,0 ', dB = 'M 0,0 ';
        for (let i = 0; i <= 28; i++) {
          const y = i / 28;
          dF += 'L ' + Math.max(0, Math.min(1, frenteX5(y, env, kAncho, kAlto, 'Front'))).toFixed(4) + ',' + y.toFixed(4) + ' ';
          dM += 'L ' + Math.max(0, Math.min(1, frenteX5(y, env, kAncho, kAlto, 'Mid'))).toFixed(4) + ',' + y.toFixed(4) + ' ';
          dB += 'L ' + Math.max(0, Math.min(1, frenteX5(y, env, kAncho, kAlto, 'Back'))).toFixed(4) + ',' + y.toFixed(4) + ' ';
        }
        rutaFront.setAttribute('d', dF + 'L 0,1 Z');
        rutaMid.setAttribute('d', dM + 'L 0,1 Z');
        rutaBack.setAttribute('d', dB + 'L 0,1 Z');
      }
    }
    fluidRaf = requestAnimationFrame(animarFluido);
  }

  stage.innerHTML = `
  <section class="asis as-shell" id="superficie-agua" data-vista="${vistaDesktop}" data-densidad="${densidad}">
    <template class="calif-acciones-superiores">
      <div class="calif-topbar-selects">
        <select class="calif-filter-select calif-topbar-select asis-top-carrera" aria-label="Carrera o curso" style="display:none"></select>
        <select class="calif-filter-select calif-topbar-select asis-top-nivel" aria-label="Nivel"></select>
        <select class="calif-filter-select calif-topbar-select calif-topbar-select-par asis-top-paralelo" aria-label="Paralelo" style="display:none"></select>
        <select class="calif-filter-select calif-topbar-select asis-top-modulo" aria-label="Módulo"></select>
      </div>
      <div class="asis-top-fecha-group">
        <button type="button" class="asis-top-fecha pastilla-asistencia" onclick="document.querySelector('.asis .fecha-larga')?.click()" title="Cambiar fecha de asistencia">
          <span class="capa-texto">
            ${svg('calendario')}
            <span class="asis-top-fecha-txt"></span>
            <b class="asis-top-hoy" hidden>HOY</b>
          </span>
          <span class="capa-liquida-back-5" style="clip-path:url(#clipBack_5);-webkit-clip-path:url(#clipBack_5);" aria-hidden="true">
            <span class="capa-texto texto-menta-oscuro">
              ${svg('calendario')}
              <span class="asis-top-fecha-txt"></span>
              <b class="asis-top-hoy" hidden>HOY</b>
            </span>
          </span>
          <span class="capa-liquida-mid-5" style="clip-path:url(#clipMid_5);-webkit-clip-path:url(#clipMid_5);" aria-hidden="true">
            <span class="capa-texto texto-blanco">
              ${svg('calendario')}
              <span class="asis-top-fecha-txt"></span>
              <b class="asis-top-hoy" hidden>HOY</b>
            </span>
          </span>
          <span class="capa-liquida-front-5" style="clip-path:url(#clipFront_5);-webkit-clip-path:url(#clipFront_5);" aria-hidden="true">
            <span class="capa-texto texto-blanco">
              ${svg('calendario')}
              <span class="asis-top-fecha-txt"></span>
              <b class="asis-top-hoy" hidden>HOY</b>
            </span>
          </span>
        </button>
        <button type="button" class="asis-top-add-dia btn-liquido" onclick="document.querySelector('.asis .as-btn-periodo-trigger')?.click()" title="Configurar inicio, fin, días y módulos" aria-label="Configurar fechas y módulos"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 4v16M4 12h16"/></svg></button>
      </div>
      <div class="asis-top-conteos" aria-label="Resumen rápido"></div>
      <button type="button" class="btn-calif btn-calif-secondary btn-topbar-imprimir btn-liquido" onclick="window.__asModalOriginEl=this;document.querySelector('.asis .as-btn-print-trigger')?.click()">Imprimir</button>
      <button type="button" class="btn-calif btn-calif-secondary btn-topbar-pdf btn-liquido" onclick="window.__asModalOriginEl=this;document.querySelector('.asis .dia .pdf')?.click()">PDF</button>
    </template>

    <header class="as-header">
      <div class="as-title-block">
        <div class="as-title-row">
          <h2>Registro de asistencia</h2>
          <span class="as-curso-pill"></span>
        </div>
        <p class="as-subtitle">Gestión ${gestion} · ${semestre}</p>
      </div>
      <button type="button" class="as-btn-print-trigger" hidden aria-hidden="true"></button>
      <button type="button" class="as-btn-periodo-trigger" hidden aria-hidden="true"></button>
    </header>

    <div class="as-sticky-head">
      <div class="filtros">
        <label class="as-carrera-field" hidden><span>Carrera / Materia</span><select class="carrera"></select></label>
        <label class="as-nivel-field"><span>Nivel</span><select class="nivel"></select></label>
        <label class="as-paralelo-field"><span>Paralelo</span><select class="paralelo"></select></label>
        <label class="as-modulo-field"><span>Módulo</span><select class="modulo"></select></label>
      </div>

      <div class="dia as-date-bar">
        <div class="as-date-nav">
          <button type="button" class="as-nav-step as-prev-day" aria-label="Día anterior" title="Día anterior">${svg('chevL')}</button>
          <button type="button" class="fecha-larga pastilla-asistencia" aria-haspopup="dialog">
            <span class="capa-texto">
              ${svg('calendario')}
              <span class="as-fecha-desk"></span>
              <span class="as-fecha-mob"></span>
              <b>HOY</b>
              <i class="as-fecha-check" aria-hidden="true">${svg('check')}</i>
            </span>
            <span class="capa-liquida-back-5" style="clip-path:url(#clipBack_5);-webkit-clip-path:url(#clipBack_5);" aria-hidden="true">
              <span class="capa-texto texto-menta-oscuro">
                ${svg('calendario')}
                <span class="as-fecha-desk"></span>
                <span class="as-fecha-mob"></span>
                <b>HOY</b>
                <i class="as-fecha-check" aria-hidden="true">${svg('check')}</i>
              </span>
            </span>
            <span class="capa-liquida-mid-5" style="clip-path:url(#clipMid_5);-webkit-clip-path:url(#clipMid_5);" aria-hidden="true">
              <span class="capa-texto texto-blanco">
                ${svg('calendario')}
                <span class="as-fecha-desk"></span>
                <span class="as-fecha-mob"></span>
                <b>HOY</b>
                <i class="as-fecha-check" aria-hidden="true">${svg('check')}</i>
              </span>
            </span>
            <span class="capa-liquida-front-5" style="clip-path:url(#clipFront_5);-webkit-clip-path:url(#clipFront_5);" aria-hidden="true">
              <span class="capa-texto texto-blanco">
                ${svg('calendario')}
                <span class="as-fecha-desk"></span>
                <span class="as-fecha-mob"></span>
                <b>HOY</b>
                <i class="as-fecha-check" aria-hidden="true">${svg('check')}</i>
              </span>
            </span>
          </button>
          <button type="button" class="as-nav-step as-next-day" aria-label="Día siguiente" title="Día siguiente">${svg('chevR')}</button>
          <button type="button" class="as-today-jump" hidden>Ir a hoy</button>
        </div>
        <input type="hidden">
        <button type="button" class="pdf" hidden aria-hidden="true"></button>
        <div class="as-mobile-actions">
          <button type="button" class="as-mob-circle as-mob-search" aria-label="Buscar estudiante" aria-expanded="false" title="Buscar">${svg('buscar')}</button>
          <button type="button" class="as-mob-circle imprimir mob-print btn-liquido" aria-label="Guardar PDF" title="Guardar PDF">${svg('pdf')}</button>
          <button type="button" class="as-mob-circle alternar" aria-label="Acciones para toda la lista" aria-expanded="false" title="Marcar todos">${svg('lista')}</button>
        </div>
      </div>

      <div class="as-summary-panel">
        <div class="conteos" role="group" aria-label="Resumen y filtro por estado"></div>
        <div class="as-progress-wrap" aria-label="Progreso de asistencia">
          <div class="as-progress-track"><div class="as-progress-fill-ok"></div><div class="as-progress-fill-warn"></div></div>
          <span class="as-progress-label">0% marcado</span>
        </div>
      </div>

      <div class="as-toolbar">
        <div class="as-search-box">
          ${svg('buscar')}
          <input type="search" class="as-search-input" placeholder="Buscar estudiante…" aria-label="Buscar estudiante" autocomplete="off" autocorrect="off" autocapitalize="none">
          <button type="button" class="as-search-clear" hidden aria-label="Limpiar búsqueda"><svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
        </div>
        <div class="as-meses" role="group" aria-label="Filtrar por mes" hidden></div>
        <div class="lote" role="group" aria-label="Acciones en lote"></div>
        <div class="as-toolbar-views">
          <div class="as-view-switch" role="group" aria-label="Modo de vista">
            <button type="button" class="as-seg-btn" data-set-vista="matriz" aria-pressed="${vistaDesktop === 'matriz'}">${svg('matriz')}<span>Matriz</span></button>
            <button type="button" class="as-seg-btn" data-set-vista="lista" aria-pressed="${vistaDesktop === 'lista'}">${svg('tarjetas')}<span>Lista rápida</span></button>
          </div>
          <div class="as-view-switch" role="group" aria-label="Densidad de asistencia">
            <button type="button" class="as-seg-btn" data-set-densidad="compacta" aria-pressed="${densidad === 'compacta'}">Compacta</button>
            <button type="button" class="as-seg-btn" data-set-densidad="comoda" aria-pressed="${densidad === 'comoda'}">Cómoda</button>
          </div>
        </div>
        <div class="as-hscroll-nav" aria-label="Navegar fechas">
          <button type="button" class="as-hscroll-btn as-hscroll-left" title="Ver fechas anteriores" aria-label="Desplazar a fechas anteriores">${svg('chevL')}</button>
          <button type="button" class="as-hscroll-btn as-hscroll-right" title="Ver fechas siguientes" aria-label="Desplazar a fechas siguientes">${svg('chevR')}</button>
        </div>
      </div>
    </div>

    <div class="as-status-row">
      <small role="status"></small>
      <button type="button" class="reintentar" hidden>Volver a cargar</button>
    </div>

    <div class="lista"></div>
    <div class="matriz"></div>

    <div class="pie as-save-dock" hidden>
      <div class="as-dock-info">
        <span class="as-dock-dot"></span>
        <strong class="as-dock-count">0 cambios sin guardar</strong>
      </div>
      <div class="as-dock-btns">
        <button type="button" class="as-discard-btn btn-liquido">Descartar</button>
        <button type="button" class="guardar btn-liquido" hidden>${svg('guardar')}<span>Guardar</span></button>
      </div>
    </div>

    <dialog class="confirmacion">
      <form method="dialog">
        <div class="emblema"></div>
        <h3></h3>
        <p></p>
        <div>
          <button value="cancelar" autofocus>Cancelar</button>
          <button value="confirmar">Confirmar</button>
        </div>
      </form>
    </dialog>

    <dialog class="opciones calif-dialogo-exportar">
      <header>
        <h3></h3>
        <button type="button" class="as-opciones-x" data-cerrar-opciones aria-label="Cerrar">×</button>
      </header>
      <p class="as-opciones-sub">Elige qué documento quieres generar.</p>
      <div class="calif-exportar-opciones"></div>
    </dialog>

    <dialog class="calendario">
      <header>
        <div class="as-cal-title">
          ${svg('calendario')}
          <h3>Calendario de asistencia</h3>
        </div>
        <button type="button" class="as-cal-close" aria-label="Cerrar"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </header>
      <nav>
        <button type="button" class="as-cal-nav" aria-label="Mes anterior">${svg('chevL')}</button>
        <strong></strong>
        <button type="button" class="as-cal-nav" aria-label="Mes siguiente">${svg('chevR')}</button>
      </nav>
      <div class="dias"></div>
      <div class="as-cal-legend">
        <span><i class="as-dot-data"></i> Con asistencia</span>
      </div>
      <div class="as-cal-footer">
        <button type="button" class="as-cal-hoy">Ir a hoy</button>
        <button type="button" class="aceptar">Confirmar fecha</button>
      </div>
    </dialog>

    <dialog class="as-periodo-dialog" aria-label="Configuración de fechas y módulos">
      <div class="as-periodo-head">
        <div>
          <h3>Configurar fechas y módulos</h3>
          <p>Distribuye los días de clase de tu horario por módulo.</p>
        </div>
        <button type="button" class="as-periodo-close" aria-label="Cerrar"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <div class="as-periodo-body">
        <div class="as-periodo-fechas">
          <div class="as-periodo-fecha-field">
            <span>Inicio de clases <strong data-cfg-ini-dmy>—</strong></span>
            <button type="button" class="as-periodo-fecha-btn" data-cfg-pick="inicio">
              ${svg('calendario')}
              <span data-cfg-ini-largo>Elegir fecha de inicio</span>
            </button>
          </div>
          <div class="as-periodo-fecha-field">
            <span>Fin de clases <strong data-cfg-fin-dmy>—</strong></span>
            <button type="button" class="as-periodo-fecha-btn" data-cfg-pick="fin">
              ${svg('calendario')}
              <span data-cfg-fin-largo>Elegir fecha de fin</span>
            </button>
          </div>
        </div>
        <div class="as-periodo-dias-box">
          <div class="as-periodo-dias-head">
            <span>Días de clase <small data-cfg-origen-dias></small></span>
            <button type="button" class="as-periodo-restaurar" data-cfg-restaurar hidden>Restaurar horario</button>
          </div>
          <div class="as-cal-dias-chips" role="group" aria-label="Días de clase"></div>
        </div>
        <div class="as-periodo-sobrante-row">
          <label>
            <span>Excedentes:</span>
            <select class="as-cal-sobrante-sel" data-cfg-sobrante>
              <option value="ultimo">Último módulo</option>
              <option value="primero">Primer módulo</option>
            </select>
          </label>
        </div>
        <div class="as-periodo-opciones">
          <label class="as-periodo-check">
            <span>Fechas generadas visibles</span>
            <input type="checkbox" role="switch" data-cfg-mostrar-fechas>
          </label>
          <label class="as-periodo-check">
            <span>Cambio de módulo automático <small data-cfg-auto-req style="color:#93c5fd;font-weight:600"></small></span>
            <input type="checkbox" role="switch" data-cfg-auto-modulo>
          </label>
        </div>
        <div class="as-periodo-preview" data-cfg-preview></div>
        <div class="as-periodo-del-box">
          <div class="as-periodo-del-actions">
            <button type="button" class="as-periodo-btn-warn" data-cfg-limpiar-sin-reg>Eliminar sin registro</button>
            <button type="button" class="as-periodo-btn-del-cal" data-cfg-toggle-cal-del>Eliminar días</button>
            <button type="button" class="as-periodo-btn-danger" data-cfg-vaciar-todo>Eliminar los registrados</button>
            <button type="button" class="as-periodo-btn-danger" data-cfg-eliminar-todas>Eliminar todos</button>
          </div>
        </div>
        <div class="as-periodo-pesos-box">
          <div class="as-periodo-pesos-head">
            <span>Porcentaje de asistencia (puntaje por estado)</span>
          </div>
          <div class="as-periodo-pesos-grid">
            <label class="as-peso-card is-p"><span><i></i>Presente (P)</span><input type="number" min="0" max="100" data-cfg-peso="P"></label>
            <label class="as-peso-card is-a"><span><i></i>Atraso (A)</span><input type="number" min="0" max="100" data-cfg-peso="A"></label>
            <label class="as-peso-card is-f"><span><i></i>Falta (F)</span><input type="number" min="0" max="100" data-cfg-peso="F"></label>
            <label class="as-peso-card is-l"><span><i></i>Licencia (L)</span><input type="number" min="0" max="100" data-cfg-peso="L"></label>
          </div>
          <div class="as-periodo-criterio-row">
            <label>
              <span>Enviar % a criterio de:</span>
              <select data-cfg-criterio-dim></select>
            </label>
            <label>
              <span>Nombre del criterio:</span>
              <input type="text" maxlength="40" placeholder="Asistencia" data-cfg-criterio-titulo>
            </label>
          </div>
        </div>
      </div>
      <div class="as-periodo-footer">
        <button type="button" class="as-periodo-btn-sec" data-cfg-guardar>Guardar</button>
        <button type="button" class="as-periodo-btn-pri" data-cfg-generar>Generar</button>
      </div>
    </dialog>

    <dialog class="as-periodo-cal-dialog" aria-label="Seleccionar fecha">
      <header class="as-pcal-head">
        <strong data-pcal-titulo>Seleccionar fecha</strong>
        <button type="button" class="as-pcal-close" aria-label="Cerrar"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </header>
      <nav class="as-pcal-nav">
        <button type="button" class="as-pcal-arrow" data-pcal-prev aria-label="Mes anterior">${svg('chevL')}</button>
        <strong data-pcal-mes></strong>
        <button type="button" class="as-pcal-arrow" data-pcal-next aria-label="Mes siguiente">${svg('chevR')}</button>
      </nav>
      <div class="as-pcal-dias" data-pcal-dias></div>
      <div class="as-pcal-foot" data-pcal-foot>
        <span class="as-periodo-del-hint" data-pcal-hint><i class="as-dot-data"></i> Días habilitados / con registro</span>
        <button type="button" class="as-pcal-pick-btn" data-pcal-confirmar>Seleccionar día</button>
        <button type="button" class="as-pcal-del-btn" data-pcal-del-sel disabled hidden>Eliminar seleccionadas (0)</button>
      </div>
    </dialog>

    <dialog class="as-confirm-dialog" aria-label="Confirmar acción">
      <div class="as-confirm-head">
        <h3 data-confirm-titulo>Confirmar</h3>
        <button type="button" class="as-confirm-close" data-confirm-x aria-label="Cerrar"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <p data-confirm-msg></p>
      <div class="as-confirm-actions">
        <button type="button" class="as-confirm-cancel" data-confirm-no>Cancelar</button>
        <button type="button" class="as-confirm-ok" data-confirm-si>Sí, continuar</button>
      </div>
    </dialog>

    <dialog class="as-pct-edit-dialog" aria-label="Editar porcentaje de asistencia">
      <div class="as-confirm-head">
        <h3 data-pct-nombre>Editar % de asistencia</h3>
        <button type="button" class="as-confirm-close" data-pct-x aria-label="Cerrar"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <p data-pct-desc>Ingresa el porcentaje final deseado (0 a 100%). Se ajustarán las marcas de forma aleatoria para alcanzar ese porcentaje.</p>
      <div class="as-pct-input-row">
        <input type="number" min="0" max="100" data-pct-valor>
        <span>%</span>
      </div>
      <div class="as-confirm-actions">
        <button type="button" class="as-confirm-cancel" data-pct-cancel>Cancelar</button>
        <button type="button" class="as-pcal-pick-btn" data-pct-aplicar>Aplicar porcentaje</button>
      </div>
    </dialog>

    <dialog class="as-student-sheet" aria-label="Detalle de asistencia del estudiante">
      <div class="as-sheet-handle" aria-hidden="true"></div>
      <header class="as-sheet-head">
        <div class="as-sheet-user">
          <span class="as-sheet-avatar" aria-hidden="true"></span>
          <div>
            <h3 class="as-sheet-name"></h3>
            <p class="as-sheet-sub"></p>
          </div>
        </div>
        <div class="as-sheet-head-actions">
          <button type="button" class="as-sheet-icon-btn is-pdf" data-sheet-pdf aria-label="Descargar PDF individual" title="Descargar PDF">${svg('pdf')}</button>
          <button type="button" class="as-sheet-icon-btn is-print" data-sheet-print aria-label="Imprimir reporte individual" title="Imprimir">${svg('imprimir')}</button>
          <button type="button" class="as-sheet-close" aria-label="Cerrar"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
        </div>
      </header>
      <div class="as-sheet-body"></div>
    </dialog>
  </section>`;

  const root = stage.querySelector('.asis');
  const el = q => root.querySelector(q);
  const modulo = el('.modulo'), paralelo = el('.paralelo'), fecha = el('input[type="hidden"]');
  const hoy = new Date();
  fecha.value = new Date(hoy - hoy.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const fechaHoy = fecha.value;
  const formatoFecha = new Intl.DateTimeFormat('es-BO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const formatoFechaTop = new Intl.DateTimeFormat('es-BO', { weekday: 'long', day: 'numeric', month: 'long' });
  const formatoFechaCorta = new Intl.DateTimeFormat('es-BO', { weekday: 'short', day: 'numeric', month: 'short' });
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
  const fechaLarga = () => fecha.value ? formatoFecha.format(new Date(fecha.value + 'T12:00:00')) : 'Elegir fecha';
  const fechaTop = () => fecha.value ? cap(formatoFechaTop.format(new Date(fecha.value + 'T12:00:00')).replace(/,/g, '')) : 'Elegir fecha';
  const fechaCorta = () => fecha.value ? formatoFechaCorta.format(new Date(fecha.value + 'T12:00:00')).replace(/,/g, '') : 'Fecha';

  const nivel = el('.nivel');
  const carreraSel = el('.carrera');
  const carreraField = el('.as-carrera-field');
  let recordado = window.panelLocal?.modulo('asistencia', gestion, semestre);
  const inicial = recordado && cursos.find(a => a.nivel === recordado.nivel && a.areaKey === recordado.areaKey && a.moduloCodigo === recordado.modulo);
  const formatoAreaNom = nom => window.formatTituloMateria?.(nom) || nom;
  const areasTecMap = new Map();
  const areasHumMap = new Map();
  cursos.forEach(a => {
    const label = formatoAreaNom(a.carrera || a.areaKey);
    if (a.tipo === 'humanistica') areasHumMap.set(a.areaKey, label);
    else areasTecMap.set(a.areaKey, label);
  });
  const areasDisponibles = [...new Map([...areasTecMap, ...areasHumMap]).entries()];
  const tieneMultiplesAreas = areasDisponibles.length > 1;
  let areaActiva = (opts?.areaInicial && areasDisponibles.some(([k]) => k === opts.areaInicial))
    ? opts.areaInicial
    : (inicial?.areaKey || cursos[0]?.areaKey || '');
  const tieneOptGeneral = typeof opts?.onVolverDashboard === 'function';
  function htmlOpcionesAreasAsis() {
    if (!tieneMultiplesAreas && !tieneOptGeneral) return '';
    const optGeneral = tieneOptGeneral ? '<option value="__general__">General</option>' : '';
    if (areasTecMap.size && areasHumMap.size) {
      return optGeneral
        + `<optgroup label="Área Técnica">${[...areasTecMap.entries()].map(([k, nom]) => `<option value="${k}" ${k === areaActiva ? 'selected' : ''}>${nom}</option>`).join('')}</optgroup>`
        + `<optgroup label="Área Humanística">${[...areasHumMap.entries()].map(([k, nom]) => `<option value="${k}" ${k === areaActiva ? 'selected' : ''}>${nom}</option>`).join('')}</optgroup>`;
    }
    return optGeneral + areasDisponibles.map(([k, nom]) => `<option value="${k}" ${k === areaActiva ? 'selected' : ''}>${nom}</option>`).join('');
  }
  const esModoDirectorAsis = panelActivo?.id === 'admin-panel';
  if (carreraField && carreraSel) {
    const ocultarCarrera = !esModoDirectorAsis || (!tieneMultiplesAreas && !tieneOptGeneral);
    carreraField.hidden = ocultarCarrera;
    carreraField.style.display = ocultarCarrera ? 'none' : '';
    if (!ocultarCarrera) {
      carreraSel.innerHTML = htmlOpcionesAreasAsis();
      carreraSel.value = areaActiva;
      carreraSel.onchange = () => {
        if (carreraSel.value === '__general__' && tieneOptGeneral) {
          opts.onVolverDashboard();
          return;
        }
        areaActiva = carreraSel.value;
        poblarNivelesPorArea();
        elegirNivel();
        sincronizarSelectsTopbarAsis();
      };
    }
  }
  function poblarNivelesPorArea() {
    const prev = nivel.value;
    nivel.replaceChildren();
    const lista = tieneMultiplesAreas ? cursos.filter(a => a.areaKey === areaActiva) : cursos;
    [...new Set(lista.map(a => a.nivel))].forEach(n => nivel.add(new Option(n, n)));
    if (opts?.nivelInicial && [...nivel.options].some(o => o.value === opts.nivelInicial)) {
      nivel.value = opts.nivelInicial;
      opts.nivelInicial = null;
    } else if (inicial && inicial.areaKey === areaActiva && [...nivel.options].some(o => o.value === inicial.nivel)) {
      nivel.value = inicial.nivel;
    } else if ([...nivel.options].some(o => o.value === prev)) {
      nivel.value = prev;
    }
  }
  poblarNivelesPorArea();
  function numeroModulo(curso, pos) {
    const src = `${curso.moduloCodigo || ''} ${curso.moduloNombre || ''}`;
    const m = src.match(/(?:m[oó]d(?:ulo)?\.?\s*|M)(\d+)/i);
    return m ? m[1] : String(pos + 1);
  }
  function etiquetaCortaModulo(curso, pos) {
    return `Mod ${numeroModulo(curso, pos)}`;
  }
  function nombreSinPrefijoModulo(nombre) {
    return String(nombre || '').replace(/^(?:m[oó]d(?:ulo)?\.?\s*\d+\s*[-–—:.\s]*)/i, '').trim() || String(nombre || '');
  }
  function aplicarTextoCortoModulo() {
    for (const opt of modulo.options) {
      if (opt.dataset.fullText) opt.textContent = opt.dataset.fullText;
    }
    const sel = modulo.selectedOptions?.[0];
    if (sel?.dataset.shortText) sel.textContent = sel.dataset.shortText;
  }
  function mostrarTextoCompletoModulo() {
    for (const opt of modulo.options) {
      if (opt.dataset.fullText) opt.textContent = opt.dataset.fullText;
    }
  }
  modulo.addEventListener('pointerdown', mostrarTextoCompletoModulo);
  modulo.addEventListener('focus', mostrarTextoCompletoModulo);
  modulo.addEventListener('blur', aplicarTextoCortoModulo);
  modulo.addEventListener('change', aplicarTextoCortoModulo);

  function elegirNivel() {
    modulo.replaceChildren();
    let posNivel = 0;
    cursos.forEach((a, i) => {
      if ((!tieneMultiplesAreas || a.areaKey === areaActiva) && a.nivel === nivel.value) {
        const numMod = String(posNivel + 1);
        const modLimpio = nombreSinPrefijoModulo(a.moduloNombre);
        const fullText = `Mod ${numMod} ${modLimpio}`;
        const opt = new Option(fullText, i);
        opt.dataset.fullText = fullText;
        opt.dataset.shortText = `Mod ${numMod}`;
        posNivel++;
        modulo.add(opt);
      }
    });
    if (recordado && inicial) {
      modulo.value = String(cursos.indexOf(inicial));
      recordado = null;
    } else if (typeof aplicarModuloAutomaticoAsis === 'function') {
      aplicarModuloAutomaticoAsis(fecha.value || fechaHoy);
    }
    aplicarTextoCortoModulo();
    opciones();
  }

  let selectDialog = null;
  function abrirSelectorModerno(selectEl, titulo) {
    if (!selectEl?.options?.length) return;
    if (!selectDialog) {
      selectDialog = document.createElement('dialog');
      selectDialog.className = 'as-select-dialog';
      selectDialog.innerHTML = `
        <div class="as-select-head">
          <h3></h3>
          <button type="button" class="as-select-close" aria-label="Cerrar"><svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
        </div>
        <div class="as-select-list"></div>`;
      selectDialog.querySelector('.as-select-close').onclick = () => selectDialog.close();
      selectDialog.onclick = ev => { if (ev.target === selectDialog) selectDialog.close(); };
      root.appendChild(selectDialog);
    }
    selectDialog.querySelector('h3').textContent = titulo;
    const listEl = selectDialog.querySelector('.as-select-list');
    listEl.replaceChildren();
    [...selectEl.options].forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'as-select-opt';
      const activo = opt.value === selectEl.value;
      if (activo) btn.classList.add('is-active');
      const label = opt.dataset.fullText || opt.textContent;
      if (selectEl === modulo) {
        const mMod = label.match(/^(.*?Mod\s+\d+)\s+(.+)$/i);
        if (mMod) {
          btn.innerHTML = `<span class="as-select-lbl"><strong class="as-mod-tag"></strong> <span class="as-mod-rest"></span></span>${activo ? '<i>✓</i>' : ''}`;
          btn.querySelector('.as-mod-tag').textContent = mMod[1];
          btn.querySelector('.as-mod-rest').textContent = mMod[2];
        } else {
          btn.innerHTML = `<span></span>${activo ? '<i>✓</i>' : ''}`;
          btn.querySelector('span').textContent = label;
        }
      } else {
        btn.innerHTML = `<span></span>${activo ? '<i>✓</i>' : ''}`;
        btn.querySelector('span').textContent = label;
      }
      btn.onclick = () => {
        selectEl.value = opt.value;
        selectEl.dispatchEvent(new Event('change'));
        selectDialog.close();
      };
      listEl.appendChild(btn);
    });
    selectDialog.showModal();
  }
  [
    [nivel, 'Seleccionar nivel'],
    [paralelo, 'Seleccionar paralelo'],
    [modulo, 'Seleccionar módulo']
  ].forEach(([sel, titulo]) => {
    sel.addEventListener('mousedown', ev => {
      if (!pantallaMovil.matches || sel.disabled) return;
      ev.preventDefault();
      abrirSelectorModerno(sel, titulo);
    });
    sel.addEventListener('touchstart', ev => {
      if (!pantallaMovil.matches || sel.disabled) return;
      ev.preventDefault();
      abrirSelectorModerno(sel, titulo);
    }, { passive: false });
  });

  let alumnos = [], marcas = {}, originales = {}, historial = {}, contexto, ocupado = true, revision = 0;
  let historialListo = false;
  const cuenta = lsGet('cea_session', null)?.token;
  activarCuenta(cuenta);

  function claveBorrador() { return JSON.stringify([cuenta, contexto]); }

  function cambios() {
    return alumnos.filter(a => (marcas[a.id] || '') !== (originales[a.id] || ''))
      .map(a => ({ id: a.id, estado: marcas[a.id] || '' }));
  }

  const filas = new Map();
  let filtroSnapshot = null;

  function coincideEstadoActual(a, clave) {
    const est = marcas[a.id] || '';
    if (clave === 'SIN') return !est;
    if (clave !== 'TODOS') return est === clave;
    return true;
  }

  function recalcularFiltroSnapshot() {
    filtroSnapshot = filtroEstado === 'TODOS'
      ? null
      : new Set(alumnos.filter(a => coincideEstadoActual(a, filtroEstado)).map(a => a.id));
  }

  function coincideFiltros(a) {
    if (filtroBusqueda) {
      const q = filtroBusqueda.toLowerCase();
      if (!a.nombre.toLowerCase().includes(q)) return false;
    }
    if (filtroEstado !== 'TODOS') {
      return filtroSnapshot ? filtroSnapshot.has(a.id) : coincideEstadoActual(a, filtroEstado);
    }
    return true;
  }

  function aplicarFiltrosDOM() {
    let visibles = 0;
    for (const a of alumnos) {
      const par = filas.get(a.id);
      if (!par) continue;
      const show = coincideFiltros(a);
      if (show) visibles++;
      if (par.movil) par.movil.hidden = !show;
      if (par.escritorio) par.escritorio.hidden = !show;
    }
    let emptyEl = root.querySelector('.as-empty-filter');
    if (alumnos.length && visibles === 0) {
      if (!emptyEl) {
        emptyEl = document.createElement('div');
        emptyEl.className = 'as-empty-filter';
        emptyEl.innerHTML = `<p>No hay estudiantes que coincidan con el filtro actual.</p><button type="button" class="as-reset-filters">Mostrar todos (${alumnos.length})</button>`;
        emptyEl.querySelector('button').onclick = () => {
          filtroEstado = 'TODOS';
          filtroBusqueda = '';
          el('.as-search-input').value = '';
          el('.as-search-clear').hidden = true;
          aplicarFiltrosDOM();
          actualizarControles();
        };
        el('.matriz').after(emptyEl);
      }
      emptyEl.hidden = false;
    } else if (emptyEl) {
      emptyEl.hidden = true;
    }
  }

  const COLORES_PULSO = {
    P: '#22c55e',
    A: '#f59e0b',
    F: '#ef4444',
    L: '#0ea5e9'
  };

  function animarBoton(btn, ev, estadoColor = '') {
    if (!btn || reduceMotion()) return;
    const rect = btn.getBoundingClientRect();
    const x = ev?.clientX ? ev.clientX - rect.left : rect.width / 2;
    const y = ev?.clientY ? ev.clientY - rect.top : rect.height / 2;
    for (const [cls, scaleEnd, dur] of [['as-droplet', 2.2, 300]]) {
      const drop = document.createElement('span');
      drop.className = cls;
      drop.style.left = x + 'px';
      drop.style.top = y + 'px';
      btn.append(drop);
      const anim = drop.animate?.([
        { transform: 'translate(-50%, -50%) scale(0.1)', opacity: 0.72 },
        { transform: `translate(-50%, -50%) scale(${scaleEnd})`, opacity: 0 }
      ], { duration: dur, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
      if (anim) anim.onfinish = () => drop.remove();
      else setTimeout(() => drop.remove(), dur + 20);
    }

    const letra = estadoColor || btn.dataset.letra || btn.dataset.color || '';
    const tono = COLORES_PULSO[letra];
    if (tono) {
      // Doble pulso concéntrico hacia el exterior ("tic-tic")
      [0, 125].forEach((delay, idx) => {
        const ring = document.createElement('span');
        ring.className = 'as-pulse-ring';
        ring.style.borderColor = tono;
        ring.style.borderRadius = getComputedStyle(btn).borderRadius || '10px';
        btn.append(ring);
        const animRing = ring.animate?.([
          { transform: 'scale(0.96)', opacity: idx === 0 ? 0.85 : 0.6 },
          { transform: `scale(${idx === 0 ? 1.42 : 1.62})`, opacity: 0 }
        ], { duration: 420, delay, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' });
        if (animRing) animRing.onfinish = () => ring.remove();
        else setTimeout(() => ring.remove(), 460 + delay);
      });
    }
  }

  function marcar(lote, botonOrigen = null, ev = null) {
    if (ocupado) return;
    for (const { id, estado } of lote) {
      const anterior = marcas[id] || '';
      if (anterior === estado) continue;
      if (estado) marcas[id] = estado; else delete marcas[id];
      guardarHoraTomaAsis(contexto, fecha.value, id, estado);
      const par = filas.get(id);
      if (!par) continue;
      for (const fila of [par.movil, par.escritorio].filter(Boolean)) {
        fila.dataset.estado = estado;
        const numBtn = fila.querySelector('.as-card-num');
        if (numBtn) numBtn.dataset.color = estado;
        for (const boton of fila.querySelectorAll('[aria-pressed]')) {
          if (boton.dataset.ciclo === '1') {
            boton.dataset.letra = estado;
            boton.dataset.color = estado || '';
            boton.textContent = estado || '?';
            boton.setAttribute('aria-pressed', String(Boolean(estado)));
          } else {
            const activo = boton.dataset.letra === estado;
            boton.dataset.color = activo ? estado : '';
            boton.setAttribute('aria-pressed', String(activo));
          }
        }
      }
      if (par.escritorio) {
        const celdas = par.escritorio.cells;
        const inicio = celdas.length - 6;
        for (const [i, [letra]] of estados.entries()) {
          const celda = celdas[inicio + i];
          celda.textContent = Number(celda.textContent) + (letra === estado) - (letra === anterior);
        }
        const diasTrab = Number(celdas[inicio].textContent) + Number(celdas[inicio + 1].textContent);
        celdas[inicio + 4].textContent = diasTrab;
        const cantFechas = Object.keys({ ...historial, [fecha.value]: marcas }).length;
        const totalDias = Math.max(1, cantFechas);
        const totNums = [0, 1, 2, 3].map(k => Number(celdas[inicio + k].textContent) || 0);
        const pctVal = calcularPorcentajeAsis(totNums, totalDias);
        celdas[inicio + 5].textContent = pctVal + '%';
        celdas[inicio + 5].classList.toggle('is-reprobado-pct', cantFechas > 0 && pctVal < 51);
      }
    }
    if (botonOrigen) animarBoton(botonOrigen, ev, lote[0]?.estado || '');
    const lotePendiente = cambios();
    if (lotePendiente.length) borradores.set(claveBorrador(), lotePendiente);
    else borradores.delete(claveBorrador());
    el('.as-status-row small').textContent = '';
    aplicarFiltrosDOM();
    actualizarControles();
  }

  function opciones() {
    const a = cursos[modulo.value];
    const anterior = recordado?.paralelo || paralelo.value;
    recordado = null;
    paralelo.replaceChildren();
    if (a) getParalelosHabilitadosCurso(a.areaKey, a.nivel, gestion).forEach(p => paralelo.add(new Option(p, p)));
    if ([...paralelo.options].some(o => o.value === anterior)) paralelo.value = anterior;
    cargar();
  }

  function alternarFiltro(clave) {
    filtroEstado = filtroEstado === clave ? 'TODOS' : clave;
    recalcularFiltroSnapshot();
    aplicarFiltrosDOM();
    actualizarControles();
  }

  let chipsConteos = null;
  function asegurarChipsConteos() {
    const conteos = el('.conteos');
    if (chipsConteos && conteos.children.length === 6) return chipsConteos;
    conteos.replaceChildren();
    const defs = [
      ['TODOS', 'Total', 'grupo'],
      ['P', 'Presentes', 'P'],
      ['A', 'Atrasos', 'A'],
      ['F', 'Faltas', 'F'],
      ['L', 'Licencias', 'L'],
      ['SIN', 'Sin marcar', 'lista']
    ];
    chipsConteos = defs.map(([clave, nombre, icono]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'as-kpi-chip';
      b.dataset.filtro = clave;
      b.innerHTML = `${svg(icono)}<span class="as-kpi-lbl">${nombre}</span><strong class="as-kpi-val">0</strong>`;
      b.onclick = () => alternarFiltro(clave === 'TODOS' ? 'SIN' : clave);
      conteos.append(b);
      return { b, valEl: b.querySelector('.as-kpi-val'), clave, nombre };
    });
    return chipsConteos;
  }

  function actualizarControles() {
    const chips = asegurarChipsConteos();
    const cuentas = { P: 0, A: 0, F: 0, L: 0 };
    for (let i = 0; i < alumnos.length; i++) {
      const e = marcas[alumnos[i].id];
      if (e && cuentas[e] !== undefined) cuentas[e]++;
    }
    let total = 0;
    for (const [letra, , plural] of estados) {
      const n = cuentas[letra];
      total += n;
      const contador = el('.resumen-acciones [data-letra="' + letra + '"]');
      if (contador) {
        contador.textContent = letra + ' · ' + n;
        contador.dataset.color = n ? letra : '';
        contador.title = plural + ' · ' + n;
      }
    }
    const sinMarcar = Math.max(0, alumnos.length - total);

    for (const item of chips) {
      let val = '0';
      if (item.clave === 'TODOS') {
        val = `${total}/${alumnos.length}`;
        item.b.dataset.color = total ? 'total' : '';
      } else if (item.clave === 'SIN') {
        val = String(sinMarcar);
        item.b.hidden = sinMarcar === 0 && filtroEstado !== 'SIN';
        item.b.dataset.color = sinMarcar ? 'SIN' : '';
      } else {
        const n = cuentas[item.clave];
        val = String(n);
        item.b.dataset.color = n ? item.clave : '';
      }
      if (item.valEl.textContent !== val) item.valEl.textContent = val;
      const clave = item.clave === 'TODOS' ? 'SIN' : item.clave;
      item.b.disabled = !(clave === 'SIN' ? sinMarcar : cuentas[clave]);
      item.b.setAttribute('aria-pressed', String(filtroEstado === clave));
    }

    const totalAl = Math.max(1, alumnos.length);
    const pctOk = Math.round(((cuentas.P + cuentas.A) / totalAl) * 100);
    const pctResto = Math.round(((cuentas.F + cuentas.L) / totalAl) * 100);
    const pctMarcado = Math.round((total / totalAl) * 100);
    el('.as-progress-fill-ok').style.width = (alumnos.length ? pctOk : 0) + '%';
    el('.as-progress-fill-warn').style.width = (alumnos.length ? pctResto : 0) + '%';
    el('.as-progress-label').textContent = alumnos.length
      ? `${pctMarcado}% registrado · ${pctOk}% asistencia efectiva`
      : 'Sin estudiantes';

    const cur = cursos[modulo.value];
    el('.as-curso-pill').textContent = cur
      ? `${cur.nivel} · Par. ${paralelo.value || 'A'} · ${cur.moduloNombre} (${alumnos.length})`
      : 'Sin curso';

    root.querySelectorAll('.lote button, .imprimir').forEach(b => { b.disabled = ocupado || !alumnos.length; });
    const listaCambios = cambios();
    const pendiente = listaCambios.length > 0;
    const dock = el('.as-save-dock');
    const celebrando = dock?.classList.contains('as-dock-celebrating');
    root.querySelectorAll('.guardar').forEach(b => {
      b.hidden = !pendiente && !b.classList.contains('cea-save-morph');
      b.disabled = ocupado;
    });

    const estabaOculto = dock.hidden;
    dock.hidden = !pendiente && !celebrando;
    el('.as-dock-count').textContent = listaCambios.length === 1
      ? '1 cambio sin guardar'
      : `${listaCambios.length} cambios sin guardar`;
    if (pendiente && estabaOculto) {
      if (!reduceMotion() && window.gsap) {
        window.gsap.fromTo(dock, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.22, ease: 'power3.out', overwrite: 'auto' });
      }
      requestAnimationFrame(() => {
        const objetivo = root.querySelector('.matriz :is(button:focus, tr:focus-within, tr.elegida), .lista :is(button:focus, .alumno:focus-within)');
        objetivo?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
      });
    }

    const topGuardar = getTopbar()?.querySelector('.btn-topbar-guardar');
    if (topGuardar) topGuardar.disabled = !pendiente || ocupado;

    const pctActual = alumnos.length ? pctMarcado : 0;
    actualizarFluidoObjetivo(pctActual);
    if (!fluidRaf) animarFluido();

    const fechaBtnMob = el('.fecha-larga');
    if (fechaBtnMob) {
      fechaBtnMob.classList.toggle('is-full', alumnos.length > 0 && pctMarcado >= 100);
      fechaBtnMob.classList.toggle('is-empty', alumnos.length === 0 || pctMarcado <= 0);
    }
    const fDeskTxt = fechaLarga();
    const fMobTxt = fechaTop();
    const esHoy = fecha.value === fechaHoy;
    root.querySelectorAll('.fecha-larga .as-fecha-desk').forEach(n => { n.textContent = fDeskTxt; });
    root.querySelectorAll('.fecha-larga .as-fecha-mob').forEach(n => { n.textContent = fMobTxt; });
    root.querySelectorAll('.fecha-larga b').forEach(n => { n.hidden = !esHoy; });
    el('.as-today-jump').hidden = fecha.value === fechaHoy;
    root.classList.toggle('as-single-paralelo', paralelo.options.length <= 1);
    [nivel, modulo, paralelo, fecha].forEach(c => { c.disabled = pendiente && ocupado; });

    const tplTop = root.querySelector('template.calif-acciones-superiores');
    if (tplTop?.content) {
      tplTop.content.querySelectorAll('.asis-top-fecha-txt').forEach(n => { n.textContent = fMobTxt; });
      tplTop.content.querySelectorAll('.asis-top-hoy').forEach(n => { n.hidden = !esHoy; });
    }
    const topbar = getTopbar();
    if (topbar) {
      const topFechaBtn = topbar.querySelector('.asis-top-fecha');
      const topConteos = topbar.querySelector('.asis-top-conteos');
      if (topFechaBtn) {
        topFechaBtn.classList.toggle('is-full', alumnos.length > 0 && pctMarcado >= 100);
        topFechaBtn.classList.toggle('is-empty', alumnos.length === 0 || pctMarcado <= 0);
      }
      const txtNodos = topbar.querySelectorAll('.asis-top-fecha-txt');
      txtNodos.forEach(n => { n.textContent = fMobTxt; });
      topbar.querySelectorAll('.asis-top-hoy').forEach(n => { n.hidden = !esHoy; });
      if (!txtNodos.length) {
        requestAnimationFrame(() => {
          const tb = getTopbar();
          if (!tb) return;
          tb.querySelectorAll('.asis-top-fecha-txt').forEach(n => { n.textContent = fechaTop(); });
          tb.querySelectorAll('.asis-top-hoy').forEach(n => { n.hidden = fecha.value !== fechaHoy; });
        });
      }
      if (topConteos) {
        const esDirAsis = topbarId === 'admin-stage-topbar';
        if (!topConteos.childElementCount) {
          for (const [clave, nombre] of [['SIN', 'Total'], ...estados.map(([letra, , plural]) => [letra, plural])]) {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'asis-tc-chip';
            chip.dataset.filtro = clave;
            chip.title = nombre;
            chip.setAttribute('aria-label', nombre);
            const etiquetaChip = (clave === 'SIN' || !esDirAsis) ? nombre : clave;
            chip.innerHTML = `${clave === 'SIN' ? svg('grupo') : ''}<span>${etiquetaChip}</span><strong></strong>`;
            chip.onclick = () => alternarFiltro(clave);
            topConteos.append(chip);
          }
        }
        for (const chip of topConteos.children) {
          const clave = chip.dataset.filtro;
          const esTotal = clave === 'SIN';
          const cantidad = esTotal ? sinMarcar : cuentas[clave];
          chip.disabled = esTotal ? !alumnos.length : !cantidad;
          chip.setAttribute('aria-pressed', String(clave === filtroEstado));
          chip.dataset.color = esTotal ? 'total' : cantidad ? clave : '';
          chip.lastElementChild.textContent = esTotal ? `${total}/${alumnos.length}` : String(cantidad);
        }
      }
    }
  }

  function semana(d) {
    const t = new Date(d + 'T12:00:00');
    t.setDate(t.getDate() - (t.getDay() + 4) % 7);
    return t.toDateString();
  }

  function fechasRegistro(fechas, inicio, fin) {
    return fechas.slice(inicio, fin).map((d, i) => {
      const dia = new Date(d + 'T12:00:00'), anterior = fechas[inicio + i - 1];
      const mesLargo = dia.toLocaleDateString('es-BO', { month: 'long' });
      return {
        d, diaNum: dia.getDay(), mes: d.slice(0, 7), nombreMes: mesLargo.slice(0, 3), nombreMesLargo: mesLargo,
        numero: dia.getDate(), nombreDia: dia.toLocaleDateString('es-BO', { weekday: 'long' }),
        primera: !anterior || semana(d) !== semana(anterior)
      };
    });
  }

  let seleccionado;

  const studentSheet = el('.as-student-sheet');
  studentSheet.querySelector('.as-sheet-close').onclick = () => studentSheet.close();
  studentSheet.onclick = ev => { if (ev.target === studentSheet) studentSheet.close(); };

  function abrirDetalleEstudiante(a) {
    let cursoSheet = cursos[modulo.value];
    let diasSheet = { ...historial, ...(fecha.value ? { [fecha.value]: marcas } : {}) };
    let sheetScope = 'modulo'; // 'modulo' | 'mes'
    let sheetEstado = 'TODOS'; // 'TODOS' | 'P' | 'A' | 'F' | 'L'
    let mesSel = (fecha.value || fechaHoy).slice(0, 7);
    let showMesPicker = false;
    let showModPicker = false;

    const modulosNivel = cursos.filter(c => c.nivel === nivel.value);
    const bodyEl = studentSheet.querySelector('.as-sheet-body');
    const nombresEstado = { P: 'Presente', A: 'Atraso', F: 'Falta', L: 'Licencia' };

    studentSheet.querySelector('.as-sheet-avatar').textContent = iniciales(a.nombre);
    const sheetNameEl = studentSheet.querySelector('.as-sheet-name');
    if (a.nombres && a.apellidos) {
      sheetNameEl.innerHTML = `<span class="as-sheet-nom-pri"></span><span class="as-sheet-nom-ape"></span>`;
      sheetNameEl.querySelector('.as-sheet-nom-pri').textContent = a.nombres;
      sheetNameEl.querySelector('.as-sheet-nom-ape').textContent = a.apellidos;
    } else {
      sheetNameEl.textContent = a.nombre;
    }

    async function seleccionarModuloSheet(c) {
      cursoSheet = c;
      showModPicker = false;
      if (c === cursos[modulo.value]) {
        diasSheet = { ...historial, ...(fecha.value ? { [fecha.value]: marcas } : {}) };
        renderSheetBody();
        return;
      }
      const ctxOtro = { areaKey: c.areaKey, nivel: c.nivel, modulo: c.moduloCodigo, gestion, semestre, paralelo: paralelo.value, fecha: fecha.value };
      let histOtro = historialLocal(ctxOtro);
      if (!histOtro && cuenta) {
        bodyEl.innerHTML = '<p class="as-sheet-empty">Cargando asistencia del módulo…</p>';
        histOtro = await leerCurso(ctxOtro, cuenta).catch(() => ({}));
      }
      diasSheet = histOtro || {};
      const fList = Object.keys(diasSheet).sort();
      if (fList.length && !fList.some(d => d.startsWith(mesSel))) mesSel = fList[fList.length - 1].slice(0, 7);
      renderSheetBody();
    }

    function renderSheetBody() {
      const fechasAll = Object.keys(diasSheet).sort();
      const mesesDisp = [...new Set(fechasAll.map(d => d.slice(0, 7)))];
      if (mesesDisp.length && !mesesDisp.includes(mesSel)) mesSel = mesesDisp[mesesDisp.length - 1];

      const totales = estados.map(([letra]) => fechasAll.filter(d => diasSheet[d][a.id] === letra).length);
      const diasTrab = totales[0] + totales[1];
      const pctMod = calcularPorcentajeAsis(totales, fechasAll.length);

      const fechasMes = fechasAll.filter(d => d.startsWith(mesSel));
      const totMes = fechasMes.length ? fechasMes.filter(d => diasSheet[d][a.id] === 'P' || diasSheet[d][a.id] === 'A').length : 0;
      const pctMes = fechasMes.length ? Math.round((totMes / fechasMes.length) * 100) : 0;

      studentSheet.querySelector('.as-sheet-sub').textContent = cursoSheet
        ? `${cursoSheet.nivel} · ${cursoSheet.moduloNombre}`
        : 'Resumen de asistencia';

      const baseFechas = (sheetScope === 'mes' ? fechasMes : fechasAll).slice().reverse();
      const filtradas = sheetEstado === 'TODOS'
        ? baseFechas
        : baseFechas.filter(d => (diasSheet[d][a.id] || '') === sheetEstado);

      const recientesHtml = filtradas.map(d => {
        const est = diasSheet[d][a.id] || '';
        const lbl = cap(new Intl.DateTimeFormat('es-BO', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(d + 'T12:00:00')).replace(/,/g, ''));
        const mDia = lbl.match(/^(.+?\s+\d+)\s+(de\s+.+)$/i);
        const lblHtml = mDia
          ? `<strong class="as-sheet-day-bold">${mDia[1]}</strong> ${mDia[2]}`
          : `<strong class="as-sheet-day-bold">${lbl}</strong>`;
        return `<div class="as-sheet-hist-row" data-estado="${est}"><span>${lblHtml}</span><strong data-color="${est || ''}">${est || '—'}</strong></div>`;
      }).join('');

      const mesNombre = mesSel
        ? cap(new Date(mesSel + '-01T12:00:00').toLocaleDateString('es-BO', { month: 'long' }))
        : 'Mes';
      const scopeLabel = sheetScope === 'mes'
        ? `${mesNombre} (${filtradas.length})`
        : `Módulo (${filtradas.length})`;

      const modsPickerHtml = (showModPicker && modulosNivel.length > 1)
        ? `<div class="as-sheet-pickers">${modulosNivel.map((c, idx) => `<button type="button" class="as-sheet-pick-pill ${c.moduloCodigo === cursoSheet?.moduloCodigo ? 'is-active' : ''}" data-pick-mod="${idx}">${c.moduloNombre}</button>`).join('')}</div>`
        : '';

      const mesPickerHtml = (showMesPicker && mesesDisp.length)
        ? `<div class="as-sheet-pickers">${mesesDisp.map(m => {
            const nom = cap(new Date(m + '-01T12:00:00').toLocaleDateString('es-BO', { month: 'long' }));
            return `<button type="button" class="as-sheet-pick-pill ${m === mesSel ? 'is-active' : ''}" data-pick-mes="${m}">${nom}</button>`;
          }).join('')}</div>`
        : '';

      bodyEl.innerHTML = `
        <div class="as-sheet-pct-grid">
          <button type="button" class="as-sheet-pct-card ${sheetScope === 'modulo' ? 'is-active' : ''}" data-sheet-scope="modulo">
            <span>Asistencia del módulo ${modulosNivel.length > 1 ? '▾' : ''}</span>
            <strong>${pctMod}%</strong>
            <div class="as-sheet-bar"><i style="width:${pctMod}%"></i></div>
            <small>${diasTrab} de ${fechasAll.length} días trabajados</small>
          </button>
          <button type="button" class="as-sheet-pct-card ${sheetScope === 'mes' ? 'is-active' : ''}" data-sheet-scope="mes">
            <span>Asistencia de ${mesNombre.toLowerCase()} ${mesesDisp.length > 1 ? '▾' : ''}</span>
            <strong>${pctMes}%</strong>
            <div class="as-sheet-bar"><i style="width:${pctMes}%"></i></div>
            <small>${totMes} de ${fechasMes.length} días del mes</small>
          </button>
        </div>
        ${modsPickerHtml}${mesPickerHtml}
        <div class="as-sheet-counts-grid ${sheetEstado !== 'TODOS' ? 'has-filtro' : ''}">
          <button type="button" class="as-sheet-stat ${sheetEstado === 'P' ? 'is-selected' : ''}" data-color="P" data-sheet-est="P"><span>Presentes</span><strong>${totales[0]}</strong></button>
          <button type="button" class="as-sheet-stat ${sheetEstado === 'A' ? 'is-selected' : ''}" data-color="A" data-sheet-est="A"><span>Atrasos</span><strong>${totales[1]}</strong></button>
          <button type="button" class="as-sheet-stat ${sheetEstado === 'F' ? 'is-selected' : ''}" data-color="F" data-sheet-est="F"><span>Faltas</span><strong>${totales[2]}</strong></button>
          <button type="button" class="as-sheet-stat ${sheetEstado === 'L' ? 'is-selected' : ''}" data-color="L" data-sheet-est="L"><span>Licencias</span><strong>${totales[3]}</strong></button>
        </div>
        <div class="as-sheet-hist">
          <div class="as-sheet-hist-head">
            <h4>${scopeLabel}${sheetEstado !== 'TODOS' ? ` · ${nombresEstado[sheetEstado]}` : ''}</h4>
            ${sheetEstado !== 'TODOS' ? '<button type="button" class="as-sheet-clear">Ver todos</button>' : ''}
          </div>
          <div class="as-sheet-hist-list">${recientesHtml || '<p class="as-sheet-empty">Sin registros para este filtro</p>'}</div>
        </div>`;

      bodyEl.querySelector('[data-sheet-scope="modulo"]').onclick = () => {
        sheetScope = 'modulo';
        showMesPicker = false;
        if (modulosNivel.length > 1) showModPicker = !showModPicker;
        renderSheetBody();
      };
      bodyEl.querySelector('[data-sheet-scope="mes"]').onclick = () => {
        sheetScope = 'mes';
        showModPicker = false;
        if (mesesDisp.length > 1) showMesPicker = !showMesPicker;
        renderSheetBody();
      };
      bodyEl.querySelectorAll('[data-pick-mod]').forEach(btn => {
        btn.onclick = () => void seleccionarModuloSheet(modulosNivel[Number(btn.dataset.pickMod)]);
      });
      bodyEl.querySelectorAll('[data-pick-mes]').forEach(btn => {
        btn.onclick = () => { mesSel = btn.dataset.pickMes; sheetScope = 'mes'; showMesPicker = false; renderSheetBody(); };
      });
      bodyEl.querySelectorAll('[data-sheet-est]').forEach(btn => {
        btn.onclick = () => {
          const est = btn.dataset.sheetEst;
          sheetEstado = sheetEstado === est ? 'TODOS' : est;
          renderSheetBody();
        };
      });
      const clearBtn = bodyEl.querySelector('.as-sheet-clear');
      if (clearBtn) clearBtn.onclick = () => { sheetEstado = 'TODOS'; renderSheetBody(); };
      const btnPdfEst = studentSheet.querySelector('[data-sheet-pdf]');
      const btnPrintEst = studentSheet.querySelector('[data-sheet-print]');
      if (btnPdfEst) btnPdfEst.onclick = () => {
        window.activarCeaPrintFx?.('pdf', false, btnPdfEst);
        void imprimirEstudianteIndividual(a, cursoSheet, diasSheet, true);
      };
      if (btnPrintEst) btnPrintEst.onclick = () => {
        window.activarCeaPrintFx?.('imprimir', false, btnPrintEst);
        void imprimirEstudianteIndividual(a, cursoSheet, diasSheet, false);
      };
    }

    renderSheetBody();

    studentSheet.showModal();
    // Propuesta 3 — Agua Densa + Caústica Sutil (optimizada a 60fps con disparo instantáneo en pointerdown)
  const CONFIG_AGUA = {
    velocidad: 4.5,
    anchoOnda: 58,
    amplitudMax: 27,
    distanciaMax: 185,
    tipoPerfil: 'viscoso',
    duracionHundimiento: 340
  };
  const filtroAgua = document.getElementById('filtro-inmersion-c2');
  const feMapaAgua = document.getElementById('fe-mapa-normal');
  const feDespAgua = document.getElementById('fe-desplazamiento');
  const canvasAgua = document.createElement('canvas');
  const ctxAgua = canvasAgua.getContext('2d', { willReadFrequently: true });
  const ESCALA_AGUA = 0.28;
  let ondaAgua = null;
  let superficieAgua = root;

  function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
    const rx = px - cx, ry = py - cy;
    const qx = Math.abs(rx) - (hw - r), qy = Math.abs(ry) - (hh - r);
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
    const len = Math.hypot(ox, oy);
    const dist = len + Math.min(Math.max(qx, qy), 0) - r;
    let nx = 0, ny = 0;
    if (len > 0.0001) { nx = (Math.sign(rx) * ox) / len; ny = (Math.sign(ry) * oy) / len; }
    else if (qx > qy) { nx = Math.sign(rx) || 1; } else { ny = Math.sign(ry) || 1; }
    return { dist, nx, ny };
  }

  function animarAgua() {
    if (!ondaAgua || !superficieAgua || !superficieAgua.isConnected) {
      ondaAgua = null;
      if (feDespAgua) feDespAgua.setAttribute('scale', '0');
      if (superficieAgua) superficieAgua.style.filter = 'none';
      return;
    }
    ondaAgua.dist += CONFIG_AGUA.velocidad;
    const prog = Math.min(1, ondaAgua.dist / CONFIG_AGUA.distanciaMax);
    const amp = CONFIG_AGUA.amplitudMax * Math.min(1, ondaAgua.dist / 14) * Math.pow(1 - prog, 1.65);

    const wM = canvasAgua.width, hM = canvasAgua.height;
    const img = ctxAgua.createImageData(wM, hM);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) { d[i] = 128; d[i + 1] = 128; d[i + 2] = 128; d[i + 3] = 255; }

    const cx = ondaAgua.cx * ESCALA_AGUA, cy = ondaAgua.cy * ESCALA_AGUA;
    const hw = ondaAgua.hw * ESCALA_AGUA, hh = ondaAgua.hh * ESCALA_AGUA;
    const rad = Math.min(ondaAgua.rad * ESCALA_AGUA, hw, hh);
    const dCresta = ondaAgua.dist * ESCALA_AGUA, sigma = (CONFIG_AGUA.anchoOnda * 0.36) * ESCALA_AGUA;
    const corte = sigma * 3.1;

    const minX = Math.max(0, Math.floor(cx - hw - dCresta - corte - 2));
    const maxX = Math.min(wM - 1, Math.ceil(cx + hw + dCresta + corte + 2));
    const minY = Math.max(0, Math.floor(cy - hh - dCresta - corte - 2));
    const maxY = Math.min(hM - 1, Math.ceil(cy + hh + dCresta + corte + 2));

    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const { dist, nx, ny } = sdRoundedBox(px, py, cx, cy, hw, hh, rad);
        if (dist > -2 && Math.abs(dist - dCresta) <= corte) {
          const masc = dist >= 3 ? 1 : (dist + 2) / 5;
          const u = (dist - dCresta) / sigma;
          const g = Math.exp(-0.5 * u * u);
          const perf = CONFIG_AGUA.tipoPerfil === 'laminar'
            ? (-u * 1.15 + 0.35 * (1 - u * u)) * g
            : -u * 1.35 * g;
          const idx = (py * wM + px) * 4;
          d[idx] = Math.max(0, Math.min(255, Math.round(128 + nx * perf * masc * 127)));
          d[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + ny * perf * masc * 127)));
        }
      }
    }

    ctxAgua.putImageData(img, 0, 0);
    feMapaAgua.setAttribute('href', canvasAgua.toDataURL('image/png'));
    feDespAgua.setAttribute('scale', amp.toFixed(2));
    if (amp > 0.05) superficieAgua.style.filter = 'url(#filtro-inmersion-c2)';

    if (prog < 1 && amp > 0.12) requestAnimationFrame(animarAgua);
    else { ondaAgua = null; feDespAgua.setAttribute('scale', '0'); superficieAgua.style.filter = 'none'; }
  }

  function dispararAgua(btn) {
    if (!btn || window.innerWidth <= 900 || reduceMotion() || !filtroAgua || !feMapaAgua || !feDespAgua) return;
    if (superficieAgua) superficieAgua.style.filter = 'none';
    superficieAgua = btn.closest('dialog[open]') || (btn.closest('#docente-stage-topbar, #admin-stage-topbar') ? (panelActivo || root) : root) || root;

    btn.classList.remove('sumergido');
    void btn.offsetWidth;
    btn.classList.add('sumergido');
    setTimeout(() => btn.classList.remove('sumergido'), CONFIG_AGUA.duracionHundimiento);

    const w = Math.max(1, superficieAgua.offsetWidth), h = Math.max(1, superficieAgua.offsetHeight);
    filtroAgua.setAttribute('width', w); filtroAgua.setAttribute('height', h);
    feMapaAgua.setAttribute('width', w); feMapaAgua.setAttribute('height', h);
    canvasAgua.width = Math.max(1, Math.floor(w * ESCALA_AGUA));
    canvasAgua.height = Math.max(1, Math.floor(h * ESCALA_AGUA));

    const rSup = superficieAgua.getBoundingClientRect();
    const rBtn = btn.getBoundingClientRect();
    ondaAgua = {
      cx: (rBtn.left - rSup.left) + rBtn.width * 0.5,
      cy: (rBtn.top - rSup.top) + rBtn.height * 0.5,
      hw: rBtn.width * 0.5, hh: rBtn.height * 0.5,
      rad: parseFloat(getComputedStyle(btn).borderTopLeftRadius) || 16,
      dist: 0
    };
    requestAnimationFrame(animarAgua);
  }

  document.addEventListener('pointerdown', ev => {
    if (!root.isConnected) return;
    const btn = ev.target?.closest?.('.btn-liquido');
    if (btn && !btn.disabled) dispararAgua(btn);
  }, { capture: true, passive: true });

  if (!reduceMotion() && window.gsap) {
      window.gsap.fromTo(studentSheet, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.24, ease: 'power3.out', clearProps: 'transform,opacity' });
    }
  }

  function pintar() {
    const lista = el('.lista');
    lista.replaceChildren();
    filas.clear();
    const dias = { ...historial, ...(fecha.value ? { [fecha.value]: marcas } : {}) };
    const fechasAll = Object.keys(dias).sort();

    alumnos.forEach((a, i) => {
      const fila = document.createElement('div');
      fila.className = 'alumno';
      fila.dataset.estado = marcas[a.id] || '';
      fila.tabIndex = 0;

      const totalesAl = estados.map(([letra]) => fechasAll.filter(d => dias[d][a.id] === letra).length);
      const pctAl = calcularPorcentajeAsis(totalesAl, fechasAll.length);
      const mesActual = (fecha.value || fechaHoy).slice(0, 7);
      const fechasMes = fechasAll.filter(d => d.startsWith(mesActual));
      const totMes = fechasMes.length
        ? fechasMes.filter(d => dias[d][a.id] === 'P' || dias[d][a.id] === 'A').length
        : 0;
      const pctMes = fechasMes.length ? Math.round((totMes / fechasMes.length) * 100) : 0;

      const info = document.createElement('div');
      info.className = 'as-card-info';
      info.innerHTML = `
        <button type="button" class="as-card-num" data-color="${marcas[a.id] || ''}" aria-expanded="false" title="Ver porcentaje de asistencia">${i + 1}</button>
        <div class="as-card-text">
          <strong></strong>
          <span class="as-card-meta">P:${totalesAl[0]} · A:${totalesAl[1]} · F:${totalesAl[2]} · L:${totalesAl[3]} · ${pctAl}%</span>
        </div>`;
      if (a.nombres && a.apellidos) {
        info.querySelector('strong').innerHTML = `<span class="as-nom-pri"></span><span class="as-nom-ape"></span>`;
        info.querySelector('.as-nom-pri').textContent = a.nombres;
        info.querySelector('.as-nom-ape').textContent = a.apellidos;
      } else {
        info.querySelector('strong').textContent = a.nombre;
      }

      const detail = document.createElement('div');
      detail.className = 'as-card-detail';
      detail.hidden = true;
      detail.innerHTML = `
        <span class="as-det-badge">Módulo: <strong>${pctAl}%</strong></span>
        <span class="as-det-badge">Mes: <strong>${pctMes}%</strong></span>
        <span class="as-det-counts">P:${totalesAl[0]} · A:${totalesAl[1]} · F:${totalesAl[2]} · L:${totalesAl[3]}</span>`;

      const numBtn = info.querySelector('.as-card-num');
      numBtn.onclick = ev => { ev.stopPropagation(); abrirDetalleEstudiante(a); };

      let holdTimer = null;
      fila.addEventListener('pointerdown', ev => {
        if (ev.target.closest('button')) return;
        holdTimer = setTimeout(() => { holdTimer = null; abrirDetalleEstudiante(a); }, 420);
      });
      const cancelHold = () => { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } };
      fila.addEventListener('pointerup', cancelHold);
      fila.addEventListener('pointermove', cancelHold);
      fila.addEventListener('pointercancel', cancelHold);

      const btns = document.createElement('div');
      btns.className = 'as-card-actions';
      estados.forEach(([letra, singular]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = `<span>${letra}</span><em>${singular}</em>`;
        b.title = singular;
        b.setAttribute('aria-label', `${a.nombre} · ${singular}`);
        const activo = marcas[a.id] === letra;
        b.dataset.letra = letra;
        b.setAttribute('aria-pressed', String(activo));
        b.dataset.color = activo ? letra : '';
        b.disabled = ocupado;
        b.onclick = ev => {
          seleccionado = a.id;
          marcar([{ id: a.id, estado: marcas[a.id] === letra ? '' : letra }], b, ev);
        };
        btns.append(b);
      });

      fila.append(info, btns, detail);
      lista.append(fila);
      filas.set(a.id, { movil: fila });
    });

    pintarMatriz();
    aplicarFiltrosDOM();
    actualizarControles();

    if (!pantallaMovil.matches && !reduceMotion() && window.gsap && alumnos.length) {
      const targets = vistaDesktop === 'lista' || window.innerWidth <= 900
        ? lista.querySelectorAll('.alumno:not([hidden])')
        : root.querySelectorAll('.matriz tbody tr:not([hidden])');
      if (targets.length && targets.length <= 60) {
        window.gsap.fromTo(targets, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.2, stagger: 0.012, ease: 'power2.out', clearProps: 'transform,opacity', overwrite: 'auto' });
      }
    }
  }

  function vincularHold(elTarget, ms, accion) {
    let t = 0;
    const limpiar = () => { clearTimeout(t); t = 0; };
    elTarget.addEventListener('pointerdown', ev => {
      if (ev.button !== 0 || ocupado) return;
      limpiar();
      t = setTimeout(() => { t = 0; void accion(); }, ms);
    });
    elTarget.addEventListener('pointerup', limpiar);
    elTarget.addEventListener('pointerleave', limpiar);
    elTarget.addEventListener('pointercancel', limpiar);
  }

  async function eliminarMesPorHold(ym, nombreMes) {
    const delMes = Object.keys(historial || {}).filter(f => f.startsWith(ym) && Object.values(historial[f] || {}).some(Boolean));
    const genMes = fechasModuloActualAsis().filter(f => f.startsWith(ym));
    if (!delMes.length && !genMes.length) return;
    const ok = await pedirConfirmacionAsis(
      'Eliminar registros del mes',
      `¿Seguro que deseas eliminar todos los registros de asistencia del mes de ${nombreMes} (${delMes.length} día(s) con registro)?`,
      'Sí, eliminar mes'
    );
    if (!ok) return;
    if (delMes.length) await borrarRegistrosFechasAsis(delMes);
    if (genMes.length) {
      const excl = new Set([...(leerPeriodoAsis().excluidas || []), ...genMes]);
      guardarPeriodoAsis({ excluidas: [...excl] });
    }
    pintarCalendario();
    pintarMatriz();
    actualizarControles();
  }

  async function eliminarFechaPorHold(iso) {
    const tieneReg = Object.values(historial[iso] || {}).some(Boolean);
    const ok = await pedirConfirmacionAsis(
      'Eliminar fecha',
      tieneReg
        ? `¿Seguro que deseas eliminar la fecha ${formatoDMY(iso)} y sus registros de asistencia?`
        : `¿Seguro que deseas quitar la fecha ${formatoDMY(iso)} de la planilla?`,
      'Sí, eliminar'
    );
    if (!ok) return;
    const excl = new Set([...(leerPeriodoAsis().excluidas || []), iso]);
    guardarPeriodoAsis({ excluidas: [...excl] });
    if (tieneReg) await borrarRegistrosFechasAsis([iso]);
    pintarCalendario();
    pintarMatriz();
    actualizarControles();
  }

  function pintarMeses(fechasAll) {
    const mesesBar = el('.as-meses');
    const mesesUnicos = [...new Set(fechasAll.map(d => d.slice(0, 7)))];
    if (mesesUnicos.length <= 1) {
      mesesBar.hidden = true;
      filtroMes = 'TODOS';
      return;
    }
    mesesBar.hidden = false;
    if (filtroMes !== 'TODOS' && !mesesUnicos.includes(filtroMes)) filtroMes = 'TODOS';
    mesesBar.replaceChildren();
    const mkBtn = (val, label) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'as-mes-chip';
      b.textContent = label;
      b.setAttribute('aria-pressed', String(filtroMes === val));
      b.onclick = () => {
        filtroMes = val;
        pintarMatriz();
        aplicarFiltrosDOM();
      };
      if (val !== 'TODOS') vincularHold(b, 5000, () => eliminarMesPorHold(val, label));
      return b;
    };
    mesesBar.append(mkBtn('TODOS', 'Todos'));
    for (const m of mesesUnicos) {
      const dt = new Date(m + '-01T12:00:00');
      const nombre = dt.toLocaleDateString('es-BO', { month: 'short' });
      mesesBar.append(mkBtn(m, nombre.charAt(0).toUpperCase() + nombre.slice(1)));
    }
  }

  function clavePeriodoAsis() {
    const a = cursos[modulo.value];
    return [a?.areaKey || 'gen', nivel.value || 'gen', gestion, semestre, paralelo.value || 'A'].join('|');
  }

  function obtenerDiasDesdeHorarioAsis(areaKey, niv) {
    const mapDias = { LUNES: 1, MARTES: 2, MIERCOLES: 3, JUEVES: 4, VIERNES: 5, SABADO: 6 };
    const encontrados = new Set();
    try {
      const hm = window.lsGet?.('cea_horarios_matriz', null) || JSON.parse(localStorage.getItem('cea_horarios_matriz') || 'null');
      const hr = window.lsGet?.('cea_horarios', null) || JSON.parse(localStorage.getItem('cea_horarios') || 'null');
      const fuentes = [hm, hr].filter(Boolean);
      const norm = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
      const aNorm = norm(areaKey), nNorm = norm(niv);
      const recorrer = obj => {
        if (!obj || typeof obj !== 'object') return;
        if (Array.isArray(obj)) { obj.forEach(recorrer); return; }
        const txt = norm([obj.areaKey, obj.carrera, obj.nivel, obj.curso].filter(Boolean).join(' '));
        const coincide = !txt || ((aNorm && txt.includes(aNorm)) || (nNorm && txt.includes(nNorm)));
        if (coincide && obj.dia) {
          const dKey = norm(obj.dia);
          if (mapDias[dKey]) encontrados.add(mapDias[dKey]);
        }
        Object.entries(obj).forEach(([k, v]) => {
          const kNorm = norm(k);
          if (mapDias[kNorm] && v && (typeof v !== 'object' || Object.keys(v).length)) encontrados.add(mapDias[kNorm]);
          if (typeof v === 'object') recorrer(v);
        });
      };
      fuentes.forEach(recorrer);
    } catch (_) {}
    return encontrados.size ? [...encontrados].sort((a, b) => a - b) : [1, 2, 3, 4, 5];
  }

  const formatoDMY = iso => /^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))
    ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4)
    : (iso || 'Sin definir');

  function leerPeriodoAsis() {
    const a = cursos[modulo.value];
    const all = (typeof window.lsGet === 'function' ? window.lsGet('cea_asistencia_periodo_config', {}) : null) || {};
    const saved = all[clavePeriodoAsis()] || {};
    const diasHorario = obtenerDiasDesdeHorarioAsis(a?.areaKey, nivel.value);
    const tieneRango = Boolean(saved.inicio && saved.fin);
    const pDef = { P: 100, A: 70, F: 0, L: 80 };
    const pesos = {
      P: Number.isFinite(Number(saved.pesos?.P)) ? Math.min(100, Math.max(0, Number(saved.pesos.P))) : pDef.P,
      A: Number.isFinite(Number(saved.pesos?.A)) ? Math.min(100, Math.max(0, Number(saved.pesos.A))) : pDef.A,
      F: Number.isFinite(Number(saved.pesos?.F)) ? Math.min(100, Math.max(0, Number(saved.pesos.F))) : pDef.F,
      L: Number.isFinite(Number(saved.pesos?.L)) ? Math.min(100, Math.max(0, Number(saved.pesos.L))) : pDef.L
    };
    return {
      inicio: saved.inicio || '',
      fin: saved.fin || '',
      dias: (saved.manualDias && Array.isArray(saved.dias) && saved.dias.length) ? saved.dias : diasHorario,
      manualDias: Boolean(saved.manualDias),
      sobrante: saved.sobrante === 'primero' ? 'primero' : 'ultimo',
      mostrarFechasGeneradas: Boolean(saved.mostrarFechasGeneradas),
      autoModulo: tieneRango && Boolean(saved.autoModulo),
      excluidas: Array.isArray(saved.excluidas) ? saved.excluidas : [],
      pesos,
      criterioDim: saved.criterioDim || '',
      criterioTitulo: String(saved.criterioTitulo || 'Asistencia').trim() || 'Asistencia',
      diasHorario
    };
  }

  function calcularPorcentajeAsis(totales, totalDias) {
    if (!totalDias) return 0;
    const { pesos } = leerPeriodoAsis();
    const suma = (totales[0] || 0) * (pesos.P / 100)
      + (totales[1] || 0) * (pesos.A / 100)
      + (totales[2] || 0) * (pesos.F / 100)
      + (totales[3] || 0) * (pesos.L / 100);
    return Math.min(100, Math.max(0, Math.round((suma / totalDias) * 100)));
  }

  function consumirAsistenciaDesdeNotas(fechasLista) {
    const cur = cursos[modulo.value];
    if (!cur || !alumnos.length) return;
    const clave = [cur.areaKey, cur.nivel, cur.moduloCodigo, gestion, semestre, paralelo.value || 'A'].join('|');
    const pend = (typeof window.lsGet === 'function' ? window.lsGet('cea_asistencia_desde_notas', {}) : null) || {};
    const mapa = pend[clave];
    if (!mapa || typeof mapa !== 'object') return;
    delete pend[clave];
    if (typeof window.lsSet === 'function') window.lsSet('cea_asistencia_desde_notas', pend);
    else localStorage.setItem('cea_asistencia_desde_notas', JSON.stringify(pend));
    const lista = fechasLista.length ? fechasLista : [fecha.value || fechaHoy];
    const dias = { ...historial, ...(fecha.value ? { [fecha.value]: marcas } : {}) };
    for (const est of alumnos) {
      const obj = mapa[est.matriculaId] ?? mapa[est.id];
      if (obj == null || !Number.isFinite(Number(obj))) continue;
      const tot = estados.map(([l]) => lista.filter(d => (dias[d] && dias[d][est.id]) === l).length);
      if (calcularPorcentajeAsis(tot, lista.length) !== Math.round(Number(obj))) {
        void aplicarPorcentajeEstudianteAsis(est, lista, Math.round(Number(obj)));
      }
    }
  }

  function publicarPorcentajesParaCriterios(fechasAll, dias) {
    if (!historialListo || ocupado || cambios().length) return;
    const cfg = leerPeriodoAsis();
    const cur = cursos[modulo.value];
    if (!cur) return;
    const clave = [cur.areaKey, cur.nivel, cur.moduloCodigo, gestion, semestre, paralelo.value || 'A'].join('|');
    const allSync = (typeof window.lsGet === 'function' ? window.lsGet('cea_asistencia_criterio_sync', {}) : null) || {};
    if (!cfg.criterioDim) {
      delete allSync[clave];
    } else {
      const notas = {};
      for (const a of alumnos) {
        const tot = estados.map(([letra]) => fechasAll.filter(d => (dias[d] && dias[d][a.id]) === letra).length);
        if (tot.some(Boolean)) notas[a.id] = calcularPorcentajeAsis(tot, fechasAll.length);
      }
      const anterior = allSync[clave];
      const mismoCriterio = anterior?.dimension === cfg.criterioDim && anterior?.titulo === cfg.criterioTitulo;
      if (mismoCriterio && JSON.stringify(anterior.notas) === JSON.stringify(notas)) return;
      const fechaSync = Math.max(Date.now(), Number(anterior?.fechaSync || 0) + 1);
      const revisiones = Object.fromEntries(Object.entries(notas).map(([id, pct]) => [id,
        mismoCriterio && anterior.notas?.[id] === pct ? anterior.revisiones?.[id] || anterior.fechaSync : fechaSync]));
      allSync[clave] = { dimension: cfg.criterioDim, titulo: cfg.criterioTitulo, notas, revisiones, fechaSync };
    }
    if (typeof window.lsSet === 'function') window.lsSet('cea_asistencia_criterio_sync', allSync);
    else localStorage.setItem('cea_asistencia_criterio_sync', JSON.stringify(allSync));
  }

  function guardarPeriodoAsis(parcial) {
    const all = (typeof window.lsGet === 'function' ? window.lsGet('cea_asistencia_periodo_config', {}) : null) || {};
    const actual = leerPeriodoAsis();
    const next = { ...actual, ...parcial };
    delete next.diasHorario;
    all[clavePeriodoAsis()] = next;
    if (typeof window.lsSet === 'function') window.lsSet('cea_asistencia_periodo_config', all);
    else localStorage.setItem('cea_asistencia_periodo_config', JSON.stringify(all));
    return leerPeriodoAsis();
  }

  function calcularDistribucionModulosAsis() {
    const cfg = leerPeriodoAsis();
    const modsNivel = cursos.map((c, idx) => ({ c, idx })).filter(x => x.c.nivel === nivel.value);
    if (!cfg.inicio || !cfg.fin || !modsNivel.length) return [];
    const d1 = new Date(cfg.inicio + 'T12:00:00');
    const d2 = new Date(cfg.fin + 'T12:00:00');
    if (isNaN(d1.getTime()) || isNaN(d2.getTime()) || d1 > d2) return [];
    const diasSet = new Set(cfg.dias || [1, 2, 3, 4, 5]);
    const validas = [];
    for (let cur = new Date(d1); cur <= d2; cur.setDate(cur.getDate() + 1)) {
      if (diasSet.has(cur.getDay())) {
        validas.push([cur.getFullYear(), String(cur.getMonth() + 1).padStart(2, '0'), String(cur.getDate()).padStart(2, '0')].join('-'));
      }
    }
    const nMod = modsNivel.length;
    const base = Math.floor(validas.length / nMod);
    const rem = validas.length % nMod;
    let pos = 0;
    return modsNivel.map((m, i) => {
      const extra = ((cfg.sobrante === 'primero' && i === 0) || (cfg.sobrante !== 'primero' && i === nMod - 1)) ? rem : 0;
      const slice = validas.slice(pos, pos + base + extra);
      pos += base + extra;
      return { idx: m.idx, codigo: m.c.moduloCodigo, fechas: slice, base, extra };
    });
  }

  function fechasModuloActualAsis() {
    const cfg = leerPeriodoAsis();
    if (!cfg.mostrarFechasGeneradas) return [];
    const dist = calcularDistribucionModulosAsis();
    const item = dist.find(x => String(x.idx) === String(modulo.value));
    const excl = new Set(cfg.excluidas || []);
    return item ? item.fechas.filter(f => !excl.has(f)) : [];
  }

  function aplicarModuloAutomaticoAsis(valorFecha) {
    if (!leerPeriodoAsis().autoModulo || !valorFecha) return false;
    const dist = calcularDistribucionModulosAsis();
    const modDestino = dist.find(item => item.fechas.length && valorFecha >= item.fechas[0] && valorFecha <= item.fechas[item.fechas.length - 1]);
    if (modDestino && String(modDestino.idx) !== String(modulo.value)) {
      modulo.value = String(modDestino.idx);
      sincronizarSelectsTopbarAsis();
      return true;
    }
    return false;
  }

  function pintarMatriz() {
    const dias = { ...historial, ...(fecha.value ? { [fecha.value]: marcas } : {}) };
    const fechasConRegistro = Object.keys(dias).filter(f => f === fecha.value || Object.values(dias[f] || {}).some(Boolean));
    const fechasAll = [...new Set([...fechasConRegistro, ...fechasModuloActualAsis()])].sort();
    pintarMeses(fechasAll);
    const fechasFiltradas = filtroMes === 'TODOS'
      ? fechasAll
      : fechasAll.filter(d => d.startsWith(filtroMes) || d === fecha.value);
    const fechas = fecha.value
      ? [fecha.value, ...fechasFiltradas.filter(d => d !== fecha.value)]
      : fechasFiltradas;

    // El teléfono muestra tarjetas. La sincronización sigue usando el historial completo.
    if (pantallaMovil.matches) {
      publicarPorcentajesParaCriterios(fechasAll, dias);
      consumirAsistenciaDesdeNotas(fechasAll);
      return;
    }

    const matriz = el('.matriz');
    const tabla = document.createElement('table');
    tabla.className = 'as-matriz-desktop';
    const columnas = document.createElement('colgroup');
    const compacta = densidad === 'compacta';
    const anchoNumero = 44, anchoFecha = compacta ? 32 : 30;
    const anchoActiva = compacta ? 36 : 146;
    const anchoResumen = compacta ? 32 : 34, anchoPorcentaje = compacta ? 58 : 50;
    const anchoNombreMinimo = 154;
    const medidas = [anchoNumero, anchoNombreMinimo,
      ...fechas.map(d => d === fecha.value ? anchoActiva : anchoFecha), ...Array(5).fill(anchoResumen), anchoPorcentaje];
    const cols = medidas.map(ancho => {
      const col = document.createElement('col');
      col.style.width = ancho + 'px';
      columnas.append(col);
      return col;
    });
    tabla.append(columnas);
    const head = tabla.createTHead(), segunda = head.insertRow();
    function titulo(fila, texto, columnas = 1, filasSpan = 1) {
      const th = document.createElement('th');
      th.textContent = texto;
      th.colSpan = columnas;
      th.rowSpan = filasSpan;
      fila.append(th);
      return th;
    }
    titulo(segunda, 'N.º', 1, 3);
    titulo(segunda, 'Apellidos y nombres', 1, 3);

    let sumaTrab = 0;
    for (const a of alumnos) {
      sumaTrab += fechasAll.filter(d => dias[d]?.[a.id] === 'P' || dias[d]?.[a.id] === 'A').length;
    }
    const pctGlobal = (alumnos.length && fechasAll.length)
      ? Math.round((sumaTrab / (alumnos.length * fechasAll.length)) * 100)
      : 0;

    const primerDetalle = head.insertRow(), segundoDetalle = head.insertRow();
    const numeros = compacta ? segundoDetalle : primerDetalle;
    const diasSemana = compacta ? primerDetalle : segundoDetalle;
    let mesAnterior, grupo;
    const metaFechas = fechasRegistro(fechas, 0, fechas.length);
    metaFechas.forEach(({ d, diaNum, mes, nombreMes, nombreMesLargo, numero, nombreDia, primera: esPrimera }) => {
      if (mes !== mesAnterior) {
        grupo = titulo(segunda, nombreMesLargo);
        grupo.dataset.corto = nombreMes;
        grupo.dataset.largo = nombreMesLargo;
        grupo.title = nombreMesLargo;
        grupo.className = 'mes';
        const ymGrupo = d.slice(0, 7), nomGrupo = nombreMesLargo;
        vincularHold(grupo, 5000, () => eliminarMesPorHold(ymGrupo, nomGrupo));
        mesAnterior = mes;
      } else {
        grupo.colSpan++;
      }
      if (grupo) {
        grupo.textContent = grupo.colSpan <= 2 ? grupo.dataset.corto : grupo.dataset.largo;
      }
      const numeroCelda = titulo(numeros, numero);
      numeroCelda.dataset.dia = String(diaNum);
      if (esPrimera) numeroCelda.classList.add('inicio-semana');
      const th = titulo(diasSemana, compacta ? nombreDia.slice(0, 3) : nombreDia);
      th.title = nombreDia;
      th.dataset.dia = String(diaNum);
      th.className = 'dia-semana' + (esPrimera ? ' inicio-semana' : '') + (diaNum === 3 ? ' dia-miercoles' : '') + (diaNum >= 4 && diaNum <= 6 ? ' dia-jue-sab' : '');
      vincularHold(numeroCelda, 1700, () => eliminarFechaPorHold(d));
      vincularHold(th, 1700, () => eliminarFechaPorHold(d));
      if (d === fecha.value) {
        numeroCelda.classList.add('fecha-activa');
        th.classList.add('fecha-activa');
        return;
      }
      th.tabIndex = 0;
      th.title = nombreDia + ' · Doble clic o Intro para editar';
      const editar = () => { if (!ocupado) cambiarFecha(d); };
      numeroCelda.ondblclick = editar;
      th.ondblclick = editar;
      th.onkeydown = e => { if (e.key === 'Enter') editar(); };
    });

    [...estados.map(([letra, , plural]) => [letra, plural]), ['Días', 'Días trab.']].forEach(([corto, largo]) => {
      const th = titulo(segunda, compacta ? corto : largo, 1, 3);
      if (compacta) th.title = largo;
      th.className = 'as-resumen-th' + (corto === 'Días' ? ' as-resumen-dias-th' : '');
    });
    const thAsistGlobal = titulo(segunda, '', 1, 3);
    thAsistGlobal.className = 'as-resumen-th as-resumen-global-th';
    thAsistGlobal.innerHTML = `<div class="as-th-g-wrap"><span class="as-th-g-lbl">${compacta ? '% Asis' : '% Asistencia'}</span><span class="as-th-g-pills"><b class="as-th-g-dias">${fechasAll.length} ${fechasAll.length === 1 ? 'día' : 'días'}</b><b class="as-th-g-pct">${pctGlobal}%</b></span></div>`;
    let edicionColumnaPct = false;
    let toquesPctHeader = 0;
    let timerToquesPct = 0;
    thAsistGlobal.onclick = () => {
      if (ocupado || !alumnos.length) return;
      clearTimeout(timerToquesPct);
      toquesPctHeader++;
      timerToquesPct = setTimeout(() => { toquesPctHeader = 0; }, 2200);
      if (toquesPctHeader < 5) return;
      toquesPctHeader = 0;
      clearTimeout(timerToquesPct);
      edicionColumnaPct = !edicionColumnaPct;
      thAsistGlobal.classList.toggle('is-edit-pct', edicionColumnaPct);
      const lista = fechasAll.length ? fechasAll : [fecha.value || fechaHoy];
      body.querySelectorAll('.as-td-pct').forEach((td, idx) => {
        const est = alumnos[idx];
        if (!est) return;
        if (!edicionColumnaPct) {
          const diasAct = { ...historial, ...(fecha.value ? { [fecha.value]: marcas } : {}) };
          const tot = estados.map(([l]) => lista.filter(d => (diasAct[d] && diasAct[d][est.id]) === l).length);
          td.textContent = calcularPorcentajeAsis(tot, lista.length) + '%';
          return;
        }
        const valActual = parseInt(td.textContent, 10) || 0;
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.min = '0';
        inp.max = '100';
        inp.value = String(valActual);
        inp.className = 'as-pct-inline-inp';
        inp.onclick = ev => ev.stopPropagation();
        const aplicar = async () => {
          const obj = Math.min(100, Math.max(0, Math.round(Number(inp.value) || 0)));
          if (obj === valActual) return;
          inp.disabled = true;
          await aplicarPorcentajeEstudianteAsis(est, lista, obj);
          inp.disabled = false;
        };
        inp.onchange = aplicar;
        inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); inp.blur(); } };
        td.replaceChildren(inp);
      });
    };

    const body = tabla.createTBody();
    window.ceaVincularResaltadoColumna?.(tabla, 2);
    alumnos.forEach((a, i) => {
      const fila = body.insertRow();
      const par = filas.get(a.id);
      if (par) par.escritorio = fila;
      fila.dataset.estado = marcas[a.id] || '';
      fila.classList.toggle('elegida', seleccionado === a.id);
      fila.onclick = ev => {
        if (ev.target.closest('button, input, select, a, textarea')) return;
        if (seleccionado === a.id && fila.classList.contains('elegida')) {
          seleccionado = null;
          fila.classList.remove('elegida');
          return;
        }
        seleccionado = a.id;
        body.querySelector('.elegida')?.classList.remove('elegida');
        fila.classList.add('elegida');
      };
      const cNum = fila.insertCell();
      const btnNumDesk = document.createElement('button');
      btnNumDesk.type = 'button';
      btnNumDesk.className = 'as-card-num';
      btnNumDesk.dataset.color = marcas[a.id] || '';
      btnNumDesk.textContent = i + 1;
      btnNumDesk.title = 'Ver detalle de asistencia';
      btnNumDesk.onclick = ev => { ev.stopPropagation(); abrirDetalleEstudiante(a); };
      cNum.append(btnNumDesk);
      const cNom = fila.insertCell();
      const aCapitalizar = txt => String(txt || '').toLocaleLowerCase('es').replace(/(^|[\s-])([^\s-])/g, (m, sep, ch) => sep + ch.toLocaleUpperCase('es'));
      const apeTxt = compacta ? aCapitalizar(a.nombres ? a.apellidos : '') : (a.nombres ? a.apellidos : '');
      const nomTxt = compacta ? aCapitalizar(a.nombres || a.nombre) : (a.nombres || a.nombre);
      if (compacta) cNom.title = [apeTxt, nomTxt].filter(Boolean).join(', ');
      cNom.innerHTML = '<div class="as-td-nombre"><span class="as-nom-ape"></span><span class="as-nom-pri"></span></div>';
      cNom.querySelector('.as-nom-ape').textContent = apeTxt;
      cNom.querySelector('.as-nom-pri').textContent = nomTxt;

      metaFechas.forEach(({ d, diaNum, primera: esPrimera }) => {
        const celda = fila.insertCell(), valor = (dias[d] && dias[d][a.id]) || '';
        celda.dataset.estado = valor;
        celda.dataset.dia = String(diaNum);
        if (esPrimera) celda.classList.add('inicio-semana');
        if (diaNum === 3) celda.classList.add('dia-miercoles');
        else if (diaNum >= 4 && diaNum <= 6) celda.classList.add('dia-jue-sab');
        if (d !== fecha.value) {
          celda.textContent = valor;
          celda.classList.add('marca-historica');
          return;
        }
        const opcs = document.createElement('div');
        opcs.className = 'marcas-dia';
        if (compacta) {
          const ordenCiclo = ['P', 'A', 'F', 'L'];
          const b = document.createElement('button');
          b.type = 'button';
          b.dataset.ciclo = '1';
          b.textContent = valor || '?';
          b.disabled = ocupado;
          b.title = `${a.nombre} · Clic para cambiar (P → A → F → L)`;
          b.dataset.color = valor || '';
          b.dataset.letra = valor || '';
          b.setAttribute('aria-pressed', String(Boolean(valor)));
          b.onclick = ev => {
            ev.stopPropagation();
            seleccionado = a.id;
            body.querySelector('.elegida')?.classList.remove('elegida');
            fila.classList.add('elegida');
            const actual = marcas[a.id] || '';
            const idx = ordenCiclo.indexOf(actual);
            const siguiente = ordenCiclo[(idx + 1) % ordenCiclo.length];
            marcar([{ id: a.id, estado: siguiente }], b, ev);
          };
          opcs.append(b);
        } else {
          estados.forEach(([letra, singular]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = letra;
            b.disabled = ocupado;
            b.title = `${a.nombre} · ${singular}`;
            b.dataset.color = letra === valor ? letra : '';
            b.dataset.letra = letra;
            b.setAttribute('aria-pressed', String(letra === valor));
            b.onclick = ev => {
              ev.stopPropagation();
              seleccionado = a.id;
              body.querySelector('.elegida')?.classList.remove('elegida');
              fila.classList.add('elegida');
              marcar([{ id: a.id, estado: marcas[a.id] === letra ? '' : letra }], b, ev);
            };
            opcs.append(b);
          });
        }
        celda.append(opcs);
      });

      const totales = estados.map(([letra]) => fechasAll.filter(d => (dias[d] && dias[d][a.id]) === letra).length);
      const diasTrab = totales[0] + totales[1];
      const pctNum = calcularPorcentajeAsis(totales, fechasAll.length);
      const pct = pctNum + '%';
      [...totales, diasTrab, pct].forEach((val, idx) => {
        const td = fila.insertCell();
        td.classList.add('as-td-resumen');
        td.textContent = val;
        if (idx === 5) {
          td.className = 'as-td-resumen as-td-pct' + (fechasAll.length > 0 && pctNum < 51 ? ' is-reprobado-pct' : '');
          td.title = 'Mantén presionado 5 s para editar porcentaje';
          vincularHold(td, 5000, () => abrirEditorPorcentaje(a, fechasAll));
        }
      });
    });
    publicarPorcentajesParaCriterios(fechasAll, dias);
    consumirAsistenciaDesdeNotas(fechasAll);

    matriz.replaceChildren(tabla);
    const fijarAnchos = () => {
      cols[1].style.width = medidas[1] + 'px';
      matriz.style.setProperty('--as-nombre-col-w', medidas[1] + 'px');
      const anchoEspacios = compacta ? 0 : 4 * (medidas.length + 1);
      tabla.style.setProperty('--as-matriz-ancho', medidas.reduce((total, medida) => total + medida, anchoEspacios) + 'px');
    };
    const ajustarAnchoNombre = () => {
      if (!tabla.isConnected || !matriz.getClientRects().length) return;
      const etiqueta = tabla.querySelector('.as-td-nombre span');
      const estilo = etiqueta && getComputedStyle(etiqueta);
      const medidor = document.createElement('canvas').getContext('2d');
      if (estilo) medidor.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
      const ancho = [...tabla.querySelectorAll('.as-td-nombre')].reduce((maximo, el) => {
        const ape = el.querySelector('.as-nom-ape')?.textContent || '';
        const pri = el.querySelector('.as-nom-pri')?.textContent || '';
        const texto = ape && pri ? `${ape}, ${pri}` : (pri || ape);
        return Math.max(maximo, medidor.measureText(texto).width);
      }, 0);
      medidas[1] = Math.max(anchoNombreMinimo, Math.ceil(ancho) + 28);
      fijarAnchos();
    };
    ajustarAnchoNombre();
    if (document.fonts?.status === 'loading') void document.fonts.ready.then(ajustarAnchoNombre);
    matriz.scrollLeft = 0;
  }

  async function cargar() {
    const turno = ++revision, a = cursos[modulo.value];
    historialListo = false;
    ocupado = true;
    alumnos = [];
    marcas = {};
    originales = {};
    historial = {};
    el('.reintentar').hidden = true;
    const statusEl = el('.as-status-row small');
    if (!a || !fecha.value) {
      pintar();
      const avisoTexto = a ? 'Selecciona una fecha.' : 'Sin módulos asignados.';
      statusEl.textContent = avisoTexto;
      const boxAviso = `<div class="as-empty-filter" style="margin:auto;max-width:420px"><strong>${avisoTexto}</strong></div>`;
      if (matriz) matriz.innerHTML = boxAviso;
      if (lista) lista.innerHTML = boxAviso;
      return;
    }
    contexto = { areaKey: a.areaKey, nivel: a.nivel, modulo: a.moduloCodigo, gestion, semestre, paralelo: paralelo.value, fecha: fecha.value };
    window.panelLocal?.modulo('asistencia', gestion, semestre, contexto);
    statusEl.textContent = '';
    try {
      alumnos = obtenerEstudiantesParaCurso(a.areaKey, a.nivel, paralelo.value, gestion, semestre).map(e => {
        const apellidos = [e.paterno, e.materno].filter(Boolean).join(' ').trim();
        const nombres = String(e.nombres || '').trim();
        const nombre = e.nombreCompleto || [apellidos, nombres].filter(Boolean).join(' ');
        let nomFinal = nombres;
        let apeFinal = apellidos;
        if ((!nomFinal || !apeFinal) && nombre) {
          const partes = nombre.trim().split(/\s+/);
          if (partes.length >= 3) {
            apeFinal = partes.slice(0, 2).join(' ');
            nomFinal = partes.slice(2).join(' ');
          } else if (partes.length === 2) {
            apeFinal = partes[0];
            nomFinal = partes[1];
          }
        }
        return {
          id: String(e.matriculaId || e.id || e.ci || ''),
          nombre,
          nombres: nomFinal,
          apellidos: apeFinal
        };
      }).sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));
      if (alumnos.some(x => !x.id) || new Set(alumnos.map(x => x.id)).size !== alumnos.length) {
        throw Error('Revisa las matrículas sin identificador o duplicadas.');
      }
      historial = historialLocal(contexto);
      if (!historial) {
        historial = {};
        ocupado = false;
        originales = {};
        marcas = {};
        for (const { id, estado } of borradores.get(claveBorrador()) || []) marcas[id] = estado;
        pintar();
        statusEl.textContent = 'Sincronizando historial del curso…';
        const registros = await leerCurso(contexto, cuenta);
        if (turno !== revision || !root.isConnected || cuenta !== cuentaCache) return;
        historial = registros;
      }
      historialListo = true;
      originales = historial[fecha.value] || {};
      const borradorActual = borradores.get(claveBorrador());
      marcas = { ...originales };
      if (borradorActual) {
        for (const { id, estado } of borradorActual) {
          if (estado) marcas[id] = estado; else delete marcas[id];
        }
      }
      ocupado = false;
      statusEl.textContent = alumnos.length ? '' : 'Sin estudiantes matriculados en este curso.';
    } catch (e) {
      if (turno !== revision) return;
      statusEl.textContent = 'No se pudo cargar el registro.';
      el('.reintentar').hidden = false;
    }
    pintar();
  }

  function mostrarToastGuardado(texto, originBtn, esLocal = false) {
    document.querySelectorAll('.as-save-toast').forEach(t => t.remove());
    const toast = document.createElement('div');
    toast.className = 'as-save-toast';
    toast.setAttribute('role', 'status');
    if (esLocal) toast.dataset.local = 'true';
    toast.innerHTML = `<span class="as-toast-ico">${svg('check')}</span><span class="as-toast-txt"></span>`;
    toast.querySelector('.as-toast-txt').textContent = texto;
    document.body.append(toast);

    const rect = originBtn?.getBoundingClientRect?.();
    const dx = rect && rect.width ? (rect.left + rect.width / 2) - (window.innerWidth / 2) : 0;
    const dy = rect && rect.height ? (rect.top + rect.height / 2) - (window.innerHeight / 2) : 140;

    if (!reduceMotion() && toast.animate) {
      toast.animate([
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.12)`, opacity: 0.35, filter: 'blur(3px)' },
        { transform: 'translate(-50%, -50%) scale(1.07)', opacity: 1, filter: 'blur(0px)', offset: 0.72 },
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, filter: 'blur(0px)' }
      ], { duration: 540, easing: 'cubic-bezier(0.18, 1.18, 0.32, 1)', fill: 'forwards' });
    }

    setTimeout(() => {
      if (!toast.isConnected) return;
      if (!reduceMotion() && toast.animate) {
        const out = toast.animate([
          { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
          { transform: 'translate(-50%, -58%) scale(0.88)', opacity: 0 }
        ], { duration: 300, easing: 'ease-in', fill: 'forwards' });
        out.onfinish = () => toast.remove();
      } else {
        toast.remove();
      }
    }, 2600);
  }

  async function guardar(listaCambios, originBtn = null) {
    if (ocupado || !listaCambios.length) return;
    ocupado = true;
    const btnOrigen = originBtn || [...root.querySelectorAll('.guardar')].find(b => !b.hidden && b.offsetParent !== null) || null;
    const dock = el('.as-save-dock');
    const statusEl = el('.as-status-row small');
    statusEl.textContent = '';
    root.querySelectorAll('.guardar').forEach(b => { b.disabled = true; b.classList.add('is-loading'); });
    window.ceaSaveFx?.startMorph?.(btnOrigen);
    try {
      const r = await enviarGoogleSheet({ action: 'guardar-asistencia', ...contexto, cambios: listaCambios });
      if (r.pendienteLocal) r.marcas = { ...marcas };
      if ((!r.pendienteLocal && r.status !== 'success') || !r.marcas) throw Error('Guardado sin confirmar.');
      borradores.delete(claveBorrador());
      originales = r.marcas;
      marcas = { ...originales };
      recalcularFiltroSnapshot();
      aplicarFiltrosDOM();
      historial = { ...(historialLocal(contexto) || historial), [fecha.value]: originales };
      if (cuenta === cuentaCache) cursosEnMemoria.set(claveCurso(contexto), historial);
      ocupado = false;
      statusEl.textContent = '';
      if (dock) dock.classList.add('as-dock-celebrating');
      if (r.pendienteLocal) {
        window.ceaSaveFx?.cancelMorph(btnOrigen);
        dock?.classList.remove('as-dock-celebrating');
        statusEl.textContent = 'Pendiente de sincronización';
        window.ceaSaveFx?.aviso('Pendiente de sincronización', '◷');
      } else if (window.ceaSaveFx?.finishSuccess) {
        window.ceaSaveFx.finishSuccess(
          btnOrigen,
          '¡Guardado correctamente!',
          'Los cambios se almacenaron con éxito',
          () => {
            dock?.classList.remove('as-dock-celebrating');
            actualizarControles();
          }
        );
      } else {
        dock?.classList.remove('as-dock-celebrating');
        mostrarToastGuardado(
          r.pendienteLocal
            ? 'Guardado en este dispositivo · Pendiente de sincronización'
            : 'Se guardaron los datos correctamente',
          btnOrigen,
          Boolean(r.pendienteLocal)
        );
      }
    } catch (e) {
      ocupado = false;
      window.ceaSaveFx?.failed?.(btnOrigen);
      dock?.classList.remove('as-dock-celebrating');
      statusEl.textContent = 'No se pudo guardar. Pulsa Reintentar.';
    } finally {
      root.querySelectorAll('.guardar').forEach(b => b.classList.remove('is-loading'));
    }
    modulo.disabled = paralelo.disabled = fecha.disabled = false;
    pintar();
  }

  let temporizador, loteSolicitado;
  function mostrarLote(abierto) {
    clearTimeout(temporizador);
    root.classList.toggle('abierto', abierto);
    el('.alternar').setAttribute('aria-expanded', String(abierto));
    if (abierto) temporizador = setTimeout(() => mostrarLote(false), 10000);
  }
  for (const evento of ['pointerdown', 'pointermove', 'keydown', 'focusin']) {
    el('.lote').addEventListener(evento, () => { if (root.classList.contains('abierto')) mostrarLote(true); });
  }

  const dialogo = el('dialog.confirmacion');
  function confirmarLote(letra) {
    if (ocupado || !alumnos.length) return;
    mostrarLote(false);
    loteSolicitado = letra;
    const singular = { P: 'presente', A: 'atraso', F: 'falta', L: 'licencia' };
    dialogo.querySelector('h3').textContent = letra ? '¿Marcar todos como ' + singular[letra] + '?' : '¿Limpiar todas las marcas?';
    dialogo.querySelector('p').textContent = `Esta acción cambiará la asistencia de los ${alumnos.length} estudiantes de ${nivel.value}, paralelo ${paralelo.value}, módulo ${modulo.selectedOptions[0]?.text || ''}, para el ${fechaLarga()}. Se aplicará al pulsar Guardar cambios.`;
    dialogo.dataset.estado = letra;
    dialogo.querySelector('.emblema').innerHTML = svg(letra || 'limpiar');
    dialogo.returnValue = '';
    dialogo.showModal();
  }

  dialogo.querySelector('form').onsubmit = e => {
    e.preventDefault();
    dialogo.close();
    if (e.submitter?.value === 'confirmar') marcar(alumnos.map(a => ({ id: a.id, estado: loteSolicitado })));
  };

  const loteTitle = document.createElement('span');
  loteTitle.className = 'lote-titulo';
  loteTitle.textContent = 'Marcar todos:';
  el('.lote').append(loteTitle);
  [...estados, ['', 'Limpiar', 'Limpiar']].forEach(([letra, , plural]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = letra
      ? `<span>Todo ${letra}</span>`
      : `<span class="lote-lbl-desk">Limpiar</span><span class="lote-ico-mob">${svg('undo')}</span>`;
    b.dataset.color = letra || 'limpiar-mob';
    b.title = letra ? 'Marcar a todos como ' + plural : 'Limpiar todas las marcas';
    b.setAttribute('aria-label', b.title);
    b.onclick = () => confirmarLote(letra);
    el('.lote').append(b);
  });

  el('.alternar').onclick = () => mostrarLote(!root.classList.contains('abierto'));
  el('.reintentar').onclick = cargar;

  function opcionesDialogo(titulo, listaOpciones, originBtn = null, conCancelar = true) {
    const modal = el('.opciones');
    modal.querySelector('h3').textContent = titulo;
    const sub = modal.querySelector('.as-opciones-sub');
    if (sub) sub.hidden = conCancelar;
    const btnX = modal.querySelector('[data-cerrar-opciones]');
    if (btnX) btnX.onclick = () => modal.close();
    const botones = modal.querySelector('.calif-exportar-opciones') || modal.querySelector('div');
    botones.replaceChildren();
    const filas = conCancelar ? [...listaOpciones, ['Cancelar', () => {}]] : listaOpciones;
    filas.forEach(([texto, accion, color, icono, lote]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn-liquido';
      if (lote) {
        b.dataset.ceaLote = '';
        if (icono === 'pdf') b.dataset.pdfTodos = '';
      }
      if (icono) {
        b.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true">${svg(icono).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg><span></span>`;
        b.querySelector('span').textContent = texto;
      } else {
        b.textContent = texto;
      }
      if (color) b.dataset.color = color;
      b.onclick = () => {
        const esPdf = icono === 'pdf';
        const esPrint = icono === 'imprimir';
        if (esPdf) window.activarCeaPrintFx?.('pdf', Boolean(lote), b);
        else if (esPrint) window.activarCeaPrintFx?.('imprimir', Boolean(lote), b);
        setTimeout(() => { modal.close(); accion(); }, 130);
      };
      botones.append(b);
    });
    modal.showModal();
    const origen = window.__asModalOriginEl || originBtn;
    window.__asModalOriginEl = null;
    if (!reduceMotion() && origen?.getBoundingClientRect && modal.animate) {
      const oRect = origen.getBoundingClientRect();
      const mRect = modal.getBoundingClientRect();
      if (oRect.width && mRect.width) {
        const dx = (oRect.left + oRect.width / 2) - (mRect.left + mRect.width / 2);
        const dy = (oRect.top + oRect.height / 2) - (mRect.top + mRect.height / 2);
        modal.animate([
          { transform: `translate(${dx}px, ${dy}px) scale(0.08)`, opacity: 0.35, filter: 'blur(4px)' },
          { transform: 'translate(0, 0) scale(1.03)', opacity: 1, filter: 'blur(0px)', offset: 0.76 },
          { transform: 'translate(0, 0) scale(1)', opacity: 1, filter: 'blur(0px)' }
        ], { duration: 460, easing: 'cubic-bezier(0.18, 1.15, 0.32, 1)' });
      }
    }
  }

  function interceptar(continuar) {
    if (!root.isConnected || !cambios().length) return false;
    if (!ocupado) opcionesDialogo('Hay cambios sin guardar', [
      ['Guardar cambios', async () => { await guardar(cambios()); if (!cambios().length) continuar(); }, 'P'],
      ['Continuar sin guardar', () => { window.ceaSaveFx?.descartar(); borradores.delete(claveBorrador()); marcas = { ...originales }; pintar(); continuar(); }]
    ]);
    return true;
  }
  window.interceptarSalidaAsistencia = interceptar;
  const protegido = accion => { if (!interceptar(accion)) accion(); };

  function cambiarFecha(valor) {
    if (!valor || valor === fecha.value) return;
    protegido(() => {
      aplicarModuloAutomaticoAsis(valor);
      fecha.value = valor;
      cargar();
    });
  }

  const calendario = el('.calendario');
  let seleccionFecha, mes;
  let menuLongPressCal = null;
  function cerrarMenuLongPressCal() {
    if (menuLongPressCal) { menuLongPressCal.remove(); menuLongPressCal = null; }
  }
  function abrirMenuLongPressCal(btnDia, valorIso) {
    cerrarMenuLongPressCal();
    const r = btnDia.getBoundingClientRect();
    const menu = document.createElement('div');
    menu.className = 'as-cal-longpress-menu';
    const dmy = formatoDMY(valorIso);
    menu.innerHTML = `
      <button type="button" data-lp="inicio">Inicio de clases (${dmy})</button>
      <button type="button" data-lp="fin">Fin de clases (${dmy})</button>
    `;
    menu.style.left = Math.min(window.innerWidth - 225, Math.max(10, r.left)) + 'px';
    menu.style.top = Math.min(window.innerHeight - 110, r.bottom + 6) + 'px';
    menu.querySelector('[data-lp="inicio"]').onclick = () => {
      guardarPeriodoAsis({ inicio: valorIso });
      cerrarMenuLongPressCal();
      pintarCalendario();
      pintarMatriz();
    };
    menu.querySelector('[data-lp="fin"]').onclick = () => {
      guardarPeriodoAsis({ fin: valorIso });
      cerrarMenuLongPressCal();
      pintarCalendario();
      pintarMatriz();
    };
    calendario.appendChild(menu);
    menuLongPressCal = menu;
  }
  calendario.addEventListener('pointerdown', ev => {
    if (menuLongPressCal && !ev.target.closest('.as-cal-longpress-menu')) cerrarMenuLongPressCal();
  });

  const periodoDialog = el('.as-periodo-dialog');
  const formatoFechaLargaP = new Intl.DateTimeFormat('es-BO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const formatoLargoPeriodo = iso => /^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))
    ? cap(formatoFechaLargaP.format(new Date(iso + 'T12:00:00')))
    : 'Sin definir';

  function pintarPeriodoDialog() {
    if (!periodoDialog) return;
    const cfg = leerPeriodoAsis();
    const lblIni = periodoDialog.querySelector('[data-cfg-ini-dmy]');
    const lblFin = periodoDialog.querySelector('[data-cfg-fin-dmy]');
    const txtIniLargo = periodoDialog.querySelector('[data-cfg-ini-largo]');
    const txtFinLargo = periodoDialog.querySelector('[data-cfg-fin-largo]');
    const orgLbl = periodoDialog.querySelector('[data-cfg-origen-dias]');
    const btnRest = periodoDialog.querySelector('[data-cfg-restaurar]');
    const chipsBox = periodoDialog.querySelector('.as-cal-dias-chips');
    const sobSel = periodoDialog.querySelector('[data-cfg-sobrante]');
    const chkMostrar = periodoDialog.querySelector('[data-cfg-mostrar-fechas]');
    const chkAuto = periodoDialog.querySelector('[data-cfg-auto-modulo]');
    const autoReq = periodoDialog.querySelector('[data-cfg-auto-req]');
    const inpCriterioDim = periodoDialog.querySelector('[data-cfg-criterio-dim]');
    const inpCriterioTit = periodoDialog.querySelector('[data-cfg-criterio-titulo]');
    const prevBox = periodoDialog.querySelector('[data-cfg-preview]');

    const tieneRango = Boolean(cfg.inicio && cfg.fin);
    if (lblIni) lblIni.textContent = formatoDMY(cfg.inicio);
    if (lblFin) lblFin.textContent = formatoDMY(cfg.fin);
    if (txtIniLargo) txtIniLargo.textContent = cfg.inicio ? formatoLargoPeriodo(cfg.inicio) : 'Elegir fecha de inicio';
    if (txtFinLargo) txtFinLargo.textContent = cfg.fin ? formatoLargoPeriodo(cfg.fin) : 'Elegir fecha de fin';
    if (orgLbl) orgLbl.textContent = cfg.manualDias ? '(manual)' : '(según tu horario)';
    if (btnRest) btnRest.hidden = !cfg.manualDias;
    if (sobSel) sobSel.value = cfg.sobrante;
    if (chkMostrar) chkMostrar.checked = Boolean(cfg.mostrarFechasGeneradas);
    if (chkAuto) {
      chkAuto.disabled = !tieneRango;
      chkAuto.checked = tieneRango && Boolean(cfg.autoModulo);
    }
    if (autoReq) autoReq.textContent = tieneRango ? '' : '(requiere inicio y fin)';
    periodoDialog.querySelectorAll('[data-cfg-peso]').forEach(inp => {
      inp.value = String(cfg.pesos?.[inp.dataset.cfgPeso] ?? 0);
    });
    if (inpCriterioDim) {
      const cur = cursos[modulo.value];
      const esHum = cur?.tipo === 'humanistica' || String(cur?.areaKey || '').startsWith('hum');
      const opciones = esHum
        ? [['', 'No enviar'], ['ser', 'Ser'], ['saber', 'Saber'], ['hacer', 'Hacer'], ['decidir', 'Decidir']]
        : [['', 'No enviar'], ['ser', 'Ser'], ['saber', 'Saber'], ['proceso', 'Hacer · Proceso'], ['producto', 'Hacer · Producto'], ['decidir', 'Decidir']];
      inpCriterioDim.replaceChildren(...opciones.map(([v, t]) => new Option(t, v)));
      inpCriterioDim.value = opciones.some(([v]) => v === cfg.criterioDim) ? cfg.criterioDim : '';
    }
    if (inpCriterioTit) inpCriterioTit.value = cfg.criterioTitulo || 'Asistencia';

    if (chipsBox) {
      const diasNombres = [[1, 'Lun'], [2, 'Mar'], [3, 'Mié'], [4, 'Jue'], [5, 'Vie'], [6, 'Sáb'], [0, 'Dom']];
      const setD = new Set(cfg.dias);
      chipsBox.replaceChildren(...diasNombres.map(([num, lbl]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'as-cal-dia-chip';
        b.textContent = lbl;
        b.setAttribute('aria-pressed', String(setD.has(num)));
        b.onclick = () => {
          const next = new Set(leerPeriodoAsis().dias);
          if (next.has(num)) { if (next.size > 1) next.delete(num); }
          else next.add(num);
          guardarPeriodoAsis({ dias: [...next].sort((a, b) => a - b), manualDias: true });
          pintarPeriodoDialog();
        };
        return b;
      }));
    }

    if (prevBox) {
      const dist = calcularDistribucionModulosAsis();
      if (!dist.length) {
        prevBox.innerHTML = '<p class="as-periodo-prev-empty">Define el inicio y fin de clases para ver cuántos días de clase tiene cada módulo.</p>';
      } else {
        const total = dist.reduce((s, m) => s + m.fechas.length, 0);
        prevBox.innerHTML = `<div class="as-periodo-prev-title">Distribución provisional (${total} días en total):</div>` +
          dist.map((m, idx) => {
            const rango = m.fechas.length ? `${formatoLargoPeriodo(m.fechas[0])} al ${formatoLargoPeriodo(m.fechas[m.fechas.length - 1])}` : 'Sin fechas';
            const detalleExtra = m.extra > 0
              ? `${m.base} días de clase + ${m.extra} ${m.extra === 1 ? 'día extra' : 'días extras'} (${m.fechas.length} en total)`
              : `${m.base} días de clase`;
            return `<div class="as-periodo-prev-item"><strong>M${idx + 1}:</strong> ${detalleExtra} · <span>${rango}</span></div>`;
          }).join('');
      }
    }
  }

  const confirmDialog = el('.as-confirm-dialog');
  function pedirConfirmacionAsis(titulo, mensaje, textoOk = 'Sí, continuar', soloAviso = false) {
    if (!confirmDialog) return Promise.resolve(soloAviso ? true : window.confirm(mensaje));
    return new Promise(resolve => {
      const h3 = confirmDialog.querySelector('[data-confirm-titulo]');
      const p = confirmDialog.querySelector('[data-confirm-msg]');
      const btnX = confirmDialog.querySelector('[data-confirm-x]');
      const btnNo = confirmDialog.querySelector('[data-confirm-no]');
      const btnSi = confirmDialog.querySelector('[data-confirm-si]');
      if (h3) h3.textContent = titulo;
      if (p) p.textContent = mensaje;
      if (btnNo) btnNo.hidden = soloAviso;
      if (btnSi) btnSi.textContent = soloAviso ? 'Entendido' : textoOk;
      let resuelto = false;
      const cerrar = ok => {
        if (resuelto) return;
        resuelto = true;
        if (confirmDialog.open) confirmDialog.close();
        resolve(ok);
      };
      if (btnX) btnX.onclick = () => cerrar(false);
      if (btnNo) btnNo.onclick = () => cerrar(false);
      if (btnSi) btnSi.onclick = () => cerrar(true);
      confirmDialog.oncancel = ev => { ev.preventDefault(); cerrar(false); };
      if (!confirmDialog.open) confirmDialog.showModal();
    });
  }

  const periodoCalDialog = el('.as-periodo-cal-dialog');
  let pcalModo = 'inicio'; // 'inicio' | 'fin' | 'eliminar'
  let mesPCal = new Date();
  let seleccionPCal = '';
  const seleccionDelCal = new Set();

  function pintarPeriodoCal() {
    if (!periodoCalDialog) return;
    const tituloEl = periodoCalDialog.querySelector('[data-pcal-titulo]');
    const mesLbl = periodoCalDialog.querySelector('[data-pcal-mes]');
    const diasBox = periodoCalDialog.querySelector('[data-pcal-dias]');
    const hintEl = periodoCalDialog.querySelector('[data-pcal-hint]');
    const btnPick = periodoCalDialog.querySelector('[data-pcal-confirmar]');
    const btnDelSel = periodoCalDialog.querySelector('[data-pcal-del-sel]');

    if (tituloEl) {
      tituloEl.textContent = pcalModo === 'inicio'
        ? 'Inicio de clases'
        : pcalModo === 'fin'
          ? 'Fin de clases'
          : 'Eliminar días';
    }
    if (hintEl) hintEl.hidden = pcalModo !== 'eliminar';
    if (btnPick) {
      btnPick.hidden = pcalModo === 'eliminar';
      btnPick.disabled = !seleccionPCal;
      btnPick.classList.toggle('is-fin', pcalModo === 'fin');
    }
    if (btnDelSel) btnDelSel.hidden = pcalModo !== 'eliminar';
    if (mesLbl) mesLbl.textContent = mesPCal.toLocaleDateString('es-BO', { month: 'long', year: 'numeric' });

    const generadas = new Set(fechasModuloActualAsis());
    const conReg = new Set(Object.keys(historial || {}).filter(f => Object.values(historial[f] || {}).some(Boolean)));
    const habilitadas = new Set([...generadas, ...conReg]);
    const y = mesPCal.getFullYear(), m = mesPCal.getMonth();
    const nodos = [];
    for (const nom of ['L', 'M', 'Mi', 'J', 'V', 'S', 'D']) {
      const st = document.createElement('strong'); st.textContent = nom; nodos.push(st);
    }
    const primero = (new Date(y, m, 1).getDay() + 6) % 7;
    for (let i = 0; i < primero; i++) nodos.push(document.createElement('span'));
    const ultimoDia = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= ultimoDia; d++) {
      const iso = [y, String(m + 1).padStart(2, '0'), String(d).padStart(2, '0')].join('-');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'as-del-dia-btn is-pickable';
      if (iso === fechaHoy) {
        b.classList.add('is-hoy-cal');
        b.innerHTML = `<span class="as-pcal-num">${d}</span><small class="as-pcal-hoy-tag">HOY</small>`;
      } else {
        b.textContent = String(d);
      }
      if (habilitadas.has(iso)) b.classList.add('is-hab');
      if (conReg.has(iso)) b.classList.add('is-reg');

      if (pcalModo === 'eliminar') {
        if (seleccionDelCal.has(iso)) b.classList.add('is-sel');
        b.onclick = () => {
          if (seleccionDelCal.has(iso)) seleccionDelCal.delete(iso);
          else seleccionDelCal.add(iso);
          pintarPeriodoCal();
        };
      } else {
        if (seleccionPCal === iso) {
          b.classList.add(pcalModo === 'fin' ? 'is-activo-fin' : 'is-activo');
          if (pcalModo === 'fin' && iso !== fechaHoy) {
            b.innerHTML = `<span class="as-pcal-num">${d}</span><small class="as-pcal-hoy-tag">FIN</small>`;
          }
        }
        b.onclick = () => {
          seleccionPCal = iso;
          pintarPeriodoCal();
        };
      }
      nodos.push(b);
    }
    const totalCeldas = primero + ultimoDia;
    for (let k = totalCeldas; k < 42; k++) nodos.push(document.createElement('span'));
    if (diasBox) diasBox.replaceChildren(...nodos);
    if (btnDelSel) {
      btnDelSel.disabled = seleccionDelCal.size === 0;
      btnDelSel.textContent = `Eliminar seleccionadas (${seleccionDelCal.size})`;
    }
  }

  function abrirPeriodoCal(modo) {
    if (!periodoCalDialog) return;
    pcalModo = modo;
    seleccionDelCal.clear();
    const cfg = leerPeriodoAsis();
    const refIso = (modo === 'inicio' ? cfg.inicio : modo === 'fin' ? cfg.fin : '') || fechaHoy || fecha.value;
    seleccionPCal = modo === 'eliminar' ? '' : refIso;
    mesPCal = new Date(refIso.slice(0, 7) + '-01T12:00:00');
    pintarPeriodoCal();
    if (!periodoCalDialog.open) periodoCalDialog.showModal();
  }

  async function borrarRegistrosFechasAsis(listaFechas) {
    const conDatos = listaFechas.filter(f => Object.values(historial[f] || {}).some(Boolean));
    for (const f of conDatos) {
      const ids = Object.keys(historial[f] || {}).filter(id => historial[f][id]);
      if (!ids.length) continue;
      const cambiosVacios = ids.map(id => ({ id, estado: '' }));
      await enviarGoogleSheet({ action: 'guardar-asistencia', ...contexto, fecha: f, cambios: cambiosVacios }).catch(() => {});
      delete historial[f];
    }
    if (conDatos.includes(fecha.value)) {
      marcas = {};
      originales = {};
    }
    if (cuenta === cuentaCache && contexto) cursosEnMemoria.set(claveCurso(contexto), historial);
  }

  function abrirConfigPeriodo() {
    if (!periodoDialog) return;
    seleccionDelCal.clear();
    pintarPeriodoDialog();
    if (!periodoDialog.open) periodoDialog.showModal();
  }

  if (periodoDialog) {
    periodoDialog.querySelector('.as-periodo-close').onclick = () => periodoDialog.close();
    periodoDialog.querySelectorAll('[data-cfg-pick]').forEach(btn => {
      btn.onclick = () => abrirPeriodoCal(btn.dataset.cfgPick);
    });
    periodoDialog.querySelector('[data-cfg-restaurar]').onclick = async () => {
      const ok = await pedirConfirmacionAsis(
        'Restaurar horario',
        '¿Seguro que deseas restaurar el horario? Se restablecerán los días de clase desde tu horario y se eliminará la distribución provisional actual (inicio, fin y fechas generadas).',
        'Sí, restaurar'
      );
      if (!ok) return;
      const actual = leerPeriodoAsis();
      guardarPeriodoAsis({
        inicio: '',
        fin: '',
        dias: actual.diasHorario,
        manualDias: false,
        mostrarFechasGeneradas: false,
        excluidas: []
      });
      pintarPeriodoDialog();
      pintarCalendario();
      pintarMatriz();
    };
    periodoDialog.querySelector('[data-cfg-sobrante]').onchange = ev => {
      guardarPeriodoAsis({ sobrante: ev.target.value });
      pintarPeriodoDialog();
    };
    const leerPesosYCriterio = () => {
      const pesos = {};
      periodoDialog.querySelectorAll('[data-cfg-peso]').forEach(inp => {
        pesos[inp.dataset.cfgPeso] = Math.min(100, Math.max(0, Math.round(Number(inp.value) || 0)));
      });
      return {
        pesos,
        criterioDim: periodoDialog.querySelector('[data-cfg-criterio-dim]')?.value || '',
        criterioTitulo: (periodoDialog.querySelector('[data-cfg-criterio-titulo]')?.value || 'Asistencia').trim() || 'Asistencia'
      };
    };
    periodoDialog.querySelector('[data-cfg-guardar]').onclick = () => {
      const cfgAct = leerPeriodoAsis();
      const tieneRango = Boolean(cfgAct.inicio && cfgAct.fin);
      guardarPeriodoAsis({
        mostrarFechasGeneradas: Boolean(periodoDialog.querySelector('[data-cfg-mostrar-fechas]')?.checked),
        autoModulo: tieneRango && Boolean(periodoDialog.querySelector('[data-cfg-auto-modulo]')?.checked),
        ...leerPesosYCriterio()
      });
      periodoDialog.close();
      if (aplicarModuloAutomaticoAsis(fecha.value)) cargar();
      else { pintarCalendario(); pintarMatriz(); }
    };
    const btnGenerar = periodoDialog.querySelector('[data-cfg-generar]');
    btnGenerar.onclick = async () => {
      const chk = periodoDialog.querySelector('[data-cfg-mostrar-fechas]');
      if (chk) chk.checked = true;
      const cfgAct = leerPeriodoAsis();
      const tieneRango = Boolean(cfgAct.inicio && cfgAct.fin);
      const htmlOrig = btnGenerar.innerHTML;
      btnGenerar.disabled = true;
      btnGenerar.classList.add('is-loading');
      btnGenerar.innerHTML = '<span class="as-btn-spin" aria-hidden="true"></span><span>Generando…</span>';
      try {
        await new Promise(r => setTimeout(r, 180));
        guardarPeriodoAsis({
          mostrarFechasGeneradas: true,
          autoModulo: tieneRango && Boolean(periodoDialog.querySelector('[data-cfg-auto-modulo]')?.checked),
          excluidas: [],
          ...leerPesosYCriterio()
        });
        if (aplicarModuloAutomaticoAsis(fecha.value)) await cargar();
        else { pintarCalendario(); pintarMatriz(); }
        await new Promise(r => requestAnimationFrame(r));
        periodoDialog.close();
      } finally {
        btnGenerar.disabled = false;
        btnGenerar.classList.remove('is-loading');
        btnGenerar.innerHTML = htmlOrig;
      }
    };
    const btnLimpiarSinReg = periodoDialog.querySelector('[data-cfg-limpiar-sin-reg]');
    btnLimpiarSinReg.onclick = async () => {
      const generadas = fechasModuloActualAsis();
      const sinReg = generadas.filter(f => !Object.values(historial[f] || {}).some(Boolean));
      if (!sinReg.length) {
        await pedirConfirmacionAsis('Sin fechas pendientes', 'No hay fechas generadas sin registro para quitar en este módulo.', 'Entendido', true);
        return;
      }
      const ok = await pedirConfirmacionAsis(
        'Quitar fechas sin registro',
        `Se ocultarán de la planilla ${sinReg.length} fecha(s) generadas que no tienen asistencias registradas. Los días donde ya llamaste lista se conservarán intactos.`,
        'Sí, quitar fechas'
      );
      if (!ok) return;
      const txtOrig = btnLimpiarSinReg.textContent;
      btnLimpiarSinReg.disabled = true;
      btnLimpiarSinReg.textContent = 'Cargando…';
      try {
        const excl = new Set([...(leerPeriodoAsis().excluidas || []), ...sinReg]);
        guardarPeriodoAsis({ excluidas: [...excl] });
        pintarPeriodoDialog();
        pintarCalendario();
        pintarMatriz();
        actualizarControles();
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        await pedirConfirmacionAsis('¡Listo!', `Se quitaron ${sinReg.length} fecha(s) sin registro de la planilla.`, 'Entendido', true);
      } finally {
        btnLimpiarSinReg.disabled = false;
        btnLimpiarSinReg.textContent = txtOrig;
      }
    };
    periodoDialog.querySelector('[data-cfg-vaciar-todo]').onclick = async () => {
      const todas = Object.keys(historial || {}).filter(f => Object.values(historial[f] || {}).some(Boolean));
      if (!todas.length) {
        await pedirConfirmacionAsis('Sin registros', 'No hay registros de asistencia guardados en este módulo.', 'Entendido', true);
        return;
      }
      const ok = await pedirConfirmacionAsis(
        'Eliminar los registrados',
        `¿Seguro que deseas eliminar todas las asistencias guardadas en este módulo? Se eliminarán las ${todas.length} fecha(s) que tienen registros en la planilla.`,
        'Sí, eliminar'
      );
      if (!ok) return;
      await borrarRegistrosFechasAsis(todas);
      pintarCalendario();
      pintarMatriz();
      actualizarControles();
    };
    periodoDialog.querySelector('[data-cfg-eliminar-todas]').onclick = async () => {
      const todasReg = Object.keys(historial || {}).filter(f => Object.values(historial[f] || {}).some(Boolean));
      const gen = fechasModuloActualAsis();
      if (!todasReg.length && !gen.length && !leerPeriodoAsis().inicio && !leerPeriodoAsis().fin) {
        await pedirConfirmacionAsis('Nada que eliminar', 'No hay fechas generadas ni registros guardados en este módulo.', 'Entendido', true);
        return;
      }
      const ok = await pedirConfirmacionAsis(
        'Eliminar todos',
        '¿Seguro que deseas eliminar TODOS los registros y fechas (tanto las generadas como las que tienen registros guardados) y limpiar la programación de este módulo?',
        'Sí, eliminar todos'
      );
      if (!ok) return;
      if (todasReg.length) await borrarRegistrosFechasAsis(todasReg);
      guardarPeriodoAsis({ inicio: '', fin: '', mostrarFechasGeneradas: false, autoModulo: false, excluidas: [] });
      pintarPeriodoDialog();
      pintarCalendario();
      pintarMatriz();
      actualizarControles();
    };
    periodoDialog.querySelector('[data-cfg-toggle-cal-del]').onclick = () => abrirPeriodoCal('eliminar');
  }
  if (periodoCalDialog) {
    periodoCalDialog.querySelector('.as-pcal-close').onclick = () => periodoCalDialog.close();
    periodoCalDialog.querySelector('[data-pcal-prev]').onclick = () => { mesPCal.setMonth(mesPCal.getMonth() - 1); pintarPeriodoCal(); };
    periodoCalDialog.querySelector('[data-pcal-next]').onclick = () => { mesPCal.setMonth(mesPCal.getMonth() + 1); pintarPeriodoCal(); };
    periodoCalDialog.querySelector('[data-pcal-confirmar]').onclick = () => {
      if (!seleccionPCal) return;
      if (pcalModo === 'inicio') guardarPeriodoAsis({ inicio: seleccionPCal });
      else if (pcalModo === 'fin') guardarPeriodoAsis({ fin: seleccionPCal });
      periodoCalDialog.close();
      pintarPeriodoDialog();
    };
    const btnDelSel = periodoCalDialog.querySelector('[data-pcal-del-sel]');
    btnDelSel.onclick = async () => {
      const lista = [...seleccionDelCal];
      if (!lista.length) return;
      const conReg = lista.filter(f => Object.values(historial[f] || {}).some(Boolean));
      const ok = await pedirConfirmacionAsis(
        'Eliminar fechas seleccionadas',
        conReg.length
          ? `¿Estás seguro que deseas eliminar las ${lista.length} fecha(s) seleccionadas? (${conReg.length} tienen registros de asistencia que también se eliminarán).`
          : `¿Estás seguro que deseas eliminar las ${lista.length} fecha(s) seleccionadas de la planilla?`,
        'Sí, eliminar'
      );
      if (!ok) return;
      btnDelSel.disabled = true;
      btnDelSel.textContent = 'Cargando…';
      try {
        const excl = new Set([...(leerPeriodoAsis().excluidas || []), ...lista]);
        guardarPeriodoAsis({ excluidas: [...excl] });
        if (conReg.length) await borrarRegistrosFechasAsis(conReg);
        seleccionDelCal.clear();
        periodoCalDialog.close();
        pintarPeriodoDialog();
        pintarCalendario();
        pintarMatriz();
        actualizarControles();
      } finally {
        btnDelSel.disabled = false;
      }
    };
  }
  async function aplicarPorcentajeEstudianteAsis(est, fechasLista, objetivo) {
    const lista = fechasLista.length ? fechasLista : [fecha.value || fechaHoy];
    const n = lista.length;
    const { pesos } = leerPeriodoAsis();
    const dias = { ...historial, ...(fecha.value ? { [fecha.value]: marcas } : {}) };
    const marcasActuales = lista.map(d => (dias[d] && dias[d][est.id]) || '');
    const totActual = estados.map(([l]) => marcasActuales.filter(x => x === l).length);
    const pctActual = calcularPorcentajeAsis(totActual, n);
    let marcasNueva = [...marcasActuales];

    if (objetivo > pctActual) {
      // Al aumentar, conservar P y L existentes; mejorar primero F / vacío / A aleatoriamente
      const modificables = [];
      for (let i = 0; i < n; i++) {
        if (marcasNueva[i] !== 'P') modificables.push(i);
      }
      for (let i = modificables.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [modificables[i], modificables[j]] = [modificables[j], modificables[i]];
      }
      // Priorizar F y vacíos antes que A/L
      modificables.sort((ia, ib) => {
        const ord = v => (v === 'F' || v === '') ? 0 : v === 'A' ? 1 : 2;
        return ord(marcasNueva[ia]) - ord(marcasNueva[ib]);
      });
      for (const idx of modificables) {
        const totNow = estados.map(([l]) => marcasNueva.filter(x => x === l).length);
        if (calcularPorcentajeAsis(totNow, n) >= objetivo) break;
        marcasNueva[idx] = 'P';
      }
    } else if (objetivo >= 100) {
      marcasNueva = Array(n).fill('P');
    } else if (objetivo <= 0) {
      marcasNueva = Array(n).fill('F');
    } else {
      let mejorDiff = Infinity;
      let mejorCombo = Array(n).fill('P');
      const sumObjetivo = (objetivo / 100) * n;
      for (let nP = 0; nP <= n; nP++) {
        for (let nA = 0; nA <= n - nP; nA++) {
          for (let nL = 0; nL <= n - nP - nA; nL++) {
            const nF = n - nP - nA - nL;
            const val = nP * (pesos.P / 100) + nA * (pesos.A / 100) + nL * (pesos.L / 100) + nF * (pesos.F / 100);
            const pctCand = Math.round((val / n) * 100);
            const diff = Math.abs(pctCand - objetivo) + Math.abs(val - sumObjetivo) * 0.01;
            if (diff < mejorDiff) {
              mejorDiff = diff;
              mejorCombo = [
                ...Array(nP).fill('P'),
                ...Array(nA).fill('A'),
                ...Array(nL).fill('L'),
                ...Array(nF).fill('F')
              ];
            }
          }
        }
      }
      for (let i = mejorCombo.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [mejorCombo[i], mejorCombo[j]] = [mejorCombo[j], mejorCombo[i]];
      }
      marcasNueva = mejorCombo;
    }

    const envios = [];
    for (let i = 0; i < n; i++) {
      const f = lista[i];
      const estNuevo = marcasNueva[i];
      if (estNuevo === marcasActuales[i]) continue;
      if (f === fecha.value) {
        marcas[est.id] = estNuevo;
        originales[est.id] = estNuevo;
      }
      historial[f] = { ...(historial[f] || {}), [est.id]: estNuevo };
      envios.push(enviarGoogleSheet({
        action: 'guardar-asistencia',
        ...contexto,
        fecha: f,
        cambios: [{ id: est.id, estado: estNuevo }]
      }).catch(() => {}));
    }
    if (cuenta === cuentaCache && contexto) cursosEnMemoria.set(claveCurso(contexto), historial);
    pintarCalendario();
    pintarMatriz();
    actualizarControles();
    if (envios.length) void Promise.all(envios);
  }

  const pctEditDialog = el('.as-pct-edit-dialog');
  async function abrirEditorPorcentaje(est, fechasLista) {
    if (!pctEditDialog || !est) return;
    const lista = fechasLista.length ? fechasLista : [fecha.value || fechaHoy];
    const nomEl = pctEditDialog.querySelector('[data-pct-nombre]');
    const inp = pctEditDialog.querySelector('[data-pct-valor]');
    const btnX = pctEditDialog.querySelector('[data-pct-x]');
    const btnCancel = pctEditDialog.querySelector('[data-pct-cancel]');
    const btnOk = pctEditDialog.querySelector('[data-pct-aplicar]');
    const dias = { ...historial, ...(fecha.value ? { [fecha.value]: marcas } : {}) };
    const totActual = estados.map(([letra]) => lista.filter(d => (dias[d] && dias[d][est.id]) === letra).length);
    const pctActual = calcularPorcentajeAsis(totActual, lista.length);
    if (nomEl) nomEl.textContent = est.nombre;
    if (inp) inp.value = String(pctActual);
    const cerrar = () => { if (pctEditDialog.open) pctEditDialog.close(); };
    if (btnX) btnX.onclick = cerrar;
    if (btnCancel) btnCancel.onclick = cerrar;
    if (btnOk) {
      btnOk.onclick = async () => {
        const objetivo = Math.min(100, Math.max(0, Math.round(Number(inp?.value) || 0)));
        btnOk.disabled = true;
        btnOk.textContent = 'Cargando…';
        try {
          await aplicarPorcentajeEstudianteAsis(est, lista, objetivo);
          cerrar();
        } finally {
          btnOk.disabled = false;
          btnOk.textContent = 'Aplicar porcentaje';
        }
      };
    }
    if (!pctEditDialog.open) pctEditDialog.showModal();
  }

  const btnPeriodoTrig = el('.as-btn-periodo-trigger');
  if (btnPeriodoTrig) btnPeriodoTrig.onclick = abrirConfigPeriodo;

  function pintarCalendarioConfig() {}

  function pintarCalendario() {
    cerrarMenuLongPressCal();
    const cfg = leerPeriodoAsis();
    pintarCalendarioConfig();
    const y = mes.getFullYear(), m = mes.getMonth();
    calendario.querySelector('strong').textContent = mes.toLocaleDateString('es-BO', { month: 'long', year: 'numeric' });
    const dias = calendario.querySelector('.dias');
    dias.replaceChildren();
    for (const nombre of ['L', 'M', 'Mi', 'J', 'V', 'S', 'D']) {
      const s = document.createElement('strong');
      s.textContent = nombre;
      dias.append(s);
    }
    for (let i = 0; i < (mes.getDay() + 6) % 7; i++) dias.append(document.createElement('span'));
    for (let n = 1; n <= new Date(y, m + 1, 0).getDate(); n++) {
      const valor = [y, String(m + 1).padStart(2, '0'), String(n).padStart(2, '0')].join('-');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = n;
      b.setAttribute('aria-pressed', String(valor === seleccionFecha));
      if (historial[valor]) b.classList.add('has-data');
      if (cfg.inicio && valor === cfg.inicio) b.classList.add('is-rango-ini');
      if (cfg.fin && valor === cfg.fin) b.classList.add('is-rango-fin');
      if (valor === fechaHoy) {
        b.classList.add('is-hoy');
        const hoyEl = document.createElement('small');
        hoyEl.textContent = 'HOY';
        b.append(hoyEl);
      }
      let holdTimer = null, longPressed = false;
      b.addEventListener('pointerdown', () => {
        longPressed = false;
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => {
          longPressed = true;
          abrirMenuLongPressCal(b, valor);
        }, 480);
      });
      b.addEventListener('pointerup', () => clearTimeout(holdTimer));
      b.addEventListener('pointerleave', () => clearTimeout(holdTimer));
      b.addEventListener('contextmenu', ev => { ev.preventDefault(); abrirMenuLongPressCal(b, valor); });
      b.onclick = () => {
        if (longPressed) { longPressed = false; return; }
        cerrarMenuLongPressCal();
        seleccionFecha = valor;
        pintarCalendario();
      };
      dias.append(b);
    }
    const primeroCal = (new Date(y, m, 1).getDay() + 6) % 7;
    const totalCal = primeroCal + new Date(y, m + 1, 0).getDate();
    for (let k = totalCal; k < 42; k++) dias.append(document.createElement('span'));
  }

  function abrirCalendario() {
    if (fecha.disabled) return;
    seleccionFecha = fecha.value;
    mes = new Date(seleccionFecha.slice(0, 7) + '-01T12:00:00');
    pintarCalendario();
    calendario.showModal();
    // Propuesta 3 — Agua Densa + Caústica Sutil (optimizada a 60fps con disparo instantáneo en pointerdown)
  const CONFIG_AGUA = {
    velocidad: 4.5,
    anchoOnda: 58,
    amplitudMax: 27,
    distanciaMax: 185,
    tipoPerfil: 'viscoso',
    duracionHundimiento: 340
  };
  const filtroAgua = document.getElementById('filtro-inmersion-c2');
  const feMapaAgua = document.getElementById('fe-mapa-normal');
  const feDespAgua = document.getElementById('fe-desplazamiento');
  const canvasAgua = document.createElement('canvas');
  const ctxAgua = canvasAgua.getContext('2d', { willReadFrequently: true });
  const ESCALA_AGUA = 0.28;
  let ondaAgua = null;
  let superficieAgua = root;

  function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
    const rx = px - cx, ry = py - cy;
    const qx = Math.abs(rx) - (hw - r), qy = Math.abs(ry) - (hh - r);
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
    const len = Math.hypot(ox, oy);
    const dist = len + Math.min(Math.max(qx, qy), 0) - r;
    let nx = 0, ny = 0;
    if (len > 0.0001) { nx = (Math.sign(rx) * ox) / len; ny = (Math.sign(ry) * oy) / len; }
    else if (qx > qy) { nx = Math.sign(rx) || 1; } else { ny = Math.sign(ry) || 1; }
    return { dist, nx, ny };
  }

  function animarAgua() {
    if (!ondaAgua || !superficieAgua || !superficieAgua.isConnected) {
      ondaAgua = null;
      if (feDespAgua) feDespAgua.setAttribute('scale', '0');
      if (superficieAgua) superficieAgua.style.filter = 'none';
      return;
    }
    ondaAgua.dist += CONFIG_AGUA.velocidad;
    const prog = Math.min(1, ondaAgua.dist / CONFIG_AGUA.distanciaMax);
    const amp = CONFIG_AGUA.amplitudMax * Math.min(1, ondaAgua.dist / 14) * Math.pow(1 - prog, 1.65);

    const wM = canvasAgua.width, hM = canvasAgua.height;
    const img = ctxAgua.createImageData(wM, hM);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) { d[i] = 128; d[i + 1] = 128; d[i + 2] = 128; d[i + 3] = 255; }

    const cx = ondaAgua.cx * ESCALA_AGUA, cy = ondaAgua.cy * ESCALA_AGUA;
    const hw = ondaAgua.hw * ESCALA_AGUA, hh = ondaAgua.hh * ESCALA_AGUA;
    const rad = Math.min(ondaAgua.rad * ESCALA_AGUA, hw, hh);
    const dCresta = ondaAgua.dist * ESCALA_AGUA, sigma = (CONFIG_AGUA.anchoOnda * 0.36) * ESCALA_AGUA;
    const corte = sigma * 3.1;

    const minX = Math.max(0, Math.floor(cx - hw - dCresta - corte - 2));
    const maxX = Math.min(wM - 1, Math.ceil(cx + hw + dCresta + corte + 2));
    const minY = Math.max(0, Math.floor(cy - hh - dCresta - corte - 2));
    const maxY = Math.min(hM - 1, Math.ceil(cy + hh + dCresta + corte + 2));

    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const { dist, nx, ny } = sdRoundedBox(px, py, cx, cy, hw, hh, rad);
        if (dist > -2 && Math.abs(dist - dCresta) <= corte) {
          const masc = dist >= 3 ? 1 : (dist + 2) / 5;
          const u = (dist - dCresta) / sigma;
          const g = Math.exp(-0.5 * u * u);
          const perf = CONFIG_AGUA.tipoPerfil === 'laminar'
            ? (-u * 1.15 + 0.35 * (1 - u * u)) * g
            : -u * 1.35 * g;
          const idx = (py * wM + px) * 4;
          d[idx] = Math.max(0, Math.min(255, Math.round(128 + nx * perf * masc * 127)));
          d[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + ny * perf * masc * 127)));
        }
      }
    }

    ctxAgua.putImageData(img, 0, 0);
    feMapaAgua.setAttribute('href', canvasAgua.toDataURL('image/png'));
    feDespAgua.setAttribute('scale', amp.toFixed(2));
    if (amp > 0.05) superficieAgua.style.filter = 'url(#filtro-inmersion-c2)';

    if (prog < 1 && amp > 0.12) requestAnimationFrame(animarAgua);
    else { ondaAgua = null; feDespAgua.setAttribute('scale', '0'); superficieAgua.style.filter = 'none'; }
  }

  function dispararAgua(btn) {
    if (!btn || window.innerWidth <= 900 || reduceMotion() || !filtroAgua || !feMapaAgua || !feDespAgua) return;
    if (superficieAgua) superficieAgua.style.filter = 'none';
    superficieAgua = btn.closest('dialog[open]') || (btn.closest('#docente-stage-topbar, #admin-stage-topbar') ? (panelActivo || root) : root) || root;

    btn.classList.remove('sumergido');
    void btn.offsetWidth;
    btn.classList.add('sumergido');
    setTimeout(() => btn.classList.remove('sumergido'), CONFIG_AGUA.duracionHundimiento);

    const w = Math.max(1, superficieAgua.offsetWidth), h = Math.max(1, superficieAgua.offsetHeight);
    filtroAgua.setAttribute('width', w); filtroAgua.setAttribute('height', h);
    feMapaAgua.setAttribute('width', w); feMapaAgua.setAttribute('height', h);
    canvasAgua.width = Math.max(1, Math.floor(w * ESCALA_AGUA));
    canvasAgua.height = Math.max(1, Math.floor(h * ESCALA_AGUA));

    const rSup = superficieAgua.getBoundingClientRect();
    const rBtn = btn.getBoundingClientRect();
    ondaAgua = {
      cx: (rBtn.left - rSup.left) + rBtn.width * 0.5,
      cy: (rBtn.top - rSup.top) + rBtn.height * 0.5,
      hw: rBtn.width * 0.5, hh: rBtn.height * 0.5,
      rad: parseFloat(getComputedStyle(btn).borderTopLeftRadius) || 16,
      dist: 0
    };
    requestAnimationFrame(animarAgua);
  }

  document.addEventListener('pointerdown', ev => {
    if (!root.isConnected) return;
    const btn = ev.target?.closest?.('.btn-liquido');
    if (btn && !btn.disabled) dispararAgua(btn);
  }, { capture: true, passive: true });

  if (!reduceMotion() && window.gsap) {
      window.gsap.fromTo(calendario, { opacity: 0, scale: 0.94, y: 8 }, { opacity: 1, scale: 1, y: 0, duration: 0.22, ease: 'back.out(1.4)', clearProps: 'transform,opacity' });
    }
  }

  el('.fecha-larga').onclick = abrirCalendario;
  el('.as-prev-day').onclick = () => { if (!ocupado && fecha.value) cambiarFecha(desplazarIso(fecha.value, -1)); };
  el('.as-next-day').onclick = () => { if (!ocupado && fecha.value) cambiarFecha(desplazarIso(fecha.value, 1)); };
  el('.as-today-jump').onclick = () => { if (!ocupado) cambiarFecha(fechaHoy); };
  calendario.querySelector('.as-cal-close').onclick = () => calendario.close();
  calendario.querySelectorAll('.as-cal-nav').forEach((b, i) => b.onclick = () => { mes.setMonth(mes.getMonth() + (i ? 1 : -1)); pintarCalendario(); });
  calendario.querySelector('.as-cal-hoy').onclick = () => {
    seleccionFecha = fechaHoy;
    mes = new Date(fechaHoy.slice(0, 7) + '-01T12:00:00');
    pintarCalendario();
  };
  calendario.querySelector('.aceptar').onclick = () => { calendario.close(); cambiarFecha(seleccionFecha); };

  function vigilar(selector, accion) {
    selector.onchange = () => {
      const nuevo = selector.value;
      if (contexto && cambios().length) {
        selector.value = selector === nivel ? contexto.nivel : selector === paralelo ? contexto.paralelo :
          cursos.findIndex(a => a.areaKey === contexto.areaKey && a.nivel === contexto.nivel && a.moduloCodigo === contexto.modulo);
      }
      protegido(() => { selector.value = nuevo; accion(); });
    };
  }

  async function imprimirEstudianteIndividual(est, cursoObj, diasObj, descargar = false) {
    if (exportando || !est) return;
    exportando = true;
    const frame = document.createElement('iframe');
    frame.title = 'Reporte individual de asistencia';
    frame.style.cssText = 'position:fixed;left:-15000px;top:0;width:191.9mm;height:259.4mm;border:0;pointer-events:none';
    document.body.append(frame);
    const w = frame.contentWindow;
    const fechas = Object.keys(diasObj || {}).sort();
    const totales = estados.map(([letra]) => fechas.filter(d => diasObj[d]?.[est.id] === letra).length);
    const diasTrab = totales[0] + totales[1];
    const pct = fechas.length ? Math.round((diasTrab / fechas.length) * 100) : 0;
    const modInfo = cursoObj || cursos[modulo.value] || {};
    const nombresEst = { P: 'Presente', A: 'Atraso', F: 'Falta', L: 'Licencia' };
    const dosCols = fechas.length > 22;
    const estilosInd = `@page{size:letter portrait;margin:10mm 12mm}*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}body{font:9pt Arial;color:#0f172a;margin:0}section{width:191.9mm;background:#fff}h2.est-titulo{margin:6px 0 4px;font-size:10pt;color:#063b17}.est-meta{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:6px 0 8px}.est-box{border:0.8pt solid #94a3b8;border-radius:6pt;padding:4px 6px;text-align:center}.est-box strong{display:block;font-size:10.5pt}.est-box span{font-size:7pt;color:#475569;text-transform:uppercase}.est-cols{display:grid;grid-template-columns:${dosCols ? '1fr 1fr' : '1fr'};gap:6px;align-items:start}table{width:100%;border-collapse:separate;border-spacing:1.5pt;font-size:${dosCols ? '7.2pt' : '8.2pt'}}th,td{border:0.7pt solid #94a3b8;border-radius:4pt;padding:${dosCols ? '2.2pt 3.5pt' : '3.2pt 5pt'};text-align:center}td.est-dia,td.est-mes{text-align:left;text-transform:capitalize}th{background:#063b17;color:#fff;font-weight:700}tbody tr:nth-child(odd) td{background:#ffffff;font-weight:400}tbody tr:nth-child(even) td{background:#eef6f0;font-weight:700}.est-firma-docente{display:flex;justify-content:center;margin-top:12mm;text-align:center}.est-firma-docente .calif-print-signature-box{width:46%}.calif-print-sello{height:15mm!important;max-height:18mm!important}.calif-print-nombre{border-top:1pt solid #0f172a;padding-top:2pt;font-weight:700;font-size:8pt}.calif-print-cargo,.calif-print-detalle{font-size:7pt;color:#475569;margin:0}`;
    const construirFilas = (lista, offset) => lista.map((d, idx) => {
      const dt = new Date(d + 'T12:00:00');
      const diaNom = cap(dt.toLocaleDateString('es-BO', { weekday: 'long' }));
      const diaNum = String(dt.getDate()).padStart(2, '0');
      const mesNom = cap(dt.toLocaleDateString('es-BO', { month: 'long' }));
      const anio = dt.getFullYear();
      const cod = diasObj[d]?.[est.id] || '';
      return `<tr><td>${offset + idx + 1}</td><td class="est-dia">${diaNom}</td><td>${diaNum}</td><td class="est-mes">${mesNom}</td><td>${anio}</td><td>${nombresEst[cod] || 'Sin registro'}</td></tr>`;
    }).join('');
    const renderTabla = (lista, offset) => `<table><thead><tr><th>N°</th><th>Día</th><th>N° Día</th><th>Mes</th><th>Año</th><th>Estado</th></tr></thead><tbody>${construirFilas(lista, offset)}</tbody></table>`;
    const mitad = Math.ceil(fechas.length / 2);
    const tablasHtml = !fechas.length
      ? `<table><thead><tr><th>N°</th><th>Día</th><th>N° Día</th><th>Mes</th><th>Año</th><th>Estado</th></tr></thead><tbody><tr><td colspan="6" style="color:#64748b">Sin fechas registradas en este módulo.</td></tr></tbody></table>`
      : dosCols
        ? `<div class="est-cols">${renderTabla(fechas.slice(0, mitad), 0)}${renderTabla(fechas.slice(mitad), mitad)}</div>`
        : `<div class="est-cols">${renderTabla(fechas, 0)}</div>`;
    const cab = cabeceraRegistro({ ...modInfo, modulo: modInfo.moduloNombre || '', gestion, semestre, paralelo: paralelo.value || contexto.paralelo }, 'REPORTE INDIVIDUAL DE ASISTENCIA', 'PARTICIPANTE —');
    const tmpFirma = document.createElement('div');
    tmpFirma.innerHTML = firmasRegistro(modInfo);
    const docenteBox = tmpFirma.querySelector('.calif-print-signature-box')?.outerHTML || '';
    w.document.write(`<!doctype html><meta charset="utf-8"><title>Asistencia - ${est.nombre}</title><style>${estilosInd}</style><body><section>${cab}<h2 class="est-titulo">Participante: ${est.nombre} · Asistencia: ${pct}% (${diasTrab}/${fechas.length} días)</h2><div class="est-meta"><div class="est-box"><strong>${totales[0]}</strong><span>Presentes</span></div><div class="est-box"><strong>${totales[1]}</strong><span>Atrasos</span></div><div class="est-box"><strong>${totales[2]}</strong><span>Faltas</span></div><div class="est-box"><strong>${totales[3]}</strong><span>Licencias</span></div></div>${tablasHtml}<div class="est-firma-docente">${docenteBox}</div></section></body>`);
    w.document.close();
    try {
      studentSheet?.classList.add('as-generating');
      if (descargar) {
        window.actualizarProgresoCeaPrint?.(1, 1);
        const hojas = await prepararHojasAsistencia(w.document, 'portrait');
        const pdf = await crearPdfAsistencia(hojas, 'portrait');
        const blob = pdf.output('blob');
        const modsDelNivel = cursos.filter(c => c.nivel === (modInfo.nivel || nivel.value));
        const posEnNivel = modsDelNivel.findIndex(c => c.moduloCodigo === modInfo.moduloCodigo && c.areaKey === modInfo.areaKey);
        const numModNivel = posEnNivel >= 0 ? String(posEnNivel + 1) : '1';
        const modLimpio = nombreSinPrefijoModulo(modInfo.moduloNombre || '');
        const modEtiqueta = modLimpio ? `Mod ${numModNivel} - ${modLimpio}` : `Mod ${numModNivel}`;
        const nivelArchivo = modInfo.nivel || nivel.value || '';
        const nombreArchivo = ['Asistencia', est.nombre, nivelArchivo, modEtiqueta, gestion].filter(Boolean).join(' - ').replace(/[^\p{L}\p{N} ._-]/gu, '') + '.pdf';
        const resumenWhatsApp = `Reporte de Asistencia\nParticipante: ${est.nombre}\n${modInfo.nivel ? `Nivel: ${modInfo.nivel}\n` : ''}Módulo: ${modEtiqueta}\nAsistencia: ${pct}% (${diasTrab}/${fechas.length} días)\nPresentes: ${totales[0]} · Atrasos: ${totales[1]} · Faltas: ${totales[2]} · Licencias: ${totales[3]}`;
        frame.remove();
        window.limpiarCeaPrintFx?.();
        if (typeof window.presentarPdfListoCEA === 'function') {
          window.presentarPdfListoCEA(blob, nombreArchivo, { titulo: `Asistencia - ${est.nombre}`, texto: resumenWhatsApp });
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = url; a.download = nombreArchivo;
          document.body.append(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        }
      } else {
        await window.paginarHojasAsistencia(w.document);
        w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), { once: true });
        setTimeout(() => { if (frame.isConnected) frame.remove(); }, 120000);
        w.focus();
        w.print();
      }
    } catch (error) {
      frame.remove();
      el('.as-status-row small').textContent = 'No se pudo generar el reporte del estudiante. ' + (error.message || '');
    } finally {
      studentSheet?.classList.remove('as-generating');
      exportando = false;
      window.limpiarCeaPrintFx?.();
    }
  }

  let exportando = false;
  async function imprimir(todos, descargar = false) {
    if (exportando) return;
    exportando = true;
    el('.as-status-row small').textContent = descargar ? 'Preparando PDF…' : 'Preparando impresión…';
    const frame = document.createElement('iframe');
    frame.title = 'Documento de asistencia';
    frame.style.cssText = 'position:fixed;left:-15000px;top:0;width:261.4mm;height:199.9mm;border:0;pointer-events:none';
    document.body.append(frame);
    const w = frame.contentWindow;
    const actual = cursos[modulo.value], curso = { ...contexto };
    const lista = todos ? cursos.filter(a => a.areaKey === actual.areaKey && a.nivel === actual.nivel) : [actual];
    const roster = filtroEstado !== 'TODOS' ? alumnos.filter(coincideFiltros) : alumnos.slice(), diasActuales = { ...historial };
    if (Object.keys(marcas).length || historial[curso.fecha]) diasActuales[curso.fecha] = { ...marcas };
    const medidor = document.createElement('canvas').getContext('2d');
    medidor.font = 'bold 8pt Arial';
    const anchoNombrePx = (() => {
      let max = medidor.measureText('Apellidos y nombres').width;
      for (const est of roster) max = Math.max(max, medidor.measureText(est.nombre || '').width);
      return Math.min(280, Math.max(115, Math.ceil(max) + 12));
    })();
    const ANCHO_HOJA_MM = 261.4, ANCHO_NUM_MM = 7;
    const anchoNombreMm = +(anchoNombrePx * 25.4 / 96).toFixed(2);
    const anchoRestanteMm = ANCHO_HOJA_MM - ANCHO_NUM_MM - anchoNombreMm;
    const capacidad = Math.max(10, Math.floor(anchoRestanteMm / 5.5) - 5);
    const estilosDoc = `@page{size:letter landscape;margin:8mm 9mm}*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}:host,body{font:9pt Arial;color:black;margin:0}section{display:flow-root;width:261.4mm;background:white}section+section{break-before:page;page-break-before:always}table{border-collapse:separate;border-spacing:0;width:100%;table-layout:fixed;margin-top:4pt;font-size:8pt}td,th{border:0.6pt solid #acc3b2;border-radius:3pt;padding:1.4pt 2pt;text-align:center;overflow:hidden}th:nth-child(2),td:nth-child(2){text-align:left;overflow-wrap:break-word;padding:1.4pt 3pt}thead{display:table-header-group}th{background:#f1f7f2}th.mes{text-transform:capitalize;color:black;white-space:nowrap}.firmas{display:flex;justify-content:space-around;break-inside:avoid;padding-top:15mm}.firmas span{width:32%;border-top:1px solid #335640;text-align:center;padding-top:3pt;font-weight:bold}th.semana,th.semana .rotar-wrap,th.semana span{background:#17603a;color:white!important}tr:nth-child(even) td{background:#e4f1e7;font-weight:bold}tr{break-inside:avoid}section .calif-print-header *{color:#334155!important}section .calif-print-header h1{color:#063b17!important}section .calif-print-header div:nth-child(2)>div:first-of-type{color:#0c5825!important}section .calif-print-meta-grid{color:#000000!important}section .calif-print-meta-grid strong{color:#063b17!important;font-weight:700!important}.dia-vertical{padding:2pt 0;vertical-align:middle}.resumen-vertical{padding:2pt 0;vertical-align:middle}.rotar-wrap{display:flex;align-items:center;justify-content:center;width:100%;height:50pt;margin:0 auto;overflow:visible}.resumen-vertical .rotar-wrap{height:72pt}.rotar-wrap span{display:inline-block;white-space:nowrap;transform:rotate(-90deg);transform-origin:center center;line-height:12pt;font-size:7.5pt}.calif-print-signatures{display:flex;justify-content:space-around;break-inside:avoid;text-align:center;margin-top:1mm}.calif-print-signature-box{width:38%}.calif-print-sello{height:16mm!important;max-height:20mm!important}.calif-print-nombre{width:fit-content;max-width:100%;margin:0 auto;border-top:1pt solid;padding-top:1pt;font-weight:bold;font-size:7pt;line-height:1}.calif-print-cargo,.calif-print-detalle{font-size:6.2pt;line-height:1;margin:0;padding:0;color:#475569}.calif-print-cargo{font-weight:bold}`;
    w.document.write('<!doctype html><meta charset="utf-8"><title>Registro de asistencia</title><style>' + estilosDoc + '</style><body>Preparando registro…</body>');
    w.document.close();
    try {
      const informes = w.document.createDocumentFragment();
      const resumenTitulos = [...estados.map(e => e[2]), 'Días trabajados'];
      for (let mIdx = 0; mIdx < lista.length; mIdx++) {
        const a = lista[mIdx];
        const dias = a === actual ? diasActuales : historialLocal({ ...curso, modulo: a.moduloCodigo }) || (await enviarGoogleSheet({ action: 'obtener-asistencia', ...curso, modulo: a.moduloCodigo, historial: true })).historial;
        const fechas = Object.keys(dias).sort();
        for (let inicio = 0; inicio < Math.max(1, fechas.length); inicio += capacidad) {
          const bloque = fechas.slice(inicio, inicio + capacidad);
          const totalColsRestantes = Math.max(1, bloque.length) + 5;
          const anchoColMm = +(anchoRestanteMm / totalColsRestantes).toFixed(3);
          const anchoColPx = anchoColMm * 96 / 25.4;
          const mesesGrupos = [];
          const diasMeta = fechasRegistro(fechas, inicio, inicio + capacidad);
          for (const d of diasMeta) {
            const ult = mesesGrupos[mesesGrupos.length - 1];
            if (!ult || ult.mes !== d.mes) mesesGrupos.push({ mes: d.mes, nombreCorto: d.nombreMes, nombreCompleto: d.nombreMesLargo, span: 1 });
            else ult.span++;
          }

          const filasPorPagina = Math.max(1, roster.length);
          for (let desde = 0; desde < Math.max(1, roster.length); desde += filasPorPagina) {
            const pagina = w.document.createElement('section');
            pagina.innerHTML = cabeceraRegistro({ ...a, modulo: a.moduloNombre, gestion, semestre, paralelo: curso.paralelo }, 'REGISTRO DE ASISTENCIA', 'ASISTENCIA POR MÓDULO —').replace(/FECHA DE EMISI[ÓO]N:/gi, 'FECHA:');
            const tabla = w.document.createElement('table'), head = tabla.createTHead();
            const colgroup = w.document.createElement('colgroup');
            const c1 = w.document.createElement('col'); c1.style.width = ANCHO_NUM_MM + 'mm';
            const c2 = w.document.createElement('col'); c2.style.width = anchoNombreMm + 'mm';
            colgroup.append(c1, c2);
            for (let k = 0; k < bloque.length + 5; k++) {
              const ck = w.document.createElement('col'); ck.style.width = anchoColMm + 'mm';
              colgroup.append(ck);
            }
            tabla.append(colgroup);
            const meses = head.insertRow(), numeros = head.insertRow(), diasSemana = head.insertRow();
            function titulo(fila, texto, clase = '', alto = 1) {
              const celda = w.document.createElement('th');
              celda.textContent = texto; celda.className = clase; celda.rowSpan = alto;
              fila.append(celda); return celda;
            }
            function crearRotado(celda, texto) {
              const wrap = w.document.createElement('div'); wrap.className = 'rotar-wrap';
              const span = w.document.createElement('span'); span.textContent = texto;
              wrap.append(span); celda.append(wrap);
            }
            titulo(meses, 'N.º', '', 3); titulo(meses, 'Apellidos y nombres', '', 3);
            for (const g of mesesGrupos) {
              const cabeCompleto = medidor.measureText(g.nombreCompleto).width <= (g.span * anchoColPx - 8);
              const encabezadoMes = titulo(meses, cabeCompleto ? g.nombreCompleto : g.nombreCorto, 'mes');
              encabezadoMes.colSpan = g.span;
            }
            diasMeta.forEach(({ numero, nombreDia, primera }) => {
              titulo(numeros, numero);
              const diaCelda = titulo(diasSemana, '', 'dia-vertical' + (primera ? ' semana' : ''));
              crearRotado(diaCelda, nombreDia);
            });
            resumenTitulos.forEach(v => {
              const celda = titulo(meses, '', 'dia-vertical resumen-vertical', 3);
              crearRotado(celda, v);
            });
            const body = tabla.createTBody();
            roster.slice(desde, desde + filasPorPagina).forEach((est, i) => {
              const fila = body.insertRow(), totales = estados.map(([v]) => fechas.filter(d => dias[d][est.id] === v).length);
              const celdasValores = [...bloque.map(d => dias[d][est.id] || ''), ...totales, totales[0] + totales[1]];
              [desde + i + 1, est.nombre, ...celdasValores].forEach(v => fila.insertCell().textContent = v);
            });
            pagina.append(tabla);
            if (inicio + bloque.length >= fechas.length && desde + filasPorPagina >= roster.length) {
              pagina.insertAdjacentHTML('beforeend', firmasRegistro(a));
            }
            informes.append(pagina);
          }
        }
      }
      w.document.body.replaceChildren(informes);
      if (descargar) {
        const hojas = await prepararHojasAsistencia(w.document, 'landscape', (act, tot) => {
          window.actualizarProgresoCeaPrint?.(act, tot);
        });
        const pdf = await crearPdfAsistencia(hojas);
        const blob = pdf.output('blob');
        const nombreArchivo = ['Asistencia', curso.nivel, todos ? 'Todos los módulos' : actual.moduloNombre, curso.paralelo, gestion].join(' - ').replace(/[^\p{L}\p{N} ._-]/gu, '') + '.pdf';
        frame.remove();
        window.limpiarCeaPrintFx?.();
        if (typeof window.presentarPdfListoCEA === 'function') {
          window.presentarPdfListoCEA(blob, nombreArchivo);
        } else {
          const url = URL.createObjectURL(blob);
          const enlace = document.createElement('a');
          enlace.href = url;
          enlace.download = nombreArchivo;
          document.body.append(enlace); enlace.click(); enlace.remove();
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        }
        el('.as-status-row small').textContent = 'PDF listo.';
      } else {
        await window.paginarHojasAsistencia(w.document);
        w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), { once: true });
        setTimeout(() => { if (frame.isConnected) frame.remove(); }, 120000);
        w.focus();
        w.print();
        el('.as-status-row small').textContent = '';
      }
    } catch (error) {
      frame.remove();
      el('.as-status-row small').textContent = 'No se pudo preparar el registro. ' + (error.message || 'Vuelve a intentar.');
    } finally {
      exportando = false;
      window.limpiarCeaPrintFx?.();
    }
  }

  // Controles de búsqueda, vista, densidad y acciones
  const searchInput = el('.as-search-input');
  const searchClear = el('.as-search-clear');
  searchInput.oninput = () => {
    filtroBusqueda = searchInput.value.trim();
    if (!pantallaMovil.matches) searchClear.hidden = !filtroBusqueda;
    aplicarFiltrosDOM();
  };
  searchInput.addEventListener('keydown', ev => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      searchInput.blur();
    }
  });
  searchInput.addEventListener('search', () => { searchInput.blur(); });
  searchClear.onclick = () => {
    searchInput.value = '';
    filtroBusqueda = '';
    aplicarFiltrosDOM();
    if (pantallaMovil.matches && root.classList.contains('as-show-search')) {
      cerrarBusquedaMovil();
    } else {
      searchClear.hidden = true;
      searchInput.focus();
    }
  };

  root.querySelectorAll('[data-set-vista]').forEach(btn => {
    btn.onclick = () => {
      vistaDesktop = btn.dataset.setVista;
      localStorage.setItem('cea_asis_vista', vistaDesktop);
      root.dataset.vista = vistaDesktop;
      if (vistaDesktop === 'matriz' && !pantallaMovil.matches) { pintarMatriz(); aplicarFiltrosDOM(); }
      root.querySelectorAll('[data-set-vista]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    };
  });

  const botonesDensidad = root.querySelectorAll('[data-set-densidad]');
  botonesDensidad.forEach(boton => {
    boton.onclick = () => {
      if (densidad === boton.dataset.setDensidad) return;
      densidad = boton.dataset.setDensidad;
      localStorage.setItem('cea_asis_densidad', densidad);
      root.dataset.densidad = densidad;
      if (vistaDesktop === 'matriz' && !pantallaMovil.matches) {
        pintarMatriz();
        aplicarFiltrosDOM();
      }
      botonesDensidad.forEach(opcion => opcion.setAttribute('aria-pressed', String(opcion === boton)));
    };
  });

  el('.as-discard-btn').onclick = async ev => {
    if (ocupado || !cambios().length) return;
    const btn = ev.currentTarget;
    if (pantallaMovil.matches) {
      const ok = await pedirConfirmacionAsis('Descartar cambios', '¿Seguro que quieres descartar los cambios?', 'Sí');
      if (!ok) return;
    }
    borradores.delete(claveBorrador());
    marcas = { ...originales };
    window.ceaSaveFx?.descartar(btn);
    pintar();
  };

  // Atajos de teclado en escritorio (P/A/F/L y flechas)
  root.addEventListener('keydown', e => {
    if (ocupado || !alumnos.length) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const key = e.key.toUpperCase();
    const mapKey = { P: 'P', '1': 'P', A: 'A', '2': 'A', F: 'F', '3': 'F', L: 'L', '4': 'L' };
    if (mapKey[key] && seleccionado) {
      e.preventDefault();
      const visibles = alumnos.filter(coincideFiltros);
      const idx = visibles.findIndex(a => a.id === seleccionado);
      marcar([{ id: seleccionado, estado: mapKey[key] }]);
      if (idx >= 0 && idx + 1 < visibles.length) {
        seleccionado = visibles[idx + 1].id;
        const par = filas.get(seleccionado);
        root.querySelector('.matriz tbody .elegida')?.classList.remove('elegida');
        par?.escritorio?.classList.add('elegida');
      }
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const visibles = alumnos.filter(coincideFiltros);
      if (!visibles.length) return;
      e.preventDefault();
      const idx = visibles.findIndex(a => a.id === seleccionado);
      const nextIdx = e.key === 'ArrowDown'
        ? Math.min(visibles.length - 1, idx + 1)
        : Math.max(0, (idx < 0 ? 0 : idx - 1));
      seleccionado = visibles[nextIdx].id;
      root.querySelector('.matriz tbody .elegida')?.classList.remove('elegida');
      filas.get(seleccionado)?.escritorio?.classList.add('elegida');
    }
  });

  const abrirPdf = ev => opcionesDialogo('Guardar PDF', [
    ['PDF · Este módulo', () => imprimir(false, true), 'pdf-red', 'pdf', false],
    ['PDF · Todos los módulos', () => imprimir(true, true), 'pdf-red', 'pdf', true]
  ], ev?.currentTarget, false);
  const abrirImprimir = ev => opcionesDialogo('Imprimir Asistencia', [
    ['Imprimir este módulo', () => imprimir(false), 'print-blue', 'imprimir', false],
    ['Imprimir todos los módulos', () => imprimir(true), 'print-blue', 'imprimir', true]
  ], ev?.currentTarget, false);
  const abrirImprimirMovil = ev => opcionesDialogo('Guardar PDF', [
    ['PDF · Este módulo', () => imprimir(false, true), 'pdf-red', 'pdf', false],
    ['PDF · Todos los módulos', () => imprimir(true, true), 'pdf-red', 'pdf', true]
  ], ev?.currentTarget, false);

  const mobSearchBtn = el('.as-mob-search');
  const searchBoxEl = el('.as-search-box');
  const dateBarEl = el('.as-date-bar');
  const toolbarEl = el('.as-toolbar');
  let searchTimer = 0;
  function cerrarBusquedaMovil() {
    clearTimeout(searchTimer);
    searchInput?.blur();
    root.classList.remove('as-show-search');
    mobSearchBtn?.setAttribute('aria-expanded', 'false');
    if (searchBoxEl && toolbarEl && searchBoxEl.parentElement !== toolbarEl) {
      toolbarEl.prepend(searchBoxEl);
    }
  }
  function reiniciarTimerBusqueda() {
    clearTimeout(searchTimer);
    if (!root.classList.contains('as-show-search')) return;
    searchTimer = setTimeout(() => {
      if (!searchInput.value.trim()) cerrarBusquedaMovil();
    }, 20000);
  }
  if (searchBoxEl) {
    for (const evName of ['input', 'keydown', 'pointerdown', 'focusin']) {
      searchBoxEl.addEventListener(evName, reiniciarTimerBusqueda);
    }
  }
    if (mobSearchBtn) {
    mobSearchBtn.onclick = () => {
      const open = !root.classList.contains('as-show-search');
      if (open) {
        if (searchBoxEl && dateBarEl) dateBarEl.insertBefore(searchBoxEl, dateBarEl.querySelector('.as-mobile-actions'));
        root.classList.add('as-show-search');
        searchClear.hidden = false;
        mobSearchBtn.setAttribute('aria-expanded', 'true');
        reiniciarTimerBusqueda();
        setTimeout(() => searchInput.focus(), 60);
      } else {
        cerrarBusquedaMovil();
      }
    };
  }

  el('.pdf').onclick = abrirPdf;
  el('.as-btn-print-trigger').onclick = abrirImprimir;
  el('.mob-print').onclick = abrirImprimirMovil;
  root.querySelectorAll('.guardar').forEach(b => b.onclick = ev => guardar(cambios(), ev.currentTarget));

  const moverTablaOFecha = dir => {
    const mEl = el('.matriz');
    const maxScroll = Math.max(0, mEl.scrollWidth - mEl.clientWidth);
    if (maxScroll > 4) {
      const enInicio = dir < 0 && mEl.scrollLeft <= 2;
      const enFin = dir > 0 && mEl.scrollLeft >= maxScroll - 2;
      if (!enInicio && !enFin) {
        mEl.scrollBy({ left: dir * 240, behavior: 'smooth' });
        return;
      }
    }
    if (!ocupado && fecha.value) cambiarFecha(desplazarIso(fecha.value, dir));
  };
  el('.as-hscroll-left').onclick = () => moverTablaOFecha(-1);
  el('.as-hscroll-right').onclick = () => moverTablaOFecha(1);

  function sincronizarSelectsTopbarAsis() {
    const tpl = root.querySelector('template.calif-acciones-superiores')?.content;
    const aplicarEn = scope => {
      if (!scope) return;
      const tCar = scope.querySelector('.asis-top-carrera');
      const tNiv = scope.querySelector('.asis-top-nivel');
      const tPar = scope.querySelector('.asis-top-paralelo');
      const tMod = scope.querySelector('.asis-top-modulo');
      if (tCar) {
        if (esModoDirectorAsis && (tieneMultiplesAreas || tieneOptGeneral)) {
          tCar.innerHTML = htmlOpcionesAreasAsis();
          tCar.style.display = '';
          tCar.hidden = false;
          tCar.value = areaActiva;
          tCar.onchange = () => {
            if (tCar.value === '__general__' && tieneOptGeneral) {
              opts.onVolverDashboard();
              return;
            }
            areaActiva = tCar.value;
            if (carreraSel) carreraSel.value = areaActiva;
            poblarNivelesPorArea();
            elegirNivel();
            sincronizarSelectsTopbarAsis();
          };
        } else {
          tCar.style.display = 'none';
          tCar.hidden = true;
        }
      }
      if (tNiv) {
        tNiv.innerHTML = nivel.innerHTML;
        tNiv.value = nivel.value;
        tNiv.onchange = () => { nivel.value = tNiv.value; nivel.dispatchEvent(new Event('change')); };
      }
      if (tPar) {
        tPar.innerHTML = [...paralelo.options].map(o => `<option value="${o.value}" ${o.selected ? 'selected' : ''}>Paralelo "${o.textContent}"</option>`).join('');
        tPar.style.display = paralelo.options.length > 1 ? '' : 'none';
        tPar.value = paralelo.value;
        tPar.onchange = () => { paralelo.value = tPar.value; paralelo.dispatchEvent(new Event('change')); };
      }
      if (tMod) {
        tMod.innerHTML = [...modulo.options].map(o => `<option value="${o.value}" ${o.selected ? 'selected' : ''}>${o.dataset.fullText || o.textContent}</option>`).join('');
        tMod.value = modulo.value;
        tMod.onchange = () => { modulo.value = tMod.value; modulo.dispatchEvent(new Event('change')); };
      }
    };
    aplicarEn(tpl);
    window.refrescarTopbarCalif?.();
    aplicarEn(getTopbar());
    if (topbarId === 'admin-stage-topbar') {
      const topTitle = document.getElementById('admin-topbar-title');
      const topSub = document.getElementById('admin-topbar-subtitle');
      const cursoAct = cursos[Number(modulo.value)] || cursos.find(a => a.areaKey === areaActiva && a.nivel === nivel.value) || cursos[0];
      const esHumAct = cursoAct?.tipo === 'humanistica';
      const nomArea = formatoAreaNom(cursoAct?.carrera || areaActiva || '');
      const nomMod = modulo.selectedOptions?.[0]?.dataset.fullText || modulo.selectedOptions?.[0]?.textContent || cursoAct?.moduloNombre || '';
      if (topTitle) topTitle.textContent = esHumAct ? 'REGISTRO DE ASISTENCIA — HUMANÍSTICA' : 'REGISTRO DE ASISTENCIA — TÉCNICA TECNOLÓGICA';
      if (topSub) topSub.textContent = [nomArea, nivel.value, paralelo.value ? `Paralelo "${paralelo.value}"` : '', nomMod].filter(Boolean).join(' · ');
    }
  }

  vigilar(nivel, () => { elegirNivel(); sincronizarSelectsTopbarAsis(); });
  vigilar(modulo, () => { opciones(); sincronizarSelectsTopbarAsis(); });
  vigilar(paralelo, () => { cargar(); sincronizarSelectsTopbarAsis(); });

  function cambiarDisposicion() {
    if (!root.isConnected) {
      limpiarDisposicionAsistencia?.();
      return;
    }
    pintarMatriz();
    aplicarFiltrosDOM();
    actualizarControles();
  }
  pantallaMovil.addEventListener('change', cambiarDisposicion);
  limpiarDisposicionAsistencia = () => pantallaMovil.removeEventListener('change', cambiarDisposicion);

  elegirNivel();
  sincronizarSelectsTopbarAsis();
  setTimeout(() => { sincronizarSelectsTopbarAsis(); actualizarControles(); }, 0);

  // Propuesta 3 — Agua Densa + Caústica Sutil (optimizada a 60fps con disparo instantáneo en pointerdown)
  const CONFIG_AGUA = {
    velocidad: 4.5,
    anchoOnda: 58,
    amplitudMax: 27,
    distanciaMax: 185,
    tipoPerfil: 'viscoso',
    duracionHundimiento: 340
  };
  const filtroAgua = document.getElementById('filtro-inmersion-c2');
  const feMapaAgua = document.getElementById('fe-mapa-normal');
  const feDespAgua = document.getElementById('fe-desplazamiento');
  const canvasAgua = document.createElement('canvas');
  const ctxAgua = canvasAgua.getContext('2d', { willReadFrequently: true });
  const ESCALA_AGUA = 0.28;
  let ondaAgua = null;
  let superficieAgua = root;

  function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
    const rx = px - cx, ry = py - cy;
    const qx = Math.abs(rx) - (hw - r), qy = Math.abs(ry) - (hh - r);
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
    const len = Math.hypot(ox, oy);
    const dist = len + Math.min(Math.max(qx, qy), 0) - r;
    let nx = 0, ny = 0;
    if (len > 0.0001) { nx = (Math.sign(rx) * ox) / len; ny = (Math.sign(ry) * oy) / len; }
    else if (qx > qy) { nx = Math.sign(rx) || 1; } else { ny = Math.sign(ry) || 1; }
    return { dist, nx, ny };
  }

  function animarAgua() {
    if (!ondaAgua || !superficieAgua || !superficieAgua.isConnected) {
      ondaAgua = null;
      if (feDespAgua) feDespAgua.setAttribute('scale', '0');
      if (superficieAgua) superficieAgua.style.filter = 'none';
      return;
    }
    ondaAgua.dist += CONFIG_AGUA.velocidad;
    const prog = Math.min(1, ondaAgua.dist / CONFIG_AGUA.distanciaMax);
    const amp = CONFIG_AGUA.amplitudMax * Math.min(1, ondaAgua.dist / 14) * Math.pow(1 - prog, 1.65);

    const wM = canvasAgua.width, hM = canvasAgua.height;
    const img = ctxAgua.createImageData(wM, hM);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) { d[i] = 128; d[i + 1] = 128; d[i + 2] = 128; d[i + 3] = 255; }

    const cx = ondaAgua.cx * ESCALA_AGUA, cy = ondaAgua.cy * ESCALA_AGUA;
    const hw = ondaAgua.hw * ESCALA_AGUA, hh = ondaAgua.hh * ESCALA_AGUA;
    const rad = Math.min(ondaAgua.rad * ESCALA_AGUA, hw, hh);
    const dCresta = ondaAgua.dist * ESCALA_AGUA, sigma = (CONFIG_AGUA.anchoOnda * 0.36) * ESCALA_AGUA;
    const corte = sigma * 3.1;

    const minX = Math.max(0, Math.floor(cx - hw - dCresta - corte - 2));
    const maxX = Math.min(wM - 1, Math.ceil(cx + hw + dCresta + corte + 2));
    const minY = Math.max(0, Math.floor(cy - hh - dCresta - corte - 2));
    const maxY = Math.min(hM - 1, Math.ceil(cy + hh + dCresta + corte + 2));

    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const { dist, nx, ny } = sdRoundedBox(px, py, cx, cy, hw, hh, rad);
        if (dist > -2 && Math.abs(dist - dCresta) <= corte) {
          const masc = dist >= 3 ? 1 : (dist + 2) / 5;
          const u = (dist - dCresta) / sigma;
          const g = Math.exp(-0.5 * u * u);
          const perf = CONFIG_AGUA.tipoPerfil === 'laminar'
            ? (-u * 1.15 + 0.35 * (1 - u * u)) * g
            : -u * 1.35 * g;
          const idx = (py * wM + px) * 4;
          d[idx] = Math.max(0, Math.min(255, Math.round(128 + nx * perf * masc * 127)));
          d[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + ny * perf * masc * 127)));
        }
      }
    }

    ctxAgua.putImageData(img, 0, 0);
    feMapaAgua.setAttribute('href', canvasAgua.toDataURL('image/png'));
    feDespAgua.setAttribute('scale', amp.toFixed(2));
    if (amp > 0.05) superficieAgua.style.filter = 'url(#filtro-inmersion-c2)';

    if (prog < 1 && amp > 0.12) requestAnimationFrame(animarAgua);
    else { ondaAgua = null; feDespAgua.setAttribute('scale', '0'); superficieAgua.style.filter = 'none'; }
  }

  function dispararAgua(btn) {
    if (!btn || window.innerWidth <= 900 || reduceMotion() || !filtroAgua || !feMapaAgua || !feDespAgua) return;
    if (superficieAgua) superficieAgua.style.filter = 'none';
    superficieAgua = btn.closest('dialog[open]') || (btn.closest('#docente-stage-topbar, #admin-stage-topbar') ? (panelActivo || root) : root) || root;

    btn.classList.remove('sumergido');
    void btn.offsetWidth;
    btn.classList.add('sumergido');
    setTimeout(() => btn.classList.remove('sumergido'), CONFIG_AGUA.duracionHundimiento);

    const w = Math.max(1, superficieAgua.offsetWidth), h = Math.max(1, superficieAgua.offsetHeight);
    filtroAgua.setAttribute('width', w); filtroAgua.setAttribute('height', h);
    feMapaAgua.setAttribute('width', w); feMapaAgua.setAttribute('height', h);
    canvasAgua.width = Math.max(1, Math.floor(w * ESCALA_AGUA));
    canvasAgua.height = Math.max(1, Math.floor(h * ESCALA_AGUA));

    const rSup = superficieAgua.getBoundingClientRect();
    const rBtn = btn.getBoundingClientRect();
    ondaAgua = {
      cx: (rBtn.left - rSup.left) + rBtn.width * 0.5,
      cy: (rBtn.top - rSup.top) + rBtn.height * 0.5,
      hw: rBtn.width * 0.5, hh: rBtn.height * 0.5,
      rad: parseFloat(getComputedStyle(btn).borderTopLeftRadius) || 16,
      dist: 0
    };
    requestAnimationFrame(animarAgua);
  }

  document.addEventListener('pointerdown', ev => {
    if (!root.isConnected) return;
    const btn = ev.target?.closest?.('.btn-liquido');
    if (btn && !btn.disabled) dispararAgua(btn);
  }, { capture: true, passive: true });

  if (!pantallaMovil.matches && !reduceMotion() && window.gsap) {
    window.gsap.fromTo(root, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power3.out', clearProps: 'transform,opacity' });
  }
};

window.ceaObtenerResumenAsistenciaGlobal = function(cursos, gestion, semestre, opciones = {}) {
  const token = (typeof window.lsGet === 'function' ? window.lsGet('cea_session', null) : null)?.token || '';
  if (token) activarCuenta(token);
  const cfgAll = (typeof window.lsGet === 'function' ? window.lsGet('cea_asistencia_periodo_config', {}) : null) || {};

  const calcular = () => {
    const gruposMap = new Map();
    const fechasUnicasCEA = new Set();
    const todosCursos = [];

    (cursos || []).forEach(c => {
      const paralelos = (typeof window.getParalelosDisponibles === 'function')
        ? window.getParalelosDisponibles(c.areaKey, c.nivel, gestion, semestre)
        : ['A'];
      paralelos.forEach(par => {
        todosCursos.push({
          areaKey: c.areaKey,
          carrera: c.carrera || c.areaKey,
          tipo: c.tipo === 'humanistica' ? 'humanistica' : 'tecnica',
          nivel: c.nivel,
          modulo: c.moduloCodigo,
          moduloNombre: c.moduloNombre || c.moduloCodigo,
          paralelo: par || 'A',
          gestion,
          semestre
        });
      });
    });

    const estudiantesVistosPorArea = new Map();
    const participantesDetalleMap = new Map();
    const pendientes = [];

    const registrarParticipantesBase = (item, retiradosSet) => {
      if (typeof window.obtenerEstudiantesParaCurso !== 'function') return;
      const lista = window.obtenerEstudiantesParaCurso(item.areaKey, item.nivel, item.paralelo, gestion, semestre) || [];
      lista.forEach(est => {
        const eid = String(est.id || est.matriculaId || est.ci || est.nombreCompleto || '').trim();
        if (!eid) return;
        const pKey = [item.areaKey, item.nivel, item.paralelo, eid].join('|');
        if (!participantesDetalleMap.has(pKey)) {
          const nombre = est.nombreCompleto || [est.paterno, est.materno, est.nombres].filter(Boolean).join(' ').trim();
          const retFlag = retiradosSet.has(eid.toUpperCase()) || retiradosSet.has(String(nombre || '').trim().toUpperCase()) || /^(RETIRADO|ABANDONO|NO INCORPORADO)/i.test(String(est.estadoParticipante || est.estado || ''));
          participantesDetalleMap.set(pKey, {
            area: item.tipo === 'humanistica' ? 'Área Educación Humanística' : 'Área Técnica Tecnológica',
            esHum: item.tipo === 'humanistica',
            carreraKey: item.areaKey,
            carreraNombre: window.formatTituloMateria?.(item.carrera) || item.carrera,
            nivel: item.nivel,
            paralelo: item.paralelo || 'A',
            id: eid,
            nombreCompleto: nombre || 'Participante',
            retirado: retFlag,
            P: 0, A: 0, F: 0, L: 0, totalMarcas: 0, ponderado: 0
          });
        }
      });
    };

    const retiradosPorCurso = new Map();
    const contarRetiradosNivel = (areaKey, nivel) => {
      const pars = (typeof window.getParalelosDisponibles === 'function')
        ? window.getParalelosDisponibles(areaKey, nivel, gestion, semestre)
        : ['A'];
      let ret = 0;
      pars.forEach(p => {
        const retSet = new Set();
        if (typeof window.obtenerDatosCentralizadorNivel === 'function') {
          const d = window.obtenerDatosCentralizadorNivel(areaKey, nivel, gestion, semestre, p);
          (d?.estudiantes || []).forEach(est => {
            const st = String(est.estadoEnCalculo || est.estadoManual || est.estadoParticipante || '').toUpperCase();
            if (/^(RETIRADO|ABANDONO|NO INCORPORADO)/.test(st)) {
              ret++;
              [est.id, est.matriculaId, est.ci, est.nombreCompleto].forEach(v => {
                if (v) retSet.add(String(v).trim().toUpperCase());
              });
            }
          });
        } else if (typeof window.obtenerEstudiantesParaCurso === 'function') {
          window.obtenerEstudiantesParaCurso(areaKey, nivel, p, gestion, semestre).forEach(est => {
            const st = String(est.estadoParticipante || est.estado || '').toUpperCase();
            if (/^(RETIRADO|ABANDONO|NO INCORPORADO)/.test(st)) {
              ret++;
              [est.id, est.matriculaId, est.ci, est.nombreCompleto].forEach(v => {
                if (v) retSet.add(String(v).trim().toUpperCase());
              });
            }
          });
        }
        retiradosPorCurso.set([areaKey, nivel, p].join('|'), retSet);
      });
      return ret;
    };

    todosCursos.forEach(item => {
      const keyGrupo = item.areaKey;
      if (!gruposMap.has(keyGrupo)) {
        gruposMap.set(keyGrupo, {
          areaKey: item.areaKey,
          nombre: window.formatTituloMateria?.(item.carrera) || item.carrera,
          tipo: item.tipo,
          estudiantes: 0,
          retirados: 0,
          fechas: new Set(),
          P: 0, A: 0, F: 0, L: 0, totalMarcas: 0,
          ponderado: 0,
          nivelesMap: new Map()
        });
      }
      const g = gruposMap.get(keyGrupo);
      const nivKey = item.nivel;
      if (!g.nivelesMap.has(nivKey)) {
        const estsNiv = (typeof window.obtenerEstudiantesParaCurso === 'function')
          ? window.obtenerEstudiantesParaCurso(item.areaKey, item.nivel, null, gestion, semestre)
          : [];
        const retNiv = contarRetiradosNivel(item.areaKey, item.nivel);
        const varNiv = estsNiv.filter(e => e.genero === 'M').length;
        const mujNiv = estsNiv.length - varNiv;
        const nivIdsKey = item.areaKey + '|' + nivKey;
        if (!estudiantesVistosPorArea.has(nivIdsKey)) {
          estudiantesVistosPorArea.set(nivIdsKey, estsNiv.length);
          g.estudiantes += estsNiv.length;
          g.retirados += retNiv;
          g.varones = (g.varones || 0) + varNiv;
          g.mujeres = (g.mujeres || 0) + mujNiv;
        }
        g.nivelesMap.set(nivKey, {
          nivel: nivKey,
          estudiantes: estsNiv.length,
          retirados: retNiv,
          varones: varNiv,
          mujeres: mujNiv,
          fechas: new Set(),
          P: 0, A: 0, F: 0, L: 0, totalMarcas: 0,
          ponderado: 0
        });
      }
      const nv = g.nivelesMap.get(nivKey);
      const retSetCurso = retiradosPorCurso.get([item.areaKey, item.nivel, item.paralelo].join('|')) || new Set();
      registrarParticipantesBase(item, retSetCurso);
      const hist = historialLocal(item);
      if (!hist && token && navigator.onLine) {
        pendientes.push(item);
        return;
      }
      if (!hist || typeof hist !== 'object') return;
      const cfg = cfgAll[[item.areaKey, item.nivel, item.modulo, gestion, semestre, item.paralelo].join('|')] || {};
      const pesos = {
        P: Number.isFinite(Number(cfg.pesos?.P)) ? Number(cfg.pesos.P) : 100,
        A: Number.isFinite(Number(cfg.pesos?.A)) ? Number(cfg.pesos.A) : 70,
        F: Number.isFinite(Number(cfg.pesos?.F)) ? Number(cfg.pesos.F) : 0,
        L: Number.isFinite(Number(cfg.pesos?.L)) ? Number(cfg.pesos.L) : 80
      };
      for (const [fIso, diaObj] of Object.entries(hist)) {
        if (!diaObj || typeof diaObj !== 'object') continue;
        const entradas = Object.entries(diaObj).filter(([, v]) => v === 'P' || v === 'A' || v === 'F' || v === 'L');
        if (!entradas.length) continue;
        fechasUnicasCEA.add(fIso);
        g.fechas.add(fIso);
        nv.fechas.add(fIso);
        entradas.forEach(([estIdKey, v]) => {
          g[v]++;
          nv[v]++;
          g.totalMarcas++;
          nv.totalMarcas++;
          const pt = (pesos[v] || 0) / 100;
          g.ponderado += pt;
          nv.ponderado += pt;
          const pDet = participantesDetalleMap.get([item.areaKey, item.nivel, item.paralelo, String(estIdKey).trim()].join('|'));
          if (pDet) {
            pDet[v]++;
            pDet.totalMarcas++;
            pDet.ponderado += pt;
          }
        });
      }
    });

    const cerrarNivel = nv => ({
      nivel: nv.nivel,
      estudiantes: nv.estudiantes,
      retirados: nv.retirados || 0,
      varones: nv.varones || 0,
      mujeres: nv.mujeres || 0,
      diasRegistrados: nv.fechas.size,
      P: nv.P, A: nv.A, F: nv.F, L: nv.L,
      totalMarcas: nv.totalMarcas,
      pctAsistencia: nv.totalMarcas > 0 ? Math.round((nv.ponderado / nv.totalMarcas) * 100) : 0
    });
    const cerrarGrupo = g => ({
      areaKey: g.areaKey,
      nombre: g.nombre,
      tipo: g.tipo,
      estudiantes: g.estudiantes,
      retirados: g.retirados || 0,
      varones: g.varones || 0,
      mujeres: g.mujeres || 0,
      diasRegistrados: g.fechas.size,
      P: g.P, A: g.A, F: g.F, L: g.L,
      totalMarcas: g.totalMarcas,
      ponderado: g.ponderado,
      pctAsistencia: g.totalMarcas > 0 ? Math.round((g.ponderado / g.totalMarcas) * 100) : 0,
      niveles: [...g.nivelesMap.values()].map(cerrarNivel)
    });

    const todosGrupos = [...gruposMap.values()].map(cerrarGrupo);
    const porCarrera = todosGrupos.filter(g => g.tipo === 'tecnica');
    const porMateria = todosGrupos.filter(g => g.tipo === 'humanistica');

    const sumarArea = lista => {
      const s = { estudiantes: 0, retirados: 0, varones: 0, mujeres: 0, P: 0, A: 0, F: 0, L: 0, totalMarcas: 0, ponderado: 0, diasRegistrados: 0 };
      const fechas = new Set();
      lista.forEach(item => {
        s.estudiantes += item.estudiantes;
        s.retirados += item.retirados || 0;
        s.varones += item.varones || 0;
        s.mujeres += item.mujeres || 0;
        s.P += item.P; s.A += item.A; s.F += item.F; s.L += item.L;
        s.totalMarcas += item.totalMarcas;
        s.ponderado += item.ponderado;
        const gRaw = gruposMap.get(item.areaKey);
        gRaw?.fechas.forEach(f => fechas.add(f));
      });
      s.diasRegistrados = fechas.size;
      s.pctAsistencia = s.totalMarcas > 0 ? Math.round((s.ponderado / s.totalMarcas) * 100) : 0;
      return s;
    };

    const tecnica = sumarArea(porCarrera);
    const humanisticaRaw = sumarArea(porMateria);
    const nivHum = (typeof window.NIVELES_HUMANISTICA_OFICIALES !== 'undefined') ? window.NIVELES_HUMANISTICA_OFICIALES : [];
    const estHumUnicosLista = nivHum.flatMap(h => (typeof window.obtenerEstudiantesParaCurso === 'function')
      ? window.obtenerEstudiantesParaCurso('hum-humanistica', h.nivel, null, gestion, semestre) : []);
    const estHumUnicos = estHumUnicosLista.length;
    const varHumUnicos = estHumUnicosLista.filter(e => e.genero === 'M').length;
    const mujHumUnicos = estHumUnicos - varHumUnicos;
    const retHumUnicos = porMateria[0]?.retirados || 0;
    const humanistica = { ...humanisticaRaw, estudiantesUnicos: estHumUnicos || (porMateria[0]?.estudiantes || 0), retiradosUnicos: retHumUnicos, varonesUnicos: varHumUnicos, mujeresUnicas: mujHumUnicos };

    const globalTotalMarcas = tecnica.totalMarcas + humanistica.totalMarcas;
    const globalPonderado = tecnica.ponderado + humanistica.ponderado;
    const global = {
      estudiantesTec: tecnica.estudiantes,
      estudiantesHum: humanistica.estudiantesUnicos,
      estudiantesTotal: tecnica.estudiantes + humanistica.estudiantesUnicos,
      retirados: tecnica.retirados + humanistica.retiradosUnicos,
      varones: tecnica.varones + humanistica.varonesUnicos,
      mujeres: tecnica.mujeres + humanistica.mujeresUnicas,
      P: tecnica.P + humanistica.P,
      A: tecnica.A + humanistica.A,
      F: tecnica.F + humanistica.F,
      L: tecnica.L + humanistica.L,
      totalMarcas: globalTotalMarcas,
      diasRegistrados: fechasUnicasCEA.size,
      pctAsistencia: globalTotalMarcas > 0 ? Math.round((globalPonderado / globalTotalMarcas) * 100) : 0,
      pendientesRemotos: pendientes.length
    };

    const participantesDetalle = [...participantesDetalleMap.values()].map(p => ({
      ...p,
      pctAsistencia: p.totalMarcas > 0 ? Math.round((p.ponderado / p.totalMarcas) * 100) : 0
    }));

    return { global, tecnica, humanistica, porCarrera, porMateria, pendientes, participantesDetalle };
  };

  const inicialRes = calcular();
  if (opciones.recargarRemoto !== false && inicialRes.pendientes.length && token && navigator.onLine && typeof opciones.onUpdate === 'function') {
    const cola = inicialRes.pendientes.slice();
    let activos = 0;
    let timerNotif = 0;
    const notificar = () => {
      clearTimeout(timerNotif);
      timerNotif = setTimeout(() => { try { opciones.onUpdate(calcular()); } catch (_) {} }, 180);
    };
    const correr = async () => {
      while (cola.length) {
        const c = cola.shift();
        if (!c || historialLocal(c)) continue;
        try { await leerCurso(c, token); notificar(); } catch (_) {}
      }
    };
    const workers = Array.from({ length: Math.min(3, cola.length) }, () => correr());
    Promise.allSettled(workers).then(() => {
      clearTimeout(timerNotif);
      try { opciones.onUpdate(calcular()); } catch (_) {}
    });
  }
  return inicialRes;
};

window.ceaObtenerAsistenciaParticipanteDirector = function(areaKey, nivel, paralelo = 'A', gestion, semestre, estId = '', estNombre = '') {
  const token = (typeof window.lsGet === 'function' ? window.lsGet('cea_session', null) : null)?.token || '';
  if (token) activarCuenta(token);
  const cfgAll = (typeof window.lsGet === 'function' ? window.lsGet('cea_asistencia_periodo_config', {}) : null) || {};
  const par = paralelo || 'A';

  const posiblesIds = new Set();
  if (estId) posiblesIds.add(String(estId).trim());
  const nomNorm = String(estNombre || '').trim().toUpperCase();
  if (typeof window.obtenerEstudiantesParaCurso === 'function') {
    const lista = window.obtenerEstudiantesParaCurso(areaKey, nivel, par, gestion, semestre) || [];
    const match = lista.find(e => {
      const idE = String(e.id || e.matriculaId || e.ci || '').trim();
      const nomE = String(e.nombreCompleto || [e.paterno, e.materno, e.nombres].filter(Boolean).join(' ')).trim().toUpperCase();
      return (estId && idE === String(estId).trim()) || (nomNorm && nomE === nomNorm);
    });
    if (match) {
      [match.id, match.matriculaId, match.ci, match.nombreCompleto].forEach(v => {
        if (v != null && String(v).trim()) posiblesIds.add(String(v).trim());
      });
    }
  }

  let modulos = [];
  if (typeof window.obtenerDatosCentralizadorNivel === 'function') {
    const d = window.obtenerDatosCentralizadorNivel(areaKey, nivel, gestion, semestre, par);
    if (Array.isArray(d?.modulos) && d.modulos.length) {
      modulos = d.modulos.map((m, idx) => ({ codigo: m.codigo || m.id || `M${idx + 1}`, nombre: m.nombre || m.modulo || `Módulo ${idx + 1}` }));
    }
  }
  if (!modulos.length && typeof window.obtenerMallaOficialHumanistica === 'function' && String(areaKey).startsWith('hum-')) {
    modulos = (window.obtenerMallaOficialHumanistica(areaKey, nivel) || []).map(m => ({ codigo: m.codigo, nombre: m.nombre }));
  }
  if (!modulos.length) {
    modulos = [{ codigo: 'M1', nombre: 'Módulo 1' }, { codigo: 'M2', nombre: 'Módulo 2' }, { codigo: 'M3', nombre: 'Módulo 3' }, { codigo: 'M4', nombre: 'Módulo 4' }, { codigo: 'M5', nombre: 'Módulo 5' }];
  }

  let totP = 0, totA = 0, totF = 0, totL = 0, totMarcas = 0, totPond = 0;
  const fechasUnicas = new Set();
  const porModulo = [];
  const horasMap = leerHorasTomaAsis();

  modulos.forEach(m => {
    const item = { areaKey, nivel, modulo: m.codigo, paralelo: par, gestion, semestre };
    const hist = historialLocal(item);
    const cfg = cfgAll[[areaKey, nivel, m.codigo, gestion, semestre, par].join('|')] || {};
    const pesos = {
      P: Number.isFinite(Number(cfg.pesos?.P)) ? Number(cfg.pesos.P) : 100,
      A: Number.isFinite(Number(cfg.pesos?.A)) ? Number(cfg.pesos.A) : 70,
      F: Number.isFinite(Number(cfg.pesos?.F)) ? Number(cfg.pesos.F) : 0,
      L: Number.isFinite(Number(cfg.pesos?.L)) ? Number(cfg.pesos.L) : 80
    };
    let mP = 0, mA = 0, mF = 0, mL = 0, mMarcas = 0, mPond = 0;
    const dias = [];
    if (hist && typeof hist === 'object') {
      Object.entries(hist).sort((a, b) => a[0].localeCompare(b[0])).forEach(([fIso, diaObj]) => {
        if (!diaObj || typeof diaObj !== 'object') return;
        let marca = null;
        let hora = '';
        for (const pid of posiblesIds) {
          if (diaObj[pid] === 'P' || diaObj[pid] === 'A' || diaObj[pid] === 'F' || diaObj[pid] === 'L') {
            marca = diaObj[pid];
            hora = horasMap[[claveCurso(item), fIso, pid].join('|')] || '';
            break;
          }
        }
        if (!marca) return;
        fechasUnicas.add(fIso);
        dias.push({ fecha: fIso, estado: marca, hora });
        if (marca === 'P') mP++;
        else if (marca === 'A') mA++;
        else if (marca === 'F') mF++;
        else if (marca === 'L') mL++;
        mMarcas++;
        mPond += (pesos[marca] || 0) / 100;
      });
    }
    totP += mP; totA += mA; totF += mF; totL += mL; totMarcas += mMarcas; totPond += mPond;
    porModulo.push({
      codigo: m.codigo,
      nombre: m.nombre,
      P: mP, A: mA, F: mF, L: mL,
      totalMarcas: mMarcas,
      pctAsistencia: mMarcas > 0 ? Math.round((mPond / mMarcas) * 100) : 0,
      dias
    });
  });

  return {
    P: totP, A: totA, F: totF, L: totL,
    totalMarcas: totMarcas,
    diasRegistrados: fechasUnicas.size,
    pctAsistencia: totMarcas > 0 ? Math.round((totPond / totMarcas) * 100) : 0,
    porModulo
  };
};
})();
