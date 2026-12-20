(() => {
  'use strict';

  const LS_ASISTENCIA = 'cea_asistencia_docente_v1';
  const LS_ADMIN_STAFF = 'cea_asistencia_docente_admin_v1';
  const LS_ROSTROS = 'cea_asistencia_docente_rostros_v1';
  const LS_CONFIG = 'cea_asistencia_docente_cfg_v1';

  const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const MESES_ES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  const ESTADOS = [
    ['P', 'Presente', 'Presentes'],
    ['A', 'Atraso', 'Atrasos'],
    ['F', 'Falta', 'Faltas'],
    ['L', 'Licencia', 'Licencias']
  ];

  const POSES_ENROLAMIENTO = [
    { id: 1, key: 'frente', titulo: 'Frente', instruccion: 'Mire directo al centro de la cámara con expresión neutra' },
    { id: 2, key: 'izquierda', titulo: 'Izquierda', instruccion: 'Gire levemente el rostro hacia la izquierda y mantenga quieto' },
    { id: 3, key: 'derecha', titulo: 'Derecha', instruccion: 'Gire levemente el rostro hacia la derecha y mantenga quieto' },
    { id: 4, key: 'natural', titulo: 'Natural', instruccion: 'Mire de frente con una expresión natural o leve sonrisa' },
    { id: 5, key: 'verificacion', titulo: 'Verificación', instruccion: 'Mire de frente a distancia normal para verificación final' }
  ];

  const SVG = {
    calendario: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/></svg>',
    chevL: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    chevR: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    buscar: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    qr: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v3h-1M14 20h6v-1"/></svg>',
    face: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V6a2 2 0 0 1 2-2h2M4 16v2a2 2 0 0 0 2 2h2m8-16h2a2 2 0 0 1 2 2v2m-4 14h2a2 2 0 0 0 2-2v-2"/><circle cx="9.5" cy="10.5" r="0.9" fill="currentColor"/><circle cx="14.5" cy="10.5" r="0.9" fill="currentColor"/><path d="M9 15c1 .9 2 1.3 3 1.3s2-.4 3-1.3"/></svg>',
    faceMesh: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 6.5 6 5 12l2.5 6L12 21l4.5-3L19 12l-1.5-6L12 3Z"/><path d="M6.5 6 12 10l5.5-4M5 12l7-2 7 2M7.5 18 12 15l4.5 3M12 3v18"/><circle cx="12" cy="3" r="1.2" fill="currentColor"/><circle cx="6.5" cy="6" r="1.1" fill="currentColor"/><circle cx="17.5" cy="6" r="1.1" fill="currentColor"/><circle cx="5" cy="12" r="1.1" fill="currentColor"/><circle cx="19" cy="12" r="1.1" fill="currentColor"/><circle cx="12" cy="10" r="1.3" fill="currentColor"/><circle cx="12" cy="15" r="1.2" fill="currentColor"/><circle cx="12" cy="21" r="1.1" fill="currentColor"/></svg>',
    carnet: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M6 16c.6-1.6 1.8-2.3 3-2.3s2.4.7 3 2.3M14 9h4M14 13h4"/></svg>',
    users: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    imprimir: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    pdf: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6m-3 3 3 3 3-3"/></svg>',
    matriz: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>',
    lista: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/></svg>',
    clock: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    check: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>',
    P: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>',
    A: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>',
    F: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/></svg>',
    L: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6"/></svg>',
    grupo: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2m0-14a3 3 0 0 1 0 6m3 2a6 6 0 0 1 3 5"/></svg>',
    sinMarcar: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h14M3 11h10M3 16h6m4 0 3 3 5-6"/></svg>',
    undo: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>'
  };

  /* ─── Utilidades de almacenamiento y formato ─── */
  function leerLS(key, fallback) {
    try {
      if (typeof window.lsGet === 'function') return window.lsGet(key, fallback);
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function guardarLS(key, val) {
    try {
      if (typeof window.lsSet === 'function') window.lsSet(key, val);
      else localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderNombreDestacado(raw) {
    const t = String(raw || '').trim();
    if (!t) return '';
    const partes = t.split(/\s+/);
    if (partes.length < 3) return `<span class="ad-nm-main">${esc(t)}</span>`;
    if (/^(lic|prof|ing|dr|dra|sr|sra|tec|mgr)\.?$/i.test(partes[0])) {
      const nMain = partes.slice(0, Math.min(2, partes.length - 1)).join(' ');
      const nSub = partes.slice(Math.min(2, partes.length - 1)).join(' ');
      return `<span class="ad-nm-main">${esc(nMain)}</span>${nSub ? ` <span class="ad-nm-sub">${esc(nSub)}</span>` : ''}`;
    }
    const nSub = partes.slice(0, 2).join(' ');
    const nMain = partes.slice(2).join(' ');
    return `<span class="ad-nm-sub">${esc(nSub)}</span> <span class="ad-nm-main">${esc(nMain)}</span>`;
  }

  function normalizar(str) {
    return String(str || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ');
  }

  function slugId(prefix, texto) {
    const base = normalizar(texto).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `${prefix}-${base || 'personal'}`;
  }

  function hoyIsoLocal() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function horaActualExacta() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function diaSemanaDeIso(iso) {
    const d = new Date(iso + 'T12:00:00');
    return DIAS_SEMANA[d.getDay()] || 'Lunes';
  }

  function formatearFechaLarga(iso) {
    const d = new Date(iso + 'T12:00:00');
    const dia = DIAS_SEMANA[d.getDay()];
    return `${dia}, ${d.getDate()} de ${MESES_ES[d.getMonth()]} de ${d.getFullYear()}`;
  }

  function formatearFechaPastilla(iso) {
    const d = new Date(iso + 'T12:00:00');
    const dia = DIAS_SEMANA[d.getDay()];
    return `${dia} ${d.getDate()} de ${MESES_ES[d.getMonth()].toLowerCase()}`;
  }

  function formatearDMY(iso) {
    if (!iso || iso.length < 10) return iso || '';
    const [y, m, dd] = iso.slice(0, 10).split('-');
    return `${dd}/${m}/${y}`;
  }

  function desplazarIso(iso, delta) {
    const d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + delta);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function iniciales(nombre) {
    const limpio = String(nombre || '').replace(/^(lic\.?|prof\.?|ing\.?|mgr\.?|dr\.?|dra\.?)\s+/i, '').trim();
    const partes = limpio.split(/\s+/).filter(Boolean);
    if (!partes.length) return 'P';
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  }

  function beepConfirmacion(tipo = 'ok') {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;
      if (tipo === 'ok') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(740, now);
        osc.frequency.setValueAtTime(1046, now + 0.09);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.26);
      } else if (tipo === 'salida') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(1175, now + 0.08);
        osc.frequency.setValueAtTime(1318, now + 0.16);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (tipo === 'info') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523, now);
        osc.frequency.setValueAtTime(523, now + 0.11);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
      } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, now);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.2);
      }
      setTimeout(() => ctx.close().catch(() => {}), 480);
    } catch (_) {}
  }

  /* ─── Motor de Voz Natural Neuronal en Español de Latinoamérica (Prioridad Bolivia / LatAm Natural) ─── */
  let vozLatamCache = null;

  function puntuarVozNaturalLatam(v) {
    const lang = String(v.lang || '').toLowerCase().replace('_', '-');
    const name = String(v.name || '');
    if (!lang.startsWith('es')) return -9999;

    let score = 0;
    // Prioridad máxima a voces Neuronales / Naturales reales (Edge Natural, Google WaveNet, Apple Premium/Enhanced)
    if (/\b(natural|neural|online|premium|enhanced|wavenet)\b/i.test(name)) score += 1000;
    else if (/google/i.test(name)) score += 700;

    // Penalizar fuerte las voces robotizadas clásicas de Windows SAPI5 (Sabina, Helena, Pablo, Laura, Raul)
    if (/\b(sabina|helena|pablo|laura|raul|zira|david|desktop)\b/i.test(name) && !/natural|neural|online/i.test(name)) {
      score -= 600;
    }

    // Prioridad regional: Bolivia y Latinoamérica primero (evitando castellano es-ES si hay LatAm)
    if (lang.startsWith('es-bo')) score += 320;
    else if (lang.startsWith('es-pe')) score += 280;
    else if (lang.startsWith('es-co')) score += 270;
    else if (lang.startsWith('es-mx')) score += 250;
    else if (lang.startsWith('es-cl')) score += 240;
    else if (lang.startsWith('es-ec')) score += 235;
    else if (lang.startsWith('es-ar')) score += 220;
    else if (lang.startsWith('es-uy') || lang.startsWith('es-ve') || lang.startsWith('es-py')) score += 215;
    else if (lang.startsWith('es-419') || lang.startsWith('es-us')) score += 210;
    else if (lang.startsWith('es-es')) score -= 120;

    // Preferir nombres de voces naturales cálidas (Sofia Bolivia, Marcelo Bolivia, Camila, Dalia, Salomé, Andrea, Jorge)
    if (/\b(sofia|marcelo|camila|salome|dalia|andrea|catalina|elena|jorge|gonzalo|alex)\b/i.test(name)) score += 80;

    return score;
  }

  function obtenerVocesLatamOrdenadas() {
    if (!('speechSynthesis' in window)) return [];
    const voces = window.speechSynthesis.getVoices() || [];
    return voces
      .filter(v => String(v.lang || '').toLowerCase().startsWith('es'))
      .map(v => ({ voice: v, score: puntuarVozNaturalLatam(v) }))
      .sort((a, b) => b.score - a.score);
  }

  function elegirVozLatam() {
    if (!('speechSynthesis' in window)) return null;
    const cfgAct = leerConfig();
    const ordenadas = obtenerVocesLatamOrdenadas();
    if (!ordenadas.length) return vozLatamCache;

    if (cfgAct.vozPreferida) {
      const elegida = ordenadas.find(x => x.voice.name === cfgAct.vozPreferida);
      if (elegida) { vozLatamCache = elegida.voice; return elegida.voice; }
    }
    vozLatamCache = ordenadas[0].voice;
    return vozLatamCache;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    elegirVozLatam();
    window.speechSynthesis.onvoiceschanged = () => { vozLatamCache = null; elegirVozLatam(); };
  }

  function saludoSegunHora() {
    const h = new Date().getHours();
    if (h < 12) return 'Buenos días';
    if (h < 19) return 'Buenas tardes';
    return 'Buenas noches';
  }

  function formatearNombreParaVoz(nombreRaw) {
    let txt = String(nombreRaw || '').trim();
    if (!txt) return '';
    const sinTitulo = txt.replace(/^(lic\.?|prof\.?|ing\.?|mgr\.?|dr\.?|dra\.?)\s+/i, '').trim();
    const primerNombre = normalizar(sinTitulo.split(/\s+/)[0] || '');
    const esFemenino = /(a$|maria|marcela|efraina|ofelia|maritza|lourdes|carmen|elena|ana|rosa|lucia|laura|estela|beatriz|raquel|isabel|patricia|veronica|silvia|claudia|gladys|edith|liz|ruth|ester|ines|flor|sol|luz|abigail)/.test(primerNombre);

    txt = txt
      .replace(/^lic\.?\s+/i, esFemenino ? 'Licenciada ' : 'Licenciado ')
      .replace(/^prof\.?\s+/i, esFemenino ? 'Profesora ' : 'Profesor ')
      .replace(/^ing\.?\s+/i, esFemenino ? 'Ingeniera ' : 'Ingeniero ')
      .replace(/^dra\.?\s+/i, 'Doctora ')
      .replace(/^dr\.?\s+/i, 'Doctor ')
      .replace(/^mgr\.?\s+/i, 'Magíster ');
    return txt;
  }

  function anunciarPorVozLatam(nombre, tipoEvento) {
    try {
      if (!('speechSynthesis' in window)) return;
      const cfgAct = leerConfig();
      if (cfgAct.vozSilenciada) return;

      const nom = formatearNombreParaVoz(nombre);
      let frase = `${nom}. Presente.`;
      if (tipoEvento === 'presente') {
        frase = `${saludoSegunHora()}, ${nom}. Presente.`;
      } else if (tipoEvento === 'atraso') {
        frase = `${saludoSegunHora()}, ${nom}. Atraso registrado.`;
      } else if (tipoEvento === 'salida registrada') {
        frase = `Hasta luego, ${nom}. Salida registrada.`;
      } else if (tipoEvento === 'ya registrado') {
        frase = `${nom}. Su asistencia ya fue registrada.`;
      } else {
        frase = `${nom}. ${tipoEvento}.`;
      }

      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(frase);
      const voz = elegirVozLatam();
      if (voz) {
        utter.voice = voz;
        utter.lang = voz.lang || 'es-BO';
      } else {
        utter.lang = 'es-BO';
      }
      // Cadencia natural humana (evita tono robótico lento o agudo)
      utter.rate = /natural|neural|online|google/i.test(voz?.name || '') ? 1.03 : 1.06;
      utter.pitch = 1.0;
      utter.volume = 1.0;
      // Breve pausa de 160ms tras el tono suave para que no se pisen sonido y voz
      setTimeout(() => {
        try { window.speechSynthesis.speak(utter); } catch (_) {}
      }, 160);
    } catch (_) {}
  }

  /* ─── Configuración y Directorio de Personal ─── */
  function leerConfig() {
    const def = {
      modoRegistro: 'hora', // 'simple' | 'hora'
      umbralFacial: 0.44,   // 0.40 estricto hermanos | 0.44 alta precisión | 0.50 flexible
      margenHermanos: 0.055,
      qrHabilitado: true,
      toleranciaActiva: false, // false = atraso desde el minuto 1 (ej. 08:01); true = suma toleranciaMinutos
      toleranciaMinutos: 10,   // 5, 10, 15, 20...
      horaEntradaManana: '08:00',
      horaEntradaTarde: '14:00',
      faltaAutoActiva: true,
      horaFaltaManana: '12:00',
      horaFaltaTarde: '18:20',
      carnetOrientacion: 'horizontal', // 'horizontal' | 'vertical'
      turnoOverrides: {}
    };
    return { ...def, ...(leerLS(LS_CONFIG, {}) || {}) };
  }

  function guardarConfig(cfg) {
    guardarLS(LS_CONFIG, cfg);
  }

  function obtenerPersonalAdministrativo() {
    const guardado = leerLS(LS_ADMIN_STAFF, null);
    if (Array.isArray(guardado) && guardado.length > 0) return guardado;
    const textos = leerLS('cea_textos', {});
    const dirDom = document.getElementById('display-director-nombre')?.textContent?.trim();
    const nombreDir = (textos && textos.director_nombre) || (dirDom && dirDom !== 'Director' ? dirDom : 'Director(a) del CEA');
    const inicial = [
      { id: 'adm-director', nombre: nombreDir, cargo: 'Director(a)', categoria: 'administrativo', turnoDefault: 'Mañana y Tarde' },
      { id: 'adm-regente', nombre: 'Regente del CEA', cargo: 'Regente', categoria: 'administrativo', turnoDefault: 'Mañana y Tarde' },
      { id: 'adm-portero', nombre: 'Portero(a) del CEA', cargo: 'Portero(a)', categoria: 'administrativo', turnoDefault: 'Mañana y Tarde' }
    ];
    guardarLS(LS_ADMIN_STAFF, inicial);
    return inicial;
  }

  function labelAreaPorKey(key) {
    const mapa = {
      'hum-cn': 'Ciencias Naturales',
      'hum-mat': 'Matemática',
      'hum-cs': 'Ciencias Sociales',
      'hum-len': 'Lenguaje y Literatura',
      'tec-sis': 'Sistemas Informáticos',
      'tec-sec': 'Secretariado Ejecutivo',
      'tec-bel': 'Belleza Integral',
      'tec-tex': 'Textil y Confección',
      'tec-gas': 'Gastronomía',
      'tec-agr': 'Agropecuaria'
    };
    if (mapa[key]) return mapa[key];
    const areasTec = leerLS('cea_areas_tec', []);
    if (Array.isArray(areasTec)) {
      const found = areasTec.find(a => a.key === key);
      if (found && found.nombre) return found.nombre;
    }
    return key.replace(/^(hum|tec)-/i, '').toUpperCase();
  }

  function derivarTurnoDesdeHorario(persona, fechaIso) {
    const cfg = leerConfig();
    if (cfg.turnoOverrides && cfg.turnoOverrides[persona.id]) {
      return cfg.turnoOverrides[persona.id];
    }
    if (persona.categoria === 'administrativo') {
      return persona.turnoDefault || 'Mañana y Tarde';
    }
    const dia = diaSemanaDeIso(fechaIso || hoyIsoLocal());
    const turnosDetectados = new Set();

    // 1. Revisar matriz de horarios personalizada si existe
    try {
      const hMat = leerLS('cea_horarios_matriz', null);
      const nomNorm = normalizar(persona.nombre);
      const apellido = nomNorm.split(' ').slice(-1)[0] || '';
      const revisarArea = (areaTipo, getTurnoFn) => {
        const bloque = hMat && hMat[areaTipo];
        if (!bloque || !bloque.matriz) return;
        const tDia = typeof getTurnoFn === 'function' ? getTurnoFn(dia) : (areaTipo === 'hum' ? 'mañana' : (dia === 'Sábado' ? 'mañana' : 'tarde'));
        for (const [kCelda, val] of Object.entries(bloque.matriz)) {
          const txt = normalizar(typeof val === 'string' ? val : JSON.stringify(val || ''));
          if (!txt) continue;
          const coincideNombre = (nomNorm.length > 4 && txt.includes(nomNorm)) || (apellido.length > 4 && txt.includes(apellido));
          const coincideArea = (persona.areaKeys || []).some(ak => txt.includes(normalizar(labelAreaPorKey(ak))));
          if (coincideNombre || coincideArea) {
            if (normalizar(kCelda).includes(normalizar(dia))) {
              turnosDetectados.add(tDia === 'mañana' ? 'Mañana' : (tDia === 'noche' ? 'Noche' : 'Tarde'));
            }
          }
        }
      };
      if (persona.categoria === 'humanistica') revisarArea('hum', window.getTurnoDiaHum);
      if (persona.categoria === 'tecnica') revisarArea('tec', window.getTurnoDiaTec);
    } catch (_) {}

    // 2. Fallback oficial a la configuración de turnos del horario del CEA
    if (turnosDetectados.size === 0) {
      if (persona.categoria === 'humanistica') {
        const t = typeof window.getTurnoDiaHum === 'function' ? window.getTurnoDiaHum(dia) : 'mañana';
        turnosDetectados.add(t === 'tarde' ? 'Tarde' : (t === 'noche' ? 'Noche' : 'Mañana'));
      } else if (persona.categoria === 'tecnica') {
        const t = typeof window.getTurnoDiaTec === 'function' ? window.getTurnoDiaTec(dia) : (dia === 'Sábado' ? 'mañana' : 'tarde');
        turnosDetectados.add(t === 'mañana' ? 'Mañana' : (t === 'noche' ? 'Noche' : 'Tarde'));
      }
    }

    const arr = [...turnosDetectados];
    if (arr.includes('Mañana') && arr.includes('Tarde')) return 'Mañana y Tarde';
    return arr[0] || (persona.categoria === 'humanistica' ? 'Mañana' : 'Tarde');
  }

  function obtenerPersonalCEA(fechaIso) {
    const lista = [];
    const admins = obtenerPersonalAdministrativo();
    admins.forEach(a => {
      const p = {
        id: a.id || slugId('adm', a.nombre),
        nombre: a.nombre,
        cargo: a.cargo || 'Administrativo',
        categoria: 'administrativo',
        turnoDefault: a.turnoDefault || 'Mañana y Tarde',
        areaKeys: []
      };
      p.turno = derivarTurnoDesdeHorario(p, fechaIso);
      p.qrCode = `CEA-DOC|${p.id}`;
      lista.push(p);
    });

    const docentesMap = leerLS('cea_docentes', typeof window.DOCENTES_DEFAULT !== 'undefined' ? window.DOCENTES_DEFAULT : {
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
    const asignaciones = leerLS('cea_docentes_asignaciones', {});
    const eliminados = new Set((leerLS('cea_docentes_eliminados', []) || []).map(String));

    const agrupados = new Map(); // normName -> obj
    const registrarDocente = (key, nombre) => {
      const cleanName = String(nombre || '').trim();
      if (!cleanName || cleanName === '—' || cleanName === '-' || eliminados.has(key)) return;
      const esHum = String(key).startsWith('hum-');
      const esTec = String(key).startsWith('tec-');
      if (!esHum && !esTec) return;
      const cat = esHum ? 'humanistica' : 'tecnica';
      const norm = normalizar(cleanName);
      const areaLbl = labelAreaPorKey(key);
      if (!agrupados.has(norm)) {
        agrupados.set(norm, {
          id: slugId(esHum ? 'hum' : 'tec', cleanName),
          nombre: cleanName,
          categoria: cat,
          areaKeys: [key],
          areasLabels: [areaLbl]
        });
      } else {
        const ex = agrupados.get(norm);
        if (!ex.areaKeys.includes(key)) ex.areaKeys.push(key);
        if (!ex.areasLabels.includes(areaLbl)) ex.areasLabels.push(areaLbl);
      }
    };

    Object.entries(docentesMap || {}).forEach(([k, nom]) => registrarDocente(k, nom));
    Object.entries(asignaciones || {}).forEach(([k, info]) => {
      if (info && info.asigKey) {
        const nom = (docentesMap && docentesMap[k]) || info.nombre;
        registrarDocente(info.asigKey, nom);
      }
    });

    const docsHum = [];
    const docsTec = [];
    agrupados.forEach(d => {
      const item = {
        id: d.id,
        nombre: d.nombre,
        cargo: d.areasLabels.join(' · '),
        categoria: d.categoria,
        areaKeys: d.areaKeys,
        qrCode: `CEA-DOC|${d.id}`
      };
      item.turno = derivarTurnoDesdeHorario(item, fechaIso);
      if (d.categoria === 'humanistica') docsHum.push(item);
      else docsTec.push(item);
    });

    docsHum.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    docsTec.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    return [...lista, ...docsHum, ...docsTec];
  }

  /* ─── Datos de Asistencia ─── */
  function leerTodoAsistencia() {
    return leerLS(LS_ASISTENCIA, {}) || {};
  }

  function guardarTodoAsistencia(data) {
    guardarLS(LS_ASISTENCIA, data);
  }

  function obtenerRegistroDia(gestion, fechaIso) {
    const todo = leerTodoAsistencia();
    return (todo[String(gestion)] && todo[String(gestion)][fechaIso]) || {};
  }

  function registrarMarcaPersonal(gestion, fechaIso, persona, estado, metodo = 'manual', extra = {}) {
    const todo = leerTodoAsistencia();
    const g = String(gestion);
    if (!todo[g]) todo[g] = {};
    if (!todo[g][fechaIso]) todo[g][fechaIso] = {};

    if (!estado) {
      if (metodo === 'manual' || extra.omitirAutoFalta) {
        todo[g][fechaIso][persona.id] = {
          estado: '',
          omitirAutoFalta: true,
          fecha: fechaIso,
          modificadoManual: true
        };
      } else {
        delete todo[g][fechaIso][persona.id];
      }
    } else {
      const existente = todo[g][fechaIso][persona.id];
      const esFalta = estado === 'F';
      const hora = extra.hora || (existente && existente.estado === estado && metodo === 'manual' && existente.hora ? existente.hora : horaActualExacta());
      todo[g][fechaIso][persona.id] = {
        estado,
        hora,
        horaEntrada: esFalta ? null : (extra.horaEntrada || (existente?.horaEntrada) || hora),
        horaSalida: esFalta ? null : (extra.horaSalida !== undefined ? extra.horaSalida : (existente?.horaSalida || null)),
        salidaMetodo: esFalta ? null : (extra.salidaMetodo !== undefined ? extra.salidaMetodo : (existente?.salidaMetodo || null)),
        observacion: extra.observacion !== undefined ? extra.observacion : (existente?.observacion || ''),
        fecha: fechaIso,
        diaSemana: diaSemanaDeIso(fechaIso),
        turno: persona.turno || derivarTurnoDesdeHorario(persona, fechaIso),
        metodo: existente?.metodo && metodo === 'manual' ? existente.metodo : metodo,
        confianza: extra.confianza || existente?.confianza || null,
        nombreSnap: persona.nombre,
        cargoSnap: persona.cargo,
        categoriaSnap: persona.categoria,
        gps: extra.gps !== undefined ? extra.gps : (existente?.gps || null)
      };
    }
    guardarTodoAsistencia(todo);
    return todo[g][fechaIso][persona.id] || null;
  }

  /* ─── Hora de Salida Automática desde el Horario del CEA ─── */
  function parsearHHMMaMinutos(hhmm) {
    const m = String(hhmm || '').match(/(\d{1,2})\s*:\s*(\d{2})/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  }

  function obtenerHoraSalidaHorario(persona, fechaIso) {
    const dia = diaSemanaDeIso(fechaIso || hoyIsoLocal());
    const diaNorm = normalizar(dia);
    const turno = normalizar(persona.turno || derivarTurnoDesdeHorario(persona, fechaIso));

    // Administrativo: según su turno asignado
    if (persona.categoria === 'administrativo') {
      if (turno.includes('manana') && !turno.includes('tarde')) return '12:20';
      return '18:20';
    }

    const areaKey = persona.categoria === 'humanistica' ? 'hum' : 'tec';
    const hMat = leerLS('cea_horarios_matriz', null) || (typeof window.HORARIOS_MATRIZ_DEFAULT !== 'undefined' ? window.HORARIOS_MATRIZ_DEFAULT : null);
    const hV2 = leerLS('cea_horarios_v2', null) || (typeof window.HORARIOS_DEFAULT_V2 !== 'undefined' ? window.HORARIOS_DEFAULT_V2 : null);

    // 1. Área Humanística: leer último periodo activo de la matriz de horarios (por defecto 12:20)
    if (areaKey === 'hum') {
      const periodos = hMat?.hum?.periodos;
      if (Array.isArray(periodos)) {
        const activos = periodos.filter(p => !p.receso && p.fin && parsearHHMMaMinutos(p.fin) != null);
        if (activos.length) return activos[activos.length - 1].fin;
      }
      return '12:20';
    }

    // 2. Área Técnica: revisar horario específico del día (Sábado mañana 12:20, Mié/Vie 18:20, Jue 19:00)
    if (Array.isArray(hV2?.tec)) {
      const itemDia = hV2.tec.find(x => normalizar(x.dia) === diaNorm);
      if (itemDia && itemDia.hora) {
        const partes = String(itemDia.hora).split(/[–\-]/);
        const finStr = partes.length >= 2 ? partes[partes.length - 1].trim() : '';
        if (parsearHHMMaMinutos(finStr) != null) return finStr;
      }
    }

    const periodosTec = hMat?.tec?.periodos;
    if (Array.isArray(periodosTec)) {
      const esSabado = diaNorm.startsWith('sab');
      const esNoche = turno.includes('noche');
      const activos = periodosTec.filter(p => !p.receso);
      for (let i = activos.length - 1; i >= 0; i--) {
        const p = activos[i];
        if (esSabado && p.horaSabado && p.horaSabado !== '—') {
          const finSab = String(p.horaSabado).split(/[–\-]/).pop()?.trim();
          if (parsearHHMMaMinutos(finSab) != null) return finSab;
        } else if (esNoche && p.horaNoche) {
          const finNoc = String(p.horaNoche).split(/[–\-]/).pop()?.trim();
          if (parsearHHMMaMinutos(finNoc) != null) return finNoc;
        } else if (!esSabado && p.fin && parsearHHMMaMinutos(p.fin) != null) {
          return p.fin;
        }
      }
    }

    return diaNorm.startsWith('sab') ? '12:20' : '18:20';
  }

  function calcularEstadoAutomatico(persona, cfg) {
    const ahora = new Date();
    const minAhora = ahora.getHours() * 60 + ahora.getMinutes();
    const turno = normalizar(persona.turno || '');
    let refStr = cfg.horaEntradaManana || '08:00';
    if (turno.includes('tarde') && !turno.includes('manana')) {
      refStr = cfg.horaEntradaTarde || '14:00';
    } else if (turno.includes('manana') && turno.includes('tarde') && ahora.getHours() >= 13) {
      refStr = cfg.horaEntradaTarde || '14:00';
    }
    const baseMin = parsearHHMMaMinutos(refStr);
    if (baseMin == null) return 'P';
    const tol = cfg.toleranciaActiva ? Math.max(0, Number(cfg.toleranciaMinutos || 0)) : 0;
    const limite = baseMin + tol;
    // Sin tolerancia (tol=0): 08:00 -> Presente, 08:01 -> Atraso
    return minAhora > limite ? 'A' : 'P';
  }

  // Marca falta automática (F) a quien no se registró una vez cumplida la hora límite del turno (respeta Licencia manual L)
  function aplicarFaltasAutomaticasHoy(gestion, fechaIso) {
    const cfgAct = leerConfig();
    if (!cfgAct.faltaAutoActiva) return false;
    if (fechaIso !== hoyIsoLocal()) return false;
    const ahora = new Date();
    if (ahora.getDay() === 0) return false; // Domingo no aplica
    const minAhora = ahora.getHours() * 60 + ahora.getMinutes();
    const minFaltaMan = parsearHHMMaMinutos(cfgAct.horaFaltaManana || '12:00');
    const minFaltaTar = parsearHHMMaMinutos(cfgAct.horaFaltaTarde || '18:20');

    const todos = obtenerPersonalCEA(fechaIso);
    const regDia = obtenerRegistroDia(gestion, fechaIso);
    let cambios = 0;

    todos.forEach(p => {
      const ex = regDia[p.id];
      if (ex && (ex.estado || ex.omitirAutoFalta)) return; // Respeta P, A, F, Licencia (L) o desmarcado manual del Director
      const tNorm = normalizar(p.turno || '');
      const esSoloManana = tNorm.includes('manana') && !tNorm.includes('tarde');
      const limiteFalta = esSoloManana ? minFaltaMan : minFaltaTar;
      if (limiteFalta != null && minAhora >= limiteFalta) {
        registrarMarcaPersonal(gestion, fechaIso, p, 'F', 'auto_falta', {
          hora: horaActualExacta(),
          horaEntrada: null,
          horaSalida: null
        });
        cambios++;
      }
    });
    return cambios > 0;
  }

  // Regla estricta de Entrada (Presente / Atraso con tolerancia configurable) y Salida desde horario:
  // - Primera vez del día (o si tenía auto-falta) -> Presente (P) o Atraso (A) según hora de entrada + tolerancia
  // - Segunda vez ANTES de la hora de salida del horario (incluso 1 minuto antes) -> "Ya registrado"
  // - Segunda vez DESDE la hora de salida del horario (>= HH:mm) -> Registra Hora de Salida
  // - Si ya tiene Entrada y Salida -> "Ya registrado"
  function procesarRegistroEntradaSalida(gestion, fechaIso, persona, metodo = 'facial') {
    const cfgAct = leerConfig();
    const regDia = obtenerRegistroDia(gestion, fechaIso);
    const existente = regDia[persona.id];
    const horaSalidaHor = obtenerHoraSalidaHorario(persona, fechaIso);
    const minSalida = parsearHHMMaMinutos(horaSalidaHor);
    const ahora = new Date();
    const minAhora = ahora.getHours() * 60 + ahora.getMinutes();

    // 1. Primera marca del día (o sobreescribir falta automática si llega tarde)
    if (!existente || !existente.estado || (existente.estado === 'F' && existente.metodo === 'auto_falta')) {
      const horaNow = horaActualExacta();
      const estadoEnt = calcularEstadoAutomatico(persona, cfgAct);
      const marca = registrarMarcaPersonal(gestion, fechaIso, persona, estadoEnt, metodo, {
        hora: horaNow,
        horaEntrada: horaNow,
        horaSalida: null
      });
      return { accion: estadoEnt === 'A' ? 'atraso' : 'entrada', marca, horaSalidaHorario: horaSalidaHor };
    }

    // 2. Si el Director marcó Licencia (L), respetar sin sobreescribir
    if (existente.estado === 'L') {
      return { accion: 'ya_registrado', marca: existente, horaSalidaHorario: horaSalidaHor };
    }

    // 3. Ya tiene Entrada y Salida registradas hoy
    if (existente.horaSalida) {
      return { accion: 'ya_registrado_completo', marca: existente, horaSalidaHorario: horaSalidaHor };
    }

    // 4. Ya está registrado (P o A), pero aún NO es la hora de salida del horario (ni 1 minuto antes)
    if (minSalida != null && minAhora < minSalida) {
      return { accion: 'ya_registrado', marca: existente, horaSalidaHorario: horaSalidaHor };
    }

    // 5. A partir de la hora exacta de salida del horario -> Registrar Salida
    const horaSalNow = horaActualExacta();
    const marca = registrarMarcaPersonal(gestion, fechaIso, persona, existente.estado || 'P', existente.metodo || metodo, {
      hora: existente.hora || existente.horaEntrada || horaSalNow,
      horaEntrada: existente.horaEntrada || existente.hora || horaSalNow,
      horaSalida: horaSalNow,
      salidaMetodo: metodo
    });
    return { accion: 'salida', marca, horaSalidaHorario: horaSalidaHor };
  }

  /* ─── Datos Biométricos Faciales (Multi-muestra 128D) ─── */
  function leerRostros() {
    return leerLS(LS_ROSTROS, {}) || {};
  }

  function guardarRostros(mapa) {
    guardarLS(LS_ROSTROS, mapa);
  }

  function calcularCentroide(descriptores) {
    if (!descriptores || !descriptores.length) return null;
    const dim = descriptores[0].length;
    const out = new Array(dim);
    for (let i = 0; i < dim; i++) {
      let s = 0;
      for (let j = 0; j < descriptores.length; j++) s += descriptores[j][i];
      out[i] = Number((s / descriptores.length).toFixed(5));
    }
    return out;
  }

  function distanciaEuclidiana(a, b) {
    let s = 0;
    for (let i = 0; i < a.length; i++) {
      const diff = a[i] - b[i];
      s += diff * diff;
    }
    return Math.sqrt(s);
  }

  function similitudCoseno(a, b) {
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    return dot / (Math.sqrt(na * nb) || 1);
  }

  // Calibración sigmoidea real para distancias euclidianas de ResNet-34 (face-api/dlib):
  // d <= 0.25 -> ~98-99%, d = 0.32 -> ~95%, d = 0.38 -> ~90%, d = 0.44 -> ~80%, d >= 0.60 -> <30%
  function distanciaAConfianza(dist) {
    const prob = 1 / (1 + Math.exp(14 * (dist - 0.54)));
    return Math.max(1, Math.min(99, Math.round(prob * 100)));
  }

  /* ─── Cargador Dinámico de Librerías (jsQR + face-api.js) ─── */
  let promesaJsQR = null;
  function cargarJsQR() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    if (!promesaJsQR) {
      promesaJsQR = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'vendor/jsqr-1.4.0.min.js';
        s.onload = () => window.jsQR ? resolve(window.jsQR) : reject(new Error('jsQR no disponible'));
        s.onerror = () => reject(new Error('No se pudo cargar el lector QR'));
        document.head.appendChild(s);
      }).catch(err => { promesaJsQR = null; throw err; });
    }
    return promesaJsQR;
  }

  let promesaFaceApi = null;
  let modelosFacialesListos = false;
  let detectorActivo = 'ssd'; // 'ssd' | 'tiny'

  async function cargarMotorFacial(onStatus) {
    if (!window.faceapi) {
      onStatus?.('Cargando motor de reconocimiento facial…');
      if (!promesaFaceApi) {
        promesaFaceApi = new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'vendor/face-api/face-api.min.js';
          s.onload = () => window.faceapi ? resolve(window.faceapi) : reject(new Error('face-api no inicializado'));
          s.onerror = () => {
            const s2 = document.createElement('script');
            s2.src = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/dist/face-api.js';
            s2.onload = () => window.faceapi ? resolve(window.faceapi) : reject(new Error('face-api CDN falló'));
            s2.onerror = () => reject(new Error('No se pudo cargar el motor facial'));
            document.head.appendChild(s2);
          };
          document.head.appendChild(s);
        }).catch(err => { promesaFaceApi = null; throw err; });
      }
      await promesaFaceApi;
    }

    if (modelosFacialesListos) return window.faceapi;

    const baseLocal = 'vendor/face-api/model';
    const baseCdn = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model';
    const baseUrl = location.protocol === 'file:' ? baseCdn : baseLocal;

    const cargarDesde = async (url) => {
      onStatus?.('Cargando red de detección facial…');
      await window.faceapi.nets.ssdMobilenetv1.loadFromUri(url);
      await window.faceapi.nets.tinyFaceDetector.loadFromUri(url);
      onStatus?.('Cargando 68 puntos faciales…');
      await window.faceapi.nets.faceLandmark68Net.loadFromUri(url);
      onStatus?.('Cargando red biométrica ResNet-34…');
      await window.faceapi.nets.faceRecognitionNet.loadFromUri(url);
    };

    try {
      await cargarDesde(baseUrl);
    } catch (_) {
      if (baseUrl !== baseCdn) {
        onStatus?.('Cargando modelos desde respaldo en línea…');
        await cargarDesde(baseCdn);
      } else {
        throw new Error('No se pudieron cargar los modelos biométricos.');
      }
    }

    modelosFacialesListos = true;
    return window.faceapi;
  }

  /* ─── Pre-procesamiento de Cámara para Laptops Sencillas ─── */
  function analizarYMejorarFrame(video, canvasProc) {
    const w = Math.min(640, video.videoWidth || 640);
    const h = Math.round(w * ((video.videoHeight || 480) / (video.videoWidth || 640)));
    if (canvasProc.width !== w || canvasProc.height !== h) {
      canvasProc.width = w;
      canvasProc.height = h;
    }
    const ctx = canvasProc.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(video, 0, 0, w, h);

    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const step = 16; // muestreo rápido
    let sum = 0, sumSq = 0, count = 0;
    for (let i = 0; i < d.length; i += 4 * step) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      sum += lum;
      sumSq += lum * lum;
      count++;
    }
    const mean = sum / Math.max(1, count);
    const std = Math.sqrt(Math.max(0, sumSq / Math.max(1, count) - mean * mean));

    // Corrección suave y continua solo cuando la escena es realmente oscura, sobreexpuesta o muy plana
    let mejorado = false;
    if (mean < 75 || mean > 210 || std < 28) {
      mejorado = true;
      const gamma = mean < 75
        ? Math.max(0.65, 1 - ((75 - mean) / 75) * 0.35)
        : (mean > 210 ? Math.min(1.3, 1 + ((mean - 210) / 45) * 0.3) : 1.0);
      const contraste = std < 28 ? Math.min(1.22, 1 + ((28 - std) / 28) * 0.22) : 1.0;
      const lut = new Uint8ClampedArray(256);
      for (let v = 0; v < 256; v++) {
        let nv = 255 * Math.pow(v / 255, gamma);
        nv = (nv - 128) * contraste + 128;
        lut[v] = nv < 0 ? 0 : (nv > 255 ? 255 : nv);
      }
      for (let i = 0; i < d.length; i += 4) {
        d[i] = lut[d[i]];
        d[i + 1] = lut[d[i + 1]];
        d[i + 2] = lut[d[i + 2]];
      }
      ctx.putImageData(img, 0, 0);
    }

    // Nitidez rápida (varianza de gradiente en la región central)
    let gradSum = 0, gradCount = 0;
    const x0 = Math.floor(w * 0.25), x1 = Math.floor(w * 0.75);
    const y0 = Math.floor(h * 0.2), y1 = Math.floor(h * 0.8);
    for (let y = y0; y < y1; y += 4) {
      for (let x = x0; x < x1 - 2; x += 4) {
        const idx = (y * w + x) * 4;
        const idxR = (y * w + x + 2) * 4;
        const g1 = d[idx] + d[idx + 1] + d[idx + 2];
        const g2 = d[idxR] + d[idxR + 1] + d[idxR + 2];
        gradSum += Math.abs(g1 - g2);
        gradCount++;
      }
    }
    const nitidez = gradSum / Math.max(1, gradCount);

    return { mean, std, nitidez, mejorado, width: w, height: h };
  }

  /* ─── Nitidez real dentro del rostro, pose de cabeza y recorte de miniatura ─── */
  function calcularNitidezRostro(canvasProc, box) {
    try {
      const ctx = canvasProc.getContext('2d', { willReadFrequently: true });
      const x0 = Math.max(0, Math.floor(box.x + box.width * 0.12));
      const y0 = Math.max(0, Math.floor(box.y + box.height * 0.12));
      const rw = Math.max(16, Math.min(canvasProc.width - x0, Math.floor(box.width * 0.76)));
      const rh = Math.max(16, Math.min(canvasProc.height - y0, Math.floor(box.height * 0.76)));
      const data = ctx.getImageData(x0, y0, rw, rh).data;
      let sum = 0, cnt = 0;
      // Operador Laplaciano 2D (detecta bordes reales y desenfoque con alta sensibilidad)
      for (let y = 1; y < rh - 1; y += 2) {
        for (let x = 1; x < rw - 1; x += 2) {
          const i = (y * rw + x) * 4;
          const lum = (idx) => 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          const c = lum(i);
          const lap = Math.abs(4 * c - lum(i - 4) - lum(i + 4) - lum(i - rw * 4) - lum(i + rw * 4));
          sum += lap;
          cnt++;
        }
      }
      return sum / Math.max(1, cnt);
    } catch (_) {
      return 12;
    }
  }

  function estimarPoseCabeza(landmarks) {
    const pts = landmarks.positions;
    const leftEdge = (pts[0].x + pts[1].x + pts[2].x) / 3;
    const rightEdge = (pts[14].x + pts[15].x + pts[16].x) / 3;
    const faceW = Math.max(1, rightEdge - leftEdge);
    const noseX = (pts[30].x * 0.7 + pts[33].x * 0.3);
    // En video crudo (sin espejo): 0.5 = frente, >0.57 = gira a su izquierda, <0.43 = gira a su derecha
    const yawRatio = (noseX - leftEdge) / faceW;
    const eyeMidY = (pts[36].y + pts[39].y + pts[42].y + pts[45].y) / 4;
    const chinY = pts[8].y;
    const noseRelY = (pts[30].y - eyeMidY) / Math.max(1, chinY - eyeMidY);
    const mouthW = Math.hypot(pts[54].x - pts[48].x, pts[54].y - pts[48].y);
    const smileRatio = mouthW / faceW;
    return { yawRatio, noseRelY, smileRatio };
  }

  function poseCoincideConPaso(poseKey, pose) {
    const y = pose.yawRatio;
    if (poseKey === 'frente') return y >= 0.41 && y <= 0.59;
    if (poseKey === 'izquierda') return y >= 0.565; // cabeza girada a izquierda del usuario (espejado)
    if (poseKey === 'derecha') return y <= 0.435;   // cabeza girada a derecha del usuario (espejado)
    if (poseKey === 'natural') return y >= 0.40 && y <= 0.60;
    if (poseKey === 'verificacion') return y >= 0.40 && y <= 0.60;
    return true;
  }

  function recortarMiniaturaRostro(sourceEl, box) {
    try {
      const sw = sourceEl.naturalWidth || sourceEl.videoWidth || sourceEl.width || 640;
      const sh = sourceEl.naturalHeight || sourceEl.videoHeight || sourceEl.height || 480;
      const refW = sourceEl.width || sw;
      const refH = sourceEl.height || sh;
      const scaleX = sw / refW;
      const scaleY = sh / refH;
      const cx = (box.x + box.width / 2) * scaleX;
      const cy = (box.y + box.height * 0.42) * scaleY;
      const ladoRaw = Math.max(box.width * scaleX, box.height * scaleY) * 1.48;
      const lado = Math.max(40, Math.min(sw, sh, ladoRaw));
      const sx = Math.max(0, Math.min(sw - lado, cx - lado / 2));
      const sy = Math.max(0, Math.min(sh - lado, cy - lado / 2));
      const c = document.createElement('canvas');
      c.width = 240;
      c.height = 240;
      const ctx = c.getContext('2d');
      ctx.drawImage(sourceEl, sx, sy, lado, lado, 0, 0, 240, 240);
      return c.toDataURL('image/jpeg', 0.84);
    } catch (_) {
      return '';
    }
  }

  /* ─── Motor Visual: Malla Facial 3D Volumétrica (solo para Registrar Rostro) ─── */
  // Profundidad anatómica Z por vértice:
  // 0..67 landmarks + 68..74 frente + 75..83 contorno superior de cabello/cráneo
  const FACE_Z_84 = [
    0.08, 0.12, 0.18, 0.24, 0.30, 0.38, 0.46, 0.54, 0.62, 0.54, 0.46, 0.38, 0.30, 0.24, 0.18, 0.12, 0.08, // 0..16 mandíbula
    0.38, 0.54, 0.64, 0.68, 0.70, // 17..21 ceja izq (arco pronunciado)
    0.70, 0.68, 0.64, 0.54, 0.38, // 22..26 ceja der
    0.74, 0.84, 0.94, 1.00,       // 27..30 puente y punta nasal (máximo relieve 3D)
    0.70, 0.80, 0.85, 0.80, 0.70, // 31..35 base y fosas nasales
    0.46, 0.52, 0.54, 0.56, 0.52, 0.50, // 36..41 ojo izq
    0.56, 0.54, 0.52, 0.46, 0.50, 0.52, // 42..47 ojo der
    0.56, 0.68, 0.76, 0.80, 0.76, 0.68, 0.56, 0.68, 0.74, 0.78, 0.74, 0.68, // 48..59 labios ext
    0.60, 0.70, 0.74, 0.70, 0.60, 0.68, 0.72, 0.68, // 60..67 labios int
    0.26, 0.44, 0.58, 0.64, 0.58, 0.44, 0.26, // 68..74 frente media
    0.10, 0.18, 0.28, 0.38, 0.42, 0.38, 0.28, 0.18, 0.10 // 75..83 contorno del cabello / cráneo
  ];

  // Triangulación anatómica completa con frente, cejas, ojos, nariz, labios y contorno de cabello
  const FACE_TRIANGLES_3D = [
    // Contorno de cabello -> Frente (cúpula craneal 3D)
    [75, 0, 68], [75, 68, 76], [76, 68, 69], [76, 69, 77], [77, 69, 70],
    [77, 70, 78], [78, 70, 71], [78, 71, 79], [79, 71, 80], [80, 71, 72],
    [80, 72, 81], [81, 72, 73], [81, 73, 82], [82, 73, 74], [82, 74, 83], [83, 74, 16],
    // Frente -> Cejas
    [68, 0, 17], [68, 17, 69], [69, 17, 18], [69, 18, 19], [69, 19, 70],
    [70, 19, 20], [70, 20, 21], [70, 21, 71], [71, 21, 27], [71, 27, 22],
    [71, 22, 72], [72, 22, 23], [72, 23, 24], [72, 24, 73], [73, 24, 25],
    [73, 25, 26], [73, 26, 74], [74, 26, 16],
    // Cejas -> Ojos -> Puente nasal
    [0, 17, 36], [17, 18, 36], [18, 37, 36], [18, 19, 37], [19, 38, 37],
    [19, 20, 38], [20, 21, 38], [21, 39, 38], [21, 27, 39],
    [22, 42, 27], [22, 23, 42], [23, 43, 42], [23, 24, 43], [24, 44, 43],
    [24, 25, 44], [25, 45, 44], [25, 26, 45], [26, 16, 45],
    // Nariz 3D (puente, laterales y punta volumétrica)
    [27, 39, 28], [28, 39, 29], [29, 39, 31], [29, 31, 30], [30, 31, 32], [30, 32, 33],
    [27, 28, 42], [28, 29, 42], [29, 35, 42], [29, 30, 35], [30, 34, 35], [30, 33, 34],
    // Pómulo y mejilla izquierda
    [0, 36, 1], [1, 36, 41], [1, 41, 2], [2, 41, 40], [2, 40, 31], [40, 39, 31],
    [2, 31, 3], [3, 31, 48], [3, 48, 4], [4, 48, 5], [5, 48, 59], [5, 59, 6],
    [6, 59, 58], [6, 58, 7], [7, 58, 57], [7, 57, 8],
    // Pómulo y mejilla derecha
    [16, 15, 45], [15, 46, 45], [15, 14, 46], [14, 47, 46], [14, 35, 47], [47, 35, 42],
    [14, 13, 35], [13, 54, 35], [13, 12, 54], [12, 11, 54], [11, 55, 54], [11, 10, 55],
    [10, 56, 55], [10, 9, 56], [9, 57, 56], [9, 8, 57],
    // Zona nasolabial y volumen labial (superior e inferior)
    [31, 49, 48], [31, 32, 49], [32, 50, 49], [32, 33, 50], [33, 51, 50],
    [33, 52, 51], [33, 34, 52], [34, 53, 52], [34, 35, 53], [35, 54, 53],
    [48, 49, 60], [49, 50, 61], [50, 51, 62], [51, 52, 62], [52, 53, 63], [53, 54, 64],
    [48, 60, 59], [59, 67, 58], [58, 66, 57], [57, 66, 56], [56, 65, 55], [55, 64, 54]
  ];

  function construirVertices3D(landmarks, box) {
    const pts = landmarks.positions;
    const verts = pts.map((p, idx) => ({ x: p.x, y: p.y, z: FACE_Z_84[idx] || 0.4 }));
    const browMidY = (pts[19].y + pts[24].y) / 2;
    const noseY = pts[30].y;
    const faceMidX = (pts[0].x + pts[16].x) / 2;
    const faceHalfW = Math.max(24, (pts[16].x - pts[0].x) / 2);
    const rise = Math.max(18, (noseY - browMidY) * 0.78);

    // 68..74: Frente media
    const fPts = [
      { x: pts[0].x + (pts[17].x - pts[0].x) * 0.18, y: pts[17].y - rise * 0.52 },
      { x: pts[18].x, y: pts[18].y - rise * 0.80 },
      { x: pts[20].x, y: pts[20].y - rise * 0.96 },
      { x: (pts[21].x + pts[22].x) / 2, y: Math.min(pts[21].y, pts[22].y) - rise * 1.02 },
      { x: pts[23].x, y: pts[23].y - rise * 0.96 },
      { x: pts[25].x, y: pts[25].y - rise * 0.80 },
      { x: pts[16].x + (pts[26].x - pts[16].x) * 0.18, y: pts[26].y - rise * 0.52 }
    ];
    fPts.forEach((fp, k) => verts.push({ x: fp.x, y: fp.y, z: FACE_Z_84[68 + k] }));

    // 75..83: Contorno superior del cabello / cúpula craneal (9 puntos en arco natural)
    const hairTopY = browMidY - rise * 1.82;
    const hairPts = [
      { x: pts[0].x - faceHalfW * 0.08, y: pts[0].y - rise * 0.42 },
      { x: faceMidX - faceHalfW * 0.94, y: browMidY - rise * 0.92 },
      { x: faceMidX - faceHalfW * 0.76, y: browMidY - rise * 1.42 },
      { x: faceMidX - faceHalfW * 0.42, y: browMidY - rise * 1.72 },
      { x: faceMidX,                    y: hairTopY },
      { x: faceMidX + faceHalfW * 0.42, y: browMidY - rise * 1.72 },
      { x: faceMidX + faceHalfW * 0.76, y: browMidY - rise * 1.42 },
      { x: faceMidX + faceHalfW * 0.94, y: browMidY - rise * 0.92 },
      { x: pts[16].x + faceHalfW * 0.08, y: pts[16].y - rise * 0.42 }
    ];
    hairPts.forEach((hp, k) => verts.push({ x: hp.x, y: hp.y, z: FACE_Z_84[75 + k] }));
    return verts;
  }

  function dibujarMallaFacial3D(ctx, landmarks, box, tema = 'cyan', fase = 0, opts = {}) {
    const paletas = {
      green: { r: 74, g: 222, b: 128, core: '#ecfdf5' },
      cyan:  { r: 56, g: 189, b: 248, core: '#f0f9ff' },
      amber: { r: 251, g: 191, b: 36, core: '#fffbeb' },
      red:   { r: 248, g: 113, b: 113, core: '#fef2f2' }
    };
    const pal = paletas[tema] || paletas.cyan;
    const verts = construirVertices3D(landmarks, box);
    const zScale = Math.max(box.width, box.height) * 0.62;

    // Luz direccional 3D (crea sombras en costados y brillos en nariz, pómulos, cejas y labios)
    const lx = -0.34, ly = -0.44, lz = 0.83;
    const scanY = box.y - box.height * 0.35 + ((Math.sin(fase * 2.0) * 0.5 + 0.5) * box.height * 1.55);

    ctx.save();
    // 1. Facetas triangulares sombreadas en 3D (volumen escultórico)
    for (let t = 0; t < FACE_TRIANGLES_3D.length; t++) {
      const [ia, ib, ic] = FACE_TRIANGLES_3D[t];
      const a = verts[ia], b = verts[ib], c = verts[ic];
      if (!a || !b || !c) continue;
      const ux = b.x - a.x, uy = b.y - a.y, uz = (b.z - a.z) * zScale;
      const vx = c.x - a.x, vy = c.y - a.y, vz = (c.z - a.z) * zScale;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const nLen = Math.hypot(nx, ny, nz) || 1;
      const ndotl = Math.max(0.06, Math.min(1, (nx * lx + ny * ly + nz * lz) / nLen));
      const avgZ = (a.z + b.z + c.z) / 3;
      const cy = (a.y + b.y + c.y) / 3;
      const scanBoost = Math.max(0, 1 - Math.abs(cy - scanY) / 36) * 0.14;

      const fillAlpha = (0.04 + ndotl * 0.20 * (0.4 + avgZ * 0.7) + scanBoost).toFixed(3);
      const strokeAlpha = (0.14 + avgZ * 0.44 + scanBoost * 1.1).toFixed(3);

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.fillStyle = `rgba(${pal.r}, ${pal.g}, ${pal.b}, ${fillAlpha})`;
      ctx.fill();
      ctx.lineWidth = 0.6 + avgZ * 0.6;
      ctx.strokeStyle = `rgba(${pal.r}, ${pal.g}, ${pal.b}, ${strokeAlpha})`;
      ctx.stroke();
    }

    // 2. Rasgos anatómicos esculpidos: cabello, cejas, ojos, nariz y labios con relieve
    const trazarTrazo = (indices, cerrar, grosor, alpha) => {
      ctx.beginPath();
      indices.forEach((idx, k) => {
        const p = verts[idx];
        if (!p) return;
        if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      });
      if (cerrar) ctx.closePath();
      ctx.lineWidth = grosor;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(${pal.r}, ${pal.g}, ${pal.b}, ${alpha})`;
      ctx.stroke();
    };
    // Contorno del cabello y mandíbula (silueta craneal completa)
    trazarTrazo([0, 75, 76, 77, 78, 79, 80, 81, 82, 83, 16], false, 1.8, 0.72);
    trazarTrazo([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], false, 1.4, 0.55);
    // Cejas pronunciadas
    trazarTrazo([17, 18, 19, 20, 21], false, 2.3, 0.92);
    trazarTrazo([22, 23, 24, 25, 26], false, 2.3, 0.92);
    // Ojos + anillos suaves de iris
    trazarTrazo([36, 37, 38, 39, 40, 41], true, 1.5, 0.88);
    trazarTrazo([42, 43, 44, 45, 46, 47], true, 1.5, 0.88);
    [[36, 39, 37, 41], [42, 45, 43, 47]].forEach(([a, b, t, bt]) => {
      const ix = (verts[a].x + verts[b].x) / 2;
      const iy = (verts[t].y + verts[bt].y) / 2;
      const ir = Math.max(2.6, Math.hypot(verts[b].x - verts[a].x, verts[b].y - verts[a].y) * 0.22);
      ctx.beginPath();
      ctx.arc(ix, iy, ir, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${pal.r}, ${pal.g}, ${pal.b}, 0.75)`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });
    // Puente y base de la nariz (relieve 3D)
    trazarTrazo([27, 28, 29, 30], false, 2.1, 0.95);
    trazarTrazo([31, 32, 33, 34, 35], false, 1.6, 0.86);
    // Labios exterior e interior con relleno translúcido de volumen
    ctx.beginPath();
    [48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59].forEach((idx, k) => {
      if (k === 0) ctx.moveTo(verts[idx].x, verts[idx].y); else ctx.lineTo(verts[idx].x, verts[idx].y);
    });
    ctx.closePath();
    ctx.fillStyle = `rgba(${pal.r}, ${pal.g}, ${pal.b}, 0.20)`;
    ctx.fill();
    trazarTrazo([48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59], true, 1.7, 0.92);
    trazarTrazo([60, 61, 62, 63, 64, 65, 66, 67], true, 1.15, 0.72);

    // 3. Puntos circulares 3D (esferas con profundidad y brillo especular)
    for (let i = 0; i < verts.length; i++) {
      const v = verts[i];
      const radio = 1.3 + v.z * 2.2;
      const alpha = (0.34 + v.z * 0.64).toFixed(3);
      ctx.beginPath();
      ctx.arc(v.x, v.y, radio * 1.9, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${pal.r}, ${pal.g}, ${pal.b}, ${(v.z * 0.22).toFixed(3)})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(v.x, v.y, radio, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${pal.r}, ${pal.g}, ${pal.b}, ${alpha})`;
      ctx.fill();
      if (v.z > 0.36) {
        ctx.beginPath();
        ctx.arc(v.x - radio * 0.26, v.y - radio * 0.26, radio * 0.4, 0, Math.PI * 2);
        ctx.fillStyle = pal.core;
        ctx.fill();
      }
    }

    // 4. Anillo de progreso de captura automática
    if (typeof opts.progreso === 'number' && opts.progreso > 0) {
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height * 0.42;
      const r = Math.max(box.width, box.height) * 0.72;
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, opts.progreso));
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#4ade80';
      ctx.stroke();
    }
    ctx.restore();
  }

  // Caché de miniaturas como HTMLImageElement para dibujar la foto encima de la cabeza a 60 FPS sin parpadeo
  const cacheImagenesRostro = new Map();
  function obtenerImagenCacheada(dataUrl) {
    if (!dataUrl) return null;
    let img = cacheImagenesRostro.get(dataUrl);
    if (!img) {
      img = new Image();
      img.src = dataUrl;
      cacheImagenesRostro.set(dataUrl, img);
    }
    return (img.complete && img.naturalWidth > 0) ? img : null;
  }

  // Recuadro limpio alrededor del rostro + tarjeta flotante ENCIMA DE LA CABEZA con foto, nombre completo y estado
  function dibujarTarjetaSobreCabeza(ctx, box, opts = {}) {
    const {
      tema = 'cyan',
      nombre = '',
      estado = '',
      sublinea = '',
      fotoUrl = '',
      inicialesTxt = ''
    } = opts;

    const paletas = {
      green: { stroke: '#4ade80', glow: 'rgba(34, 197, 94, 0.32)', badgeBg: '#16a34a', cardBg: 'rgba(6, 20, 42, 0.90)' },
      teal:  { stroke: '#2dd4bf', glow: 'rgba(20, 184, 166, 0.34)', badgeBg: '#0d9488', cardBg: 'rgba(6, 24, 42, 0.90)' },
      amber: { stroke: '#fbbf24', glow: 'rgba(245, 158, 11, 0.32)', badgeBg: '#d97706', cardBg: 'rgba(22, 18, 8, 0.90)' },
      cyan:  { stroke: '#38bdf8', glow: 'rgba(56, 189, 248, 0.28)', badgeBg: '#0284c7', cardBg: 'rgba(8, 20, 44, 0.88)' },
      red:   { stroke: '#f87171', glow: 'rgba(239, 68, 68, 0.30)', badgeBg: '#dc2626', cardBg: 'rgba(32, 10, 16, 0.90)' }
    };
    const pal = paletas[tema] || paletas.cyan;

    ctx.save();
    // 1. Recuadro limpio alrededor del rostro (cuando hay rostro detectado)
    let anchorCx = ctx.canvas.width / 2;
    let anchorTopY = 74;
    if (box) {
      const pad = 10;
      const rx = box.x - pad;
      const ry = box.y - pad * 1.3;
      const rw = box.width + pad * 2;
      const rh = box.height + pad * 2.3;
      anchorCx = rx + rw / 2;
      anchorTopY = ry;

      // Borde completo suavizado + esquinas acentuadas (recuadro nítido alrededor del rostro)
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = pal.stroke;
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(rx, ry, rw, rh, 14); else ctx.rect(rx, ry, rw, rh);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Acento en las 4 esquinas para efecto biométrico elegante
      const cl = Math.max(16, Math.min(26, rw * 0.16));
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx, ry + cl); ctx.lineTo(rx, ry + 6);
      ctx.moveTo(rx + 6, ry); ctx.lineTo(rx + cl, ry);
      ctx.moveTo(rx + rw - cl, ry); ctx.lineTo(rx + rw - 6, ry);
      ctx.moveTo(rx + rw, ry + 6); ctx.lineTo(rx + rw, ry + cl);
      ctx.moveTo(rx, ry + rh - cl); ctx.lineTo(rx, ry + rh - 6);
      ctx.moveTo(rx + 6, ry + rh); ctx.lineTo(rx + cl, ry + rh);
      ctx.moveTo(rx + rw - cl, ry + rh); ctx.lineTo(rx + rw - 6, ry + rh);
      ctx.moveTo(rx + rw, ry + rh - 6); ctx.lineTo(rx + rw, ry + rh - cl);
      ctx.stroke();
    }

    // 2. Tarjeta flotante ENCIMA DE LA CABEZA: Foto circular + Nombre completo + Estado asignado
    if (nombre || estado) {
      const avatarSize = 44;
      const padX = 12;
      const padY = 8;
      ctx.font = '800 13px Lexend, Inter, sans-serif';
      const wNom = ctx.measureText(nombre).width;
      ctx.font = '700 11.5px Lexend, Inter, sans-serif';
      const estadoLinea = sublinea ? `${estado} · ${sublinea}` : estado;
      const wEst = ctx.measureText(estadoLinea).width + 18;
      const textColW = Math.max(wNom, wEst, 118);
      const cardW = Math.min(ctx.canvas.width - 16, padX * 2 + avatarSize + 10 + textColW);
      const cardH = avatarSize + padY * 2;
      const cardX = Math.max(8, Math.min(ctx.canvas.width - cardW - 8, anchorCx - cardW / 2));
      const cardY = box ? Math.max(8, anchorTopY - cardH - 10) : 14;

      // Fondo tarjeta flotante
      ctx.fillStyle = pal.cardBg;
      ctx.strokeStyle = pal.stroke;
      ctx.lineWidth = 1.6;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(cardX, cardY, cardW, cardH, 13); else ctx.rect(cardX, cardY, cardW, cardH);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Foto circular (o iniciales si no tiene foto registrada)
      const avX = cardX + padX;
      const avY = cardY + padY;
      const avR = avatarSize / 2;
      const imgObj = obtenerImagenCacheada(fotoUrl);
      ctx.save();
      ctx.beginPath();
      ctx.arc(avX + avR, avY + avR, avR, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      if (imgObj) {
        ctx.drawImage(imgObj, avX, avY, avatarSize, avatarSize);
      } else {
        ctx.fillStyle = pal.badgeBg;
        ctx.fillRect(avX, avY, avatarSize, avatarSize);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 15px Lexend, Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(inicialesTxt || 'P', avX + avR, avY + avR + 1);
      }
      ctx.restore();

      // Anillo brillante alrededor de la foto
      ctx.beginPath();
      ctx.arc(avX + avR, avY + avR, avR, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = pal.stroke;
      ctx.stroke();

      // Nombre completo
      const txtX = avX + avatarSize + 10;
      const maxTxtW = cardW - (txtX - cardX) - padX;
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 13px Lexend, Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(nombre, txtX, cardY + 10, maxTxtW);

      // Píldora de estado (Presente / Salida / Ya registrado)
      if (estadoLinea) {
        ctx.font = '700 11px Lexend, Inter, sans-serif';
        const pillW = Math.min(maxTxtW, ctx.measureText(estadoLinea).width + 16);
        const pillY = cardY + 30;
        ctx.fillStyle = pal.badgeBg;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(txtX, pillY, pillW, 20, 999); else ctx.rect(txtX, pillY, pillW, 20);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.textBaseline = 'middle';
        ctx.fillText(estadoLinea, txtX + 8, pillY + 10.5, pillW - 14);
      }
    }
    ctx.restore();
  }

  /* ─── Matching Biométrico de Alta Precisión (Anti-Hermanos) ─── */
  function identificarRostroAltaPrecision(descriptorLive, rostrosDB, personalLista, cfg) {
    const umbral = Number(cfg.umbralFacial || 0.44);
    const margenMin = Number(cfg.margenHermanos || 0.055);
    const candidatos = [];

    for (const persona of personalLista) {
      const reg = rostrosDB[persona.id];
      if (!reg || !Array.isArray(reg.muestras) || !reg.muestras.length) continue;
      const dists = reg.muestras.map(m => distanciaEuclidiana(descriptorLive, m)).sort((a, b) => a - b);
      const minDist = dists[0];
      const top2Avg = dists.length >= 2 ? (dists[0] + dists[1]) / 2 : dists[0];
      // Calcular centroide aritmético real sobre las muestras (corrige cualquier centroide normalizado previo)
      const centroideReal = calcularCentroide(reg.muestras);
      const centDist = centroideReal ? distanciaEuclidiana(descriptorLive, centroideReal) : minDist;
      const cosSim = centroideReal ? similitudCoseno(descriptorLive, centroideReal) : 0;
      const score = 0.50 * minDist + 0.30 * top2Avg + 0.20 * centDist;
      candidatos.push({ persona, score, minDist, centDist, cosSim });
    }

    if (!candidatos.length) return { estado: 'sin_enrolados' };
    candidatos.sort((a, b) => a.score - b.score);

    const mejor = candidatos[0];
    const segundo = candidatos[1] || null;
    const margen = segundo ? (segundo.score - mejor.score) : 1.0;

    // Confianza calibrada según curva sigmoidea de ResNet-34 (distancia euclidiana real)
    const confianza = distanciaAConfianza(mejor.score);

    if (mejor.score > umbral) {
      return { estado: 'desconocido', score: mejor.score, confianza };
    }
    if (segundo && margen < margenMin) {
      return {
        estado: 'ambiguo',
        persona: mejor.persona,
        segundo: segundo.persona,
        score: mejor.score,
        margen,
        confianza
      };
    }
    return {
      estado: 'coincidencia',
      persona: mejor.persona,
      score: mejor.score,
      margen,
      confianza,
      cosSim: mejor.cosSim
    };
  }

  /* ─── Días de clase configurados (Sede Central) para filtrar reportes mensuales ─── */
  function obtenerDiasClaseConfigurados() {
    const porDefecto = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    try {
      const cfg = leerLS('cea_subcentros_cfg_v1', {}) || {};
      const central = cfg.central;
      if (central && Array.isArray(central.diasGuia) && central.diasGuia.length) {
        return new Set(central.diasGuia);
      }
      // Si no hay 'central' guardado pero existe otra sede con días configurados, usar la unión
      const vals = Object.values(cfg).filter(s => s && Array.isArray(s.diasGuia) && s.diasGuia.length);
      if (vals.length) {
        const union = new Set();
        vals.forEach(s => s.diasGuia.forEach(d => union.add(d)));
        if (union.size) return union;
      }
    } catch (_) {}
    return new Set(porDefecto);
  }

  /* ─── Construcción de Rango de Fechas para Reportes (5 Periodos) ─── */
  function obtenerFechasPeriodo(tipoPeriodo, fechaRef, gestion, semestreSel) {
    const dRef = new Date((fechaRef || hoyIsoLocal()) + 'T12:00:00');
    const pad = n => String(n).padStart(2, '0');
    const toIso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    if (tipoPeriodo === 'diario') {
      const sub = `Fecha de registro: ${formatearDMY(fechaRef)} (${diaSemanaDeIso(fechaRef)})`;
      return {
        titulo: `REPORTE DIARIO — ${formatearFechaLarga(fechaRef).toUpperCase()}`,
        subtitulo: sub,
        subtituloHtml: `<strong>Fecha de registro: ${esc(formatearDMY(fechaRef))} (${esc(diaSemanaDeIso(fechaRef))})</strong>`,
        fechas: [fechaRef]
      };
    }

    if (tipoPeriodo === 'semanal') {
      const dow = dRef.getDay();
      const diffLunes = dow === 0 ? -6 : (1 - dow);
      const lunes = new Date(dRef);
      lunes.setDate(dRef.getDate() + diffLunes);
      const fechas = [];
      for (let i = 0; i < 6; i++) {
        const cur = new Date(lunes);
        cur.setDate(lunes.getDate() + i);
        fechas.push(toIso(cur));
      }
      const sub = `Semana de registro del ${formatearDMY(fechas[0])} al ${formatearDMY(fechas[fechas.length - 1])}`;
      return {
        titulo: `REPORTE SEMANAL DE ASISTENCIA DOCENTE`,
        subtitulo: sub,
        subtituloHtml: `<strong>Semana de registro del ${esc(formatearDMY(fechas[0]))} al ${esc(formatearDMY(fechas[fechas.length - 1]))}</strong>`,
        fechas
      };
    }

    if (tipoPeriodo === 'mensual') {
      const y = dRef.getFullYear();
      const m = dRef.getMonth();
      const ultimoDia = new Date(y, m + 1, 0).getDate();
      const diasClase = obtenerDiasClaseConfigurados();
      const dataGestionMes = leerTodoAsistencia()[String(y)] || {};
      const fechas = [];
      for (let day = 1; day <= ultimoDia; day++) {
        const cur = new Date(y, m, day);
        const iso = toIso(cur);
        if (cur.getDay() === 0) continue;
        const nomDia = diaSemanaDeIso(iso);
        const tieneRegistro = dataGestionMes[iso] && Object.keys(dataGestionMes[iso]).length > 0;
        if (diasClase.has(nomDia) || tieneRegistro) {
          fechas.push(iso);
        }
      }
      const sub = `Mes de registro: ${MESES_ES[m]} de ${y}`;
      return {
        titulo: `REPORTE MENSUAL — ${MESES_ES[m].toUpperCase()} ${y}`,
        subtitulo: sub,
        subtituloHtml: `<strong>Mes de registro: ${esc(MESES_ES[m])} de ${y}</strong>`,
        fechas
      };
    }

    if (tipoPeriodo === 'semestral') {
      const y = Number(gestion) || dRef.getFullYear();
      const esPrimero = String(semestreSel || '').toLowerCase().includes('primer');
      const mIni = esPrimero ? 0 : 6;
      const mFin = esPrimero ? 5 : 11;
      const todo = leerTodoAsistencia()[String(y)] || {};
      const fechasConDatos = Object.keys(todo).filter(f => {
        const mm = Number(f.slice(5, 7)) - 1;
        return mm >= mIni && mm <= mFin;
      }).sort();
      return {
        titulo: `REPORTE SEMESTRAL — ${esPrimero ? 'PRIMER SEMESTRE' : 'SEGUNDO SEMESTRE'} ${y}`,
        subtitulo: `Periodo: ${esPrimero ? 'Enero – Junio' : 'Julio – Diciembre'} · Gestión ${y}`,
        fechas: fechasConDatos,
        mesesIndices: Array.from({ length: 6 }, (_, i) => mIni + i),
        anio: y
      };
    }

    // Anual
    const y = Number(gestion) || dRef.getFullYear();
    const todo = leerTodoAsistencia()[String(y)] || {};
    const fechasConDatos = Object.keys(todo).sort();
    return {
      titulo: `REPORTE ANUAL DE ASISTENCIA DOCENTE — GESTIÓN ${y}`,
      subtitulo: `Consolidado Anual Enero – Diciembre ${y}`,
      fechas: fechasConDatos,
      mesesIndices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      anio: y
    };
  }

  /* ─── Motor de Horas Aleatorias Realistas sin Colisiones (mín. 15–20 s y segundos únicos) ─── */
  function _hmsASeg(hms) {
    if (!hms || typeof hms !== 'string') return null;
    const p = hms.trim().split(':').map(n => parseInt(n, 10));
    if (p.length < 2 || p.some(x => Number.isNaN(x))) return null;
    return p[0] * 3600 + p[1] * 60 + (p[2] || 0);
  }

  function _segAHms(seg) {
    const c = Math.max(0, Math.min(86399, Math.round(seg)));
    return `${String(Math.floor(c / 3600)).padStart(2, '0')}:${String(Math.floor((c % 3600) / 60)).padStart(2, '0')}:${String(c % 60).padStart(2, '0')}`;
  }

  function crearRegistroHorasUsadas(fechaIso) {
    const usadosSeg = [];
    const usadosSS = new Set();
    try {
      const g = String(fechaIso || hoyIsoLocal()).slice(0, 4);
      const dia = (leerTodoAsistencia()[g] || {})[fechaIso] || {};
      Object.values(dia).forEach(m => {
        if (!m) return;
        [m.horaEntrada || m.hora, m.horaSalida].forEach(h => {
          const s = _hmsASeg(h);
          if (s !== null) {
            usadosSeg.push(s);
            usadosSS.add(s % 60);
          }
        });
      });
    } catch (_) {}
    return { usadosSeg, usadosSS };
  }

  function generarHoraAleatoriaEnVentana(baseMin, deltaMinInicio, deltaMinFin, usados) {
    const minIni = Math.round((baseMin + deltaMinInicio) * 60);
    const minFin = Math.round((baseMin + deltaMinFin) * 60);
    const lo = Math.min(minIni, minFin);
    const hi = Math.max(minIni, minFin);
    const span = Math.max(1, hi - lo + 1);

    if (!usados || !Array.isArray(usados.usadosSeg)) {
      return _segAHms(lo + Math.floor(Math.random() * span));
    }

    const { usadosSeg, usadosSS } = usados;
    const minGaps = [18, 15, 12, 8, 5, 1];
    let elegido = null;

    // 1. Intentar separación de 18s→15s→… Y segundo (:SS) irrepetible
    for (const gap of minGaps) {
      for (let i = 0; i < 120; i++) {
        const cand = lo + Math.floor(Math.random() * span);
        if (usadosSS.size < 60 && usadosSS.has(cand % 60)) continue;
        if (usadosSeg.every(u => Math.abs(cand - u) >= gap)) {
          elegido = cand;
          break;
        }
      }
      if (elegido !== null) break;
    }

    // 2. Si la ventana es muy estrecha para tantos docentes, asegurar al menos máxima separación posible
    if (elegido === null) {
      let mejorDist = -1;
      for (let i = 0; i < 120; i++) {
        const cand = lo + Math.floor(Math.random() * span);
        const dist = usadosSeg.length ? Math.min(...usadosSeg.map(u => Math.abs(cand - u))) : 999;
        if (dist > mejorDist) {
          mejorDist = dist;
          elegido = cand;
        }
      }
    }

    if (elegido === null) elegido = lo + Math.floor(Math.random() * span);
    const clampSeg = Math.max(0, Math.min(86399, elegido));
    usadosSeg.push(clampSeg);
    usadosSS.add(clampSeg % 60);
    return _segAHms(clampSeg);
  }

  function generarEntradaAleatoria(persona, fechaIso, minutosAntes = 5, usados = null) {
    const cfgAct = leerConfig();
    const turno = normalizar(persona.turno || derivarTurnoDesdeHorario(persona, fechaIso));
    const esTarde = turno.includes('tarde') && !turno.includes('manana');
    const baseStr = esTarde ? (cfgAct.horaEntradaTarde || '14:00') : (cfgAct.horaEntradaManana || '08:00');
    const baseMin = parsearHHMMaMinutos(baseStr) ?? (esTarde ? 840 : 480);
    const vent = Math.max(1, Number(minutosAntes || 5));
    return generarHoraAleatoriaEnVentana(baseMin, -vent, 0, usados || crearRegistroHorasUsadas(fechaIso));
  }

  function generarSalidaAleatoria(persona, fechaIso, minutosDespues = 7, usados = null) {
    const salStr = obtenerHoraSalidaHorario(persona, fechaIso);
    const baseMin = parsearHHMMaMinutos(salStr) ?? 740;
    const vent = Math.max(1, Number(minutosDespues || 7));
    return generarHoraAleatoriaEnVentana(baseMin, 0, vent, usados || crearRegistroHorasUsadas(fechaIso));
  }

  function obtenerFechasHabilesFuturas(fechaBaseIso, cantidadDias) {
    const out = [];
    let cur = fechaBaseIso || hoyIsoLocal();
    let guard = 0;
    while (out.length < cantidadDias && guard < 30) {
      cur = desplazarIso(cur, 1);
      const d = new Date(cur + 'T12:00:00');
      if (d.getDay() !== 0) out.push(cur);
      guard++;
    }
    return out;
  }

  function obtenerFechasHabilesEnRango(desdeIso, hastaIso) {
    if (!desdeIso || !hastaIso) return [];
    const lo = desdeIso <= hastaIso ? desdeIso : hastaIso;
    const hi = desdeIso <= hastaIso ? hastaIso : desdeIso;
    const out = [];
    let cur = lo;
    let guard = 0;
    while (cur <= hi && guard < 90) {
      const d = new Date(cur + 'T12:00:00');
      if (d.getDay() !== 0) out.push(cur);
      cur = desplazarIso(cur, 1);
      guard++;
    }
    return out;
  }

  /* ─── Generación de Documento PDF / Impresión ─── */
  async function exportarDocumentoAsistenciaDocente(opts) {
    const {
      descargar,
      periodo,
      modo, // 'simple' | 'hora'
      categoria,
      turnoFiltro,
      fechaRef,
      gestion,
      semestre,
      emisionPersonalizada,
      dataGestionOverride,
      columnaFinal = 'obs', // 'obs' | 'conteo'
      observacionTexto = '',
      incluirSelloDirector = true,
      alcanceDiario = 'dia', // 'dia' | 'semana' | 'mes' | 'semestre' | 'rango'
      alcanceSemanal = 'semana', // 'semana' | 'mes' | 'anio' | 'rango'
      fechaDesde = '',
      fechaHasta = '',
      mesesSeleccionados = null,
      semestresSeleccionados = null,
      onStatus
    } = opts;

    onStatus?.(descargar ? 'Generando PDF institucional…' : 'Preparando documento para impresión…');

    const rango = obtenerFechasPeriodo(periodo, fechaRef, gestion, semestre);
    const personalTodos = obtenerPersonalCEA(fechaRef);
    const personal = personalTodos.filter(p => {
      if (categoria !== 'todos' && p.categoria !== categoria) return false;
      if (turnoFiltro !== 'todos') {
        const tNorm = normalizar(p.turno);
        if (turnoFiltro === 'manana' && !tNorm.includes('manana')) return false;
        if (turnoFiltro === 'tarde' && !tNorm.includes('tarde')) return false;
      }
      return true;
    });

    const dataGestion = dataGestionOverride || leerTodoAsistencia()[String(gestion)] || {};
    const textosCea = leerLS('cea_textos', {}) || {};
    const dirTexto = textosCea.director_nombre || document.getElementById('display-director-nombre')?.textContent?.trim() || 'DIRECCIÓN CEA';
    const telTexto = textosCea.director_tel || document.getElementById('display-director-tel')?.textContent?.trim() || '+591 71580845';
    const correoTexto = textosCea.director_correo || document.getElementById('display-director-correo')?.textContent?.trim() || 'ceachulumani@gmail.com';
    const dirFisica = textosCea.institucion_direccion || 'Chulumani – Zona Tolopata, Av. Luis Alcázar Uría S/N, La Paz, Bolivia';
    const logoSrc = (location.protocol === 'file:' && window.KARDEX_LOGO_BASE64) ? window.KARDEX_LOGO_BASE64 : 'logo.png';
    const turnoPrintLabel = turnoFiltro === 'manana' ? 'Mañana' : (turnoFiltro === 'tarde' ? 'Tarde' : 'Mañana y Tarde');

    const buildHeaderHtml = (subHtml) => `
      <div class="formal-head">
        <div class="formal-head-left">
          <img src="${logoSrc}" alt="CEA" class="formal-logo">
          <div>
            <div class="formal-kicker">CENTRO DE EDUCACIÓN ALTERNATIVA</div>
            <h1 class="formal-inst">CEA "MADRE MARIE POUSSEPIN"</h1>
            <div class="formal-sub">Res. Adm. 176/2013 · SIE: 80630044 · Chulumani – Sud Yungas – La Paz</div>
          </div>
        </div>
        <div class="formal-head-right">
          <div class="formal-doc-title">CONTROL DE ASISTENCIA</div>
          <div class="formal-doc-sub">PLANTEL DOCENTE Y ADMINISTRATIVO</div>
          <div class="formal-doc-period">${subHtml}</div>
        </div>
      </div>
      <div class="formal-meta">
        <div><strong>Gestión:</strong> ${esc(gestion)}</div>
        <div><strong>Semestre:</strong> ${esc(semestre)}</div>
        <div><strong>Turno:</strong> ${esc(turnoPrintLabel)}</div>
        <div><strong>Emisión:</strong> ${esc(emisionPersonalizada || `${formatearDMY(hoyIsoLocal())} ${horaActualExacta().slice(0, 5)}`)}</div>
      </div>
    `;
    const headerHtml = buildHeaderHtml(rango.subtituloHtml || esc(rango.subtitulo));

    const footerHtml = `
      <footer class="formal-footer">
        <span>${esc(dirFisica)}</span>
        <span>Cel.: ${esc(telTexto)}</span>
        <span>Correo: ${esc(correoTexto)}</span>
      </footer>
    `;

    const watermarkHtml = `<img src="${logoSrc}" alt="" class="formal-watermark" aria-hidden="true">`;

    const firmasHtml = incluirSelloDirector ? `
      <div class="calif-print-signatures" style="display:flex;justify-content:center;margin-top:8mm;text-align:center">
        <div class="calif-print-signature-box" style="display:inline-block;width:auto;min-width:0">
          <div style="height:10mm"></div>
          <div class="calif-print-nombre" style="border-top:1pt solid #0f172a;padding:2pt 6pt 0;font-weight:700;font-size:8pt;white-space:nowrap">${esc(dirTexto)}</div>
          <div class="calif-print-cargo" style="font-size:7pt;font-weight:700;color:#334155">DIRECTOR(A)</div>
          <div class="calif-print-inst" style="font-size:6.6pt;color:#475569">CEA "Madre Marie Poussepín"</div>
        </div>
      </div>
    ` : '';

    const estadoTexto = (st) => {
      if (st === 'P') return 'Presente';
      if (st === 'A') return 'Atraso';
      if (st === 'F') return 'Falta';
      if (st === 'L') return 'Licencia';
      return '—';
    };

    const catTag = c => c === 'administrativo' ? 'Administrativo' : (c === 'humanistica' ? 'Humanística' : 'Técnica');
    const metodoTag = m => m === 'qr' ? 'QR' : (m === 'facial' ? 'Facial' : 'Manual');

    let seccionesHtml = '';

    if (periodo === 'diario') {
      const usarObs = columnaFinal === 'obs';
      const totalCols = usarObs ? 8 : 7;
      const adminsLista = personal.filter(p => p.categoria === 'administrativo');
      const docsLista = personal.filter(p => p.categoria !== 'administrativo');

      // Expandir alcance para imprimir en formato Diario: 1 día, toda la semana, todo el mes o todo el semestre
      let fechasDiario = rango.fechas;
      if (alcanceDiario === 'semana') {
        const rSem = obtenerFechasPeriodo('semanal', fechaRef, gestion, semestre);
        const diasClase = obtenerDiasClaseConfigurados();
        fechasDiario = rSem.fechas.filter(fd => {
          const tieneReg = dataGestion[fd] && Object.keys(dataGestion[fd]).length > 0;
          return diasClase.has(diaSemanaDeIso(fd)) || tieneReg;
        });
        if (!fechasDiario.length) fechasDiario = rSem.fechas;
      } else if (alcanceDiario === 'mes') {
        const rMes = obtenerFechasPeriodo('mensual', fechaRef, gestion, semestre);
        fechasDiario = rMes.fechas.length ? rMes.fechas : rango.fechas;
      } else if (alcanceDiario === 'semestre') {
        const rSemes = obtenerFechasPeriodo('semestral', fechaRef, gestion, semestre);
        fechasDiario = rSemes.fechas.length ? rSemes.fechas : rango.fechas;
      } else if (alcanceDiario === 'rango' && fechaDesde && fechaHasta) {
        const iniIso = fechaDesde <= fechaHasta ? fechaDesde : fechaHasta;
        const finIso = fechaDesde <= fechaHasta ? fechaHasta : fechaDesde;
        const diasClase = obtenerDiasClaseConfigurados();
        const pad2 = n => String(n).padStart(2, '0');
        const cur = new Date(iniIso + 'T12:00:00');
        const lim = new Date(finIso + 'T12:00:00');
        const listaRango = [];
        let guard = 0;
        while (cur <= lim && guard < 185) {
          const iso = `${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}-${pad2(cur.getDate())}`;
          const tieneReg = dataGestion[iso] && Object.keys(dataGestion[iso]).length > 0;
          if (iniIso === finIso || (cur.getDay() !== 0 && (diasClase.has(diaSemanaDeIso(iso)) || tieneReg))) {
            listaRango.push(iso);
          }
          cur.setDate(cur.getDate() + 1);
          guard++;
        }
        fechasDiario = listaRango.length ? listaRango : [iniIso];
      }

      seccionesHtml = fechasDiario.map(f => {
        const regDia = dataGestion[f] || {};
        const theadDia = `<tr>
          <th style="width:22pt">N°</th>
          <th>Apellidos y Nombres</th>
          <th>Cargo / Área</th>
          <th style="width:66pt">Categoría</th>
          <th style="width:58pt">Hora Ingreso</th>
          <th style="width:58pt">Hora Salida</th>
          <th style="width:62pt">Estado</th>
          ${usarObs ? `<th style="width:105pt">Observación</th>` : ''}
        </tr>`;
        const renderGrupoDiario = (lista, tituloGrupo) => {
          if (!lista.length) return '';
          const sep = `<tr class="group-sep-row"><td colspan="${totalCols}" style="text-align:left;font-weight:800;font-size:7.2pt;background:#d9ebe0!important;color:#063b17;letter-spacing:0.04em;padding:2.5pt 6pt">${esc(tituloGrupo)}</td></tr>`;
          const rows = lista.map((p, idx) => {
            const m = regDia[p.id] || {};
            const st = m.estado || '';
            const hEnt = m.horaEntrada || m.hora || '—';
            const hSal = m.horaSalida || '—';
            const obsVal = m.observacion || observacionTexto || '';
            return `
              <tr class="${idx % 2 === 1 ? 'row-par' : 'row-impar'}">
                <td>${idx + 1}</td>
                <td style="text-align:left;font-weight:700">${esc(p.nombre)}</td>
                <td style="text-align:left">${esc(p.cargo)}</td>
                <td>${esc(catTag(p.categoria))}</td>
                <td style="font-weight:700">${esc(hEnt)}</td>
                <td style="font-weight:700;color:#0f766e">${esc(hSal)}</td>
                <td class="st-cell st-${st}">${st ? esc(estadoTexto(st)) : 'Sin registro'}</td>
                ${usarObs ? `<td style="text-align:left;font-size:6.8pt">${esc(obsVal)}</td>` : ''}
              </tr>
            `;
          }).join('');
          return sep + rows;
        };
        const subDiaHtml = `<strong>Fecha de registro: ${esc(formatearDMY(f))} (${esc(diaSemanaDeIso(f))})</strong>`;
        return `<section class="formal-page">${watermarkHtml}${buildHeaderHtml(subDiaHtml)}<table class="tbl-diario-fit"><thead>${theadDia}</thead><tbody>${renderGrupoDiario(adminsLista, 'PERSONAL ADMINISTRATIVO')}${renderGrupoDiario(docsLista, 'PERSONAL DOCENTE')}</tbody></table>${firmasHtml}${footerHtml}</section>`;
      }).join('');
    } else if (periodo === 'semanal' || periodo === 'mensual') {
      // Semanal: 1 hoja. Mensual: 1 hoja por cada mes seleccionado (por defecto el mes en curso)
      const esMensual = periodo === 'mensual';
      const usarObs = columnaFinal === 'obs';
      const adminsLista = personal.filter(p => p.categoria === 'administrativo');
      const docsLista = personal.filter(p => p.categoria !== 'administrativo');
      const obsSemMap = leerLS('cea_asis_doc_obs_semanal_v1', {}) || {};
      const obsMesMap = leerLS('cea_asis_doc_obs_mensual_v1', {}) || {};

      const construirSeccionGrid = (fechasHoja, subHojaHtml, headerHojaHtml) => {
        const totalCols = 2 + fechasHoja.length + (usarObs ? 1 : 4);
        const thDias = fechasHoja.map(f => {
          const dd = f.slice(8, 10);
          const ds = diaSemanaDeIso(f).slice(0, 3);
          return `<th class="col-dia-sm"><div>${ds}</div><div style="font-size:6.4pt;opacity:0.9">${dd}</div></th>`;
        }).join('');

        let theadHtml = '';
        if (esMensual) {
          const gruposMes = [];
          fechasHoja.forEach(f => {
            const key = f.slice(0, 7);
            const mIdx = Math.max(0, Math.min(11, parseInt(f.slice(5, 7), 10) - 1));
            const nombreMes = MESES_ES[mIdx] || key;
            const prev = gruposMes[gruposMes.length - 1];
            if (prev && prev.key === key) prev.span++;
            else gruposMes.push({ key, label: nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1).toLowerCase(), span: 1 });
          });
          const thMesesSpan = gruposMes.map(g => `<th colspan="${g.span}" class="th-mes-banda">${esc(g.label)}</th>`).join('');
          const thNums = fechasHoja.map(f => `<th class="col-dia-sm th-dia-num">${Number(f.slice(8, 10))}</th>`).join('');
          const thVertDias = fechasHoja.map(f => {
            const nomDia = diaSemanaDeIso(f);
            const capDia = nomDia.charAt(0).toUpperCase() + nomDia.slice(1).toLowerCase();
            return `<th class="col-dia-sm th-dia-vert"><span>${esc(capDia)}</span></th>`;
          }).join('');
          const theadTailMensual = usarObs
            ? `<th rowspan="3" style="width:60pt">Observación</th>`
            : `<th rowspan="3" class="col-stat-sm">P</th><th rowspan="3" class="col-stat-sm">A</th><th rowspan="3" class="col-stat-sm">F</th><th rowspan="3" class="col-stat-sm">L</th>`;
          theadHtml = `
            <tr>
              <th rowspan="3" class="col-num-fit">N°</th>
              <th rowspan="3" class="col-nombre-fit">Apellidos y Nombres</th>
              ${thMesesSpan}
              ${theadTailMensual}
            </tr>
            <tr>${thNums}</tr>
            <tr>${thVertDias}</tr>
          `;
        } else {
          const theadTail = usarObs
            ? `<th style="width:98pt">Observación</th>`
            : `<th style="width:16pt">P</th><th style="width:16pt">A</th><th style="width:16pt">F</th><th style="width:16pt">L</th>`;
          theadHtml = `
            <tr>
              <th style="width:18pt">N°</th>
              <th style="width:165pt">Apellidos y Nombres (Turno)</th>
              ${thDias}
              ${theadTail}
            </tr>
          `;
        }

        const rSemKey = !esMensual ? (obtenerFechasPeriodo('semanal', fechasHoja[0] || fechaRef, gestion, semestre).fechas[0] || '') : '';
        const mesKey = esMensual && fechasHoja[0] ? fechasHoja[0].slice(0, 7) : '';

        const renderFilasGrupo = (lista, tituloGrupo) => {
          if (!lista.length) return '';
          const sepRow = `<tr class="group-sep-row"><td colspan="${totalCols}" style="text-align:left;font-weight:800;font-size:${esMensual ? '6pt' : '7.2pt'};background:#d9ebe0!important;color:#063b17;letter-spacing:0.04em;padding:2.2pt 6pt">${esc(tituloGrupo)}</td></tr>`;
          const rowsHtml = lista.map((p, idx) => {
            let cP = 0, cA = 0, cF = 0, cL = 0;
            let obsPersona = '';
            fechasHoja.forEach(f => {
              const m = dataGestion[f]?.[p.id];
              const st = m?.estado;
              if (st === 'P') cP++; else if (st === 'A') cA++; else if (st === 'F') cF++; else if (st === 'L') cL++;
              if (m?.observacion) obsPersona = m.observacion;
            });
            const celdas = fechasHoja.map(f => {
              const m = dataGestion[f]?.[p.id];
              if (!m || !m.estado) return `<td class="col-dia-sm"></td>`;
              if (modo === 'hora') {
                const hEnt = (m.horaEntrada || m.hora || '').slice(0, 5);
                const hSal = (m.horaSalida || '').slice(0, 5);
                if (esMensual) {
                  return `<td class="col-dia-sm st-cell st-${m.estado}"><strong>${m.estado}</strong>${hEnt ? `<div class="hm-sm">I: ${esc(hEnt)}</div>` : ''}${hSal ? `<div class="hm-sm hm-sal">S: ${esc(hSal)}</div>` : ''}</td>`;
                }
                return `<td class="col-dia-sm st-cell st-${m.estado}"><strong>${m.estado}</strong>${hEnt ? `<div class="hm-sem">I: ${esc(hEnt)}</div>` : ''}${hSal ? `<div class="hm-sem hm-sal">S: ${esc(hSal)}</div>` : ''}</td>`;
              }
              return `<td class="col-dia-sm st-cell st-${m.estado}"><strong>${m.estado}</strong></td>`;
            }).join('');
            const obsContextual = esMensual
              ? (obsMesMap?.[String(gestion)]?.[mesKey]?.[p.id] || '')
              : (obsSemMap?.[String(gestion)]?.[rSemKey]?.[p.id] || '');
            const tailCols = usarObs
              ? `<td class="col-obs" style="text-align:left;font-size:${esMensual ? '5.4pt' : '6.6pt'}">${esc(obsContextual || obsPersona || observacionTexto || '')}</td>`
              : `<td class="${esMensual ? 'col-stat-sm' : ''}">${cP}</td><td class="${esMensual ? 'col-stat-sm' : ''}">${cA}</td><td class="${esMensual ? 'col-stat-sm' : ''}">${cF}</td><td class="${esMensual ? 'col-stat-sm' : ''}">${cL}</td>`;
            const nombreCelda = esMensual
              ? `<td class="col-nombre-fit" style="text-align:left;font-weight:700;white-space:nowrap">${esc(p.nombre)}</td>`
              : `<td style="text-align:left;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.nombre)}<span style="font-size:5.8pt;font-weight:400;color:#475569;margin-left:3pt">(${esc(p.turno)})</span></td>`;
            return `
              <tr class="${idx % 2 === 1 ? 'row-par' : 'row-impar'}">
                <td class="${esMensual ? 'col-num-fit' : ''}">${idx + 1}</td>
                ${nombreCelda}
                ${celdas}
                ${tailCols}
              </tr>
            `;
          }).join('');
          return sepRow + rowsHtml;
        };

        return `
          <section class="formal-page">
            ${watermarkHtml}
            ${headerHojaHtml}
            <table class="${esMensual ? 'tbl-mensual-fit' : 'tbl-semanal-fit'}">
              <thead>${theadHtml}</thead>
              <tbody>
                ${renderFilasGrupo(adminsLista, 'PERSONAL ADMINISTRATIVO')}
                ${renderFilasGrupo(docsLista, 'PERSONAL DOCENTE')}
              </tbody>
            </table>
            ${firmasHtml}
            ${footerHtml}
          </section>
        `;
      };

      if (esMensual && Array.isArray(mesesSeleccionados) && mesesSeleccionados.length) {
        const ySel = Number(gestion) || new Date((fechaRef || hoyIsoLocal()) + 'T12:00:00').getFullYear();
        seccionesHtml = mesesSeleccionados.map(mIdx => {
          const refIso = `${ySel}-${String(mIdx + 1).padStart(2, '0')}-15`;
          const rM = obtenerFechasPeriodo('mensual', refIso, gestion, semestre);
          const hdrM = buildHeaderHtml(rM.subtituloHtml || esc(rM.subtitulo));
          return construirSeccionGrid(rM.fechas, rM.subtituloHtml, hdrM);
        }).join('');
      } else if (!esMensual && alcanceSemanal !== 'semana') {
        const pad2 = n => String(n).padStart(2, '0');
        const toIsoL = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        const lunesDe = (iso) => {
          const d = new Date(iso + 'T12:00:00');
          const dow = d.getDay();
          d.setDate(d.getDate() + (dow === 0 ? -6 : (1 - dow)));
          return toIsoL(d);
        };
        let iniIso = fechaRef;
        let finIso = fechaRef;
        if (alcanceSemanal === 'mes') {
          const d = new Date((fechaRef || hoyIsoLocal()) + 'T12:00:00');
          iniIso = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-01`;
          const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
          finIso = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(last)}`;
        } else if (alcanceSemanal === 'anio') {
          const ySel = Number(gestion) || new Date((fechaRef || hoyIsoLocal()) + 'T12:00:00').getFullYear();
          const conDatos = Object.keys(dataGestion).sort();
          if (conDatos.length) { iniIso = conDatos[0]; finIso = conDatos[conDatos.length - 1]; }
          else { iniIso = `${ySel}-01-01`; finIso = `${ySel}-12-31`; }
        } else if (alcanceSemanal === 'rango' && fechaDesde && fechaHasta) {
          iniIso = fechaDesde <= fechaHasta ? fechaDesde : fechaHasta;
          finIso = fechaDesde <= fechaHasta ? fechaHasta : fechaDesde;
        }
        const lunesSet = [];
        const seen = new Set();
        const cur = new Date(lunesDe(iniIso) + 'T12:00:00');
        const lim = new Date(finIso + 'T12:00:00');
        let guard = 0;
        while (cur <= lim && guard < 60) {
          const lIso = toIsoL(cur);
          if (!seen.has(lIso)) { seen.add(lIso); lunesSet.push(lIso); }
          cur.setDate(cur.getDate() + 7);
          guard++;
        }
        seccionesHtml = (lunesSet.length ? lunesSet : [lunesDe(fechaRef)]).map(lIso => {
          const rW = obtenerFechasPeriodo('semanal', lIso, gestion, semestre);
          const hdrW = buildHeaderHtml(rW.subtituloHtml || esc(rW.subtitulo));
          return construirSeccionGrid(rW.fechas, rW.subtituloHtml, hdrW);
        }).join('');
      } else {
        seccionesHtml = construirSeccionGrid(rango.fechas, rango.subtituloHtml, headerHtml);
      }
    } else {
      // Semestral (1 hoja por semestre seleccionado) o Anual
      const usarObs = columnaFinal === 'obs';
      const adminsLista = personal.filter(p => p.categoria === 'administrativo');
      const docsLista = personal.filter(p => p.categoria !== 'administrativo');
      const obsSemesMap = leerLS('cea_asis_doc_obs_semestral_v1', {}) || {};
      const obsAnualMap = leerLS('cea_asis_doc_obs_anual_v1', {}) || {};

      const construirSeccionCons = (rCons, semLabel) => {
        const mesesIdx = rCons.mesesIndices || [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
        const totalCols = 3 + mesesIdx.length + (usarObs ? 1 : 5);
        const thMeses = mesesIdx.map(m => `<th class="col-mes-fit">${MESES_ES[m].slice(0, 3)}</th>`).join('');

        const renderGrupoConsolidado = (lista, tituloGrupo) => {
          if (!lista.length) return '';
          const sep = `<tr class="group-sep-row"><td colspan="${totalCols}" style="text-align:left;font-weight:800;font-size:6.8pt;background:#d9ebe0!important;color:#063b17;letter-spacing:0.04em;padding:2.3pt 6pt">${esc(tituloGrupo)}</td></tr>`;
          const rows = lista.map((p, idx) => {
            let tP = 0, tA = 0, tF = 0, tL = 0;
            let obsPersona = '';
            const celdasMes = mesesIdx.map(mIdx => {
              const pref = `${rCons.anio}-${String(mIdx + 1).padStart(2, '0')}`;
              let mP = 0, mA = 0, mF = 0, mL = 0;
              Object.entries(dataGestion).forEach(([f, diaObj]) => {
                if (!f.startsWith(pref)) return;
                const m = diaObj?.[p.id];
                const st = m?.estado;
                if (st === 'P') mP++; else if (st === 'A') mA++; else if (st === 'F') mF++; else if (st === 'L') mL++;
                if (m?.observacion) obsPersona = m.observacion;
              });
              tP += mP; tA += mA; tF += mF; tL += mL;
              const tot = mP + mA + mF + mL;
              return `<td class="col-mes-fit">${tot ? `${mP + mA}/${tot}` : '—'}</td>`;
            }).join('');
            const total = tP + tA + tF + tL;
            const pct = total ? Math.round(((tP + tA) / total) * 100) : 0;
            const obsConsVal = periodo === 'semestral'
              ? (obsSemesMap?.[String(rCons.anio)]?.[semLabel]?.[p.id] || '')
              : (obsAnualMap?.[String(rCons.anio)]?.[p.id] || '');
            const tail = usarObs
              ? `<td style="text-align:left;font-size:6.2pt">${esc(obsConsVal || obsPersona || observacionTexto || '')}</td>`
              : `<td class="col-stat-sm" style="font-weight:700;color:#15803d">${tP}</td><td class="col-stat-sm" style="font-weight:700;color:#b45309">${tA}</td><td class="col-stat-sm" style="font-weight:700;color:#b91c1c">${tF}</td><td class="col-stat-sm" style="font-weight:700;color:#0369a1">${tL}</td><td class="col-stat-sm" style="font-weight:800">${total ? pct + '%' : '—'}</td>`;
            return `
              <tr class="${idx % 2 === 1 ? 'row-par' : 'row-impar'}">
                <td class="col-num-fit">${idx + 1}</td>
                <td class="col-nombre-fit" style="text-align:left;font-weight:700;white-space:nowrap">${esc(p.nombre)}</td>
                <td style="text-align:left;font-size:6.4pt">${esc(p.cargo)}</td>
                ${celdasMes}
                ${tail}
              </tr>
            `;
          }).join('');
          return sep + rows;
        };

        const theadTail = usarObs
          ? '<th style="width:76pt">Observación</th>'
          : '<th class="col-stat-sm">P</th><th class="col-stat-sm">A</th><th class="col-stat-sm">F</th><th class="col-stat-sm">L</th><th class="col-stat-sm" style="width:26pt">%</th>';
        const hdrC = buildHeaderHtml(rCons.subtituloHtml || esc(rCons.subtitulo));
        return `
          <section class="formal-page">
            ${watermarkHtml}
            ${hdrC}
            <table class="tbl-consolidado-fit">
              <thead>
                <tr>
                  <th class="col-num-fit">N°</th>
                  <th class="col-nombre-fit">Apellidos y Nombres</th>
                  <th>Cargo / Área</th>
                  ${thMeses}
                  ${theadTail}
                </tr>
              </thead>
              <tbody>
                ${renderGrupoConsolidado(adminsLista, 'PERSONAL ADMINISTRATIVO')}
                ${renderGrupoConsolidado(docsLista, 'PERSONAL DOCENTE')}
              </tbody>
            </table>
            ${firmasHtml}
            ${footerHtml}
          </section>
        `;
      };

      if (periodo === 'semestral' && Array.isArray(semestresSeleccionados) && semestresSeleccionados.length) {
        seccionesHtml = semestresSeleccionados.map(sLbl => {
          const rS = obtenerFechasPeriodo('semestral', fechaRef, gestion, sLbl);
          return construirSeccionCons(rS, sLbl);
        }).join('');
      } else {
        seccionesHtml = construirSeccionCons(rango, semestre);
      }
    }

    const frame = document.createElement('iframe');
    frame.title = 'Asistencia Docente';
    frame.style.cssText = 'position:fixed;left:-15000px;top:0;width:248mm;height:196mm;border:0;pointer-events:none';
    document.body.append(frame);
    const w = frame.contentWindow;
    const estilosDoc = `
      @page{size:letter landscape;margin:7mm 8mm}
      *{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}
      html,body{margin:0;padding:0;background:#fff;width:100%}
      body{font:8pt Arial,sans-serif;color:#0f172a}
      section.formal-page{position:relative;display:flex;flex-direction:column;width:248mm;max-width:100%;height:196mm;margin:0 auto;padding-bottom:9mm;background:#fff;overflow:hidden;page-break-after:auto;break-inside:avoid;page-break-inside:avoid}
      section+section{break-before:page;page-break-before:always}
      .formal-watermark{position:absolute;top:52%;left:50%;transform:translate(-50%,-50%);width:110mm;opacity:0.06;pointer-events:none;z-index:0}
      .formal-head,.formal-meta,table,.calif-print-signatures,.formal-footer{position:relative;z-index:1}
      .formal-head{display:flex;align-items:center;justify-content:space-between;border:0.9pt solid #9ab8a4;border-bottom:2pt solid #063b17;border-radius:7pt;padding:5pt 9pt;margin-bottom:4pt;background:#f7fbf8}
      .formal-head-left{display:flex;align-items:center;gap:8pt}
      .formal-logo{height:13mm;width:auto}
      .formal-kicker{font-size:6.5pt;font-weight:700;color:#0c5825;letter-spacing:0.05em}
      .formal-inst{margin:0;font-size:11pt;color:#063b17;letter-spacing:0.02em}
      .formal-sub{font-size:6.5pt;color:#475569}
      .formal-head-right{text-align:right}
      .formal-doc-title{font-size:9.6pt;font-weight:900;color:#063b17;letter-spacing:0.03em}
      .formal-doc-sub{font-size:7.4pt;font-weight:700;color:#0f5132}
      .formal-doc-period{font-size:7pt;color:#334155;margin-top:1pt}
      .formal-meta{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8pt;background:#f1f7f2;border:0.7pt solid #acc3b2;border-radius:6pt;padding:3.2pt 9pt;margin-bottom:4pt;font-size:7.1pt}
      table{border-collapse:separate;border-spacing:1.4pt;width:100%;margin-top:0;font-size:7.6pt}
      table.tbl-diario-fit th,table.tbl-diario-fit td{padding:4.6pt 4.5pt;font-size:7.6pt;line-height:1.25}
      table.tbl-semanal-fit th,table.tbl-semanal-fit td{padding:4pt 3pt;font-size:7.2pt;line-height:1.2}
      table.tbl-mensual-fit{table-layout:auto;font-size:5.8pt;border-spacing:0.9pt}
      table.tbl-mensual-fit th,table.tbl-mensual-fit td{padding:2.6pt 0.7pt;border-radius:2.4pt;line-height:1.15}
      .hm-sem{font-size:5.5pt;line-height:1.15;color:#1e293b;white-space:nowrap}
      .hm-sm{font-size:3.9pt;line-height:1.05;color:#1e293b;white-space:nowrap;letter-spacing:-0.02em}
      .hm-sal{color:#0f766e}
      table.tbl-mensual-fit .col-num-fit,table.tbl-consolidado-fit .col-num-fit{width:1%;white-space:nowrap;padding:2.4pt 2.5pt}
      table.tbl-mensual-fit .col-nombre-fit,table.tbl-consolidado-fit .col-nombre-fit{width:1%;white-space:nowrap;text-align:left;padding:2.4pt 4pt}
      table.tbl-mensual-fit th.th-mes-banda{font-size:6.6pt;font-weight:800;letter-spacing:0.04em;text-align:center;padding:2.2pt 3pt;background:#d6eadb}
      table.tbl-mensual-fit th.th-dia-num{font-size:5.8pt;font-weight:800;padding:1.8pt 0.6pt}
      table.tbl-mensual-fit .col-dia-sm{width:15pt;min-width:12pt;padding:2.4pt 0.4pt}
      table.tbl-mensual-fit th.th-dia-vert{padding:2.5pt 0.4pt;vertical-align:bottom;height:36pt}
      table.tbl-mensual-fit th.th-dia-vert>span{display:inline-block;writing-mode:vertical-rl;transform:rotate(180deg);white-space:nowrap;font-size:5.2pt;font-weight:700;line-height:1;letter-spacing:0.01em}
      table.tbl-mensual-fit .col-stat-sm{width:14pt;min-width:13pt;padding:2pt 1pt}
      table.tbl-consolidado-fit .col-mes-fit{width:22pt;min-width:20pt;padding:2.4pt 1.2pt;font-size:6.4pt}
      table.tbl-consolidado-fit .col-stat-sm{width:18pt;min-width:16pt;padding:2.4pt 1.2pt}
      th,td{border:0.5pt solid #9dbca6;border-radius:3pt;padding:4pt 3.5pt;text-align:center}
      th{background:#e3f1e7;color:#063b17;font-weight:700}
      tbody tr.row-impar td{background:#ffffff}
      tbody tr.row-par td{background:#edf6f0}
      tbody tr.group-sep-row td{border:0.6pt solid #80a88c;border-radius:3pt}
      tr{break-inside:avoid}
      .st-cell.st-P{background:#dcfce7!important;color:#14532d;font-weight:700}
      .st-cell.st-A{background:#fef3c7!important;color:#92400e;font-weight:700}
      .st-cell.st-F{background:#fee2e2!important;color:#991b1b;font-weight:700}
      .st-cell.st-L{background:#e0f2fe!important;color:#075985;font-weight:700}
      .formal-footer{position:absolute;bottom:0;left:0;right:0;z-index:2;padding-top:4pt;border-top:0.8pt solid #acc3b2;display:flex;justify-content:space-between;gap:12pt;font-size:6.4pt;color:#334155;background:#fff}
    `;
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Asistencia Docente</title><style>${estilosDoc}</style></head><body>${seccionesHtml}</body></html>`);
    w.document.close();

    try {
      // Ajustar cada sección a UNA sola hoja Carta Horizontal sin generar páginas extra en blanco
      await Promise.all([...w.document.images].map(img => img.decode().catch(() => {})));
      await w.document.fonts?.ready;
      const limitePx = 196 * 96 / 25.4;
      for (const sec of w.document.querySelectorAll('section.formal-page')) {
        sec.style.height = 'auto';
        sec.style.overflow = 'visible';
        const altoReal = sec.scrollHeight;
        if (altoReal > limitePx) {
          const factor = Math.max(0.72, (limitePx - 2) / altoReal);
          sec.style.zoom = String(factor);
        }
        sec.style.height = '196mm';
        sec.style.overflow = 'hidden';
      }

      if (descargar && typeof window.prepararHojasAsistencia === 'function' && typeof window.crearPdfAsistencia === 'function') {
        const hojas = await window.prepararHojasAsistencia(w.document, 'landscape');
        const pdf = await window.crearPdfAsistencia(hojas, 'landscape');
        const blob = pdf.output('blob');
        const nombreArchivo = `Asistencia_Docente_${periodo}_${modo}_${gestion}.pdf`;
        frame.remove();
        if (typeof window.presentarPdfListoCEA === 'function') {
          window.presentarPdfListoCEA(blob, nombreArchivo);
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = nombreArchivo;
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        }
        onStatus?.('PDF descargado correctamente.');
      } else {
        w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), { once: true });
        setTimeout(() => { if (frame.isConnected) frame.remove(); }, 120000);
        w.focus();
        w.print();
        onStatus?.('');
      }
    } catch (err) {
      frame.remove();
      onStatus?.('Error al generar documento: ' + (err.message || err));
    }
  }

  /* ─── Render Principal del Módulo: Asistencia Docente ─── */
  window.mostrarAsistenciaDocente = function (stage, gestion = '2026', semestre = 'Primer Semestre') {
    if (!stage) return;

    let fechaActiva = hoyIsoLocal();
    let categoriaActiva = 'todos'; // 'todos' | 'administrativo' | 'humanistica' | 'tecnica'
    let turnoFiltro = 'todos';     // 'todos' | 'manana' | 'tarde'
    let vistaActiva = localStorage.getItem('cea_asis_doc_vista') === 'lista' ? 'lista' : 'matriz';
    let densidad = 'comoda'; // Siempre cómodo por defecto (se quitaron Compacta/Cómoda)
    let periodoVista = localStorage.getItem('cea_asis_doc_periodo_vista') || 'semana'; // 'dia' | 'semana' | 'mes' | 'semestre' | 'anual'
    let obsModo = localStorage.getItem('cea_asis_doc_obs_modo') || (localStorage.getItem('cea_asis_doc_obs') === '1' ? 'dia' : 'off'); // 'off' | 'dia' | 'semana'
    let filtroEstado = 'TODOS';
    let busqueda = '';
    let cfg = leerConfig();

    // Limpiar cualquier cámara activa al salir
    let streamActivo = null;
    let rafCamara = 0;
    let intervaloReloj = 0;

    function detenerCamara() {
      if (rafCamara) { cancelAnimationFrame(rafCamara); rafCamara = 0; }
      if (intervaloReloj) { clearInterval(intervaloReloj); intervaloReloj = 0; }
      if (streamActivo) {
        streamActivo.getTracks().forEach(t => t.stop());
        streamActivo = null;
      }
    }

    // SVG clipPaths exclusivos para la pastilla de fecha con relleno dinámico líquido (igual a asistencia.js)
    if (!document.getElementById('svg-clip-asistencia-doc')) {
      const svgClipNS = 'http://www.w3.org/2000/svg';
      const clipSvg = document.createElementNS(svgClipNS, 'svg');
      clipSvg.id = 'svg-clip-asistencia-doc';
      clipSvg.setAttribute('width', '0');
      clipSvg.setAttribute('height', '0');
      clipSvg.style.cssText = 'position:absolute; pointer-events:none;';
      clipSvg.innerHTML = `<defs>
        <clipPath id="clipBack_ad" clipPathUnits="objectBoundingBox"><path id="rutaBack_ad" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
        <clipPath id="clipMid_ad" clipPathUnits="objectBoundingBox"><path id="rutaMid_ad" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
        <clipPath id="clipFront_ad" clipPathUnits="objectBoundingBox"><path id="rutaFront_ad" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      </defs>`;
      document.body.append(clipSvg);
    }

    let fluidActual = 0, fluidObjetivo = 0, fluidFase = 5.75;
    let fluidRaf = 0, fluidLastTs = 0;

    function lanzarBurbujasPillDoc(cantidad) {
      if (fluidObjetivo <= 0.02) return;
      const pills = [
        document.querySelector('#admin-stage-topbar .asis-top-fecha.pastilla-asistencia'),
        stage.querySelector('.asis-doc-shell .fecha-larga.pastilla-asistencia')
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

    function actualizarFluidoObjetivoDoc(pct) {
      const nuevo = Math.max(0, Math.min(1, (pct || 0) / 100));
      if (Math.abs(nuevo - fluidObjetivo) > 0.002) {
        const subio = nuevo > fluidObjetivo;
        fluidObjetivo = nuevo;
        if (subio && nuevo > 0) {
          lanzarBurbujasPillDoc(10);
          setTimeout(() => { if (fluidObjetivo > 0.02) lanzarBurbujasPillDoc(5); }, 420);
        }
      }
    }

    function frenteXDoc(y, env, kAncho, kAlto, layerType) {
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

    let fluidMedidaTs = 0, fluidW = 260, fluidH = 40;
    function animarFluidoDoc(ts = performance.now()) {
      const shellEl = stage.querySelector('.asis-doc-shell');
      if (!shellEl?.isConnected) {
        if (fluidRaf) cancelAnimationFrame(fluidRaf);
        fluidRaf = 0;
        fluidLastTs = 0;
        return;
      }
      const dt = fluidLastTs ? Math.min(0.05, Math.max(0.001, (ts - fluidLastTs) / 1000)) : 0.016;
      fluidLastTs = ts;
      if (ts - fluidMedidaTs > 600) {
        fluidMedidaTs = ts;
        const visiblePill = [
          document.querySelector('#admin-stage-topbar .asis-top-fecha.pastilla-asistencia'),
          shellEl.querySelector('.fecha-larga.pastilla-asistencia')
        ].find(b => b && b.offsetWidth > 0);
        fluidW = visiblePill?.offsetWidth || 260;
        fluidH = visiblePill?.offsetHeight || 40;
      }
      const wReal = fluidW;
      const hReal = fluidH;
      const kAncho = Math.max(0.30, Math.min(1.25, 320 / wReal));
      const kAlto = Math.max(0.65, Math.min(1.45, hReal / 68));

      fluidActual += (fluidObjetivo - fluidActual) * (1 - Math.exp(-3.6 * dt));
      fluidFase += dt * 1.15;

      const rutaFront = document.getElementById('rutaFront_ad');
      const rutaMid = document.getElementById('rutaMid_ad');
      const rutaBack = document.getElementById('rutaBack_ad');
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
            dF += 'L ' + Math.max(0, Math.min(1, frenteXDoc(y, env, kAncho, kAlto, 'Front'))).toFixed(4) + ',' + y.toFixed(4) + ' ';
            dM += 'L ' + Math.max(0, Math.min(1, frenteXDoc(y, env, kAncho, kAlto, 'Mid'))).toFixed(4) + ',' + y.toFixed(4) + ' ';
            dB += 'L ' + Math.max(0, Math.min(1, frenteXDoc(y, env, kAncho, kAlto, 'Back'))).toFixed(4) + ',' + y.toFixed(4) + ' ';
          }
          rutaFront.setAttribute('d', dF + 'L 0,1 Z');
          rutaMid.setAttribute('d', dM + 'L 0,1 Z');
          rutaBack.setAttribute('d', dB + 'L 0,1 Z');
        }
      }
      if (Math.abs(fluidObjetivo - fluidActual) < 0.002) {
        fluidActual = fluidObjetivo;
        fluidRaf = 0;
        fluidLastTs = 0;
        return;
      }
      fluidRaf = requestAnimationFrame(animarFluidoDoc);
    }

    stage.innerHTML = `
      <section class="asis-doc-shell" data-vista="${vistaActiva}" data-densidad="${densidad}">
        <template class="calif-acciones-superiores">
          <div class="ad-topbar-stack">
            <div class="ad-topbar-row ad-topbar-row-1">
              <div class="ad-top-selects">
                <select class="calif-filter-select calif-topbar-select ad-top-unified-sel" aria-label="Filtrar por área y turno">
                  <optgroup label="Área / Personal">
                    <option value="cat:todos">Todos</option>
                    <option value="cat:administrativo">Administrativo</option>
                    <option value="cat:humanistica">Área Humanística</option>
                    <option value="cat:tecnica">Área Técnica</option>
                  </optgroup>
                  <optgroup label="Turno">
                    <option value="turno:manana">Turno Mañana</option>
                    <option value="turno:tarde">Turno Tarde</option>
                  </optgroup>
                </select>
              </div>
              <div class="asis-top-fecha-group">
                <button type="button" class="asis-top-fecha pastilla-asistencia ad-top-fecha-full" data-ad-open-cal title="Abrir calendario de asistencia">
                  <span class="capa-texto">
                    ${SVG.calendario}
                    <span class="asis-top-fecha-txt"></span>
                    <b class="asis-top-hoy" hidden>HOY</b>
                  </span>
                  <span class="capa-liquida-back-5" style="clip-path:url(#clipBack_ad);-webkit-clip-path:url(#clipBack_ad);" aria-hidden="true">
                    <span class="capa-texto texto-menta-oscuro">
                      ${SVG.calendario}
                      <span class="asis-top-fecha-txt"></span>
                      <b class="asis-top-hoy" hidden>HOY</b>
                    </span>
                  </span>
                  <span class="capa-liquida-mid-5" style="clip-path:url(#clipMid_ad);-webkit-clip-path:url(#clipMid_ad);" aria-hidden="true">
                    <span class="capa-texto texto-blanco">
                      ${SVG.calendario}
                      <span class="asis-top-fecha-txt"></span>
                      <b class="asis-top-hoy" hidden>HOY</b>
                    </span>
                  </span>
                  <span class="capa-liquida-front-5" style="clip-path:url(#clipFront_ad);-webkit-clip-path:url(#clipFront_ad);" aria-hidden="true">
                    <span class="capa-texto texto-blanco">
                      ${SVG.calendario}
                      <span class="asis-top-fecha-txt"></span>
                      <b class="asis-top-hoy" hidden>HOY</b>
                    </span>
                  </span>
                </button>
              </div>
              <div class="ad-mob-search-inline" id="ad-mob-search-inline" style="border:0!important;outline:none!important;box-shadow:none!important;">
                ${SVG.buscar}
                <input type="search" id="ad-mob-search-input" style="border:0!important;outline:none!important;box-shadow:none!important;-webkit-appearance:none;appearance:none;" placeholder="Buscar docente o personal…" autocomplete="off" autocorrect="off" autocapitalize="none">
                <button type="button" class="ad-mob-search-clear" id="ad-mob-search-clear" style="outline:none!important;box-shadow:none!important;" aria-label="Cerrar búsqueda"><svg aria-hidden="true" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
              </div>
              <button type="button" class="ad-mob-search-toggle" id="ad-mob-search-toggle" title="Buscar docente o personal" aria-label="Buscar docente o personal" aria-expanded="false">${SVG.buscar}</button>
              <button type="button" class="ad-top-qr-btn" data-ad-trigger="#ad-btn-open-kiosk" title="Tomar Asistencia QR / Facial" aria-label="Tomar Asistencia QR / Facial">${SVG.qr}<span>Asistencia</span></button>
              <button type="button" class="ad-mob-view-toggle" id="ad-mob-view-toggle" title="Cambiar entre vista Día y Mes" aria-label="Cambiar entre vista Día y Mes">${SVG.matriz}</button>
              <button type="button" class="ad-mob-lote-toggle" id="ad-mob-lote-toggle" title="Marcar todos" aria-label="Marcar todos" aria-expanded="false">${SVG.sinMarcar}</button>
              <button type="button" class="ad-mob-pdf-btn" id="ad-mob-pdf-btn" title="Descargar PDF" aria-label="Descargar PDF">${SVG.pdf}</button>
              <div class="asis-top-conteos ad-top-conteos" aria-label="Resumen rápido"></div>
              <div class="ad-mob-lote-bar" id="ad-mob-lote-bar" role="group" aria-label="Acciones para toda la lista">
                <button type="button" data-mob-lote="P" data-color="P">Todo P</button>
                <button type="button" data-mob-lote="A" data-color="A">Todo A</button>
                <button type="button" data-mob-lote="F" data-color="F">Todo F</button>
                <button type="button" data-mob-lote="L" data-color="L">Todo L</button>
                <button type="button" data-mob-lote="" data-color="limpiar-mob" aria-label="Limpiar">${SVG.undo}</button>
              </div>
              <div class="ad-mob-obs-row">
                <label class="ad-switch-label" for="ad-mob-obs-switch">
                  <span>Observación del día</span>
                  <span class="ad-switch-track ad-switch-sm">
                    <input type="checkbox" id="ad-mob-obs-switch" ${obsModo !== 'off' ? 'checked' : ''}>
                    <span class="ad-switch-knob"></span>
                  </span>
                </label>
              </div>
              <button type="button" class="ad-top-pill-btn ad-top-cfg-btn" data-ad-trigger="#ad-btn-open-cfg-menu" title="Configuración y Opciones">${SVG.clock}<span>Configuración</span></button>
              <button type="button" class="btn-calif btn-calif-secondary btn-topbar-imprimir" data-ad-trigger=".ad-trigger-print">Imprimir</button>
              <button type="button" class="btn-calif btn-calif-secondary btn-topbar-pdf" data-ad-trigger=".ad-trigger-pdf">PDF</button>
            </div>
          </div>
        </template>

        <!-- Disparadores internos ocultos (invocados desde la barra superior y menú de configuración) -->
        <div hidden aria-hidden="true">
          <button type="button" id="ad-btn-open-kiosk"></button>
          <button type="button" id="ad-btn-open-cfg-menu"></button>
          <button type="button" id="ad-btn-open-enroll"></button>
          <button type="button" id="ad-btn-open-carnets"></button>
          <button type="button" id="ad-btn-open-config"></button>
          <button type="button" id="ad-btn-open-staff"></button>
          <button type="button" class="ad-trigger-print"></button>
          <button type="button" class="ad-trigger-pdf"></button>
        </div>

        <!-- MODAL COMPACTO: CONFIGURACIÓN Y OPCIONES DE ASISTENCIA DOCENTE -->
        <dialog class="ad-modal" id="ad-modal-opciones-cfg" style="width:min(520px,94vw)">
          <div class="ad-modal-head">
            <h3>Configuración</h3>
            <button type="button" class="ad-modal-close" data-close-modal aria-label="Cerrar">&times;</button>
          </div>
          <div class="ad-modal-body" style="gap:12px">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:10px 14px;border-radius:999px;background:#0f1d3d;border:1px solid #254078">
              <strong style="font-size:0.82rem;color:#e2e8f0">Modo de visualización</strong>
              <div class="asis-doc-mode-switch ad-pill-toggle" role="group" aria-label="Modo de visualización">
                <button type="button" class="asis-doc-mode-btn" data-cfg-modo="simple" aria-pressed="${cfg.modoRegistro === 'simple'}">
                  ${SVG.check}<span>Solo Presente</span>
                </button>
                <button type="button" class="asis-doc-mode-btn" data-cfg-modo="hora" aria-pressed="${cfg.modoRegistro === 'hora'}">
                  ${SVG.clock}<span>Con Hora</span>
                </button>
              </div>
            </div>
            <div class="ad-cfg-menu-grid">
              <button type="button" class="ad-cfg-menu-card" data-cfg-action="#ad-btn-open-enroll">${SVG.faceMesh}<div><strong>Registrar Rostro</strong><small>Captura facial 3D y galería</small></div></button>
              <button type="button" class="ad-cfg-menu-card" data-cfg-action="#ad-btn-open-carnets">${SVG.carnet}<div><strong>Carnets QR</strong><small>Credencial horizontal / vertical</small></div></button>
              <button type="button" class="ad-cfg-menu-card" data-cfg-action="#ad-btn-open-config">${SVG.clock}<div><strong>Atrasos y Tolerancia</strong><small>Minutos, faltas automáticas y voz</small></div></button>
              <button type="button" class="ad-cfg-menu-card" data-cfg-action="#ad-btn-open-staff">${SVG.users}<div><strong>Personal Administrativo</strong><small>Director, regente y portero</small></div></button>
              <button type="button" class="ad-cfg-menu-card is-accent" id="ad-cfg-open-subcentros">${SVG.calendario}<div><strong>Subcentros y GPS</strong><small>Sedes, radio 80 m, docentes y días</small></div></button>
              <button type="button" class="ad-cfg-menu-card" id="ad-cfg-open-encargado">${SVG.users}<div><strong>Director Encargado</strong><small>Delegar asistencia por fechas/horas</small></div></button>
            </div>
          </div>
        </dialog>

        <div class="as-sticky-head">
          <div class="as-toolbar">
            <div class="as-search-box">
              ${SVG.buscar}
              <input type="search" id="ad-search-input" class="as-search-input" placeholder="Buscar docente o administrativo…" autocomplete="off">
              <button type="button" class="as-search-clear" id="ad-search-clear" hidden aria-label="Limpiar búsqueda"><svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
            </div>
            <div class="lote" id="ad-lote-btns" role="group" aria-label="Acciones en lote">
              <span class="lote-titulo">Marcar todos:</span>
              <button type="button" data-lote="P" data-color="P" title="Marcar a todos como Presentes"><span>Todo P</span></button>
              <button type="button" data-lote="A" data-color="A" title="Marcar a todos como Atrasos"><span>Todo A</span></button>
              <button type="button" data-lote="F" data-color="F" title="Marcar a todos como Faltas"><span>Todo F</span></button>
              <button type="button" data-lote="L" data-color="L" title="Marcar a todos como Licencias"><span>Todo L</span></button>
              <button type="button" data-lote="" data-color="limpiar-mob" title="Limpiar todas las marcas del día"><span>Limpiar</span></button>
            </div>
            <div class="as-toolbar-views">
              <div class="as-view-switch" role="group" aria-label="Vista">
                <button type="button" class="as-seg-btn" data-set-vista="matriz" aria-pressed="${vistaActiva === 'matriz'}">${SVG.matriz}<span>Matriz</span></button>
                <button type="button" class="as-seg-btn" data-set-vista="lista" aria-pressed="${vistaActiva === 'lista'}">${SVG.lista}<span>Lista rápida</span></button>
              </div>
              <button type="button" class="as-seg-btn ad-obs-toggle-btn" id="ad-toggle-obs" aria-pressed="${obsModo !== 'off'}" title="Mostrar u ocultar observaciones según la vista activa (Día, Semana, Mes, Semestre o Anual)">Observación</button>
              <div class="ad-period-switch-wrap" style="position:relative">
                <div class="as-view-switch" role="group" aria-label="Periodo de visualización">
                  <button type="button" class="as-seg-btn" data-set-periodo="dia" aria-pressed="${periodoVista === 'dia'}">Día</button>
                  <button type="button" class="as-seg-btn" data-set-periodo="semana" aria-pressed="${periodoVista === 'semana'}">Semana</button>
                  <button type="button" class="as-seg-btn" data-set-periodo="mes" aria-pressed="${periodoVista === 'mes'}">Mes</button>
                  <button type="button" class="as-seg-btn" data-set-periodo="semestre" aria-pressed="${periodoVista === 'semestre'}">Semestre</button>
                  <button type="button" class="as-seg-btn" data-set-periodo="anual" aria-pressed="${periodoVista === 'anual'}">Anual</button>
                </div>
                <div class="ad-period-pop" id="ad-period-pop" hidden></div>
              </div>
            </div>
          </div>
        </div>

        <!-- MODAL CALENDARIO (DISEÑO IDÉNTICO A ASISTENCIA DOCENTE NORMAL) -->
        <dialog class="calendario" id="ad-modal-calendario">
          <header>
            <div class="as-cal-title">
              ${SVG.calendario}
              <h3>Calendario de asistencia</h3>
            </div>
            <button type="button" class="as-cal-close" id="ad-cal-close" aria-label="Cerrar"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
          </header>
          <nav>
            <button type="button" class="as-cal-nav" id="ad-cal-prev" aria-label="Mes anterior">${SVG.chevL}</button>
            <strong id="ad-cal-mes-lbl"></strong>
            <button type="button" class="as-cal-nav" id="ad-cal-next" aria-label="Mes siguiente">${SVG.chevR}</button>
          </nav>
          <div class="dias" id="ad-cal-dias"></div>
          <div class="as-cal-legend">
            <span><i class="as-dot-data"></i> Con asistencia</span>
          </div>
          <div class="as-cal-footer">
            <button type="button" class="as-cal-hoy" id="ad-cal-hoy">Ir a hoy</button>
            <button type="button" class="aceptar" id="ad-cal-ok">Confirmar fecha</button>
          </div>
        </dialog>

        <div class="as-status-row"><small id="ad-status-msg" role="status"></small></div>

        <div id="ad-body-content"></div>

        <!-- MODAL UNIFICADO: TOMAR ASISTENCIA (DISEÑO LIMPIO — QR Y FACIAL AUTOMÁTICO) -->
        <dialog class="ad-modal is-wide" id="ad-modal-kiosk">
          <div class="ad-modal-head">
            <h3>${SVG.qr} ${SVG.face} Control de Asistencia en Vivo</h3>
            <div style="display:flex;align-items:center;gap:8px">
              <select id="ad-kiosk-voice-sel" class="asis-doc-select" style="min-height:30px;max-width:210px;font-size:0.72rem;border-radius:999px;padding:0 10px" title="Cambiar voz natural en español"></select>
              <button type="button" class="ad-modal-close" data-close-modal aria-label="Cerrar">&times;</button>
            </div>
          </div>
          <div class="ad-modal-body">
            <div class="ad-cam-grid">
              <div class="ad-cam-stage">
                <video id="ad-kiosk-video" playsinline muted autoplay></video>
                <canvas class="ad-cam-overlay" id="ad-kiosk-overlay"></canvas>
                <div class="ad-cam-hud">
                  <span id="ad-kiosk-hud-msg">Iniciando cámara…</span>
                </div>
              </div>
              <div class="ad-cam-panel ad-kiosk-log-panel">
                <div class="ad-kiosk-clock-box">
                  <div class="ad-live-clock" id="ad-kiosk-clock">--:--:--</div>
                  <div class="ad-live-date" id="ad-kiosk-date"></div>
                </div>
                <div class="ad-kiosk-log-title">
                  <span>Registros del día</span>
                  <strong id="ad-kiosk-day-count">0</strong>
                </div>
                <div class="ad-scan-log is-tall" id="ad-kiosk-log"></div>
              </div>
            </div>
          </div>
        </dialog>

        <!-- MODAL VISOR AMPLIADO DE FOTO REGISTRADA -->
        <dialog class="ad-modal" id="ad-modal-photo-view" style="width:min(460px,92vw)">
          <div class="ad-modal-head">
            <h3 id="ad-photo-view-title">Vista de Rostro Registrado</h3>
            <button type="button" class="ad-modal-close" id="ad-photo-view-close">&times;</button>
          </div>
          <div class="ad-modal-body" style="align-items:center;text-align:center">
            <div class="ad-photo-lightbox-wrap">
              <img id="ad-photo-view-img" src="" alt="Rostro registrado">
            </div>
            <div id="ad-photo-view-meta" style="font-size:0.82rem;color:#cbd5e1;font-weight:600"></div>
            <div style="display:flex;gap:8px;justify-content:center;width:100%">
              <button type="button" class="ad-btn-primary" id="ad-photo-view-redo" hidden>Rehacer esta pose</button>
              <button type="button" class="ad-btn-secondary" id="ad-photo-view-ok">Cerrar</button>
            </div>
          </div>
        </dialog>

        <!-- MODAL REGISTRO FACIAL AUTOMÁTICO Y GALERÍA DE ROSTROS -->
        <dialog class="ad-modal is-wide" id="ad-modal-enroll">
          <div class="ad-modal-head">
            <h3>${SVG.faceMesh} Registro Facial Biométrico</h3>
            <button type="button" class="ad-modal-close" data-close-modal>&times;</button>
          </div>
          <div class="ad-modal-body">
            <div class="ad-reg-tabs" role="tablist">
              <button type="button" class="ad-reg-tab" id="ad-reg-tab-cam" data-reg-tab="cam" aria-selected="true">${SVG.faceMesh}<span>Registrar / Mejorar Rostro</span></button>
              <button type="button" class="ad-reg-tab" id="ad-reg-tab-gal" data-reg-tab="gal" aria-selected="false">${SVG.users}<span>Ver Rostros Registrados</span><span class="pill-count" id="ad-gal-count">0</span></button>
            </div>

            <!-- PESTAÑA 1: CAPTURA AUTOMÁTICA Y VISTA DE 5 POSES -->
            <div id="ad-reg-pane-cam" style="display:flex;flex-direction:column;gap:12px">
              <div class="ad-form-row">
                <div class="ad-field">
                  <label for="ad-enroll-person-sel">Seleccionar Personal (por Área)</label>
                  <select id="ad-enroll-person-sel"></select>
                </div>
                <div class="ad-field" style="justify-content:flex-end;flex-direction:row;align-items:flex-end;gap:8px;flex-wrap:wrap">
                  <label class="ad-auto-toggle" title="Captura automáticamente cuando la pose es correcta y nítida">
                    <input type="checkbox" id="ad-enroll-auto-chk" checked>
                    <span>Captura automática</span>
                  </label>
                  <label class="ad-btn-secondary" style="cursor:pointer;margin:0;min-height:34px;font-size:0.76rem">
                    Subir Foto
                    <input type="file" id="ad-enroll-file" accept="image/*" hidden>
                  </label>
                  <button type="button" class="ad-btn-danger" id="ad-enroll-clear-btn">Borrar Rostro</button>
                </div>
              </div>

              <div class="ad-enroll-steps" id="ad-enroll-steps"></div>

              <div class="ad-cam-grid">
                <div class="ad-cam-stage is-mirrored">
                  <video id="ad-enroll-video" playsinline muted autoplay></video>
                  <canvas class="ad-cam-overlay" id="ad-enroll-overlay"></canvas>
                  <div class="ad-cam-top-hud">
                    <span class="ad-hud-chip" id="ad-enroll-chip-sharp">Nitidez: —</span>
                    <span class="ad-hud-chip" id="ad-enroll-chip-pose">Pose: —</span>
                  </div>
                  <div class="ad-cam-hud">
                    <span id="ad-enroll-hud-msg">Iniciando cámara biométrica…</span>
                  </div>
                </div>
                <div class="ad-cam-panel">
                  <div style="display:flex;align-items:center;gap:8px">
                    <span class="ad-face-icon-badge">${SVG.faceMesh}</span>
                    <div>
                      <div style="font-size:0.86rem;font-weight:800;color:#fff" id="ad-enroll-instr-title">Paso 1: Frente</div>
                      <div style="font-size:0.71rem;color:#86efac;font-weight:700" id="ad-enroll-auto-state">Modo automático activo</div>
                    </div>
                  </div>
                  <p style="margin:0;font-size:0.77rem;color:#cbd5e1;line-height:1.4" id="ad-enroll-instr-desc">
                    Mire a la cámara: la foto se capturará automáticamente apenas esté nítida y bien enfocada en cada ángulo.
                  </p>
                  <div class="ad-pose-progress-bar"><div class="ad-pose-progress-fill" id="ad-enroll-hold-fill"></div></div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <button type="button" class="ad-btn-primary" id="ad-enroll-capture-btn" style="flex:1;justify-content:center">Capturar ahora</button>
                    <button type="button" class="ad-btn-secondary" id="ad-enroll-restart-btn" style="min-height:38px;font-size:0.77rem">Rehacer todas</button>
                  </div>
                  <div id="ad-enroll-status-list" style="font-size:0.74rem;color:#93c5fd"></div>
                </div>
              </div>

              <!-- MINIATURAS DE LAS 5 POSES REGISTRADAS DE ESTA PERSONA -->
              <div>
                <div style="font-size:0.76rem;font-weight:800;color:#93c5fd;margin-bottom:6px">Muestras registradas de esta persona (clic en "Rehacer" para mejorar una pose específica):</div>
                <div class="ad-pose-thumbs-grid" id="ad-enroll-thumbs"></div>
              </div>
            </div>

            <!-- PESTAÑA 2: GALERÍA VISUAL DE TODOS LOS ROSTROS REGISTRADOS -->
            <div id="ad-reg-pane-gal" hidden style="display:flex;flex-direction:column;gap:14px">
              <div id="ad-gallery-container"></div>
            </div>
          </div>
        </dialog>

        <!-- MODAL CARNETS QR (INDIVIDUAL Y MASIVO — HORIZONTAL CREDENCIAL / VERTICAL GAFETE + TOGGLE QR) -->
        <dialog class="ad-modal is-wide" id="ad-modal-carnets">
          <div class="ad-modal-head">
            <h3>${SVG.carnet} Carnets QR — Credencial Horizontal y Gafete Vertical</h3>
            <button type="button" class="ad-modal-close" data-close-modal>&times;</button>
          </div>
          <div class="ad-modal-body">
            <div class="ad-carnets-toolbar">
              <label class="ad-auto-toggle" id="ad-qr-toggle-wrap" title="Habilitar o deshabilitar el escaneo de códigos QR al tomar asistencia">
                <input type="checkbox" id="ad-qr-enabled-chk">
                <span id="ad-qr-enabled-lbl">Lectura de QR habilitada</span>
              </label>
              <div class="as-view-switch" role="group" aria-label="Formato de credencial">
                <button type="button" class="as-seg-btn" id="ad-carnet-fmt-h" data-carnet-fmt="horizontal" aria-pressed="true">Horizontal (Credencial)</button>
                <button type="button" class="as-seg-btn" id="ad-carnet-fmt-v" data-carnet-fmt="vertical" aria-pressed="false">Vertical (Gafete)</button>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="ad-btn-secondary" id="ad-pdf-all-carnets-btn" style="min-height:34px;font-size:0.76rem">${SVG.pdf} PDF Todos</button>
                <button type="button" class="ad-btn-primary" id="ad-print-carnets-btn" style="min-height:34px;font-size:0.76rem">${SVG.imprimir} Imprimir Todos</button>
              </div>
            </div>
            <div class="ad-qr-grid" id="ad-carnets-grid"></div>
          </div>
        </dialog>

        <!-- MODAL CONFIGURACIÓN DE ATRASOS, TOLERANCIA Y FALTAS AUTOMÁTICAS -->
        <dialog class="ad-modal" id="ad-modal-config" style="width:min(560px,94vw)">
          <div class="ad-modal-head">
            <h3>${SVG.clock} Configuración de Atrasos, Tolerancia y Faltas</h3>
            <button type="button" class="ad-modal-close" data-close-modal>&times;</button>
          </div>
          <div class="ad-modal-body">
            <p style="margin:0;font-size:0.8rem;color:#cbd5e1;line-height:1.45">
              Define las reglas automáticas para <strong>Presente</strong>, <strong>Atraso</strong> y <strong>Falta</strong>. Las <strong>Licencias (L)</strong> se registran manualmente desde la tabla.
            </p>
            <div class="ad-form-row">
              <div class="ad-field">
                <label>Hora entrada Turno Mañana</label>
                <div class="ad-time-single-cell">
                  <select id="ad-cfg-ent-man-h" class="ad-time-bare" aria-label="Hora entrada mañana">${Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(h=>`<option value="${h}">${h}</option>`).join('')}</select>
                  <span class="ad-time-colon">:</span>
                  <select id="ad-cfg-ent-man-m" class="ad-time-bare" aria-label="Minutos entrada mañana">${Array.from({length:60},(_,i)=>String(i).padStart(2,'0')).map(m=>`<option value="${m}">${m}</option>`).join('')}</select>
                  <select id="ad-cfg-ent-man-ap" class="ad-time-bare ad-ampm-inline"><option value="AM">AM</option><option value="PM">PM</option></select>
                </div>
              </div>
              <div class="ad-field">
                <label>Hora entrada Turno Tarde</label>
                <div class="ad-time-single-cell">
                  <select id="ad-cfg-ent-tar-h" class="ad-time-bare" aria-label="Hora entrada tarde">${Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(h=>`<option value="${h}">${h}</option>`).join('')}</select>
                  <span class="ad-time-colon">:</span>
                  <select id="ad-cfg-ent-tar-m" class="ad-time-bare" aria-label="Minutos entrada tarde">${Array.from({length:60},(_,i)=>String(i).padStart(2,'0')).map(m=>`<option value="${m}">${m}</option>`).join('')}</select>
                  <select id="ad-cfg-ent-tar-ap" class="ad-time-bare ad-ampm-inline"><option value="AM">AM</option><option value="PM">PM</option></select>
                </div>
              </div>
            </div>

            <div style="padding:12px;border-radius:12px;background:#0f1d3d;border:1px solid #254078;display:flex;flex-direction:column;gap:10px">
              <label class="ad-switch-label" for="ad-cfg-tol-chk">
                <span class="ad-switch-track">
                  <input type="checkbox" id="ad-cfg-tol-chk">
                  <span class="ad-switch-knob"></span>
                </span>
                <span>Habilitar tolerancia de atraso</span>
              </label>
              <div class="ad-form-row" id="ad-cfg-tol-box">
                <div class="ad-field">
                  <label for="ad-cfg-tol-min">Minutos de tolerancia (sigue como Presente)</label>
                  <select id="ad-cfg-tol-min" class="ad-nice-select">
                    <option value="5">5 minutos</option>
                    <option value="10">10 minutos</option>
                    <option value="15">15 minutos</option>
                    <option value="20">20 minutos</option>
                    <option value="30">30 minutos</option>
                  </select>
                </div>
              </div>
              <div id="ad-cfg-tol-desc" style="font-size:0.75rem;color:#93c5fd"></div>
            </div>

            <div style="padding:12px;border-radius:12px;background:#0f1d3d;border:1px solid #254078;display:flex;flex-direction:column;gap:10px">
              <label class="ad-switch-label" for="ad-cfg-falta-chk" style="color:#fecaca">
                <span class="ad-switch-track ad-switch-danger">
                  <input type="checkbox" id="ad-cfg-falta-chk">
                  <span class="ad-switch-knob"></span>
                </span>
                <span>Marcar Falta automática si no registró asistencia</span>
              </label>
              <div class="ad-form-row">
                <div class="ad-field">
                  <label>Hora límite Falta (Mañana)</label>
                  <div class="ad-time-single-cell">
                    <select id="ad-cfg-falta-man-h" class="ad-time-bare" aria-label="Hora falta mañana">${Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(h=>`<option value="${h}">${h}</option>`).join('')}</select>
                    <span class="ad-time-colon">:</span>
                    <select id="ad-cfg-falta-man-m" class="ad-time-bare" aria-label="Minutos falta mañana">${Array.from({length:60},(_,i)=>String(i).padStart(2,'0')).map(m=>`<option value="${m}">${m}</option>`).join('')}</select>
                    <select id="ad-cfg-falta-man-ap" class="ad-time-bare ad-ampm-inline"><option value="AM">AM</option><option value="PM">PM</option></select>
                  </div>
                </div>
                <div class="ad-field">
                  <label>Hora límite Falta (Tarde)</label>
                  <div class="ad-time-single-cell">
                    <select id="ad-cfg-falta-tar-h" class="ad-time-bare" aria-label="Hora falta tarde">${Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(h=>`<option value="${h}">${h}</option>`).join('')}</select>
                    <span class="ad-time-colon">:</span>
                    <select id="ad-cfg-falta-tar-m" class="ad-time-bare" aria-label="Minutos falta tarde">${Array.from({length:60},(_,i)=>String(i).padStart(2,'0')).map(m=>`<option value="${m}">${m}</option>`).join('')}</select>
                    <select id="ad-cfg-falta-tar-ap" class="ad-time-bare ad-ampm-inline"><option value="AM">AM</option><option value="PM">PM</option></select>
                  </div>
                </div>
              </div>
            </div>

            <div class="ad-form-row">
              <div class="ad-field">
                <label for="ad-exp-col-final">5. Columna final (Semanal / Mensual)</label>
                <select id="ad-exp-col-final" class="ad-nice-select">
                  <option value="obs" selected>Observación (por defecto)</option>
                  <option value="conteo">Resumen P / A / F / L</option>
                </select>
              </div>
              <div class="ad-field">
                <label for="ad-exp-obs-txt">Observación (escribir o elegir)</label>
                <input type="text" id="ad-exp-obs-txt" list="ad-dl-obs" placeholder="Ej. Sin novedad">
                <datalist id="ad-dl-obs">
                  <option value="Sin novedad">
                  <option value="Asistencia normal">
                  <option value="Con licencia justificada">
                  <option value="Reemplazo autorizado">
                </datalist>
              </div>
            </div>

            <div style="display:flex;align-items:center;gap:10px">
              <label class="ad-switch-label" for="ad-exp-sello">
                <span class="ad-switch-track">
                  <input type="checkbox" id="ad-exp-sello" checked>
                  <span class="ad-switch-knob"></span>
                </span>
                <span>Incluir espacio para firma y sello del Director(a)</span>
              </label>
            </div>

            <div class="ad-modal-footer">
              <button type="button" class="ad-btn-secondary" data-close-modal>Cancelar</button>
              <button type="button" class="ad-btn-primary" id="ad-cfg-save-btn" style="text-shadow:0 1.5px 3px rgba(2,6,23,0.75)">Guardar configuración</button>
            </div>
          </div>
        </dialog>

        <!-- MODAL GESTIONAR PERSONAL ADMINISTRATIVO -->
        <dialog class="ad-modal" id="ad-modal-staff">
          <div class="ad-modal-head">
            <h3>${SVG.users} Gestión de Personal Administrativo (Director, Regente, Portero)</h3>
            <button type="button" class="ad-modal-close" data-close-modal>&times;</button>
          </div>
          <div class="ad-modal-body">
            <p style="margin:0;font-size:0.79rem;color:#cbd5e1">Los docentes del Área Humanística y Técnica se sincronizan automáticamente desde el sistema. Aquí puede agregar o editar al personal administrativo.</p>
            <div class="ad-form-row">
              <div class="ad-field">
                <label for="ad-adm-nombre">Nombre completo</label>
                <input type="text" id="ad-adm-nombre" placeholder="Ej. Lic. Juan Pérez">
              </div>
              <div class="ad-field">
                <label for="ad-adm-cargo">Cargo</label>
                <select id="ad-adm-cargo">
                  <option value="Director(a)">Director(a)</option>
                  <option value="Regente">Regente</option>
                  <option value="Portero(a)">Portero(a)</option>
                  <option value="Secretario(a)">Secretario(a)</option>
                  <option value="Administrativo">Administrativo</option>
                </select>
              </div>
              <div class="ad-field">
                <label for="ad-adm-turno">Turno</label>
                <select id="ad-adm-turno">
                  <option value="Mañana y Tarde">Mañana y Tarde</option>
                  <option value="Mañana">Turno Mañana</option>
                  <option value="Tarde">Turno Tarde</option>
                </select>
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end">
              <button type="button" class="ad-btn-primary" id="ad-adm-add-btn">+ Agregar Administrativo</button>
            </div>
            <div id="ad-adm-list" style="display:flex;flex-direction:column;gap:8px"></div>
          </div>
        </dialog>

        <!-- MODAL EXPORTAR PDF / IMPRIMIR (5 PERIODOS) -->
        <dialog class="ad-modal" id="ad-modal-export">
          <div class="ad-modal-head">
            <h3 id="ad-export-title">${SVG.pdf} Exportar Reporte de Asistencia Docente</h3>
            <button type="button" class="ad-modal-close" data-close-modal>&times;</button>
          </div>
          <div class="ad-modal-body">
            <div style="font-size:0.78rem;font-weight:700;color:#93c5fd">1. Seleccione el periodo del reporte:</div>
            <div class="ad-export-periods" id="ad-export-periods">
              <button type="button" class="ad-period-card" data-periodo="diario" aria-pressed="true">
                <strong>Diario</strong>
                <small>Solo fecha seleccionada</small>
              </button>
              <button type="button" class="ad-period-card" data-periodo="semanal" aria-pressed="false">
                <strong>Semanal</strong>
                <small>Lunes a Sábado</small>
              </button>
              <button type="button" class="ad-period-card" data-periodo="mensual" aria-pressed="false">
                <strong>Mensual</strong>
                <small>Mes completo</small>
              </button>
              <button type="button" class="ad-period-card" data-periodo="semestral" aria-pressed="false">
                <strong>Semestral</strong>
                <small>6 meses del semestre</small>
              </button>
              <button type="button" class="ad-period-card" data-periodo="anual" aria-pressed="false">
                <strong>Anual</strong>
                <small>Toda la gestión ${esc(gestion)}</small>
              </button>
            </div>

            <div class="ad-exp-grid ad-exp-cols-1" id="ad-exp-alcance-wrap" style="margin-top:4px">
              <div class="ad-field" id="ad-exp-alc-dia-field">
                <label for="ad-exp-alcance">Alcance</label>
                <select id="ad-exp-alcance" class="ad-nice-select">
                  <option value="dia" selected>Solo este día (1 hoja)</option>
                  <option value="semana">Toda la semana</option>
                  <option value="mes">Todo el mes</option>
                  <option value="semestre">Todo el semestre</option>
                  <option value="rango">Rango de fechas</option>
                </select>
              </div>
              <div class="ad-field" id="ad-exp-alc-sem-field" hidden>
                <label for="ad-exp-alc-sem">Alcance semanal</label>
                <select id="ad-exp-alc-sem" class="ad-nice-select">
                  <option value="semana" selected>Semana seleccionada</option>
                  <option value="mes">Todo el mes</option>
                  <option value="anio">Todo el año</option>
                  <option value="rango">Rango de fechas</option>
                </select>
              </div>
              <div class="ad-field" id="ad-exp-desde-field" hidden>
                <label for="ad-exp-fecha-desde">Desde fecha</label>
                <input type="text" readonly id="ad-exp-fecha-desde" style="cursor:pointer" placeholder="Elegir inicio…">
                <small id="ad-exp-fecha-desde-txt" class="ad-exp-date-hint"></small>
              </div>
              <div class="ad-field" id="ad-exp-hasta-field" hidden>
                <label for="ad-exp-fecha-hasta">Hasta fecha</label>
                <input type="text" readonly id="ad-exp-fecha-hasta" style="cursor:pointer" placeholder="Elegir final…">
                <small id="ad-exp-fecha-hasta-txt" class="ad-exp-date-hint"></small>
              </div>
            </div>

            <div class="ad-exp-grid ad-exp-cols-1" id="ad-exp-ref-wrap" hidden style="margin-top:4px">
              <div class="ad-field">
                <label for="ad-exp-fecha-ref">Fecha de referencia</label>
                <input type="text" readonly id="ad-exp-fecha-ref" style="cursor:pointer" placeholder="Elegir fecha…">
                <small id="ad-exp-fecha-ref-txt" class="ad-exp-date-hint"></small>
              </div>
            </div>

            <div class="ad-field" id="ad-exp-meses-wrap" hidden style="margin-top:6px">
              <label>Meses a imprimir (1 hoja por mes)</label>
              <div class="ad-meses-grid" id="ad-exp-meses-grid">
                ${MESES_ES.map((mNom, mIdx) => `<label class="ad-mes-switch-chip"><span class="ad-switch-track ad-switch-sm"><input type="checkbox" value="${mIdx}" data-exp-mes="${mIdx}"><span class="ad-switch-knob"></span></span><span>${mNom.charAt(0).toUpperCase() + mNom.slice(1).toLowerCase()}</span></label>`).join('')}
              </div>
            </div>

            <div class="ad-field" id="ad-exp-semestres-wrap" hidden style="margin-top:6px">
              <label>Semestres a imprimir (1 hoja por semestre)</label>
              <div class="ad-semestres-grid" id="ad-exp-semestres-grid">
                <label class="ad-mes-switch-chip"><span class="ad-switch-track ad-switch-sm"><input type="checkbox" value="Primer Semestre" data-exp-sem="Primer Semestre"><span class="ad-switch-knob"></span></span><span>Primer Semestre ${esc(gestion)}</span></label>
                <label class="ad-mes-switch-chip"><span class="ad-switch-track ad-switch-sm"><input type="checkbox" value="Segundo Semestre" data-exp-sem="Segundo Semestre"><span class="ad-switch-knob"></span></span><span>Segundo Semestre ${esc(gestion)}</span></label>
              </div>
            </div>

            <div class="ad-exp-grid ad-exp-cols-1" id="ad-exp-anio-wrap" hidden style="margin-top:4px">
              <div class="ad-field">
                <label for="ad-exp-anio-sel">Gestión (Año)</label>
                <select id="ad-exp-anio-sel" class="ad-nice-select">
                  <option value="${esc(gestion)}" selected>Gestión ${esc(gestion)}</option>
                  <option value="${Number(gestion) - 1}">Gestión ${Number(gestion) - 1}</option>
                </select>
              </div>
            </div>

            <div class="ad-exp-grid ad-exp-cols-3" id="ad-exp-filtros-row">
              <div class="ad-field" id="ad-exp-modo-field">
                <label for="ad-exp-modo">Formato</label>
                <select id="ad-exp-modo">
                  <option value="simple">Simple</option>
                  <option value="hora">Detallado con hora</option>
                </select>
              </div>
              <div class="ad-field">
                <label for="ad-exp-cat">Personal</label>
                <select id="ad-exp-cat">
                  <option value="todos">Todo el Personal</option>
                  <option value="administrativo">Solo Administrativo</option>
                  <option value="humanistica">Solo Área Humanística</option>
                  <option value="tecnica">Solo Área Técnica</option>
                </select>
              </div>
              <div class="ad-field">
                <label for="ad-exp-turno">Turno</label>
                <select id="ad-exp-turno">
                  <option value="todos">Todos los Turnos</option>
                  <option value="manana">Turno Mañana</option>
                  <option value="tarde">Turno Tarde</option>
                </select>
              </div>
            </div>

            <div class="ad-exp-grid ad-exp-cols-2" id="ad-exp-obs-row">
              <div class="ad-field">
                <label for="ad-exp-col-final">Columna final</label>
                <select id="ad-exp-col-final" class="ad-nice-select">
                  <option value="obs" selected>Observación</option>
                  <option value="conteo">Resumen P / A / F / L</option>
                </select>
              </div>
              <div class="ad-field" id="ad-exp-obs-txt-field">
                <label for="ad-exp-obs-txt">Observación general</label>
                <input type="text" id="ad-exp-obs-txt" list="ad-dl-obs" placeholder="Ej. Sin novedad">
                <datalist id="ad-dl-obs">
                  <option value="Sin novedad">
                  <option value="Asistencia normal">
                  <option value="Con licencia justificada">
                  <option value="Reemplazo autorizado">
                </datalist>
              </div>
            </div>

            <div style="display:flex;align-items:center;gap:10px">
              <label class="ad-switch-label" for="ad-exp-sello">
                <span class="ad-switch-track">
                  <input type="checkbox" id="ad-exp-sello" checked>
                  <span class="ad-switch-knob"></span>
                </span>
                <span>Incluir espacio para firma y sello del Director(a)</span>
              </label>
            </div>

            <div class="ad-modal-footer">
              <button type="button" class="ad-btn-secondary" data-close-modal>Cancelar</button>
              <button type="button" class="ad-btn-primary" id="ad-exp-run-btn">Generar Documento</button>
            </div>
          </div>
        </dialog>

        <!-- MODAL OCULTO: MODO ULTRA INSTINTO (SE ACTIVA CON 5 CLICS EN "N°") -->
        <dialog class="ad-modal is-wide ad-ultra-modal" id="ad-modal-ultra">
          <div class="ad-modal-head ad-ultra-head">
            <h3>Modo Ultra Instinto — Control Avanzado de Asistencia</h3>
            <button type="button" class="ad-modal-close" data-close-modal aria-label="Cerrar">&times;</button>
          </div>
          <div class="ad-modal-body">
            <div class="ad-reg-tabs" role="tablist">
              <button type="button" class="ad-reg-tab" data-ultra-tab="dia" aria-selected="true">Editor del Día y Horas</button>
              <button type="button" class="ad-reg-tab" data-ultra-tab="futuro" aria-selected="false">Automatizar / Días a Futuro</button>
              <button type="button" class="ad-reg-tab" data-ultra-tab="print" aria-selected="false">Ultra Imprimir / PDF</button>
            </div>

            <!-- PESTAÑA 1: EDITOR COMPLETO DEL DÍA -->
            <div id="ad-ultra-pane-dia" style="display:flex;flex-direction:column;gap:12px">
              <div class="ad-form-row" style="align-items:end">
                <div class="ad-field">
                  <label for="ad-ultra-fecha">Fecha a editar (pasada, hoy o futura)</label>
                  <input type="text" readonly id="ad-ultra-fecha" data-iso="${fechaActiva}" value="${formatearDMY(fechaActiva)}" style="cursor:pointer" placeholder="Elegir fecha…">
                </div>
                <div class="ad-field">
                  <label for="ad-ultra-vent-ent">Ventana aleatoria de entrada</label>
                  <select id="ad-ultra-vent-ent">
                    <option value="5">5 min antes (ej. 07:55 – 08:00)</option>
                    <option value="10">10 min antes (ej. 07:50 – 08:00)</option>
                    <option value="15">15 min antes (ej. 07:45 – 08:00)</option>
                  </select>
                </div>
                <div class="ad-field">
                  <label for="ad-ultra-cat-fil">Filtrar área</label>
                  <select id="ad-ultra-cat-fil">
                    <option value="todos">Todo el Personal</option>
                    <option value="administrativo">Administrativo</option>
                    <option value="humanistica">Área Humanística</option>
                    <option value="tecnica">Área Técnica</option>
                  </select>
                </div>
              </div>

              <div class="ad-ultra-quick-bar">
                <button type="button" class="ad-btn-secondary ad-ultra-qbtn" id="ad-ultra-q-all-p">Todos Presente (aleatorio)</button>
                <button type="button" class="ad-btn-secondary ad-ultra-qbtn" id="ad-ultra-q-fix-a">Atrasos → Presente</button>
                <button type="button" class="ad-btn-secondary ad-ultra-qbtn" id="ad-ultra-q-fix-f">Faltas → Presente</button>
                <button type="button" class="ad-btn-secondary ad-ultra-qbtn" id="ad-ultra-q-fill-sal">Completar Salidas</button>
                <div class="ad-rand-dd" id="ad-ultra-rand-dd">
                  <input type="hidden" id="ad-ultra-rand-modo" value="ambos">
                  <button type="button" class="ad-rand-trigger" id="ad-ultra-rand-btn" aria-haspopup="listbox" aria-expanded="false" title="Qué aleatorizar">
                    <span id="ad-ultra-rand-lbl">Azar: Ambos</span>
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                  </button>
                  <div class="ad-rand-menu" id="ad-ultra-rand-menu" role="listbox" hidden>
                    <button type="button" class="ad-rand-opt is-active" data-rand-val="ambos" role="option" aria-selected="true">Azar: Ambos</button>
                    <button type="button" class="ad-rand-opt" data-rand-val="entrada" role="option" aria-selected="false">Azar: Solo Entrada</button>
                    <button type="button" class="ad-rand-opt" data-rand-val="salida" role="option" aria-selected="false">Azar: Solo Salida</button>
                  </div>
                </div>
                <button type="button" class="ad-btn-secondary ad-ultra-qbtn" id="ad-ultra-q-reroll">Re-aleatorizar</button>
                <button type="button" class="ad-btn-danger" id="ad-ultra-q-clear" style="min-height:32px;font-size:0.73rem">Limpiar día</button>
              </div>

              <div class="ad-ultra-table-wrap">
                <table class="ad-ultra-table">
                  <thead>
                    <tr>
                      <th>Personal / Turno</th>
                      <th style="width:110px">Estado</th>
                      <th style="width:128px">Entrada (HH:mm:ss)</th>
                      <th style="width:128px">Salida (HH:mm:ss)</th>
                      <th style="width:70px">Aleatorio</th>
                    </tr>
                  </thead>
                  <tbody id="ad-ultra-tbody"></tbody>
                </table>
              </div>

              <div class="ad-modal-footer">
                <span id="ad-ultra-dia-msg" style="margin-right:auto;font-size:0.76rem;color:#86efac;font-weight:700"></span>
                <button type="button" class="ad-btn-primary" id="ad-ultra-save-dia" style="text-shadow:0 1.5px 3px rgba(2,6,23,0.75)">Guardar todos los cambios</button>
              </div>
            </div>

            <!-- PESTAÑA 2: AUTOMATIZACIÓN Y PROGRAMACIÓN A FUTURO -->
            <div id="ad-ultra-pane-futuro" hidden style="display:none;flex-direction:column;gap:12px">
              <div class="ad-form-row">
                <div class="ad-field">
                  <label for="ad-ultra-fut-target">Aplicar a</label>
                  <select id="ad-ultra-fut-target"></select>
                </div>
                <div class="ad-field">
                  <label for="ad-ultra-fut-estado">Estado a asignar</label>
                  <select id="ad-ultra-fut-estado">
                    <option value="P">Presente (justificado con hora puntual)</option>
                    <option value="L">Licencia</option>
                    <option value="A">Atraso</option>
                    <option value="F">Falta</option>
                  </select>
                </div>
                <div class="ad-field">
                  <label for="ad-ultra-fut-antes">Entrada automática</label>
                  <select id="ad-ultra-fut-antes">
                    <option value="5">5 min antes (07:55–08:00 / 13:55–14:00)</option>
                    <option value="10" selected>10 min antes (07:50–08:00 / 13:50–14:00)</option>
                    <option value="15">15 min antes (07:45–08:00 / 13:45–14:00)</option>
                  </select>
                </div>
              </div>

              <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center">
                <span style="font-size:0.76rem;color:#93c5fd;font-weight:700">Atajos rápidos a futuro:</span>
                <button type="button" class="ad-btn-secondary ad-ultra-qbtn" data-fut-days="1">Mañana (+1 día)</button>
                <button type="button" class="ad-btn-secondary ad-ultra-qbtn" data-fut-days="2">+2 días</button>
                <button type="button" class="ad-btn-secondary ad-ultra-qbtn" data-fut-days="3">+3 días</button>
                <button type="button" class="ad-btn-secondary ad-ultra-qbtn" data-fut-days="4">+4 días</button>
                <button type="button" class="ad-btn-secondary ad-ultra-qbtn" data-fut-days="5">+5 días</button>
              </div>

              <div class="ad-form-row">
                <div class="ad-field">
                  <label for="ad-ultra-fut-desde">Desde fecha</label>
                  <input type="text" readonly id="ad-ultra-fut-desde" style="cursor:pointer" placeholder="Elegir inicio…">
                </div>
                <div class="ad-field">
                  <label for="ad-ultra-fut-hasta">Hasta fecha</label>
                  <input type="text" readonly id="ad-ultra-fut-hasta" style="cursor:pointer" placeholder="Elegir final…">
                </div>
                <div class="ad-field" style="justify-content:flex-end">
                  <label class="ad-switch-label" for="ad-ultra-fut-inc-sal">
                    <span class="ad-switch-track ad-switch-sm">
                      <input type="checkbox" id="ad-ultra-fut-inc-sal" checked>
                      <span class="ad-switch-knob"></span>
                    </span>
                    <span>Generar también hora de Salida</span>
                  </label>
                </div>
              </div>

              <div class="ad-modal-footer">
                <span id="ad-ultra-fut-msg" style="margin-right:auto;font-size:0.76rem;color:#86efac;font-weight:700"></span>
                <button type="button" class="ad-btn-primary" id="ad-ultra-fut-apply">Aplicar automatización</button>
              </div>
            </div>

            <!-- PESTAÑA 3: ULTRA PRINT / PDF CON FECHA Y HORA DE EMISIÓN PERSONALIZABLE -->
            <div id="ad-ultra-pane-print" hidden style="display:none;flex-direction:column;gap:12px">
              <div class="ad-form-row">
                <div class="ad-field">
                  <label for="ad-up-periodo">Periodo del documento</label>
                  <select id="ad-up-periodo">
                    <option value="diario">Diario</option>
                    <option value="semanal">Semanal</option>
                    <option value="mensual">Mensual</option>
                    <option value="semestral">Semestral</option>
                    <option value="anual">Anual</option>
                  </select>
                </div>
                <div class="ad-field">
                  <label for="ad-up-fecha-ref">Fecha del reporte</label>
                  <input type="text" readonly id="ad-up-fecha-ref" data-iso="${fechaActiva}" value="${formatearDMY(fechaActiva)}" style="cursor:pointer" placeholder="Elegir fecha…">
                </div>
                <div class="ad-field">
                  <label for="ad-up-modo">Formato</label>
                  <select id="ad-up-modo">
                    <option value="hora">Detallado (Entrada, Salida, Fecha y Día)</option>
                    <option value="simple">Simple (Solo Presente / P-A-F-L)</option>
                  </select>
                </div>
              </div>

              <div class="ad-form-row">
                <div class="ad-field">
                  <label for="ad-up-cat">Personal</label>
                  <select id="ad-up-cat">
                    <option value="todos">Todo el Personal</option>
                    <option value="administrativo">Solo Administrativo</option>
                    <option value="humanistica">Solo Área Humanística</option>
                    <option value="tecnica">Solo Área Técnica</option>
                  </select>
                </div>
                <div class="ad-field">
                  <label for="ad-up-turno">Turno</label>
                  <select id="ad-up-turno">
                    <option value="todos">Todos los Turnos</option>
                    <option value="manana">Turno Mañana</option>
                    <option value="tarde">Turno Tarde</option>
                  </select>
                </div>
              </div>

              <div style="padding:12px;border-radius:12px;background:#0f1d3d;border:1px solid #3b5fa8;display:flex;flex-direction:column;gap:10px">
                <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
                  <strong style="font-size:0.8rem;color:#e0f2fe">Fecha y Hora de Emisión impresa en el encabezado</strong>
                  <label class="ad-switch-label" for="ad-up-emision-auto">
                    <span class="ad-switch-track ad-switch-sm">
                      <input type="checkbox" id="ad-up-emision-auto" checked>
                      <span class="ad-switch-knob"></span>
                    </span>
                    <span>Automática (hoy y hora actual)</span>
                  </label>
                </div>
                <div class="ad-form-row" id="ad-up-emision-custom" style="display:none">
                  <div class="ad-field">
                    <label for="ad-up-em-fecha">Fecha de emisión (ej. ayer)</label>
                    <input type="text" readonly id="ad-up-em-fecha" style="cursor:pointer" placeholder="Elegir fecha…">
                  </div>
                  <div class="ad-field">
                    <label for="ad-up-em-hora-base">Elegir hora base</label>
                    <select id="ad-up-em-hora-base">
                      ${Array.from({ length: 15 }, (_, i) => {
                        const h = String(i + 7).padStart(2, '0');
                        return `<option value="${h}">${h}:xx:xx</option>`;
                      }).join('')}
                    </select>
                  </div>
                  <div class="ad-field">
                    <label for="ad-up-em-hora-exacta">Hora exacta (manual o aleatoria)</label>
                    <div style="display:flex;gap:6px">
                      <input type="text" id="ad-up-em-hora-exacta" value="12:25:14" placeholder="HH:mm:ss" style="flex:1">
                      <button type="button" class="ad-btn-secondary" id="ad-up-em-rand-btn" style="min-height:36px;padding:0 10px" title="Generar minutos y segundos aleatorios">Azar</button>
                    </div>
                  </div>
                </div>
              </div>

              <div style="padding:12px;border-radius:12px;background:#0f1d3d;border:1px solid #3b5fa8;display:flex;flex-direction:column;gap:8px">
                <label class="ad-switch-label" for="ad-up-autofill-chk">
                  <span class="ad-switch-track ad-switch-sm">
                    <input type="checkbox" id="ad-up-autofill-chk">
                    <span class="ad-switch-knob"></span>
                  </span>
                  <span>Auto-llenar todos como Presente (Entrada y Salida aleatorias)</span>
                </label>
                <div class="ad-form-row" id="ad-up-autofill-opts" style="display:none">
                  <div class="ad-field">
                    <label for="ad-up-autofill-modo">¿Dónde aplicar los datos generados?</label>
                    <select id="ad-up-autofill-modo" class="ad-nice-select">
                      <option value="solo_imprimir">Solo al imprimir (NO guardar permanentemente)</option>
                      <option value="guardar">Guardar permanentemente en el registro</option>
                    </select>
                  </div>
                </div>
              </div>

              <div class="ad-modal-footer">
                <button type="button" class="ad-btn-secondary" id="ad-up-btn-print">${SVG.imprimir} Ultra Imprimir</button>
                <button type="button" class="ad-btn-primary" id="ad-up-btn-pdf" style="text-shadow:0 1.5px 3px rgba(2,6,23,0.75)">${SVG.pdf} Ultra PDF</button>
              </div>
            </div>
          </div>
        </dialog>
      </section>
    `;

    const root = stage.querySelector('.asis-doc-shell');
    const q = sel => root.querySelector(sel);
    const qa = sel => [...root.querySelectorAll(sel)];

    // Cerrar modales y apagar cámara automáticamente (sin apagar cámara al cerrar el visor de foto)
    qa('[data-close-modal]').forEach(btn => {
      btn.onclick = () => {
        const dlg = btn.closest('dialog');
        if (dlg?.open) dlg.close();
        if (dlg?.id !== 'ad-modal-photo-view') detenerCamara();
      };
    });
    qa('dialog.ad-modal').forEach(dlg => {
      if (dlg.id === 'ad-modal-photo-view') return;
      dlg.addEventListener('close', () => detenerCamara());
    });

    // Visor ampliado de fotografías registradas
    const photoViewDlg = q('#ad-modal-photo-view');
    const photoViewImg = q('#ad-photo-view-img');
    const photoViewTitle = q('#ad-photo-view-title');
    const photoViewMeta = q('#ad-photo-view-meta');
    const photoViewRedo = q('#ad-photo-view-redo');
    const cerrarVisorFoto = () => { if (photoViewDlg?.open) photoViewDlg.close(); };
    if (q('#ad-photo-view-close')) q('#ad-photo-view-close').onclick = cerrarVisorFoto;
    if (q('#ad-photo-view-ok')) q('#ad-photo-view-ok').onclick = cerrarVisorFoto;

    function abrirVisorFoto(imgSrc, titulo, metaTxt, onRehacer = null) {
      if (!imgSrc || !photoViewDlg) return;
      photoViewImg.src = imgSrc;
      photoViewTitle.textContent = titulo || 'Foto Registrada';
      photoViewMeta.textContent = metaTxt || '';
      if (typeof onRehacer === 'function') {
        photoViewRedo.hidden = false;
        photoViewRedo.onclick = () => {
          cerrarVisorFoto();
          onRehacer();
        };
      } else {
        photoViewRedo.hidden = true;
        photoViewRedo.onclick = null;
      }
      if (!photoViewDlg.open) photoViewDlg.showModal();
    }

    function setStatus(txt) {
      const el = q('#ad-status-msg');
      if (el) el.textContent = txt || '';
    }

    function obtenerPersonalFiltrado() {
      const todos = obtenerPersonalCEA(fechaActiva);
      const regDia = obtenerRegistroDia(gestion, fechaActiva);
      const busqNorm = normalizar(busqueda);

      return todos.filter(p => {
        if (categoriaActiva !== 'todos' && p.categoria !== categoriaActiva) return false;
        if (turnoFiltro !== 'todos') {
          const tNorm = normalizar(p.turno);
          if (turnoFiltro === 'manana' && !tNorm.includes('manana')) return false;
          if (turnoFiltro === 'tarde' && !tNorm.includes('tarde')) return false;
        }
        if (filtroEstado !== 'TODOS') {
          const st = regDia[p.id]?.estado || '';
          if (filtroEstado === 'SIN' && st) return false;
          if (filtroEstado !== 'SIN' && st !== filtroEstado) return false;
        }
        if (busqNorm) {
          const hay = normalizar(`${p.nombre} ${p.cargo} ${p.turno} ${p.categoria}`).includes(busqNorm);
          if (!hay) return false;
        }
        return true;
      });
    }

    function fechasSemanaActiva() {
      const d = new Date(fechaActiva + 'T12:00:00');
      const dow = d.getDay();
      const diffLunes = dow === 0 ? -6 : (1 - dow);
      const lunes = new Date(d);
      lunes.setDate(d.getDate() + diffLunes);
      const arr = [];
      for (let i = 0; i < 6; i++) {
        const cur = new Date(lunes);
        cur.setDate(lunes.getDate() + i);
        arr.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`);
      }
      return arr;
    }

    function renderTodo() {
      aplicarFaltasAutomaticasHoy(gestion, fechaActiva);
      const todos = obtenerPersonalCEA(fechaActiva);
      const filtrados = obtenerPersonalFiltrado();
      const regDia = obtenerRegistroDia(gestion, fechaActiva);
      const rostros = leerRostros();

      const fechaPastillaTxt = formatearFechaPastilla(fechaActiva);
      const esHoy = fechaActiva === hoyIsoLocal();

      // Sincronizar texto de fecha en template del topbar
      const tplTop = root.querySelector('template.calif-acciones-superiores');
      if (tplTop?.content) {
        tplTop.content.querySelectorAll('.asis-top-fecha-txt').forEach(n => { n.textContent = fechaPastillaTxt; });
        tplTop.content.querySelectorAll('.asis-top-hoy').forEach(n => { n.hidden = !esHoy; });
      }

      // Conteos KPI del día
      const baseConteo = todos.filter(p => categoriaActiva === 'todos' || p.categoria === categoriaActiva);
      let cP = 0, cA = 0, cF = 0, cL = 0, cSin = 0;
      baseConteo.forEach(p => {
        const st = regDia[p.id]?.estado || '';
        if (st === 'P') cP++; else if (st === 'A') cA++; else if (st === 'F') cF++; else if (st === 'L') cL++; else cSin++;
      });
      const marcados = cP + cA + cF + cL;
      const pct = baseConteo.length ? Math.round((marcados / baseConteo.length) * 100) : 0;

      // Relleno dinámico líquido con ondas SVG y burbujas (idéntico a asistencia.js)
      actualizarFluidoObjetivoDoc(pct);
      if (!fluidRaf) animarFluidoDoc();

      // Sincronizar barra superior completa del Director
      const sincronizarTopbarDoc = () => {
        const tb = document.getElementById('admin-stage-topbar');
        if (!tb) return false;
        const tbFecha = tb.querySelector('.asis-top-fecha');
        if (!tbFecha) return false;

        tbFecha.classList.toggle('is-full', baseConteo.length > 0 && pct >= 100);
        tbFecha.classList.toggle('is-empty', baseConteo.length === 0 || pct <= 0);
        tbFecha.onclick = () => abrirCalendarioDoc();
        tb.querySelectorAll('.asis-top-fecha-txt').forEach(n => { n.textContent = fechaPastillaTxt; });
        tb.querySelectorAll('.asis-top-hoy').forEach(n => { n.hidden = !esHoy; });

        // Selector único unificado (Área y Turno en una sola lista desplegable)
        const selUni = tb.querySelector('.ad-top-unified-sel');
        if (selUni) {
          selUni.value = turnoFiltro !== 'todos' ? `turno:${turnoFiltro}` : `cat:${categoriaActiva}`;
          selUni.onchange = (e) => {
            const val = String(e.target.value || 'cat:todos');
            if (val.startsWith('turno:')) {
              categoriaActiva = 'todos';
              turnoFiltro = val.slice(6);
            } else {
              categoriaActiva = val.slice(4) || 'todos';
              turnoFiltro = 'todos';
            }
            renderTodo();
          };
        }

        // Botones de acción en fila 2 (Asistencia QR Facial, Configuración y Opciones, Imprimir, PDF)
        tb.querySelectorAll('[data-ad-trigger]').forEach(btn => {
          btn.onclick = () => {
            const target = root.querySelector(btn.dataset.adTrigger);
            target?.click();
          };
        });

        // En móvil, ocultar con display:none !important en línea los botones Imprimir/PDF de escritorio (para que nunca salga la 4ª fila)
        const esMobTop = window.matchMedia?.('(max-width: 900px)').matches;
        tb.querySelectorAll('.btn-topbar-imprimir, .btn-topbar-pdf').forEach(elBtn => {
          elBtn.hidden = Boolean(esMobTop);
          if (esMobTop) {
            elBtn.style.setProperty('display', 'none', 'important');
          } else {
            elBtn.style.removeProperty('display');
          }
        });
        tb.querySelectorAll('.calif-acciones-barra-superior > :not(.calif-info-acciones)').forEach(elExtra => {
          if (esMobTop) {
            elExtra.style.setProperty('display', 'none', 'important');
          } else {
            elExtra.style.removeProperty('display');
          }
        });

        // Sincronizar estado visual de los botones móviles dentro del topbar
        const bMS = tb.querySelector('#ad-mob-search-toggle');
        const row1Mob = tb.querySelector('.ad-topbar-row-1');
        if (row1Mob) {
          row1Mob.classList.toggle('is-mob-search-open', root.classList.contains('is-search-open'));
          row1Mob.classList.toggle('is-mob-lote-open', root.classList.contains('is-lote-open'));
        }
        if (bMS) bMS.setAttribute('aria-expanded', String(root.classList.contains('is-search-open')));
        const mobInp = tb.querySelector('#ad-mob-search-input');
        if (mobInp && document.activeElement !== mobInp) mobInp.value = busqueda || '';
        const bMV = tb.querySelector('#ad-mob-view-toggle');
        if (bMV) {
          const esMes = periodoVista === 'mes';
          bMV.innerHTML = esMes ? SVG.calendario : SVG.matriz;
          bMV.title = esMes ? 'Cambiar a vista Día' : 'Cambiar a vista Mes';
          bMV.setAttribute('aria-label', bMV.title);
        }
        const bML = tb.querySelector('#ad-mob-lote-toggle');
        if (bML) bML.setAttribute('aria-expanded', String(root.classList.contains('is-lote-open')));
        const loteBar = tb.querySelector('#ad-mob-lote-bar');
        if (loteBar) {
          const estadosActivos = new Set(baseConteo.map(p => regDia[p.id]?.estado || ''));
          loteBar.querySelectorAll('[data-mob-lote]').forEach(btn => {
            const st = btn.dataset.mobLote;
            const todosIgual = st ? (baseConteo.length > 0 && estadosActivos.size === 1 && estadosActivos.has(st)) : false;
            btn.classList.toggle('is-active', todosIgual);
            btn.classList.toggle('is-dim', !!st && marcados > 0 && !todosIgual && !estadosActivos.has(st));
          });
        }
        const sMO = tb.querySelector('#ad-mob-obs-switch');
        if (sMO) sMO.checked = obsModo !== 'off';

        // Pastillas de estado con ANCHO FIJO ESTÁTICO
        const topConteos = tb.querySelector('.ad-top-conteos');
        if (topConteos) {
          const topDefs = [
            ['TODOS', 'Total', `${marcados}/${baseConteo.length}`, marcados ? 'total' : '', true],
            ['P', 'Presentes', cP, cP ? 'P' : '', false],
            ['A', 'Atrasos', cA, cA ? 'A' : '', false],
            ['F', 'Faltas', cF, cF ? 'F' : '', false],
            ['L', 'Licencias', cL, cL ? 'L' : '', false],
            ['SIN', 'Sin marcar', cSin, cSin ? 'SIN' : '', false]
          ];
          topConteos.innerHTML = topDefs.map(([k, tit, val, color, esTot]) =>
            `<button type="button" class="asis-tc-chip ${esTot ? 'is-total' : (k === 'SIN' ? 'is-sin' : 'is-st')}" data-top-filter="${k}" data-color="${color}" aria-pressed="${filtroEstado === k}" title="${tit}">${esTot ? SVG.grupo : ''}<span>${esTot ? 'Total' : (k === 'SIN' ? 'Sin' : k)}</span><strong>${val}</strong></button>`
          ).join('');
          topConteos.querySelectorAll('[data-top-filter]').forEach(btn => {
            btn.onclick = () => {
              const target = btn.dataset.topFilter;
              filtroEstado = (target === 'TODOS' || filtroEstado === target) ? 'TODOS' : target;
              renderTodo();
            };
          });
        }
        return true;
      };
      if (!sincronizarTopbarDoc()) {
        requestAnimationFrame(() => sincronizarTopbarDoc());
      }

      const body = q('#ad-body-content');
      if (!filtrados.length) {
        body.innerHTML = `<div class="ad-card" style="text-align:center;padding:28px;color:#94a3b8">No hay personal que coincida con los filtros seleccionados.</div>`;
        return;
      }

      const catBadge = c => c === 'administrativo'
        ? '<span class="ad-badge ad-badge-admin">Administrativo</span>'
        : c === 'humanistica'
          ? '<span class="ad-badge ad-badge-hum">Humanística</span>'
          : '<span class="ad-badge ad-badge-tec">Técnica</span>';

      const turnoBadge = t => {
        const tn = normalizar(t);
        const cls = (tn.includes('manana') && tn.includes('tarde')) ? 'ad-badge-ambos' : (tn.includes('manana') ? 'ad-badge-manana' : 'ad-badge-tarde');
        return `<span class="ad-badge ${cls}">Turno ${esc(t)}</span>`;
      };

      const renderTimeChip = (marca) => {
        if (!marca || !marca.estado) return '';
        if (cfg.modoRegistro !== 'hora') return '';
        if (marca.estado === 'F') {
          const hReg = (marca.hora || '').slice(0, 8);
          if (!hReg) return '';
          return `
            <div style="display:inline-flex;flex-wrap:wrap;gap:4px;justify-content:center">
              <span class="ad-time-chip via-falta-reg" title="Falta registrada el ${esc(marca.diaSemana || diaSemanaDeIso(fechaActiva))} ${esc(formatearDMY(marca.fecha || fechaActiva))}">Reg. ${esc(hReg)}</span>
            </div>
          `;
        }
        const hEnt = marca.horaEntrada || marca.hora || '--:--:--';
        const hSal = marca.horaSalida || '';
        return `
          <div style="display:inline-flex;flex-wrap:wrap;gap:4px;justify-content:center">
            <span class="ad-time-chip via-qr" title="Entrada registrada el ${esc(marca.diaSemana || diaSemanaDeIso(fechaActiva))} ${esc(formatearDMY(marca.fecha || fechaActiva))}">Ent ${esc(hEnt)}</span>
            ${hSal ? `<span class="ad-time-chip via-salida" title="Salida registrada">Sal ${esc(hSal)}</span>` : ''}
            ${marca.gps ? `<button type="button" class="ad-time-chip ${marca.gps.fueraRango ? 'via-warn' : 'via-gps'}" data-view-gps="${esc(marca.gps.foto || '')}" data-gps-meta="${esc(`${marca.gps.subcentroNombre || 'Subcentro'} · ${marca.gps.distancia !== null ? marca.gps.distancia + ' m' : 'GPS'}${marca.gps.aleatorioUltra ? ' · Auto' : ''}${marca.gps.offlineOriginal ? ' · Offline' : ''}`)}" title="Ver ubicación y evidencia GPS">${marca.gps.distancia !== null ? marca.gps.distancia + ' m' : 'GPS'}</button>` : ''}
          </div>
        `;
      };

      const esMovilLista = window.matchMedia?.('(max-width: 900px)').matches;
      const usarVistaMobMes = esMovilLista && periodoVista === 'mes';
      const usarVistaTabla = vistaActiva === 'matriz' && !esMovilLista;
      if (usarVistaMobMes) {
        const dataG = leerTodoAsistencia()[String(gestion)] || {};
        const dRef = new Date(fechaActiva + 'T12:00:00');
        const y = dRef.getFullYear();
        const m = dRef.getMonth();
        const mesTitulo = MESES_ES[m].toUpperCase();
        const last = new Date(y, m + 1, 0).getDate();
        const diasCols = [];
        for (let day = 1; day <= last; day++) {
          const dt = new Date(y, m, day);
          if (dt.getDay() !== 0) {
            diasCols.push(`${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
          }
        }
        const thDiasMob = diasCols.map(f => {
          const dt = new Date(f + 'T12:00:00');
          const esAct = f === fechaActiva;
          const dCorto = diaSemanaDeIso(f).slice(0, 3);
          return `<th class="ad-mm-th-dia ${esAct ? 'is-hoy' : ''}" data-select-date="${f}"><span class="ad-mm-day-chip"><small>${esc(dCorto)}</small><b>${dt.getDate()}</b></span></th>`;
        }).join('');
        const filasMob = filtrados.map((p, idx) => {
          const celdas = diasCols.map(f => {
            const mRec = dataG[f]?.[p.id];
            const st = mRec?.estado || '';
            const esActCol = f === fechaActiva;
            const hEnt = (mRec?.horaEntrada || mRec?.hora || '').slice(0, 5);
            const hSal = (mRec?.horaSalida || '').slice(0, 5);
            const hRegF = (mRec?.hora || '').slice(0, 5);
            const horasHtml = st === 'F' && hRegF
              ? `<span class="ad-mm-hrs"><i class="is-reg">Reg. ${esc(hRegF)}</i></span>`
              : (st && st !== 'F' && (hEnt || hSal)
                ? `<span class="ad-mm-hrs">${hEnt ? `<i>I ${esc(hEnt)}</i>` : ''}${hSal ? `<i class="is-sal">S ${esc(hSal)}</i>` : ''}</span>`
                : '');
            return `<td class="ad-mm-td-cell ${esActCol ? 'is-col-selected' : ''}"><button type="button" class="ad-mm-cell ${st ? 'st-' + st : ''} ${horasHtml ? 'has-hrs' : ''}" data-cycle-person="${esc(p.id)}" data-cycle-date="${f}" aria-label="${esc(p.nombre)} ${f}"><b>${st || '-'}</b>${horasHtml}</button></td>`;
          }).join('');
          const stHoyMob = regDia[p.id]?.estado || '';
          const esSelRow = window.__adMobSelRowId === p.id;
          return `
            <tr class="${idx % 2 === 0 ? 'is-even' : 'is-odd'} ${esSelRow ? 'is-row-selected' : ''}" data-estado="${stHoyMob}" data-mob-row-id="${esc(p.id)}">
              <td class="ad-mm-sticky">
                <div class="ad-mm-sticky-inner">
                  <button type="button" class="ad-mm-num" data-open-ficha="${esc(p.id)}">${idx + 1}</button>
                  <div class="ad-mm-name">${renderNombreDestacado(p.nombre)}</div>
                </div>
              </td>
              ${celdas}
            </tr>
          `;
        }).join('');
        body.innerHTML = `
          <div class="ad-mob-mes-wrap">
            <table class="ad-mob-mes-table">
              <thead>
                <tr>
                  <th class="ad-mm-sticky ad-mm-head-lbl" rowspan="2">Personal</th>
                  <th class="ad-mm-mes-bar" colspan="${diasCols.length}"><span class="ad-mm-mes-pill">${esc(mesTitulo)}</span></th>
                </tr>
                <tr>${thDiasMob}</tr>
              </thead>
              <tbody>${filasMob}</tbody>
            </table>
          </div>
        `;
      } else if (usarVistaTabla) {
        const dataG = leerTodoAsistencia()[String(gestion)] || {};
        const esConsolidado = periodoVista === 'semestre' || periodoVista === 'anual';

        if (esConsolidado) {
          const esPrimero = String(semestre || '').toLowerCase().includes('primer');
          const mesesIdx = periodoVista === 'semestre'
            ? Array.from({ length: 6 }, (_, i) => (esPrimero ? 0 : 6) + i)
            : Array.from({ length: 12 }, (_, i) => i);
          const thMeses = mesesIdx.map(mi => `<th class="ad-th-mes">${MESES_ES[mi].slice(0, 3)}</th>`).join('');
          const filasCons = filtrados.map((p, idx) => {
            const marcaHoy = regDia[p.id];
            const stHoy = marcaHoy?.estado || '';
            const tieneRostro = !!(rostros[p.id]?.muestras?.length);
            const avatarCls = p.categoria === 'administrativo' ? 'cat-admin' : (p.categoria === 'tecnica' ? 'cat-tec' : '');
            const fotoAvatar = rostros[p.id]?.fotos?.find(f => f && f.img)?.img || '';
            const avatarHtml = fotoAvatar
              ? `<span class="ad-avatar has-photo ${avatarCls}"><img src="${fotoAvatar}" alt="${esc(p.nombre)}"></span>`
              : `<span class="ad-avatar ${avatarCls}">${esc(iniciales(p.nombre))}</span>`;
            let tP = 0, tA = 0, tF = 0, tL = 0;
            const tdsMes = mesesIdx.map(mi => {
              const pref = `${gestion}-${String(mi + 1).padStart(2, '0')}`;
              let mP = 0, mA = 0, mF = 0, mL = 0;
              Object.entries(dataG).forEach(([f, obj]) => {
                if (!f.startsWith(pref)) return;
                const s = obj?.[p.id]?.estado;
                if (s === 'P') mP++; else if (s === 'A') mA++; else if (s === 'F') mF++; else if (s === 'L') mL++;
              });
              tP += mP; tA += mA; tF += mF; tL += mL;
              const tot = mP + mA + mF + mL;
              const pctM = tot ? Math.round(((mP + mA) / tot) * 100) : null;
              return `<td><strong style="font-size:0.78rem;color:${pctM === null ? '#64748b' : pctM >= 80 ? '#86efac' : '#fde68a'}">${pctM === null ? '—' : pctM + '%'}</strong></td>`;
            }).join('');
            const totG = tP + tA + tF + tL;
            const pctG = totG ? Math.round(((tP + tA) / totG) * 100) : 0;
            const obsOnCons = obsModo !== 'off';
            const obsSemesMap = leerLS('cea_asis_doc_obs_semestral_v1', {}) || {};
            const obsAnualMap = leerLS('cea_asis_doc_obs_anual_v1', {}) || {};
            const obsConsVal = periodoVista === 'semestre'
              ? (obsSemesMap?.[String(gestion)]?.[semestre]?.[p.id] || '')
              : (obsAnualMap?.[String(gestion)]?.[p.id] || '');
            const tdObsCons = obsOnCons
              ? `<td class="ad-col-obs"><input type="text" class="ad-obs-input" ${periodoVista === 'semestre' ? `data-obs-semes-person="${esc(p.id)}"` : `data-obs-anual-person="${esc(p.id)}"`} value="${esc(obsConsVal)}" placeholder="${periodoVista === 'semestre' ? 'Obs. semestral…' : 'Obs. anual…'}"></td>`
              : '';
            return `
              <tr data-estado="${stHoy}">
                <td class="col-sticky-num"><div class="ad-sticky-box"><button type="button" class="ad-row-num ad-row-num-btn" data-open-ficha="${esc(p.id)}" title="Ver ficha y métricas de ${esc(p.nombre)}">${idx + 1}</button></div></td>
                <td class="col-sticky-name"><div class="ad-sticky-box">
                  <div class="ad-person-cell">
                    ${avatarHtml}
                    <div style="min-width:0">
                      <div class="ad-person-name">${renderNombreDestacado(p.nombre)}</div>
                      <div class="ad-person-sub">${esc(p.cargo)}</div>
                      <div class="ad-meta-badges">
                        ${catBadge(p.categoria)}
                        ${turnoBadge(p.turno)}
                        <button type="button" class="ad-badge ad-badge-btn ${tieneRostro ? 'ad-badge-face-ok' : 'ad-badge-face-no'}" data-open-face-person="${esc(p.id)}">${tieneRostro ? 'Rostro OK' : 'Registrar rostro'}</button>
                      </div>
                    </div>
                  </div>
                </div></td>
                ${tdsMes}
                <td style="font-weight:800;color:#86efac">${tP}</td>
                <td style="font-weight:800;color:#fde68a">${tA}</td>
                <td style="font-weight:800;color:#fca5a5">${tF}</td>
                <td style="font-weight:800;color:#7dd3fc">${tL}</td>
                <td style="font-weight:900;color:#fff">${totG ? pctG + '%' : '—'}</td>
                ${tdObsCons}
              </tr>
            `;
          }).join('');
          const obsOnConsHdr = obsModo !== 'off';
          const thObsCons = obsOnConsHdr
            ? `<th style="min-width:155px">${periodoVista === 'semestre' ? `Observación semestral<br><small style="font-weight:700;opacity:0.9;text-transform:none">${esc(semestre)} ${esc(gestion)}</small>` : `Observación anual<br><small style="font-weight:700;opacity:0.9;text-transform:none">Gestión ${esc(gestion)}</small>`}</th>`
            : '';
          body.innerHTML = `
            <div class="asis-doc-table-wrap ${periodoVista === 'mes' ? 'is-vista-mes' : ''}">
              <table class="asis-doc-table">
                <thead>
                  <tr>
                    <th class="col-sticky-num"><div class="ad-sticky-box">N°</div></th>
                    <th class="col-sticky-name"><div class="ad-sticky-box">Personal / Cargo / Turno</div></th>
                    ${thMeses}
                    <th>P</th><th>A</th><th>F</th><th>L</th><th>%</th>
                    ${thObsCons}
                  </tr>
                </thead>
                <tbody>${filasCons}</tbody>
              </table>
            </div>
          `;
        } else {
          // Día / Semana / Mes
          let diasCols = [];
          if (periodoVista === 'dia') {
            diasCols = [fechaActiva];
          } else if (periodoVista === 'mes') {
            const dRef = new Date(fechaActiva + 'T12:00:00');
            const y = dRef.getFullYear();
            const m = dRef.getMonth();
            const last = new Date(y, m + 1, 0).getDate();
            for (let day = 1; day <= last; day++) {
              const dt = new Date(y, m, day);
              if (dt.getDay() !== 0) {
                diasCols.push(`${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
              }
            }
          } else {
            diasCols = fechasSemanaActiva();
          }

          let mesAnt = '';
          const gruposMes = [];
          diasCols.forEach(f => {
            const dt = new Date(f + 'T12:00:00');
            const ym = f.slice(0, 7);
            const mesLargo = MESES_ES[dt.getMonth()];
            const mesCorto = mesLargo.slice(0, 3);
            if (ym !== mesAnt) {
              gruposMes.push({ ym, largo: mesLargo, corto: mesCorto, span: 1 });
              mesAnt = ym;
            } else {
              gruposMes[gruposMes.length - 1].span++;
            }
          });

          const thMeses = gruposMes.map(g =>
            `<th class="ad-th-mes" colspan="${g.span}">${esc(g.span <= 2 ? g.corto : g.largo)}</th>`
          ).join('');

          const thNumeros = diasCols.map(f => {
            const dt = new Date(f + 'T12:00:00');
            const esAct = f === fechaActiva;
            return `<th class="ad-th-num ${esAct ? 'is-hoy-col' : ''}" data-select-date="${f}" title="Clic para ver registro y observación del ${esc(formatearFechaLarga(f))}">${dt.getDate()}</th>`;
          }).join('');

          const thDias = diasCols.map(f => {
            const esAct = f === fechaActiva;
            const diaLargo = diaSemanaDeIso(f);
            const lbl = periodoVista === 'mes' ? diaLargo.slice(0, 3) : diaLargo;
            return `<th class="ad-th-dia ${esAct ? 'is-hoy-col' : ''}" data-select-date="${f}" title="Clic para ver registro y observación del ${esc(formatearFechaLarga(f))}">${esc(lbl)}</th>`;
          }).join('');

          const filas = filtrados.map((p, idx) => {
            const marcaHoy = regDia[p.id];
            const stHoy = marcaHoy?.estado || '';
            const tieneRostro = !!(rostros[p.id]?.muestras?.length);
            const avatarCls = p.categoria === 'administrativo' ? 'cat-admin' : (p.categoria === 'tecnica' ? 'cat-tec' : '');
            const celdasSemana = diasCols.map(f => {
              const m = dataG[f]?.[p.id];
              const st = m?.estado || '';
              let horaMini = '';
              if (cfg.modoRegistro === 'hora' && st === 'F' && periodoVista !== 'mes') {
                const hRegF = (m?.hora || '').slice(0, 5);
                if (hRegF) horaMini += `<small class="ad-mini-reg">Reg. ${esc(hRegF)}</small>`;
              } else if (cfg.modoRegistro === 'hora' && st && st !== 'F' && periodoVista !== 'mes') {
                const hEnt = (m?.horaEntrada || m?.hora || '').slice(0, 5);
                const hSal = (m?.horaSalida || '').slice(0, 5);
                if (hEnt) horaMini += `<small>I: ${esc(hEnt)}</small>`;
                if (hSal) horaMini += `<small class="ad-mini-sal">S: ${esc(hSal)}</small>`;
              }
              return `
                <td>
                  <button type="button" class="ad-cell-mini ${st ? 'st-' + st : ''}" data-cycle-person="${esc(p.id)}" data-cycle-date="${f}" title="Clic para cambiar asistencia (${esc(formatearFechaPastilla(f))})">
                    <span>${st || '·'}</span>
                    ${horaMini}
                  </button>
                </td>
              `;
            }).join('');

            const fotoAvatar = rostros[p.id]?.fotos?.find(f => f && f.img)?.img || '';
            const avatarHtml = fotoAvatar
              ? `<span class="ad-avatar has-photo ${avatarCls}"><img src="${fotoAvatar}" alt="${esc(p.nombre)}"></span>`
              : `<span class="ad-avatar ${avatarCls}">${esc(iniciales(p.nombre))}</span>`;
            const semRangoWeb = obtenerFechasPeriodo('semanal', fechaActiva, gestion, semestre).fechas;
            const semKeyWeb = semRangoWeb[0] || fechaActiva;
            const obsSemAllWeb = leerLS('cea_asis_doc_obs_semanal_v1', {}) || {};
            const obsSemValWeb = obsSemAllWeb?.[String(gestion)]?.[semKeyWeb]?.[p.id] || '';
            return `
              <tr data-estado="${stHoy}">
                <td class="col-sticky-num"><div class="ad-sticky-box"><button type="button" class="ad-row-num ad-row-num-btn" data-open-ficha="${esc(p.id)}" title="Ver ficha, métricas e imprimir individual">${idx + 1}</button></div></td>
                <td class="col-sticky-name"><div class="ad-sticky-box">
                  <div class="ad-person-cell">
                    ${avatarHtml}
                    <div style="min-width:0">
                      <div class="ad-person-name">${renderNombreDestacado(p.nombre)}</div>
                      <div class="ad-person-sub">${esc(p.cargo)}</div>
                      <div class="ad-meta-badges">
                        ${catBadge(p.categoria)}
                        ${turnoBadge(p.turno)}
                        <button type="button" class="ad-badge ad-badge-btn ${tieneRostro ? 'ad-badge-face-ok' : 'ad-badge-face-no'}" data-open-face-person="${esc(p.id)}" title="Ver o mejorar registro facial">${tieneRostro ? 'Rostro OK' : 'Registrar rostro'}</button>
                      </div>
                    </div>
                  </div>
                </div></td>
                <td class="ad-col-registro">
                  <div class="ad-estado-btns">
                    ${ESTADOS.map(([k, lbl]) => `
                      <button type="button" class="ad-st-btn ${stHoy === k ? 'is-active' : ''}" data-mark-person="${esc(p.id)}" data-st="${k}" title="${lbl}">${k}</button>
                    `).join('')}
                  </div>
                  ${cfg.modoRegistro === 'hora' && marcaHoy?.estado ? `<div style="margin-top:4px">${renderTimeChip(marcaHoy)}</div>` : ''}
                </td>
                ${(() => {
                  if (obsModo === 'off') return '';
                  if (periodoVista === 'semana' && obsModo === 'periodo') {
                    return `<td class="ad-col-obs"><input type="text" class="ad-obs-input" data-obs-sem-person="${esc(p.id)}" data-obs-sem-key="${esc(semKeyWeb)}" value="${esc(obsSemValWeb)}" placeholder="Obs. semanal…"></td>`;
                  }
                  if (periodoVista === 'mes' && obsModo === 'periodo') {
                    const mKeyW = fechaActiva.slice(0, 7);
                    const obsMesAllW = leerLS('cea_asis_doc_obs_mensual_v1', {}) || {};
                    const obsMesValW = obsMesAllW?.[String(gestion)]?.[mKeyW]?.[p.id] || '';
                    return `<td class="ad-col-obs"><input type="text" class="ad-obs-input" data-obs-mes-person="${esc(p.id)}" data-obs-mes-key="${esc(mKeyW)}" value="${esc(obsMesValW)}" placeholder="Obs. mensual…"></td>`;
                  }
                  return `<td class="ad-col-obs"><input type="text" class="ad-obs-input" data-obs-person="${esc(p.id)}" value="${esc(marcaHoy?.observacion || '')}" placeholder="Obs. del día…"></td>`;
                })()}
                ${celdasSemana}
              </tr>
            `;
          }).join('');

          const semFechasTh = obtenerFechasPeriodo('semanal', fechaActiva, gestion, semestre).fechas;
          const semIniTh = semFechasTh[0] ? new Date(semFechasTh[0] + 'T12:00:00') : new Date();
          const semFinTh = semFechasTh[semFechasTh.length - 1] ? new Date(semFechasTh[semFechasTh.length - 1] + 'T12:00:00') : semIniTh;
          const semRangoTxt = `del ${semIniTh.getDate()} de ${MESES_ES[semIniTh.getMonth()].toLowerCase()} al ${semFinTh.getDate()} de ${MESES_ES[semFinTh.getMonth()].toLowerCase()}`;
          const dMesTh = new Date(fechaActiva + 'T12:00:00');
          const mesNombreTh = `${MESES_ES[dMesTh.getMonth()]} ${dMesTh.getFullYear()}`;

          const thObsCtx = (() => {
            if (obsModo === 'off') return '';
            if (periodoVista === 'semana' && obsModo === 'periodo') {
              return `<th rowspan="3" style="min-width:155px">Observación semanal<br><small style="font-weight:700;opacity:0.9;text-transform:none">${esc(semRangoTxt)}</small></th>`;
            }
            if (periodoVista === 'mes' && obsModo === 'periodo') {
              return `<th rowspan="3" style="min-width:150px">Observación mensual<br><small style="font-weight:700;opacity:0.9;text-transform:none">${esc(mesNombreTh)}</small></th>`;
            }
            return `<th rowspan="3" style="min-width:140px">Observación<br><small style="font-weight:700;opacity:0.9;text-transform:none">${esc(formatearFechaPastilla(fechaActiva))}</small></th>`;
          })();

          body.innerHTML = `
            <div class="asis-doc-table-wrap ${periodoVista === 'mes' ? 'is-vista-mes' : ''}">
              <table class="asis-doc-table">
                <thead>
                  <tr>
                    <th class="col-sticky-num" rowspan="3"><div class="ad-sticky-box">N°</div></th>
                    <th class="col-sticky-name" rowspan="3"><div class="ad-sticky-box">Personal / Cargo / Turno</div></th>
                    <th class="ad-th-registro" rowspan="3">Registro<br><small style="font-weight:700;opacity:0.9;text-transform:none">${esc(formatearFechaPastilla(fechaActiva))}</small></th>
                    ${thObsCtx}
                    ${thMeses}
                  </tr>
                  <tr>${thNumeros}</tr>
                  <tr>${thDias}</tr>
                </thead>
                <tbody>${filas}</tbody>
              </table>
            </div>
          `;
        }
      } else {
        // Vista Tarjetas (Lista rápida) — en móvil replica el diseño exacto de Asistencia de Estudiantes
        body.innerHTML = `<div class="asis-doc-cards">${filtrados.map((p, idx) => {
          const marcaHoy = regDia[p.id];
          const stHoy = marcaHoy?.estado || '';
          const tieneRostro = !!(rostros[p.id]?.muestras?.length);
          const avatarCls = p.categoria === 'administrativo' ? 'cat-admin' : (p.categoria === 'tecnica' ? 'cat-tec' : '');
          const fotoAvatar = rostros[p.id]?.fotos?.find(f => f && f.img)?.img || '';
          const avatarHtml = fotoAvatar
            ? `<span class="ad-avatar has-photo ${avatarCls}"><img src="${fotoAvatar}" alt="${esc(p.nombre)}"></span>`
            : `<span class="ad-avatar ${avatarCls}">${esc(iniciales(p.nombre))}</span>`;
          return `
            <article class="ad-card" data-estado="${stHoy}">
              <button type="button" class="ad-row-num ad-row-num-btn ad-card-num-mob" data-open-ficha="${esc(p.id)}" title="Ver ficha de ${esc(p.nombre)}">${idx + 1}</button>
              <div class="ad-card-top">
                <div class="ad-person-cell">
                  ${avatarHtml}
                  <div class="ad-card-text-wrap" style="min-width:0">
                    <div class="ad-person-name">${renderNombreDestacado(p.nombre)}</div>
                    <div class="ad-person-sub">${esc(p.cargo)}</div>
                    <div class="ad-meta-badges">
                      ${catBadge(p.categoria)}
                      ${turnoBadge(p.turno)}
                      <button type="button" class="ad-badge ad-badge-btn ${tieneRostro ? 'ad-badge-face-ok' : 'ad-badge-face-no'}" data-open-face-person="${esc(p.id)}" title="Ver o mejorar registro facial">${tieneRostro ? 'Rostro OK' : 'Registrar rostro'}</button>
                    </div>
                  </div>
                </div>
              </div>
              <div class="ad-card-bottom">
                <div class="ad-estado-btns">
                  ${ESTADOS.map(([k, lbl]) => `
                    <button type="button" class="ad-st-btn ${stHoy === k ? 'is-active' : ''}" data-mark-person="${esc(p.id)}" data-st="${k}" title="${lbl}">${k}</button>
                  `).join('')}
                </div>
                <div class="ad-card-time-wrap">${renderTimeChip(marcaHoy)}</div>
              </div>
              ${obsModo !== 'off' ? `<div class="ad-card-obs-mob"><input type="text" class="ad-obs-input" data-obs-person="${esc(p.id)}" value="${esc(marcaHoy?.observacion || '')}" placeholder="Observación del día…"></div>` : ''}
            </article>
          `;
        }).join('')}</div>`;
      }

      // Delegación global de botones móviles (funciona incluso si #admin-stage-topbar se remonta)
      window.__adMobState = {
        toggleSearch: () => {
          const abierta = root.classList.toggle('is-search-open');
          const tb = document.getElementById('admin-stage-topbar');
          const row1 = tb?.querySelector('.ad-topbar-row-1');
          row1?.classList.toggle('is-mob-search-open', abierta);
          const bS = tb?.querySelector('#ad-mob-search-toggle');
          if (bS) bS.setAttribute('aria-expanded', String(abierta));
          if (abierta) {
            root.classList.remove('is-lote-open');
            row1?.classList.remove('is-mob-lote-open');
            const bL = tb?.querySelector('#ad-mob-lote-toggle');
            if (bL) bL.setAttribute('aria-expanded', 'false');
            setTimeout(() => tb?.querySelector('#ad-mob-search-input')?.focus(), 40);
          } else {
            busqueda = '';
            const deskInp = q('#ad-search-input');
            if (deskInp) deskInp.value = '';
            renderTodo();
          }
        },
        closeSearch: () => {
          root.classList.remove('is-search-open');
          busqueda = '';
          const deskInp = q('#ad-search-input');
          if (deskInp) deskInp.value = '';
          const tb = document.getElementById('admin-stage-topbar');
          tb?.querySelector('.ad-topbar-row-1')?.classList.remove('is-mob-search-open');
          const mInp = tb?.querySelector('#ad-mob-search-input');
          if (mInp) mInp.value = '';
          const bS = tb?.querySelector('#ad-mob-search-toggle');
          if (bS) bS.setAttribute('aria-expanded', 'false');
          renderTodo();
        },
        setSearch: (val) => {
          busqueda = String(val || '');
          const deskInp = q('#ad-search-input');
          if (deskInp) deskInp.value = busqueda;
          renderTodo();
        },
        toggleView: () => {
          periodoVista = periodoVista === 'mes' ? 'dia' : 'mes';
          localStorage.setItem('cea_asis_doc_periodo_vista', periodoVista);
          renderTodo();
        },
        toggleLote: () => {
          const abierta = root.classList.toggle('is-lote-open');
          const tb = document.getElementById('admin-stage-topbar');
          const row1 = tb?.querySelector('.ad-topbar-row-1');
          row1?.classList.toggle('is-mob-lote-open', abierta);
          const bL = tb?.querySelector('#ad-mob-lote-toggle');
          if (bL) bL.setAttribute('aria-expanded', String(abierta));
          if (abierta) {
            root.classList.remove('is-search-open');
            row1?.classList.remove('is-mob-search-open');
            const bS = tb?.querySelector('#ad-mob-search-toggle');
            if (bS) bS.setAttribute('aria-expanded', 'false');
          }
        },
        applyLote: (st) => {
          const visibles = obtenerPersonalFiltrado();
          visibles.forEach(p => registrarMarcaPersonal(gestion, fechaActiva, p, st, 'manual'));
          renderTodo();
        },
        triggerPdf: () => {
          root.querySelector('.ad-trigger-pdf')?.click();
        },
        toggleObs: (checked) => {
          obsModo = checked ? 'dia' : 'off';
          localStorage.setItem('cea_asis_doc_obs_modo', obsModo);
          localStorage.setItem('cea_asis_doc_obs', obsModo !== 'off' ? '1' : '0');
          if (typeof actualizarEtiquetaObs === 'function') actualizarEtiquetaObs();
          renderTodo();
        }
      };
      if (!window.__adMobDelegated) {
        window.__adMobDelegated = true;
        document.addEventListener('click', (ev) => {
          const st = window.__adMobState;
          if (!st || !ev.target?.closest) return;
          const mobRow = ev.target.closest('.ad-mob-mes-table tbody tr[data-mob-row-id]');
          if (mobRow && !ev.target.closest('[data-cycle-person], [data-open-ficha]')) {
            const rid = mobRow.dataset.mobRowId;
            window.__adMobSelRowId = (window.__adMobSelRowId === rid) ? '' : rid;
            document.querySelectorAll('.ad-mob-mes-table tbody tr.is-row-selected').forEach(r => r.classList.remove('is-row-selected'));
            if (window.__adMobSelRowId) mobRow.classList.add('is-row-selected');
            return;
          }
          const loteBtn = ev.target.closest('#ad-mob-lote-bar [data-mob-lote]');
          if (loteBtn) {
            ev.preventDefault();
            st.applyLote(loteBtn.dataset.mobLote);
          } else if (ev.target.closest('#ad-mob-search-clear')) {
            ev.preventDefault();
            st.closeSearch();
          } else if (ev.target.closest('#ad-mob-search-toggle')) {
            ev.preventDefault();
            st.toggleSearch();
          } else if (ev.target.closest('#ad-mob-view-toggle')) {
            ev.preventDefault();
            st.toggleView();
          } else if (ev.target.closest('#ad-mob-lote-toggle')) {
            ev.preventDefault();
            st.toggleLote();
          } else if (ev.target.closest('#ad-mob-pdf-btn')) {
            ev.preventDefault();
            st.triggerPdf();
          }
        });
        document.addEventListener('input', (ev) => {
          const st = window.__adMobState;
          if (!st || !ev.target?.matches) return;
          if (ev.target.matches('#ad-mob-search-input')) {
            st.setSearch(ev.target.value);
          }
        });
        document.addEventListener('change', (ev) => {
          const st = window.__adMobState;
          if (!st || !ev.target?.matches) return;
          if (ev.target.matches('#ad-mob-obs-switch')) {
            st.toggleObs(ev.target.checked);
          }
        });
      }

      // Eventos de marcado manual
      qa('[data-mark-person]').forEach(btn => {
        btn.onclick = () => {
          const pid = btn.dataset.markPerson;
          const st = btn.dataset.st;
          const persona = todos.find(x => x.id === pid);
          if (!persona) return;
          const actual = obtenerRegistroDia(gestion, fechaActiva)[pid]?.estado;
          registrarMarcaPersonal(gestion, fechaActiva, persona, actual === st ? '' : st, 'manual');
          renderTodo();
        };
      });

      // Eventos de ciclado rápido en matriz semanal
      const ciclo = ['', 'P', 'A', 'F', 'L'];
      qa('[data-cycle-person]').forEach(btn => {
        btn.onclick = () => {
          const pid = btn.dataset.cyclePerson;
          const f = btn.dataset.cycleDate;
          const persona = todos.find(x => x.id === pid);
          if (!persona) return;
          const actual = obtenerRegistroDia(gestion, f)[pid]?.estado || '';
          const next = ciclo[(ciclo.indexOf(actual) + 1) % ciclo.length];
          registrarMarcaPersonal(gestion, f, persona, next, 'manual');
          renderTodo();
        };
      });

      // Abrir registro/visualización de rostro directo desde la fila o tarjeta
      qa('[data-open-face-person]').forEach(btn => {
        btn.onclick = () => abrirEnrolamientoFacial(btn.dataset.openFacePerson, 'cam');
      });

      // Ver evidencia GPS de subcentro
      qa('[data-view-gps]').forEach(btn => {
        btn.onclick = () => {
          const foto = btn.dataset.viewGps;
          const meta = btn.dataset.gpsMeta || 'Registro GPS de subcentro';
          if (foto) abrirVisorFoto(foto, 'Evidencia de Subcentro (GPS)', meta);
          else setStatus(meta);
        };
      });

      // Guardar observación individual al escribir
      qa('[data-obs-person]').forEach(inp => {
        inp.onchange = () => {
          const pid = inp.dataset.obsPerson;
          const persona = todos.find(x => x.id === pid);
          if (!persona) return;
          const todo = leerTodoAsistencia();
          const g = String(gestion);
          if (!todo[g]) todo[g] = {};
          if (!todo[g][fechaActiva]) todo[g][fechaActiva] = {};
          const ex = todo[g][fechaActiva][pid] || { estado: '', fecha: fechaActiva, diaSemana: diaSemanaDeIso(fechaActiva), turno: persona.turno };
          ex.observacion = inp.value.trim();
          todo[g][fechaActiva][pid] = ex;
          guardarTodoAsistencia(todo);
        };
      });

      // Guardar observación semanal individual
      qa('[data-obs-sem-person]').forEach(inp => {
        inp.onchange = () => {
          const pid = inp.dataset.obsSemPerson;
          const sk = inp.dataset.obsSemKey;
          if (!pid || !sk) return;
          const all = leerLS('cea_asis_doc_obs_semanal_v1', {}) || {};
          const g = String(gestion);
          if (!all[g]) all[g] = {};
          if (!all[g][sk]) all[g][sk] = {};
          all[g][sk][pid] = inp.value.trim();
          guardarLS('cea_asis_doc_obs_semanal_v1', all);
        };
      });

      // Guardar observación mensual, semestral y anual individual
      qa('[data-obs-mes-person]').forEach(inp => {
        inp.onchange = () => {
          const pid = inp.dataset.obsMesPerson;
          const mk = inp.dataset.obsMesKey;
          if (!pid || !mk) return;
          const all = leerLS('cea_asis_doc_obs_mensual_v1', {}) || {};
          const g = String(gestion);
          if (!all[g]) all[g] = {};
          if (!all[g][mk]) all[g][mk] = {};
          all[g][mk][pid] = inp.value.trim();
          guardarLS('cea_asis_doc_obs_mensual_v1', all);
        };
      });
      qa('[data-obs-semes-person]').forEach(inp => {
        inp.onchange = () => {
          const pid = inp.dataset.obsSemesPerson;
          if (!pid) return;
          const all = leerLS('cea_asis_doc_obs_semestral_v1', {}) || {};
          const g = String(gestion);
          if (!all[g]) all[g] = {};
          if (!all[g][semestre]) all[g][semestre] = {};
          all[g][semestre][pid] = inp.value.trim();
          guardarLS('cea_asis_doc_obs_semestral_v1', all);
        };
      });
      qa('[data-obs-anual-person]').forEach(inp => {
        inp.onchange = () => {
          const pid = inp.dataset.obsAnualPerson;
          if (!pid) return;
          const all = leerLS('cea_asis_doc_obs_anual_v1', {}) || {};
          const g = String(gestion);
          if (!all[g]) all[g] = {};
          all[g][pid] = inp.value.trim();
          guardarLS('cea_asis_doc_obs_anual_v1', all);
        };
      });

      // Abrir Ficha Individual del docente / administrativo (SOLO al hacer clic en N°)
      qa('[data-open-ficha]').forEach(btn => {
        btn.onclick = (ev) => {
          ev.stopPropagation();
          const pid = btn.dataset.openFicha;
          const persona = todos.find(x => x.id === pid);
          if (!persona) return;
          const fotoAvatar = rostros[pid]?.fotos?.find(f => f && f.img)?.img || '';
          window.abrirFichaIndividualDocente?.(persona, { gestion, semestre, fechaActiva, fotoAvatar });
        };
      });

      // Selección persistente de fila en celeste al hacer clic (clic de nuevo deselecciona)
      qa('.asis-doc-table tbody tr').forEach(tr => {
        tr.addEventListener('click', (ev) => {
          if (ev.target?.closest?.('button, input, select, a')) return;
          const estabaSel = tr.classList.contains('is-row-selected');
          qa('.asis-doc-table tbody tr.is-row-selected').forEach(r => r.classList.remove('is-row-selected'));
          if (!estabaSel) tr.classList.add('is-row-selected');
        });
      });
    }

    /* ─── Calendario Institucional (idéntico al de Asistencia del modo docente) ─── */
    const calDlg = q('#ad-modal-calendario');
    const calMesLbl = q('#ad-cal-mes-lbl');
    const calDias = q('#ad-cal-dias');
    let calSeleccion = fechaActiva;
    let calMes = new Date(fechaActiva.slice(0, 7) + '-01T12:00:00');
    let calModo = 'single'; // 'single' | 'rango-inicio' | 'rango-fin'
    let calRangoIni = fechaActiva;
    let calRangoFin = fechaActiva;
    let calRangoCb = null;

    // Eliminar cualquier recuadro azul claro en las flechas < y > del calendario (inline !important)
    [q('#ad-cal-prev'), q('#ad-cal-next')].forEach(btnNav => {
      if (!btnNav) return;
      btnNav.style.setProperty('border', '0', 'important');
      btnNav.style.setProperty('border-width', '0', 'important');
      btnNav.style.setProperty('outline', '0', 'important');
      btnNav.style.setProperty('box-shadow', 'none', 'important');
      btnNav.style.setProperty('background', 'transparent', 'important');
      btnNav.style.setProperty('background-color', 'transparent', 'important');
    });

    function pintarCalendarioDoc() {
      const y = calMes.getFullYear();
      const m = calMes.getMonth();
      const hoy = hoyIsoLocal();
      const dataG = leerTodoAsistencia()[String(gestion)] || {};
      calMesLbl.textContent = `${MESES_ES[m]} de ${y}`;
      calDias.innerHTML = '';
      ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].forEach(d => {
        const s = document.createElement('strong');
        s.textContent = d;
        calDias.append(s);
      });
      const primero = (new Date(y, m, 1).getDay() + 6) % 7;
      for (let i = 0; i < primero; i++) calDias.append(document.createElement('span'));
      const ultimoDia = new Date(y, m + 1, 0).getDate();
      for (let d = 1; d <= ultimoDia; d++) {
        const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const b = document.createElement('button');
        b.type = 'button';
        const tieneDatos = Object.values(dataG[iso] || {}).some(v => v && v.estado);
        if (tieneDatos) b.classList.add('has-data');
        if (iso === hoy) b.classList.add('is-hoy');
        if (calModo === 'rango-inicio' || calModo === 'rango-fin') {
          const esIni = iso === calRangoIni;
          const esFin = iso === calRangoFin;
          const minR = calRangoIni <= calRangoFin ? calRangoIni : calRangoFin;
          const maxR = calRangoIni <= calRangoFin ? calRangoFin : calRangoIni;
          if (minR && maxR && iso > minR && iso < maxR) b.classList.add('is-in-range');
          if (esIni) b.classList.add('is-range-start');
          if (esFin) b.classList.add('is-range-end');
          b.setAttribute('aria-pressed', 'false');
          if (esIni && esFin) b.innerHTML = `<span>${d}</span><small class="ad-cal-tag-ini">Ini/Fin</small>`;
          else if (esIni) b.innerHTML = `<span>${d}</span><small class="ad-cal-tag-ini">Inicio</small>`;
          else if (esFin) b.innerHTML = `<span>${d}</span><small class="ad-cal-tag-fin">Final</small>`;
          else if (iso === hoy) b.innerHTML = `<span>${d}</span><small>HOY</small>`;
          else b.innerHTML = `<span>${d}</span>`;
          b.onclick = () => {
            if (calModo === 'rango-inicio') {
              calRangoIni = iso;
            } else {
              calRangoFin = iso;
            }
            pintarCalendarioDoc();
          };
        } else {
          b.setAttribute('aria-pressed', String(iso === calSeleccion));
          b.innerHTML = iso === hoy ? `<span>${d}</span><small>HOY</small>` : `<span>${d}</span>`;
          b.onclick = () => {
            calSeleccion = iso;
            pintarCalendarioDoc();
          };
        }
        calDias.append(b);
      }
      const totalCeldas = primero + ultimoDia;
      for (let k = totalCeldas; k < 42; k++) calDias.append(document.createElement('span'));
    }

    function abrirCalendarioDoc() {
      if (!calDlg) return;
      calModo = 'single';
      calRangoCb = null;
      calSeleccion = fechaActiva;
      calMes = new Date(calSeleccion.slice(0, 7) + '-01T12:00:00');
      pintarCalendarioDoc();
      if (!calDlg.open) calDlg.showModal();
    }

    function abrirCalendarioRango(iniIso, finIso, cual, onApply) {
      if (!calDlg) return;
      calModo = cual === 'fin' ? 'rango-fin' : 'rango-inicio';
      calRangoIni = iniIso || fechaActiva;
      calRangoFin = finIso || calRangoIni;
      calRangoCb = onApply;
      const foco = cual === 'fin' ? calRangoFin : calRangoIni;
      calMes = new Date((foco || fechaActiva).slice(0, 7) + '-01T12:00:00');
      pintarCalendarioDoc();
      if (!calDlg.open) calDlg.showModal();
    }
    window.abrirCalendarioRangoCEA = abrirCalendarioRango;

    if (q('#ad-cal-close')) q('#ad-cal-close').onclick = () => calDlg?.close();
    if (q('#ad-cal-prev')) q('#ad-cal-prev').onclick = () => { calMes = new Date(calMes.getFullYear(), calMes.getMonth() - 1, 1); pintarCalendarioDoc(); };
    if (q('#ad-cal-next')) q('#ad-cal-next').onclick = () => { calMes = new Date(calMes.getFullYear(), calMes.getMonth() + 1, 1); pintarCalendarioDoc(); };
    if (q('#ad-cal-hoy')) q('#ad-cal-hoy').onclick = () => {
      const h = hoyIsoLocal();
      if (calModo === 'rango-inicio') calRangoIni = h;
      else if (calModo === 'rango-fin') calRangoFin = h;
      else calSeleccion = h;
      calMes = new Date(h.slice(0, 7) + '-01T12:00:00');
      pintarCalendarioDoc();
    };
    if (q('#ad-cal-ok')) q('#ad-cal-ok').onclick = () => {
      if ((calModo === 'rango-inicio' || calModo === 'rango-fin') && typeof calRangoCb === 'function') {
        calRangoCb(calRangoIni, calRangoFin);
        calDlg?.close();
        return;
      }
      fechaActiva = calSeleccion;
      calDlg?.close();
      renderTodo();
    };

    /* ─── Controles de Vista, Densidad, Búsqueda y Lote ─── */
    q('#ad-search-input').oninput = (e) => {
      busqueda = e.target.value;
      const clr = q('#ad-search-clear');
      if (clr) clr.hidden = !busqueda;
      renderTodo();
    };
    const searchClearBtn = q('#ad-search-clear');
    if (searchClearBtn) {
      searchClearBtn.onclick = () => {
        busqueda = '';
        q('#ad-search-input').value = '';
        searchClearBtn.hidden = true;
        renderTodo();
      };
    }

    qa('[data-set-vista]').forEach(btn => {
      btn.onclick = () => {
        vistaActiva = btn.dataset.setVista;
        localStorage.setItem('cea_asis_doc_vista', vistaActiva);
        root.dataset.vista = vistaActiva;
        qa('[data-set-vista]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setVista === vistaActiva)));
        renderTodo();
      };
    });

    const btnObsToggle = q('#ad-toggle-obs');
    const actualizarEtiquetaObs = () => {
      if (!btnObsToggle) return;
      btnObsToggle.setAttribute('aria-pressed', String(obsModo !== 'off'));
      if (obsModo === 'off') btnObsToggle.textContent = 'Observación';
      else if (periodoVista === 'semestre') btnObsToggle.textContent = 'Obs. semestral';
      else if (periodoVista === 'anual') btnObsToggle.textContent = 'Obs. anual';
      else if (obsModo === 'periodo' && periodoVista === 'semana') btnObsToggle.textContent = 'Obs. semanal';
      else if (obsModo === 'periodo' && periodoVista === 'mes') btnObsToggle.textContent = 'Obs. mensual';
      else btnObsToggle.textContent = 'Obs. día';
    };
    if (btnObsToggle) {
      actualizarEtiquetaObs();
      btnObsToggle.onclick = () => {
        if (periodoVista === 'semana' || periodoVista === 'mes') {
          obsModo = obsModo === 'off' ? 'dia' : (obsModo === 'dia' ? 'periodo' : 'off');
        } else if (periodoVista === 'semestre' || periodoVista === 'anual') {
          obsModo = obsModo === 'off' ? 'periodo' : 'off';
        } else {
          obsModo = obsModo === 'off' ? 'dia' : 'off';
        }
        localStorage.setItem('cea_asis_doc_obs_modo', obsModo);
        localStorage.setItem('cea_asis_doc_obs', obsModo !== 'off' ? '1' : '0');
        actualizarEtiquetaObs();
        renderTodo();
      };
    }

    const periodPop = q('#ad-period-pop');
    const cerrarPeriodPop = () => { if (periodPop) periodPop.hidden = true; };
    const abrirPeriodPop = (tipo) => {
      if (!periodPop || tipo === 'anual') return cerrarPeriodPop();
      const pad2 = n => String(n).padStart(2, '0');
      const toIsoLocal = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
      const base = new Date(fechaActiva + 'T12:00:00');
      let itemsHtml = '';
      let tituloPop = '';

      if (tipo === 'dia') {
        tituloPop = 'Elegir día';
        for (let off = -14; off <= 7; off++) {
          const d = new Date(base);
          d.setDate(base.getDate() + off);
          const iso = toIsoLocal(d);
          const act = iso === fechaActiva;
          itemsHtml += `<button type="button" class="ad-pop-item ${act ? 'is-active' : ''}" data-pick-fecha="${iso}">${esc(diaSemanaDeIso(iso))} ${d.getDate()} de ${esc(MESES_ES[d.getMonth()].toLowerCase())}${off === 0 ? ' (actual)' : ''}</button>`;
        }
      } else if (tipo === 'semana') {
        tituloPop = 'Elegir semana';
        for (let wOff = -8; wOff <= 4; wOff++) {
          const d = new Date(base);
          d.setDate(base.getDate() + wOff * 7);
          const isoRef = toIsoLocal(d);
          const rW = obtenerFechasPeriodo('semanal', isoRef, gestion, semestre).fechas;
          const ini = new Date(rW[0] + 'T12:00:00');
          const fin = new Date(rW[rW.length - 1] + 'T12:00:00');
          const numSemMes = Math.ceil(ini.getDate() / 7);
          const mesParCls = ini.getMonth() % 2 === 0 ? 'ad-week-mes-a' : 'ad-week-mes-b';
          const act = wOff === 0;
          itemsHtml += `<button type="button" class="ad-pop-item ad-pop-item-week ${act ? 'is-active' : ''}" data-pick-fecha="${rW[0]}"><span class="ad-pop-week-num ${mesParCls}">${numSemMes}</span><span>Del ${ini.getDate()} ${esc(MESES_ES[ini.getMonth()].slice(0, 3).toLowerCase())} al ${fin.getDate()} ${esc(MESES_ES[fin.getMonth()].slice(0, 3).toLowerCase())}${act ? ' (actual)' : ''}</span></button>`;
        }
      } else if (tipo === 'mes') {
        tituloPop = `Elegir mes (${gestion})`;
        const mAct = base.getMonth();
        const yAct = Number(gestion) || base.getFullYear();
        for (let m = 0; m < 12; m++) {
          const isoM = `${yAct}-${pad2(m + 1)}-15`;
          const act = m === mAct;
          itemsHtml += `<button type="button" class="ad-pop-item ${act ? 'is-active' : ''}" data-pick-fecha="${isoM}">${esc(MESES_ES[m].charAt(0).toUpperCase() + MESES_ES[m].slice(1).toLowerCase())} ${yAct}${act ? ' (actual)' : ''}</button>`;
        }
      } else if (tipo === 'semestre') {
        tituloPop = 'Elegir semestre';
        const sOpts = ['Primer Semestre', 'Segundo Semestre'];
        sOpts.forEach(s => {
          const act = s === semestre;
          itemsHtml += `<button type="button" class="ad-pop-item ${act ? 'is-active' : ''}" data-pick-sem="${esc(s)}">${esc(s)} ${esc(gestion)}${act ? ' (actual)' : ''}</button>`;
        });
      }

      periodPop.innerHTML = `<div class="ad-pop-head">${esc(tituloPop)}</div><div class="ad-pop-list">${itemsHtml}</div>`;
      periodPop.hidden = false;
      const activoEl = periodPop.querySelector('.is-active');
      if (activoEl) activoEl.scrollIntoView({ block: 'center' });

      periodPop.querySelectorAll('[data-pick-fecha]').forEach(el => {
        el.onclick = () => {
          fechaActiva = el.dataset.pickFecha;
          cerrarPeriodPop();
          renderTodo();
        };
      });
      periodPop.querySelectorAll('[data-pick-sem]').forEach(el => {
        el.onclick = () => {
          semestre = el.dataset.pickSem;
          cerrarPeriodPop();
          renderTodo();
        };
      });
    };

    document.addEventListener('click', (ev) => {
      if (!periodPop || periodPop.hidden) return;
      if (!ev.target.closest('.ad-period-switch-wrap')) cerrarPeriodPop();
    });

    qa('[data-set-periodo]').forEach(btn => {
      btn.onclick = (ev) => {
        ev.stopPropagation();
        const sig = btn.dataset.setPeriodo;
        if (periodoVista === sig && sig !== 'anual') {
          if (periodPop && !periodPop.hidden) cerrarPeriodPop();
          else abrirPeriodPop(sig);
          return;
        }
        cerrarPeriodPop();
        periodoVista = sig;
        localStorage.setItem('cea_asis_doc_periodo_vista', periodoVista);
        qa('[data-set-periodo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setPeriodo === periodoVista)));
        actualizarEtiquetaObs();
        renderTodo();
      };
    });

    qa('#ad-lote-btns [data-lote]').forEach(btn => {
      btn.onclick = () => {
        const st = btn.dataset.lote;
        const visibles = obtenerPersonalFiltrado();
        visibles.forEach(p => registrarMarcaPersonal(gestion, fechaActiva, p, st, 'manual'));
        if (window.innerWidth <= 900) {
          root.classList.remove('is-lote-open');
          const bL = document.querySelector('#admin-stage-topbar #ad-mob-lote-toggle');
          if (bL) bL.setAttribute('aria-expanded', 'false');
        }
        renderTodo();
      };
    });

    /* ─── 1. MODAL UNIFICADO LIMPIO: TOMAR ASISTENCIA (ENTRADA/SALIDA + VOZ LATAM + TARJETA SOBRE CABEZA) ─── */
    async function abrirKioscoAsistencia() {
      const dlg = q('#ad-modal-kiosk');
      const video = q('#ad-kiosk-video');
      const overlay = q('#ad-kiosk-overlay');
      const hud = q('#ad-kiosk-hud-msg');
      const logEl = q('#ad-kiosk-log');
      const dayCountEl = q('#ad-kiosk-day-count');
      const voiceSel = q('#ad-kiosk-voice-sel');

      // Poblar selector discreto de voces naturales en la cabecera (prioriza voces Neuronales/Naturales de Bolivia y LatAm)
      const poblarVocesNaturales = () => {
        if (!voiceSel) return;
        const listaV = obtenerVocesLatamOrdenadas();
        if (!listaV.length) {
          voiceSel.hidden = true;
          return;
        }
        voiceSel.hidden = false;
        const elegida = elegirVozLatam();
        voiceSel.innerHTML = `<option value="__MUTE__">Silenciar voz</option>` + listaV.slice(0, 12).map(({ voice }) => {
          const limpia = voice.name
            .replace(/^Microsoft\s+/i, '')
            .replace(/\s*Online\s*\(Natural\)\s*/i, ' (Natural) ')
            .replace(/\s*-\s*Spanish\s*/i, ' · ')
            .trim();
          return `<option value="${esc(voice.name)}">${esc(limpia)}</option>`;
        }).join('');
        voiceSel.value = cfg.vozSilenciada ? '__MUTE__' : (elegida?.name || listaV[0].voice.name);
      };
      poblarVocesNaturales();
      setTimeout(poblarVocesNaturales, 350);
      if (voiceSel) {
        voiceSel.onchange = () => {
          if (voiceSel.value === '__MUTE__') {
            cfg.vozSilenciada = true;
            guardarConfig(cfg);
            try { window.speechSynthesis?.cancel(); } catch (_) {}
          } else {
            cfg.vozSilenciada = false;
            cfg.vozPreferida = voiceSel.value;
            vozLatamCache = null;
            guardarConfig(cfg);
            anunciarPorVozLatam('Sistema de asistencia', 'voz activada');
          }
        };
      }

      // Limpiar canvas de sesiones anteriores antes de abrir
      const octxInit = overlay.getContext('2d');
      octxInit?.clearRect(0, 0, overlay.width || 1, overlay.height || 1);
      dlg.showModal();
      dlg.addEventListener('close', () => {
        const c = overlay.getContext('2d');
        c?.clearRect(0, 0, overlay.width || 1, overlay.height || 1);
      }, { once: true });

      const ultimosAnuncios = new Map();
      let bannerQR = null; // { info, hastaMs }

      const actualizarReloj = () => {
        q('#ad-kiosk-clock').textContent = horaActualExacta();
        q('#ad-kiosk-date').textContent = formatearFechaLarga(fechaActiva);
      };
      actualizarReloj();
      intervaloReloj = setInterval(actualizarReloj, 1000);

      const estadoNombreLargo = (st) => st === 'P' ? 'Presente' : (st === 'A' ? 'Atraso' : (st === 'F' ? 'Falta' : (st === 'L' ? 'Licencia' : 'Registrado')));

      // Panel derecho: SOLO registros actuales del día (foto + nombre + estado + hora entrada/salida, sin porcentajes)
      const renderLogDelDia = () => {
        const todos = obtenerPersonalCEA(fechaActiva);
        const regDia = obtenerRegistroDia(gestion, fechaActiva);
        const rostros = leerRostros();
        const marcados = todos
          .map(p => ({ persona: p, marca: regDia[p.id] }))
          .filter(x => x.marca && x.marca.estado);

        // Ordenar por hora más reciente arriba
        marcados.sort((a, b) => {
          const ta = a.marca.horaSalida || a.marca.horaEntrada || a.marca.hora || '';
          const tb = b.marca.horaSalida || b.marca.horaEntrada || b.marca.hora || '';
          return tb.localeCompare(ta);
        });

        if (dayCountEl) dayCountEl.textContent = String(marcados.length);
        if (!marcados.length) {
          logEl.innerHTML = `<div style="padding:18px 10px;text-align:center;color:#94a3b8;font-size:0.78rem">Aún no hay registros el día de hoy.</div>`;
          return;
        }

        logEl.innerHTML = marcados.map(({ persona, marca }) => {
          const fotoUrl = rostros[persona.id]?.fotos?.find(f => f && f.img)?.img || '';
          const avCls = persona.categoria === 'administrativo' ? 'cat-admin' : (persona.categoria === 'tecnica' ? 'cat-tec' : '');
          const avHtml = fotoUrl
            ? `<span class="ad-avatar has-photo ${avCls}" style="width:36px;height:36px;border-radius:50%"><img src="${fotoUrl}" alt=""></span>`
            : `<span class="ad-avatar ${avCls}" style="width:36px;height:36px;border-radius:50%;font-size:0.74rem">${esc(iniciales(persona.nombre))}</span>`;
          const hEnt = marca.horaEntrada || marca.hora || '--:--:--';
          const hSal = marca.horaSalida || '';
          const estLbl = hSal ? 'Presente · Salida' : estadoNombreLargo(marca.estado);
          return `
            <div class="ad-scan-log-item ${hSal ? 'is-salida' : ''}">
              <div style="display:flex;align-items:center;gap:9px;min-width:0">
                ${avHtml}
                <div style="min-width:0">
                  <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(persona.nombre)}</strong>
                  <small>${esc(estLbl)}</small>
                </div>
              </div>
              <div style="text-align:right;flex:none">
                <strong style="font-variant-numeric:tabular-nums">${esc(hEnt)}</strong>
                ${hSal ? `<small style="display:block;color:#5eead4;font-weight:700">Sal: ${esc(hSal)}</small>` : `<small>Entrada</small>`}
              </div>
            </div>
          `;
        }).join('');
      };
      renderLogDelDia();

      // Ejecutar regla de Entrada / Ya registrado / Salida + sonido + voz español Latinoamérica
      const ejecutarLlamadoLista = (persona, metodo) => {
        const ahoraMs = Date.now();
        const prev = ultimosAnuncios.get(persona.id);
        const rostros = leerRostros();
        const fotoUrl = rostros[persona.id]?.fotos?.find(f => f && f.img)?.img || '';

        // Si ya fue procesado hace menos de 6 segundos, devolver su último estado visual sin repetir sonido/voz
        if (prev && (ahoraMs - prev.ts) < 6000) {
          return prev.visual;
        }

        const resReg = procesarRegistroEntradaSalida(gestion, fechaActiva, persona, metodo);
        let visual;

        if (resReg.accion === 'entrada') {
          const h = resReg.marca.horaEntrada || resReg.marca.hora;
          visual = {
            tema: 'green',
            nombre: persona.nombre,
            estado: 'Presente',
            sublinea: h,
            fotoUrl,
            inicialesTxt: iniciales(persona.nombre)
          };
          beepConfirmacion('ok');
          anunciarPorVozLatam(persona.nombre, 'presente');
          hud.textContent = `${persona.nombre} — Presente (${h})`;
          renderLogDelDia();
          renderTodo();
        } else if (resReg.accion === 'atraso') {
          const h = resReg.marca.horaEntrada || resReg.marca.hora;
          visual = {
            tema: 'amber',
            nombre: persona.nombre,
            estado: 'Atraso',
            sublinea: h,
            fotoUrl,
            inicialesTxt: iniciales(persona.nombre)
          };
          beepConfirmacion('info');
          anunciarPorVozLatam(persona.nombre, 'atraso');
          hud.textContent = `${persona.nombre} — Atraso (${h})`;
          renderLogDelDia();
          renderTodo();
        } else if (resReg.accion === 'salida') {
          const hSal = resReg.marca.horaSalida;
          visual = {
            tema: 'teal',
            nombre: persona.nombre,
            estado: 'Salida registrada',
            sublinea: hSal,
            fotoUrl,
            inicialesTxt: iniciales(persona.nombre)
          };
          beepConfirmacion('salida');
          anunciarPorVozLatam(persona.nombre, 'salida registrada');
          hud.textContent = `${persona.nombre} — Salida registrada (${hSal})`;
          renderLogDelDia();
          renderTodo();
        } else if (resReg.accion === 'ya_registrado') {
          const hEnt = resReg.marca.horaEntrada || resReg.marca.hora || '';
          visual = {
            tema: 'amber',
            nombre: persona.nombre,
            estado: 'Ya registrado',
            sublinea: hEnt,
            fotoUrl,
            inicialesTxt: iniciales(persona.nombre)
          };
          beepConfirmacion('info');
          anunciarPorVozLatam(persona.nombre, 'ya registrado');
          hud.textContent = `${persona.nombre} — Ya registrado (Salida habilitada desde las ${resReg.horaSalidaHorario})`;
        } else {
          visual = {
            tema: 'amber',
            nombre: persona.nombre,
            estado: 'Ya registrado',
            sublinea: `Sal: ${resReg.marca.horaSalida || ''}`,
            fotoUrl,
            inicialesTxt: iniciales(persona.nombre)
          };
          beepConfirmacion('info');
          anunciarPorVozLatam(persona.nombre, 'ya registrado');
          hud.textContent = `${persona.nombre} — Entrada y salida ya registradas hoy.`;
        }

        ultimosAnuncios.set(persona.id, { ts: ahoraMs, visual });
        return visual;
      };

      const procesarCodigoQR = (raw) => {
        if (!leerConfig().qrHabilitado) {
          hud.textContent = 'Lectura de QR deshabilitada en Carnets QR.';
          return;
        }
        const texto = String(raw || '').trim();
        if (!texto) return;
        const idBuscado = texto.startsWith('CEA-DOC|') ? texto.slice(8).trim() : texto;
        const todos = obtenerPersonalCEA(fechaActiva);
        const persona = todos.find(p => p.id === idBuscado || p.qrCode === texto || normalizar(p.nombre) === normalizar(texto));
        if (!persona) {
          hud.textContent = 'Código QR no reconocido.';
          beepConfirmacion('err');
          return;
        }
        const visual = ejecutarLlamadoLista(persona, 'qr');
        bannerQR = { info: visual, hastaMs: Date.now() + 3600 };
      };

      // Soporte invisible para lectores QR USB externos mientras el modal está abierto
      let usbBuf = '';
      let usbTimer = 0;
      const onUsbKey = (ev) => {
        if (!dlg.open) return;
        if (ev.key === 'Enter' && usbBuf.length >= 4) {
          const code = usbBuf;
          usbBuf = '';
          procesarCodigoQR(code);
        } else if (ev.key.length === 1) {
          usbBuf += ev.key;
          clearTimeout(usbTimer);
          usbTimer = setTimeout(() => { usbBuf = ''; }, 350);
        }
      };
      window.addEventListener('keydown', onUsbKey);
      dlg.addEventListener('close', () => window.removeEventListener('keydown', onUsbKey), { once: true });

      let faceapi = null;
      const rostrosInit = leerRostros();
      const totalRegistrados = Object.values(rostrosInit).filter(r => r?.muestras?.length).length;

      try {
        await cargarJsQR().catch(() => {});
        streamActivo = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false
        });
        video.srcObject = streamActivo;
        await video.play();
        hud.textContent = 'Listo: mire a la cámara o muestre su código QR…';

        cargarMotorFacial(() => {}).then(fa => {
          faceapi = fa;
          if (dlg.open) {
            hud.textContent = totalRegistrados
              ? 'Listo: mire a la cámara o muestre su código QR…'
              : 'Listo para QR. Registre rostros en "Registrar Rostro" para usar la cámara facial.';
          }
        }).catch(() => {});

        const canvasProc = document.createElement('canvas');
        const offQR = document.createElement('canvas');
        const offQRCtx = offQR.getContext('2d', { willReadFrequently: true });
        const detectorNativoQR = ('BarcodeDetector' in window) ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;

        let consensoId = null;
        let consensoCount = 0;
        let ventanaDescriptores = [];
        let procesando = false;
        let lastQR = 0;
        let ultimoRostroEstado = null; // { box, visual, ts, w, h } — mantiene el recuadro 100% fijo sin parpadeo entre inferencias

        const redibujarOverlayVivo = () => {
          const ahora = Date.now();
          const w = ultimoRostroEstado?.w || (video.videoWidth ? Math.min(640, video.videoWidth) : 640);
          const h = ultimoRostroEstado?.h || Math.round(w * ((video.videoHeight || 480) / (video.videoWidth || 640)));
          if (overlay.width !== w) overlay.width = w;
          if (overlay.height !== h) overlay.height = h;
          const octx = overlay.getContext('2d');
          octx.clearRect(0, 0, w, h);

          // Dibujar recuadro + tarjeta sobre la cabeza si el rostro se detectó hace menos de 650ms
          if (ultimoRostroEstado && (ahora - ultimoRostroEstado.ts) < 650) {
            dibujarTarjetaSobreCabeza(octx, ultimoRostroEstado.box, ultimoRostroEstado.visual);
          } else {
            ultimoRostroEstado = null;
          }

          // Si hubo un escaneo QR reciente (sin rostro en pantalla), mostrar tarjeta superior
          if (bannerQR && ahora < bannerQR.hastaMs) {
            if (!ultimoRostroEstado) {
              dibujarTarjetaSobreCabeza(octx, null, bannerQR.info);
            }
          } else {
            bannerQR = null;
          }
        };

        const loopUnificado = async (ts) => {
          if (!dlg.open || !streamActivo) return;

          // Redibujar siempre a 60 FPS para que el recuadro y la tarjeta sobre la cabeza sean 100% fluidos y visibles
          redibujarOverlayVivo();

          if (!procesando && video.readyState >= 2) {
            procesando = true;
            try {
              // 1. Escaneo QR automático en paralelo (solo si QR está habilitado en Carnets QR)
              let qrEncontrado = false;
              if (leerConfig().qrHabilitado && (ts - lastQR > 180)) {
                lastQR = ts;
                let codigo = null;
                if (detectorNativoQR) {
                  try {
                    const resQR = await detectorNativoQR.detect(video);
                    if (resQR && resQR.length) codigo = resQR[0].rawValue;
                  } catch (_) {}
                }
                if (!codigo && window.jsQR) {
                  offQR.width = Math.min(480, video.videoWidth || 480);
                  offQR.height = Math.round(offQR.width * ((video.videoHeight || 360) / (video.videoWidth || 480)));
                  offQRCtx.drawImage(video, 0, 0, offQR.width, offQR.height);
                  const imgData = offQRCtx.getImageData(0, 0, offQR.width, offQR.height);
                  const hit = window.jsQR(imgData.data, offQR.width, offQR.height, { inversionAttempts: 'dontInvert' });
                  if (hit && hit.data) codigo = hit.data;
                }
                if (codigo) {
                  procesarCodigoQR(codigo);
                  qrEncontrado = true;
                }
              }

              // 2. Detección y Reconocimiento Facial (SIN borrar el overlay antes de await)
              if (!qrEncontrado && faceapi) {
                const stats = analizarYMejorarFrame(video, canvasProc);
                const detOpts = detectorActivo === 'tiny'
                  ? new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.45 })
                  : new faceapi.SsdMobilenetv1Options({ minConfidence: 0.45 });

                const det = await faceapi
                  .detectSingleFace(canvasProc, detOpts)
                  .withFaceLandmarks()
                  .withFaceDescriptor();

                if (!det) {
                  consensoId = null;
                  consensoCount = 0;
                  ventanaDescriptores = [];
                  ultimoRostroEstado = null;
                } else {
                  const box = det.detection.box;
                  const personal = obtenerPersonalCEA(fechaActiva);
                  const dbActual = leerRostros();

                  const descActual = Array.from(det.descriptor);
                  if (ventanaDescriptores.length && distanciaEuclidiana(descActual, ventanaDescriptores[ventanaDescriptores.length - 1]) > 0.42) {
                    ventanaDescriptores = [];
                  }
                  ventanaDescriptores.push(descActual);
                  if (ventanaDescriptores.length > 3) ventanaDescriptores.shift();
                  const descSuavizado = ventanaDescriptores.length >= 2 ? calcularCentroide(ventanaDescriptores) : descActual;

                  const res = identificarRostroAltaPrecision(descSuavizado, dbActual, personal, cfg);
                  let visualAct = null;

                  if (box.width < 78) {
                    consensoId = null;
                    consensoCount = 0;
                    visualAct = { tema: 'amber', nombre: 'Acérquese un poco más', estado: 'Verificando…' };
                  } else if (res.estado === 'coincidencia') {
                    if (consensoId === res.persona.id) consensoCount++;
                    else { consensoId = res.persona.id; consensoCount = 1; }

                    const fotoUrl = dbActual[res.persona.id]?.fotos?.find(f => f && f.img)?.img || '';
                    if (consensoCount >= 3) {
                      visualAct = ejecutarLlamadoLista(res.persona, 'facial');
                    } else {
                      const regAct = obtenerRegistroDia(gestion, fechaActiva)[res.persona.id];
                      const estPre = regAct?.estado ? (regAct.horaSalida ? 'Ya registrado' : 'Verificando…') : 'Verificando…';
                      visualAct = {
                        tema: 'cyan',
                        nombre: res.persona.nombre,
                        estado: estPre,
                        fotoUrl,
                        inicialesTxt: iniciales(res.persona.nombre)
                      };
                    }
                  } else if (res.estado === 'ambiguo') {
                    consensoId = null;
                    consensoCount = 0;
                    visualAct = { tema: 'amber', nombre: 'Mire de frente', estado: 'Verificando identidad…' };
                  } else if (res.estado === 'desconocido') {
                    consensoId = null;
                    consensoCount = 0;
                    visualAct = { tema: 'red', nombre: 'No registrado', estado: 'Use QR o registre rostro' };
                  } else {
                    visualAct = { tema: 'cyan', nombre: 'Rostro detectado', estado: 'Sin registros faciales aún' };
                  }

                  if (visualAct) {
                    ultimoRostroEstado = { box, visual: visualAct, ts: Date.now(), w: stats.width, h: stats.height };
                    redibujarOverlayVivo();
                  }
                }
              }
            } catch (_) {
              // continuar suavemente
            } finally {
              procesando = false;
            }
          }
          rafCamara = requestAnimationFrame(loopUnificado);
        };
        rafCamara = requestAnimationFrame(loopUnificado);
      } catch (err) {
        hud.textContent = 'Cámara no disponible (' + (err.message || '') + ')';
      }
    }
    q('#ad-btn-open-kiosk').onclick = abrirKioscoAsistencia;

    /* ─── 3. MODAL REGISTRO FACIAL AUTOMÁTICO (5 POSES + GALERÍA VISUAL) ─── */
    async function abrirEnrolamientoFacial(personaIdInicial = null, pestanaInicial = 'cam') {
      const dlg = q('#ad-modal-enroll');
      const sel = q('#ad-enroll-person-sel');
      const stepsEl = q('#ad-enroll-steps');
      const video = q('#ad-enroll-video');
      const overlay = q('#ad-enroll-overlay');
      const hud = q('#ad-enroll-hud-msg');
      const btnCap = q('#ad-enroll-capture-btn');
      const btnRestart = q('#ad-enroll-restart-btn');
      const autoChk = q('#ad-enroll-auto-chk');
      const holdFill = q('#ad-enroll-hold-fill');
      const chipSharp = q('#ad-enroll-chip-sharp');
      const chipPose = q('#ad-enroll-chip-pose');
      const statusList = q('#ad-enroll-status-list');
      const thumbsEl = q('#ad-enroll-thumbs');
      const fileInp = q('#ad-enroll-file');
      const tabCam = q('#ad-reg-tab-cam');
      const tabGal = q('#ad-reg-tab-gal');
      const paneCam = q('#ad-reg-pane-cam');
      const paneGal = q('#ad-reg-pane-gal');
      const galContainer = q('#ad-gallery-container');
      const galCount = q('#ad-gal-count');

      const todos = obtenerPersonalCEA(fechaActiva);

      // Select organizado por grupos: Administrativo, Área Humanística, Área Técnica
      const poblarSelect = () => {
        const db = leerRostros();
        const prev = sel.value || personaIdInicial || '';
        const grupos = [
          ['Administrativo', todos.filter(p => p.categoria === 'administrativo')],
          ['Área Humanística', todos.filter(p => p.categoria === 'humanistica')],
          ['Área Técnica', todos.filter(p => p.categoria === 'tecnica')]
        ];
        sel.innerHTML = grupos
          .filter(([, lista]) => lista.length > 0)
          .map(([titulo, lista]) => `
            <optgroup label="${esc(titulo)}">
              ${lista.map(p => {
                const n = db[p.id]?.muestras?.length || 0;
                return `<option value="${esc(p.id)}">${esc(p.nombre)} (${esc(p.cargo)}) ${n ? `— ${n}/5 fotos` : '— Sin registrar'}</option>`;
              }).join('')}
            </optgroup>
          `).join('');
        if (prev && todos.some(p => p.id === prev)) sel.value = prev;
        const totalReg = todos.filter(p => (db[p.id]?.muestras?.length || 0) > 0).length;
        if (galCount) galCount.textContent = String(totalReg);
      };
      poblarSelect();

      let pestanaActiva = pestanaInicial;
      let pasoIdx = 0;
      let modoRehacerUnico = false;
      let muestrasSlots = new Array(POSES_ENROLAMIENTO.length).fill(null);
      let fotosSlots = new Array(POSES_ENROLAMIENTO.length).fill(null);
      let pausaAutoHasta = 0;
      let bufferEstable = [];
      let ultimaCaja = null;

      const cargarSlotsPersona = (pid) => {
        const db = leerRostros();
        const reg = db[pid];
        muestrasSlots = new Array(POSES_ENROLAMIENTO.length).fill(null);
        fotosSlots = new Array(POSES_ENROLAMIENTO.length).fill(null);
        if (reg && Array.isArray(reg.muestras)) {
          reg.muestras.slice(0, POSES_ENROLAMIENTO.length).forEach((m, i) => { muestrasSlots[i] = m; });
        }
        if (reg && Array.isArray(reg.fotos)) {
          reg.fotos.slice(0, POSES_ENROLAMIENTO.length).forEach((f, i) => { fotosSlots[i] = f; });
        }
        // Colocar el cursor en la primera pose faltante (o 5 si ya tiene las 5 completas)
        const primeroVacio = muestrasSlots.findIndex(m => !m);
        pasoIdx = primeroVacio === -1 ? POSES_ENROLAMIENTO.length : primeroVacio;
        modoRehacerUnico = false;
        bufferEstable = [];
        ultimaCaja = null;
      };

      const guardarSlotsPersona = (pid) => {
        const muestrasValidas = [];
        for (let i = 0; i < POSES_ENROLAMIENTO.length; i++) {
          if (muestrasSlots[i]) muestrasValidas.push(muestrasSlots[i]);
        }
        const db = leerRostros();
        if (!muestrasValidas.length) {
          delete db[pid];
        } else {
          db[pid] = {
            muestras: muestrasValidas,
            slotsMuestras: muestrasSlots.slice(),
            fotos: fotosSlots.slice(),
            centroide: calcularCentroide(muestrasValidas),
            actualizado: new Date().toISOString()
          };
        }
        guardarRostros(db);
        poblarSelect();
        renderTodo();
      };

      const renderMiniaturasPersona = () => {
        const personaSel = todos.find(x => x.id === sel.value);
        thumbsEl.innerHTML = POSES_ENROLAMIENTO.map((ps, i) => {
          const fotoObj = fotosSlots[i];
          const tieneMuestra = !!muestrasSlots[i];
          const nit = fotoObj?.nitidez || 0;
          const calTag = nit >= 7.0 ? 'Excelente' : (nit >= 4.5 ? 'Nítida' : (nit >= 3.0 ? 'Buena' : (tieneMuestra ? 'Guardada' : 'Pendiente')));
          const calCls = nit >= 4.5 ? 'is-ok' : (tieneMuestra ? 'is-mid' : '');
          return `
            <div class="ad-pose-thumb-card ${i === pasoIdx ? 'is-current' : ''} ${tieneMuestra ? 'is-captured' : ''}">
              <div class="ad-pose-thumb-img ${fotoObj?.img ? 'is-clickable' : ''}" ${fotoObj?.img ? `data-zoom-pose="${i}" title="Clic para ampliar foto"` : ''}>
                ${fotoObj?.img
                  ? `<img src="${fotoObj.img}" alt="${esc(ps.titulo)}">`
                  : `<div class="ad-pose-thumb-empty">${SVG.faceMesh}<span>${tieneMuestra ? 'Registro antiguo (Rehacer para ver foto)' : 'Pendiente'}</span></div>`}
              </div>
              <div class="ad-pose-thumb-meta">
                <strong>${i + 1}. ${esc(ps.titulo)}</strong>
                <span class="ad-pose-qual ${calCls}">${calTag}</span>
              </div>
              <button type="button" class="ad-pose-redo-btn" data-redo-pose="${i}">${tieneMuestra ? 'Rehacer' : 'Capturar'}</button>
            </div>
          `;
        }).join('');

        thumbsEl.querySelectorAll('[data-zoom-pose]').forEach(elImg => {
          elImg.onclick = () => {
            const idxP = Number(elImg.dataset.zoomPose);
            const fObj = fotosSlots[idxP];
            if (!fObj?.img) return;
            const ps = POSES_ENROLAMIENTO[idxP];
            abrirVisorFoto(
              fObj.img,
              `${personaSel?.nombre || 'Personal'} — Pose ${idxP + 1}: ${ps.titulo}`,
              `Calidad de enfoque: ${fObj.nitidez || '—'} · ${fObj.fecha ? formatearDMY(fObj.fecha.slice(0, 10)) : ''}`,
              () => {
                pasoIdx = idxP;
                modoRehacerUnico = muestrasSlots.filter(Boolean).length >= POSES_ENROLAMIENTO.length;
                bufferEstable = [];
                pausaAutoHasta = Date.now() + 450;
                renderPasos();
                hud.textContent = `Listo para mejorar pose ${pasoIdx + 1}: ${POSES_ENROLAMIENTO[pasoIdx].titulo}.`;
              }
            );
          };
        });

        thumbsEl.querySelectorAll('[data-redo-pose]').forEach(btn => {
          btn.onclick = () => {
            pasoIdx = Number(btn.dataset.redoPose);
            modoRehacerUnico = muestrasSlots.filter(Boolean).length >= POSES_ENROLAMIENTO.length;
            bufferEstable = [];
            pausaAutoHasta = Date.now() + 450;
            renderPasos();
            hud.textContent = `Listo para mejorar pose ${pasoIdx + 1}: ${POSES_ENROLAMIENTO[pasoIdx].titulo}.`;
          };
        });
      };

      const renderGaleria = () => {
        const db = leerRostros();
        const grupos = [
          ['Administrativo', 'ad-badge-admin', todos.filter(p => p.categoria === 'administrativo')],
          ['Área Humanística', 'ad-badge-hum', todos.filter(p => p.categoria === 'humanistica')],
          ['Área Técnica', 'ad-badge-tec', todos.filter(p => p.categoria === 'tecnica')]
        ];

        const totalRegistrados = todos.filter(p => (db[p.id]?.muestras?.length || 0) > 0).length;
        if (galCount) galCount.textContent = String(totalRegistrados);

        let html = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 12px;border-radius:12px;background:#0f1d3d;border:1px solid #254078">
            <div style="font-size:0.82rem;color:#e2e8f0"><strong>${totalRegistrados}</strong> de <strong>${todos.length}</strong> integrantes con rostro registrado.</div>
            <div style="font-size:0.74rem;color:#93c5fd">Haz clic en <strong>Ver / Mejorar</strong> para revisar las 5 fotos o rehacer cualquier ángulo borroso.</div>
          </div>
        `;

        grupos.forEach(([titulo, badgeCls, lista]) => {
          if (!lista.length) return;
          const regEnGrupo = lista.filter(p => (db[p.id]?.muestras?.length || 0) > 0).length;
          html += `
            <div class="ad-gal-section">
              <div class="ad-gal-section-head">
                <span class="ad-badge ${badgeCls}">${esc(titulo)}</span>
                <small style="color:#94a3b8;font-weight:700">${regEnGrupo}/${lista.length} registrados</small>
              </div>
              <div class="ad-gal-grid">
                ${lista.map(p => {
                  const reg = db[p.id];
                  const n = reg?.muestras?.length || 0;
                  const fotos = Array.isArray(reg?.fotos) ? reg.fotos.filter(f => f && f.img) : [];
                  const principal = fotos[0]?.img || '';
                  const fechaTxt = reg?.actualizado ? formatearDMY(reg.actualizado.slice(0, 10)) : '';
                  return `
                    <div class="ad-gal-card ${n ? 'is-registered' : ''}">
                      <div class="ad-gal-card-top">
                        <div class="ad-gal-portrait ${principal ? 'is-clickable' : ''}" ${principal ? `data-gal-zoom="${esc(p.id)}" data-gal-idx="0" title="Clic para ampliar foto"` : ''}>
                          ${principal
                            ? `<img src="${principal}" alt="${esc(p.nombre)}">`
                            : `<div class="ad-gal-no-photo">${SVG.faceMesh}</div>`}
                        </div>
                        <div style="min-width:0;flex:1">
                          <div class="ad-person-name" style="font-size:0.83rem">${esc(p.nombre)}</div>
                          <div class="ad-person-sub">${esc(p.cargo)}</div>
                          <div style="margin-top:5px;display:flex;flex-wrap:wrap;gap:4px">
                            <span class="ad-badge ${n ? 'ad-badge-face-ok' : 'ad-badge-face-no'}">${n ? `${n}/5 muestras` : 'Sin registrar'}</span>
                            ${fechaTxt ? `<span class="ad-badge" style="background:rgba(15,23,42,0.7);color:#93c5fd;border:1px solid #254078">${fechaTxt}</span>` : ''}
                          </div>
                        </div>
                      </div>
                      ${fotos.length ? `
                        <div class="ad-gal-mini-strip">
                          ${fotos.slice(0, 5).map((f, fIdx) => `<img class="is-clickable" data-gal-zoom="${esc(p.id)}" data-gal-idx="${fIdx}" src="${f.img}" title="Clic para ampliar (${esc(f.pose || '')})" alt="">`).join('')}
                        </div>
                      ` : (n ? `<div style="font-size:0.71rem;color:#fbbf24;padding:4px 6px;border-radius:7px;background:rgba(245,158,11,0.12);border:1px solid rgba(251,191,36,0.3)">Registro anterior sin miniatura. Pulsa <strong>Ver / Mejorar</strong> y luego <strong>Rehacer todas</strong> para ver las 5 fotos.</div>` : '')}
                      <div class="ad-gal-card-actions">
                        <button type="button" class="ad-btn-primary" style="min-height:31px;padding:0 10px;font-size:0.74rem;flex:1;justify-content:center" data-gal-edit="${esc(p.id)}">${n ? 'Ver / Mejorar' : 'Registrar ahora'}</button>
                        ${n ? `<button type="button" class="ad-btn-danger" style="min-height:31px;padding:0 9px;font-size:0.72rem" data-gal-del="${esc(p.id)}">Borrar</button>` : ''}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        });

        galContainer.innerHTML = html;
        galContainer.querySelectorAll('[data-gal-zoom]').forEach(elZ => {
          elZ.onclick = () => {
            const pid = elZ.dataset.galZoom;
            const idxF = Number(elZ.dataset.galIdx || 0);
            const pObj = todos.find(x => x.id === pid);
            const reg = leerRostros()[pid];
            const fotosP = Array.isArray(reg?.fotos) ? reg.fotos.filter(f => f && f.img) : [];
            const fSel = fotosP[idxF] || fotosP[0];
            if (!fSel?.img) return;
            abrirVisorFoto(
              fSel.img,
              `${pObj?.nombre || 'Personal'} — ${fSel.pose || 'Rostro registrado'}`,
              `${pObj?.cargo || ''} · Enfoque: ${fSel.nitidez || '—'} · ${fSel.fecha ? formatearDMY(fSel.fecha.slice(0, 10)) : ''}`,
              () => {
                sel.value = pid;
                cargarSlotsPersona(pid);
                cambiarPestana('cam');
                renderPasos();
              }
            );
          };
        });
        galContainer.querySelectorAll('[data-gal-edit]').forEach(btn => {
          btn.onclick = () => {
            sel.value = btn.dataset.galEdit;
            cargarSlotsPersona(sel.value);
            cambiarPestana('cam');
            renderPasos();
          };
        });
        galContainer.querySelectorAll('[data-gal-del]').forEach(btn => {
          btn.onclick = () => {
            const dbAct = leerRostros();
            delete dbAct[btn.dataset.galDel];
            guardarRostros(dbAct);
            poblarSelect();
            if (sel.value === btn.dataset.galDel) {
              cargarSlotsPersona(sel.value);
              renderPasos();
            }
            renderGaleria();
            renderTodo();
          };
        });
      };

      const renderPasos = () => {
        stepsEl.innerHTML = POSES_ENROLAMIENTO.map((ps, i) => `
          <button type="button" class="ad-enroll-step ${muestrasSlots[i] ? 'is-done' : ''} ${i === pasoIdx ? 'is-active' : ''}" data-jump-step="${i}">
            <div>${i + 1}. ${esc(ps.titulo)}</div>
          </button>
        `).join('');
        stepsEl.querySelectorAll('[data-jump-step]').forEach(b => {
          b.onclick = () => {
            pasoIdx = Number(b.dataset.jumpStep);
            modoRehacerUnico = false;
            bufferEstable = [];
            pausaAutoHasta = Date.now() + 450;
            renderPasos();
          };
        });

        const completo = pasoIdx >= POSES_ENROLAMIENTO.length;
        const actual = POSES_ENROLAMIENTO[Math.min(pasoIdx, POSES_ENROLAMIENTO.length - 1)];
        q('#ad-enroll-instr-title').textContent = completo
          ? '¡Registro facial completo (5/5)!'
          : `Paso ${pasoIdx + 1} de 5: ${actual.titulo}`;
        q('#ad-enroll-instr-desc').textContent = completo
          ? 'Las 5 poses están registradas. Revisa las miniaturas abajo o haz clic en "Rehacer" en cualquier foto para mejorarla.'
          : actual.instruccion;
        q('#ad-enroll-auto-state').textContent = completo
          ? 'Rostro listo para reconocimiento'
          : (autoChk.checked ? 'Captura automática activa (solo fotos nítidas)' : 'Captura manual');
        btnCap.textContent = completo ? 'Ver Rostros Registrados' : `Capturar manual (${pasoIdx + 1}/5)`;
        holdFill.style.width = completo ? '100%' : '0%';

        const guardadas = muestrasSlots.filter(Boolean).length;
        statusList.textContent = guardadas
          ? `Muestras guardadas: ${guardadas}/5. Puedes inspeccionar o rehacer cada foto abajo.`
          : 'Aún sin fotos registradas. Coloca el rostro frente a la cámara.';
        renderMiniaturasPersona();
      };

      const cambiarPestana = (tab) => {
        pestanaActiva = tab;
        tabCam.setAttribute('aria-selected', String(tab === 'cam'));
        tabGal.setAttribute('aria-selected', String(tab === 'gal'));
        paneCam.hidden = (tab !== 'cam');
        paneCam.style.display = (tab === 'cam') ? 'flex' : 'none';
        paneGal.hidden = (tab !== 'gal');
        paneGal.style.display = (tab === 'gal') ? 'flex' : 'none';
        if (tab === 'gal') renderGaleria();
      };

      tabCam.onclick = () => cambiarPestana('cam');
      tabGal.onclick = () => cambiarPestana('gal');
      autoChk.onchange = () => { bufferEstable = []; renderPasos(); };

      sel.onchange = () => {
        cargarSlotsPersona(sel.value);
        pausaAutoHasta = Date.now() + 700;
        renderPasos();
      };

      btnRestart.onclick = () => {
        muestrasSlots = new Array(POSES_ENROLAMIENTO.length).fill(null);
        fotosSlots = new Array(POSES_ENROLAMIENTO.length).fill(null);
        pasoIdx = 0;
        modoRehacerUnico = false;
        bufferEstable = [];
        pausaAutoHasta = Date.now() + 600;
        renderPasos();
        hud.textContent = 'Reiniciado. Mire de frente a la cámara para iniciar captura automática.';
      };

      cargarSlotsPersona(sel.value);
      renderPasos();
      cambiarPestana(pestanaInicial);
      // Limpiar canvas de sesiones anteriores antes de abrir
      const octxInit = overlay.getContext('2d');
      octxInit?.clearRect(0, 0, overlay.width || 1, overlay.height || 1);
      dlg.showModal();
      dlg.addEventListener('close', () => {
        const c = overlay.getContext('2d');
        c?.clearRect(0, 0, overlay.width || 1, overlay.height || 1);
      }, { once: true });

      const canvasProc = document.createElement('canvas');
      let faceapi = null;

      const guardarMuestraEnPaso = (idxPose, descriptorArr, thumbDataUrl, nitidezVal) => {
        muestrasSlots[idxPose] = descriptorArr;
        fotosSlots[idxPose] = {
          pose: POSES_ENROLAMIENTO[idxPose]?.titulo || `Pose ${idxPose + 1}`,
          img: thumbDataUrl,
          nitidez: Number((nitidezVal || 0).toFixed(1)),
          fecha: new Date().toISOString()
        };
        guardarSlotsPersona(sel.value);
        beepConfirmacion('ok');

        if (modoRehacerUnico) {
          modoRehacerUnico = false;
          pasoIdx = POSES_ENROLAMIENTO.length;
        } else {
          // Avanzar al siguiente paso pendiente (o terminar si ya están los 5)
          const sig = muestrasSlots.findIndex((m, k) => k > idxPose && !m);
          pasoIdx = sig !== -1 ? sig : (muestrasSlots.every(Boolean) ? POSES_ENROLAMIENTO.length : idxPose + 1);
        }
        bufferEstable = [];
        pausaAutoHasta = Date.now() + 1100;
        renderPasos();
        hud.textContent = pasoIdx >= POSES_ENROLAMIENTO.length
          ? '¡Las 5 muestras nítidas fueron registradas automáticamente!'
          : `Pose ${idxPose + 1} capturada nítida. Ahora: ${POSES_ENROLAMIENTO[pasoIdx].titulo} — ${POSES_ENROLAMIENTO[pasoIdx].instruccion}`;
      };

      // Captura manual de respaldo (o saltar a galería si ya terminó)
      btnCap.onclick = async () => {
        if (pasoIdx >= POSES_ENROLAMIENTO.length) {
          cambiarPestana('gal');
          return;
        }
        if (!faceapi || !streamActivo) return;
        btnCap.disabled = true;
        hud.textContent = 'Capturando muestra nítida…';
        try {
          const stats = analizarYMejorarFrame(video, canvasProc);
          const det = await faceapi
            .detectSingleFace(canvasProc, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.48 }))
            .withFaceLandmarks()
            .withFaceDescriptor();
          if (!det) {
            hud.textContent = 'No se detectó un rostro claro. Mire a la cámara e intente de nuevo.';
            beepConfirmacion('err');
            return;
          }
          const nit = calcularNitidezRostro(canvasProc, det.detection.box);
          if (nit < 2.8) {
            hud.textContent = 'Imagen muy borrosa. Quédese quieto un instante e intente nuevamente.';
            beepConfirmacion('err');
            return;
          }
          const thumb = recortarMiniaturaRostro(canvasProc, det.detection.box);
          const desc = Array.from(det.descriptor, v => Number(v.toFixed(5)));
          guardarMuestraEnPaso(pasoIdx, desc, thumb, nit);
        } finally {
          btnCap.disabled = false;
        }
      };

      // Subir foto adicional desde archivo
      fileInp.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          if (!faceapi) faceapi = await cargarMotorFacial(msg => { hud.textContent = msg; });
          const img = await faceapi.bufferToImage(file);
          const det = await faceapi
            .detectSingleFace(img, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.45 }))
            .withFaceLandmarks()
            .withFaceDescriptor();
          if (!det) {
            hud.textContent = 'No se detectó rostro en la foto subida.';
            return;
          }
          const targetIdx = pasoIdx < POSES_ENROLAMIENTO.length ? pasoIdx : 0;
          const thumb = recortarMiniaturaRostro(img, det.detection.box);
          const desc = Array.from(det.descriptor, v => Number(v.toFixed(5)));
          guardarMuestraEnPaso(targetIdx, desc, thumb, 18);
        } catch (err) {
          hud.textContent = 'Error al procesar la foto: ' + (err.message || err);
        } finally {
          fileInp.value = '';
        }
      };

      q('#ad-enroll-clear-btn').onclick = () => {
        muestrasSlots = new Array(POSES_ENROLAMIENTO.length).fill(null);
        fotosSlots = new Array(POSES_ENROLAMIENTO.length).fill(null);
        guardarSlotsPersona(sel.value);
        pasoIdx = 0;
        bufferEstable = [];
        renderPasos();
        hud.textContent = 'Rostro eliminado. Puede volver a registrarlo automáticamente.';
      };

      try {
        faceapi = await cargarMotorFacial(msg => { hud.textContent = msg; });
        streamActivo = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false
        });
        video.srcObject = streamActivo;
        await video.play();
        hud.textContent = pasoIdx >= POSES_ENROLAMIENTO.length
          ? 'Rostro ya registrado (5/5). Revisa las miniaturas o haz clic en "Rehacer".'
          : `Cámara lista. ${POSES_ENROLAMIENTO[pasoIdx].instruccion}`;

        let procesando = false;
        const loopRegistro = async (ts) => {
          if (!dlg.open || !streamActivo) return;
          if (pestanaActiva === 'cam' && !procesando && video.readyState >= 2) {
            procesando = true;
            try {
              const fase = (ts || performance.now()) / 1000;
              const stats = analizarYMejorarFrame(video, canvasProc);
              const det = await faceapi
                .detectSingleFace(canvasProc, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.48 }))
                .withFaceLandmarks()
                .withFaceDescriptor();

              overlay.width = stats.width;
              overlay.height = stats.height;
              const octx = overlay.getContext('2d');
              octx.clearRect(0, 0, overlay.width, overlay.height);

              if (!det) {
                bufferEstable = [];
                ultimaCaja = null;
                holdFill.style.width = '0%';
                chipSharp.textContent = 'Enfoque: —';
                chipSharp.className = 'ad-hud-chip';
                chipPose.textContent = 'Esperando rostro…';
                chipPose.className = 'ad-hud-chip';
                // Pantalla limpia cuando no se detecta rostro (los puntos aparecen solo al detectar rostro)
              } else {
                const box = det.detection.box;
                const nitidez = calcularNitidezRostro(canvasProc, box);
                const pose = estimarPoseCabeza(det.landmarks);
                const mov = ultimaCaja ? Math.hypot(box.x - ultimaCaja.x, box.y - ultimaCaja.y) : 0;
                ultimaCaja = { x: box.x, y: box.y };

                // Umbrales calibrados para cámaras web de laptop reales (rango normal 4.5 - 8.5)
                const esNitida = nitidez >= 3.0;
                const esQuieta = mov <= 14;
                const esGrande = box.width >= 76;

                const lblNit = nitidez >= 7.0 ? 'Excelente' : (nitidez >= 4.5 ? 'Nítida' : (nitidez >= 3.0 ? 'Buena' : 'Borrosa'));
                chipSharp.textContent = `Enfoque: ${lblNit} (${nitidez.toFixed(1)})`;
                chipSharp.className = 'ad-hud-chip ' + (esNitida ? 'ok' : 'warn');

                const completo = pasoIdx >= POSES_ENROLAMIENTO.length;
                if (completo) {
                  chipPose.textContent = 'Registro 5/5 Completo';
                  chipPose.className = 'ad-hud-chip ok';
                  dibujarMallaFacial3D(octx, det.landmarks, box, 'green', fase);
                } else {
                  const pasoObj = POSES_ENROLAMIENTO[pasoIdx];
                  const poseOk = poseCoincideConPaso(pasoObj.key, pose);
                  const puedeCapturar = autoChk.checked && Date.now() >= pausaAutoHasta;

                  if (!esGrande) {
                    bufferEstable = [];
                    chipPose.textContent = 'Acérquese más';
                    chipPose.className = 'ad-hud-chip warn';
                    hud.textContent = 'Acérquese un poco más a la cámara.';
                    dibujarMallaFacial3D(octx, det.landmarks, box, 'amber', fase);
                  } else if (!poseOk) {
                    bufferEstable = [];
                    chipPose.textContent = `Ajuste: ${pasoObj.titulo}`;
                    chipPose.className = 'ad-hud-chip warn';
                    hud.textContent = `Paso ${pasoIdx + 1}/5 (${pasoObj.titulo}): ${pasoObj.instruccion}`;
                    dibujarMallaFacial3D(octx, det.landmarks, box, 'cyan', fase);
                  } else if (!esNitida || !esQuieta) {
                    chipPose.textContent = 'Mantenga quieto…';
                    chipPose.className = 'ad-hud-chip warn';
                    hud.textContent = !esQuieta ? 'No se mueva para evitar foto borrosa…' : 'Enfocando imagen nítida… mejore un poco la luz.';
                    dibujarMallaFacial3D(octx, det.landmarks, box, 'amber', fase);
                  } else {
                    chipPose.textContent = `${pasoObj.titulo} Nítida`;
                    chipPose.className = 'ad-hud-chip ok';
                    if (puedeCapturar) {
                      // Guardar en ráfaga y elegir automáticamente la foto MÁS nítida
                      bufferEstable.push({
                        descriptor: Array.from(det.descriptor),
                        nitidez,
                        thumb: recortarMiniaturaRostro(canvasProc, box)
                      });
                      const prog = Math.min(1, bufferEstable.length / 3);
                      holdFill.style.width = `${Math.round(prog * 100)}%`;
                      hud.textContent = `Capturando ${pasoObj.titulo} nítida… ${Math.round(prog * 100)}%`;
                      dibujarMallaFacial3D(octx, det.landmarks, box, 'green', fase, { progreso: prog });

                      if (bufferEstable.length >= 3) {
                        bufferEstable.sort((a, b) => b.nitidez - a.nitidez);
                        const mejorFrame = bufferEstable[0];
                        const topDescs = bufferEstable.slice(0, 2).map(x => x.descriptor);
                        const descProm = calcularCentroide(topDescs);
                        guardarMuestraEnPaso(pasoIdx, descProm, mejorFrame.thumb, mejorFrame.nitidez);
                      }
                    } else {
                      dibujarMallaFacial3D(octx, det.landmarks, box, 'green', fase);
                    }
                  }
                }
              }
            } catch (_) {
              // continuar ciclo suavemente
            } finally {
              procesando = false;
            }
          }
          rafCamara = requestAnimationFrame(loopRegistro);
        };
        rafCamara = requestAnimationFrame(loopRegistro);
      } catch (err) {
        hud.textContent = 'No se pudo abrir cámara (puede usar "Subir Foto"): ' + (err.message || err);
      }
    }
    q('#ad-btn-open-enroll').onclick = () => abrirEnrolamientoFacial(null, 'cam');

    /* ─── 4. MODAL CARNETS QR (INDIVIDUAL Y MASIVO — CREDENCIAL HORIZONTAL / GAFETE VERTICAL + TOGGLE QR) ─── */
    function abrirCarnetsQR() {
      const dlg = q('#ad-modal-carnets');
      const grid = q('#ad-carnets-grid');
      const chkQR = q('#ad-qr-enabled-chk');
      const lblQR = q('#ad-qr-enabled-lbl');
      const btnFmtH = q('#ad-carnet-fmt-h');
      const btnFmtV = q('#ad-carnet-fmt-v');
      const todos = obtenerPersonalCEA(fechaActiva);
      const rostros = leerRostros();
      const catEtiqueta = c => c === 'administrativo' ? 'Administrativo' : (c === 'humanistica' ? 'Área Humanística' : 'Área Técnica');
      const logoSrc = (location.protocol === 'file:' && window.KARDEX_LOGO_BASE64) ? window.KARDEX_LOGO_BASE64 : 'logo.png';

      let formatoActual = cfg.carnetOrientacion === 'vertical' ? 'vertical' : 'horizontal';

      // Sincronizar interruptor de habilitar/deshabilitar lectura QR
      const syncQrToggle = () => {
        chkQR.checked = cfg.qrHabilitado !== false;
        lblQR.textContent = chkQR.checked ? 'Lectura de QR habilitada' : 'Lectura de QR deshabilitada';
        q('#ad-qr-toggle-wrap').classList.toggle('is-disabled', !chkQR.checked);
      };
      syncQrToggle();
      chkQR.onchange = () => {
        cfg.qrHabilitado = chkQR.checked;
        guardarConfig(cfg);
        syncQrToggle();
      };

      const renderTarjetaCredencial = (p, fmt) => {
        const fotoUrl = rostros[p.id]?.fotos?.find(f => f && f.img)?.img || '';
        const avHtml = fotoUrl
          ? `<img class="ad-cred-photo" src="${fotoUrl}" alt="${esc(p.nombre)}">`
          : `<div class="ad-cred-initials">${esc(iniciales(p.nombre))}</div>`;

        if (fmt === 'horizontal') {
          return `
            <div class="ad-cred-wrap" data-person-id="${esc(p.id)}">
              <div class="ad-cred-card is-horizontal" data-cred-card="${esc(p.id)}">
                <div class="ad-cred-h-head">
                  <img src="${logoSrc}" alt="CEA" class="ad-cred-logo" onerror="this.style.display='none'">
                  <div>
                    <div class="ad-cred-inst">CEA "MADRE MARIE POUSSEPIN"</div>
                    <div class="ad-cred-sub">CREDENCIAL DE ASISTENCIA · GESTIÓN ${esc(gestion)}</div>
                  </div>
                </div>
                <div class="ad-cred-h-body">
                  <div class="ad-cred-h-left">
                    ${avHtml}
                    <div class="ad-cred-info">
                      <h4>${esc(p.nombre)}</h4>
                      <p class="ad-cred-cargo">${esc(p.cargo)}</p>
                      <div class="ad-qr-meta-row" style="justify-content:flex-start">
                        <span class="ad-qr-cat-pill">${esc(catEtiqueta(p.categoria))}</span>
                        <span class="ad-qr-turno-pill">Turno ${esc(p.turno)}</span>
                      </div>
                    </div>
                  </div>
                  <div class="ad-cred-h-right">
                    <div class="ad-qr-box is-sm" id="qr-box-${esc(p.id)}"></div>
                    <span class="ad-qr-code-tag">${esc(p.id)}</span>
                  </div>
                </div>
              </div>
              <div class="ad-cred-actions">
                <button type="button" class="ad-btn-secondary" style="min-height:30px;padding:0 10px;font-size:0.73rem;flex:1;justify-content:center" data-cred-print="${esc(p.id)}">${SVG.imprimir} Imprimir</button>
                <button type="button" class="ad-btn-primary" style="min-height:30px;padding:0 10px;font-size:0.73rem;flex:1;justify-content:center" data-cred-pdf="${esc(p.id)}">${SVG.pdf} PDF</button>
              </div>
            </div>
          `;
        }

        // Formato Vertical (Gafete CR80)
        return `
          <div class="ad-cred-wrap" data-person-id="${esc(p.id)}">
            <div class="ad-cred-card is-vertical" data-cred-card="${esc(p.id)}">
              <div class="ad-cred-slot"></div>
              <div class="ad-cred-v-head">
                <img src="${logoSrc}" alt="CEA" class="ad-cred-logo" onerror="this.style.display='none'">
                <div class="ad-cred-inst">CEA "MADRE MARIE POUSSEPIN"</div>
                <div class="ad-cred-sub">GAFETE OFICIAL · GESTIÓN ${esc(gestion)}</div>
              </div>
              <div class="ad-cred-v-avatar">${avHtml}</div>
              <h4 class="ad-cred-v-name">${esc(p.nombre)}</h4>
              <p class="ad-cred-cargo">${esc(p.cargo)}</p>
              <div class="ad-qr-meta-row">
                <span class="ad-qr-cat-pill">${esc(catEtiqueta(p.categoria))}</span>
                <span class="ad-qr-turno-pill">Turno ${esc(p.turno)}</span>
              </div>
              <div class="ad-qr-box is-md" id="qr-box-${esc(p.id)}"></div>
              <span class="ad-qr-code-tag">${esc(p.id)}</span>
            </div>
            <div class="ad-cred-actions">
              <button type="button" class="ad-btn-secondary" style="min-height:30px;padding:0 10px;font-size:0.73rem;flex:1;justify-content:center" data-cred-print="${esc(p.id)}">${SVG.imprimir} Imprimir</button>
              <button type="button" class="ad-btn-primary" style="min-height:30px;padding:0 10px;font-size:0.73rem;flex:1;justify-content:center" data-cred-pdf="${esc(p.id)}">${SVG.pdf} PDF</button>
            </div>
          </div>
        `;
      };

      const exportarCredenciales = async (listaPersonas, descargarPdf) => {
        const esHoriz = formatoActual === 'horizontal';
        const esIndividual = listaPersonas.length === 1;
        const cardWmm = esHoriz ? 85.6 : 54;
        const cardHmm = esHoriz ? 54 : 85.6;

        // Preparar HTML de cada credencial con QR en PNG base64
        const tarjetasHtml = listaPersonas.map(p => {
          const origCard = grid.querySelector(`[data-cred-card="${CSS.escape(p.id)}"]`);
          const origCanvas = origCard?.querySelector('.ad-qr-box canvas');
          const origImg = origCard?.querySelector('.ad-qr-box img');
          const qrSrc = origCanvas ? origCanvas.toDataURL('image/png') : (origImg?.src || '');
          const fotoUrl = rostros[p.id]?.fotos?.find(f => f && f.img)?.img || '';
          const avHtml = fotoUrl
            ? `<img class="foto" src="${fotoUrl}" alt="">`
            : `<div class="ini">${esc(iniciales(p.nombre))}</div>`;

          if (esHoriz) {
            return `
              <div class="cred-h">
                <div class="cred-h-head">
                  <img class="logo" src="${logoSrc}" alt="">
                  <div>
                    <div class="inst">CEA "MADRE MARIE POUSSEPIN"</div>
                    <div class="sub">CREDENCIAL DE ASISTENCIA · GESTIÓN ${esc(gestion)}</div>
                  </div>
                </div>
                <div class="cred-h-body">
                  <div class="cred-h-left">
                    ${avHtml}
                    <div class="info">
                      <div class="nom">${esc(p.nombre)}</div>
                      <div class="car">${esc(p.cargo)}</div>
                      <div class="tags"><span>${esc(catEtiqueta(p.categoria))}</span><span>Turno ${esc(p.turno)}</span></div>
                    </div>
                  </div>
                  <div class="cred-h-right">
                    <div class="qrbox"><img src="${qrSrc}" alt="QR"></div>
                    <div class="cod">${esc(p.id)}</div>
                  </div>
                </div>
              </div>
            `;
          }
          return `
            <div class="cred-v">
              <div class="slot"></div>
              <div class="cred-v-head">
                <img class="logo" src="${logoSrc}" alt="">
                <div class="inst">CEA "MADRE MARIE POUSSEPIN"</div>
                <div class="sub">GAFETE OFICIAL · GESTIÓN ${esc(gestion)}</div>
              </div>
              <div class="v-av">${avHtml}</div>
              <div class="nom">${esc(p.nombre)}</div>
              <div class="car">${esc(p.cargo)}</div>
              <div class="tags"><span>${esc(catEtiqueta(p.categoria))}</span><span>Turno ${esc(p.turno)}</span></div>
              <div class="qrbox"><img src="${qrSrc}" alt="QR"></div>
              <div class="cod">${esc(p.id)}</div>
            </div>
          `;
        }).join('');

        const estilosCred = `
          @page{size:letter portrait;margin:10mm}
          *{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}
          body{font-family:Arial,sans-serif;margin:0;background:#fff;color:#0f172a;padding:${esIndividual ? '6mm' : '0'}}
          .sheet{display:flex;flex-wrap:wrap;gap:6mm;justify-content:${esIndividual ? 'center' : 'flex-start'}}
          .cred-h{width:85.6mm;height:54mm;border:1.2pt solid #166534;border-radius:3.5mm;overflow:hidden;display:flex;flex-direction:column;background:#ffffff;break-inside:avoid}
          .cred-h-head{background:linear-gradient(135deg,#063b17,#15803d);color:#fff;padding:2.2mm 3mm;display:flex;align-items:center;gap:2.2mm}
          .cred-h-head .logo{height:7.2mm;width:auto}
          .inst{font-size:6.6pt;font-weight:800;letter-spacing:0.03em;line-height:1.1}
          .sub{font-size:5.1pt;opacity:0.9;margin-top:0.4mm}
          .cred-h-body{flex:1;display:flex;align-items:center;justify-content:space-between;gap:2.5mm;padding:2.5mm 3mm}
          .cred-h-left{display:flex;align-items:center;gap:2.5mm;min-width:0;flex:1}
          .cred-h-left .foto,.cred-h-left .ini{width:15mm;height:15mm;border-radius:2.5mm;object-fit:cover;border:1pt solid #166534;flex:none;display:flex;align-items:center;justify-content:center;background:#0d1b3e;color:#fff;font-weight:800;font-size:10pt}
          .info{min-width:0}
          .nom{font-size:7.6pt;font-weight:800;color:#063b17;line-height:1.15}
          .car{font-size:6.1pt;color:#334155;margin-top:0.8mm;line-height:1.15}
          .tags{display:flex;flex-wrap:wrap;gap:1.2mm;margin-top:1.5mm}
          .tags span{font-size:5.3pt;font-weight:700;padding:0.6mm 1.8mm;border-radius:999px;background:#e7f3ea;color:#065f46;border:0.5pt solid #86efac}
          .cred-h-right{display:flex;flex-direction:column;align-items:center;gap:1mm;flex:none}
          .cred-h-right .qrbox{width:24mm;height:24mm;padding:1mm;border:0.7pt solid #cbd5e1;border-radius:1.8mm;background:#fff}
          .cred-h-right .qrbox img{width:100%;height:100%;display:block}
          .cod{font-family:monospace;font-size:5pt;color:#334155;background:#f1f5f9;padding:0.4mm 1.5mm;border-radius:1mm}

          .cred-v{width:54mm;height:85.6mm;border:1.2pt solid #166534;border-radius:3.5mm;overflow:hidden;display:flex;flex-direction:column;align-items:center;text-align:center;background:#ffffff;break-inside:avoid;padding-bottom:2mm}
          .slot{width:11mm;height:2.2mm;border-radius:999px;background:#e2e8f0;border:0.6pt solid #94a3b8;margin-top:2mm}
          .cred-v-head{width:100%;background:linear-gradient(135deg,#063b17,#15803d);color:#fff;padding:2mm 2.5mm;margin-top:1.5mm;display:flex;flex-direction:column;align-items:center;gap:0.6mm}
          .cred-v-head .logo{height:6.5mm;width:auto}
          .v-av{margin-top:2mm}
          .v-av .foto,.v-av .ini{width:15mm;height:15mm;border-radius:50%;object-fit:cover;border:1.2pt solid #166534;display:flex;align-items:center;justify-content:center;background:#0d1b3e;color:#fff;font-weight:800;font-size:10pt;margin:0 auto}
          .cred-v .nom{margin-top:1.5mm;padding:0 2.5mm;font-size:7.6pt}
          .cred-v .car{padding:0 2.5mm}
          .cred-v .tags{justify-content:center;padding:0 2mm}
          .cred-v .qrbox{width:24mm;height:24mm;padding:1mm;border:0.7pt solid #cbd5e1;border-radius:1.8mm;background:#fff;margin-top:2mm}
          .cred-v .qrbox img{width:100%;height:100%;display:block}
          .cred-v .cod{margin-top:1mm}
        `;

        const frame = document.createElement('iframe');
        frame.style.cssText = 'position:fixed;left:-15000px;top:0;width:210mm;height:297mm;border:0';
        document.body.append(frame);
        const w = frame.contentWindow;
        w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Carnets QR</title><style>${estilosCred}</style></head><body><div class="sheet">${tarjetasHtml}</div></body></html>`);
        w.document.close();
        await Promise.all([...w.document.images].map(img => img.decode().catch(() => {})));

        if (descargarPdf) {
          try {
            const cargarScr = (doc, src) => new Promise((res, rej) => {
              const s = doc.createElement('script');
              s.src = new URL(src, document.baseURI).href;
              s.onload = res; s.onerror = rej; doc.head.append(s);
            });
            await cargarScr(w.document, 'vendor/html2canvas-1.4.1.min.js');
            if (!window.jspdf?.jsPDF) await cargarScr(document, 'vendor/jspdf-3.0.4.umd.min.js');

            const targetEl = esIndividual ? w.document.querySelector('.cred-h, .cred-v') : w.document.querySelector('.sheet');
            const canvas = await w.html2canvas(targetEl, { scale: 3, backgroundColor: '#ffffff', logging: false });
            const imgData = canvas.toDataURL('image/png');
            const pdf = esIndividual
              ? new window.jspdf.jsPDF({ orientation: esHoriz ? 'landscape' : 'portrait', unit: 'mm', format: [cardWmm + 8, cardHmm + 8] })
              : new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
            if (esIndividual) {
              pdf.addImage(imgData, 'PNG', 4, 4, cardWmm, cardHmm);
            } else {
              const maxW = 195;
              const hMm = Math.min(260, maxW * canvas.height / canvas.width);
              pdf.addImage(imgData, 'PNG', 10, 10, maxW, hMm);
            }
            const nombreArch = esIndividual
              ? `Carnet_QR_${listaPersonas[0].nombre.replace(/[^a-zA-Z0-9]+/g, '_')}_${formatoActual}.pdf`
              : `Carnets_QR_Personal_${formatoActual}_${gestion}.pdf`;
            pdf.save(nombreArch);
          } finally {
            frame.remove();
          }
        } else {
          w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), { once: true });
          setTimeout(() => { if (frame.isConnected) frame.remove(); }, 120000);
          setTimeout(() => { w.focus(); w.print(); }, 180);
        }
      };

      const renderGridCarnets = () => {
        btnFmtH.setAttribute('aria-pressed', String(formatoActual === 'horizontal'));
        btnFmtV.setAttribute('aria-pressed', String(formatoActual === 'vertical'));
        grid.className = `ad-qr-grid is-${formatoActual}`;
        grid.innerHTML = todos.map(p => renderTarjetaCredencial(p, formatoActual)).join('');

        if (typeof window.QRCode === 'function') {
          const qrPx = formatoActual === 'horizontal' ? 104 : 118;
          todos.forEach(p => {
            const box = grid.querySelector(`#qr-box-${CSS.escape(p.id)}`);
            if (!box) return;
            box.innerHTML = '';
            new window.QRCode(box, {
              text: p.qrCode,
              width: qrPx,
              height: qrPx,
              colorDark: '#063b17',
              colorLight: '#ffffff',
              correctLevel: window.QRCode.CorrectLevel.M
            });
          });
        }

        grid.querySelectorAll('[data-cred-print]').forEach(btn => {
          btn.onclick = () => {
            const p = todos.find(x => x.id === btn.dataset.credPrint);
            if (p) exportarCredenciales([p], false);
          };
        });
        grid.querySelectorAll('[data-cred-pdf]').forEach(btn => {
          btn.onclick = () => {
            const p = todos.find(x => x.id === btn.dataset.credPdf);
            if (p) exportarCredenciales([p], true);
          };
        });
      };

      btnFmtH.onclick = () => {
        formatoActual = 'horizontal';
        cfg.carnetOrientacion = 'horizontal';
        guardarConfig(cfg);
        renderGridCarnets();
      };
      btnFmtV.onclick = () => {
        formatoActual = 'vertical';
        cfg.carnetOrientacion = 'vertical';
        guardarConfig(cfg);
        renderGridCarnets();
      };
      q('#ad-print-carnets-btn').onclick = () => exportarCredenciales(todos, false);
      q('#ad-pdf-all-carnets-btn').onclick = () => exportarCredenciales(todos, true);

      renderGridCarnets();
      dlg.showModal();
    }
    q('#ad-btn-open-carnets').onclick = abrirCarnetsQR;

    /* ─── 4B. MODAL CONFIGURACIÓN DE ATRASOS, TOLERANCIA Y FALTAS AUTOMÁTICAS ─── */
    function abrirConfigAtrasos() {
      const dlg = q('#ad-modal-config');
      const tolChk = q('#ad-cfg-tol-chk');
      const tolBox = q('#ad-cfg-tol-box');
      const tolMin = q('#ad-cfg-tol-min');
      const tolDesc = q('#ad-cfg-tol-desc');
      const faltaChk = q('#ad-cfg-falta-chk');

      const setPicker = (pref, hhmm24) => {
        const m = String(hhmm24 || '08:00').match(/(\d{1,2}):(\d{2})/);
        let h = m ? Number(m[1]) : 8;
        const min = m ? m[2] : '00';
        const ap = h >= 12 ? 'PM' : 'AM';
        h = h % 12; if (h === 0) h = 12;
        q(`#${pref}-h`).value = String(h).padStart(2, '0');
        q(`#${pref}-m`).value = min;
        q(`#${pref}-ap`).value = ap;
      };
      const getPicker24 = (pref) => {
        let h = Number(q(`#${pref}-h`).value || 8);
        const min = q(`#${pref}-m`).value || '00';
        const ap = q(`#${pref}-ap`).value || 'AM';
        if (ap === 'PM' && h < 12) h += 12;
        if (ap === 'AM' && h === 12) h = 0;
        return `${String(h).padStart(2, '0')}:${min}`;
      };

      const c = leerConfig();
      setPicker('ad-cfg-ent-man', c.horaEntradaManana || '08:00');
      setPicker('ad-cfg-ent-tar', c.horaEntradaTarde || '14:00');
      setPicker('ad-cfg-falta-man', c.horaFaltaManana || '12:00');
      setPicker('ad-cfg-falta-tar', c.horaFaltaTarde || '18:20');
      tolChk.checked = !!c.toleranciaActiva;
      tolMin.value = String(c.toleranciaMinutos || 10);
      faltaChk.checked = c.faltaAutoActiva !== false;

      const actualizarResumenTol = () => {
        tolBox.style.display = tolChk.checked ? 'grid' : 'none';
        const mEnt = getPicker24('ad-cfg-ent-man');
        if (!tolChk.checked) {
          const mins = (parsearHHMMaMinutos(mEnt) ?? 480) + 1;
          const hh = String(Math.floor(mins / 60)).padStart(2, '0');
          const mm = String(mins % 60).padStart(2, '0');
          tolDesc.textContent = `Sin tolerancia (exacto): hasta las ${mEnt} es Presente; desde las ${hh}:${mm} se registra como Atraso.`;
        } else {
          const tol = Number(tolMin.value || 10);
          const mins = (parsearHHMMaMinutos(mEnt) ?? 480) + tol;
          const hh = String(Math.floor(mins / 60)).padStart(2, '0');
          const mm = String(mins % 60).padStart(2, '0');
          tolDesc.textContent = `Con ${tol} min de tolerancia: hasta las ${hh}:${mm} sigue como Presente; pasado ese límite es Atraso.`;
        }
      };

      // Eliminar al 100% cualquier borde/contorno/sombra en HH, MM y AM/PM (inline !important sobrevive a cualquier hoja externa)
      const limpiarSelectHora = (el) => {
        if (!el) return;
        const s = el.style;
        s.setProperty('border', '0', 'important');
        s.setProperty('border-width', '0', 'important');
        s.setProperty('border-style', 'none', 'important');
        s.setProperty('border-color', 'transparent', 'important');
        s.setProperty('border-radius', '0', 'important');
        s.setProperty('outline', '0', 'important');
        s.setProperty('box-shadow', 'none', 'important');
        s.setProperty('background', 'transparent', 'important');
        s.setProperty('background-color', 'transparent', 'important');
        s.setProperty('background-image', 'none', 'important');
        s.setProperty('appearance', 'none', 'important');
        s.setProperty('-webkit-appearance', 'none', 'important');
        s.setProperty('-moz-appearance', 'none', 'important');
        s.setProperty('padding', '0 3px', 'important');
        s.setProperty('min-height', '28px', 'important');
        s.setProperty('width', 'auto', 'important');
        s.setProperty('color-scheme', 'dark', 'important');
      };

      // Permitir escribir TANTO horas (1-12) COMO minutos (00-59) con teclado numérico al hacer doble clic
      const enlazarEditorNumerico = (sel, minVal, maxVal, ariaLabel) => {
        limpiarSelectHora(sel);
        if (!sel || sel.dataset.numBound) return;
        sel.dataset.numBound = '1';
        const ed = document.createElement('input');
        ed.type = 'text';
        ed.inputMode = 'numeric';
        ed.maxLength = 2;
        ed.className = 'ad-time-min-edit';
        ed.setAttribute('aria-label', ariaLabel);
        limpiarSelectHora(ed);
        ed.style.setProperty('width', '2.6ch', 'important');
        ed.hidden = true;
        sel.insertAdjacentElement('afterend', ed);
        const abrir = () => {
          ed.value = sel.value || String(minVal).padStart(2, '0');
          sel.hidden = true;
          ed.hidden = false;
          ed.focus();
          ed.select();
        };
        const cerrar = () => {
          const digits = String(ed.value || '').replace(/\D/g, '');
          const n = Math.max(minVal, Math.min(maxVal, parseInt(digits || sel.value || String(minVal), 10) || minVal));
          sel.value = String(n).padStart(2, '0');
          ed.hidden = true;
          sel.hidden = false;
          actualizarResumenTol();
        };
        sel.addEventListener('dblclick', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          abrir();
        });
        ed.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') { ev.preventDefault(); cerrar(); }
          if (ev.key === 'Escape') { ed.hidden = true; sel.hidden = false; }
        });
        ed.addEventListener('blur', cerrar);
        return abrir;
      };

      ['ad-cfg-ent-man', 'ad-cfg-ent-tar', 'ad-cfg-falta-man', 'ad-cfg-falta-tar'].forEach(pref => {
        const selH = q(`#${pref}-h`);
        const selM = q(`#${pref}-m`);
        const selAp = q(`#${pref}-ap`);
        const wrap = selM?.closest?.('.ad-time-single-cell');
        limpiarSelectHora(selAp);
        if (selAp) selAp.style.setProperty('margin-left', 'auto', 'important');
        if (!selH || !selM || !wrap) return;
        const abrirM = enlazarEditorNumerico(selM, 0, 59, 'Escribir minutos manualmente');
        enlazarEditorNumerico(selH, 1, 12, 'Escribir hora manualmente');
        if (!wrap.dataset.numBound && abrirM) {
          wrap.dataset.numBound = '1';
          wrap.addEventListener('click', (ev) => {
            if (ev.target !== wrap) return;
            const rM = selM.getBoundingClientRect();
            if (ev.clientX >= rM.left) abrirM();
          });
        }
      });

      tolChk.onchange = actualizarResumenTol;
      tolMin.onchange = actualizarResumenTol;
      ['ad-cfg-ent-man-h', 'ad-cfg-ent-man-m', 'ad-cfg-ent-man-ap'].forEach(id => {
        q(`#${id}`).onchange = actualizarResumenTol;
      });
      actualizarResumenTol();

      q('#ad-cfg-save-btn').onclick = () => {
        cfg.horaEntradaManana = getPicker24('ad-cfg-ent-man');
        cfg.horaEntradaTarde = getPicker24('ad-cfg-ent-tar');
        cfg.toleranciaActiva = tolChk.checked;
        cfg.toleranciaMinutos = Number(tolMin.value || 10);
        cfg.faltaAutoActiva = faltaChk.checked;
        cfg.horaFaltaManana = getPicker24('ad-cfg-falta-man');
        cfg.horaFaltaTarde = getPicker24('ad-cfg-falta-tar');
        guardarConfig(cfg);
        dlg.close();
        setStatus(cfg.toleranciaActiva
          ? `Configuración guardada: tolerancia de ${cfg.toleranciaMinutos} min activa.`
          : 'Configuración guardada: hora exacta sin tolerancia.');
        renderTodo();
      };

      dlg.showModal();
    }
    q('#ad-btn-open-config').onclick = abrirConfigAtrasos;

    /* ─── 5. MODAL GESTIÓN PERSONAL ADMINISTRATIVO ─── */
    function abrirGestionAdmin() {
      const dlg = q('#ad-modal-staff');
      const listEl = q('#ad-adm-list');
      const renderListaAdm = () => {
        const admins = obtenerPersonalAdministrativo();
        listEl.innerHTML = admins.map((a, idx) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:#0f1d3d;border:1px solid #254078">
            <div>
              <strong style="color:#fff;font-size:0.85rem">${esc(a.nombre)}</strong>
              <div style="font-size:0.74rem;color:#93c5fd">${esc(a.cargo)} · Turno ${esc(a.turnoDefault || 'Mañana y Tarde')}</div>
            </div>
            <button type="button" class="ad-btn-danger" data-del-adm="${idx}">Quitar</button>
          </div>
        `).join('');
        listEl.querySelectorAll('[data-del-adm]').forEach(b => {
          b.onclick = () => {
            const adminsAct = obtenerPersonalAdministrativo();
            adminsAct.splice(Number(b.dataset.delAdm), 1);
            guardarLS(LS_ADMIN_STAFF, adminsAct);
            renderListaAdm();
            renderTodo();
          };
        });
      };

      q('#ad-adm-add-btn').onclick = () => {
        const nom = q('#ad-adm-nombre').value.trim();
        const cargo = q('#ad-adm-cargo').value;
        const turno = q('#ad-adm-turno').value;
        if (!nom) return;
        const adminsAct = obtenerPersonalAdministrativo();
        adminsAct.push({
          id: slugId('adm', `${cargo}-${nom}-${Date.now().toString(36).slice(-3)}`),
          nombre: nom,
          cargo,
          categoria: 'administrativo',
          turnoDefault: turno
        });
        guardarLS(LS_ADMIN_STAFF, adminsAct);
        q('#ad-adm-nombre').value = '';
        renderListaAdm();
        renderTodo();
      };

      renderListaAdm();
      dlg.showModal();
    }
    q('#ad-btn-open-staff').onclick = () => {
      if (typeof window.abrirPersonalAdminDirector === 'function') {
        window.abrirPersonalAdminDirector(() => renderTodo());
      } else {
        abrirGestionAdmin();
      }
    };

    /* ─── 6. MODAL EXPORTACIÓN PDF / IMPRIMIR (5 PERIODOS) ─── */
    let accionExportDescargar = true;
    let periodoExport = 'diario';

    const actualizarVisibilidadExport = () => {
      const alcWrap = q('#ad-exp-alcance-wrap');
      const alcDiaF = q('#ad-exp-alc-dia-field');
      const alcSemF = q('#ad-exp-alc-sem-field');
      const desdeF = q('#ad-exp-desde-field');
      const hastaF = q('#ad-exp-hasta-field');
      const refWrap = q('#ad-exp-ref-wrap');
      const mesesWrap = q('#ad-exp-meses-wrap');
      const semesWrap = q('#ad-exp-semestres-wrap');
      const anioWrap = q('#ad-exp-anio-wrap');
      const modoF = q('#ad-exp-modo-field');
      const filtrosRow = q('#ad-exp-filtros-row');
      const obsTxtF = q('#ad-exp-obs-txt-field');
      const obsRow = q('#ad-exp-obs-row');
      const colFinalVal = q('#ad-exp-col-final')?.value || 'obs';
      const alcanceDiaVal = q('#ad-exp-alcance')?.value || 'dia';
      const alcanceSemVal = q('#ad-exp-alc-sem')?.value || 'semana';

      const esDiario = periodoExport === 'diario';
      const esSemanal = periodoExport === 'semanal';
      const esMensual = periodoExport === 'mensual';
      const esSemestral = periodoExport === 'semestral';
      const esAnual = periodoExport === 'anual';
      const esCons = esSemestral || esAnual;
      const mostrarRango = (esDiario && alcanceDiaVal === 'rango') || (esSemanal && alcanceSemVal === 'rango');

      if (alcWrap) {
        alcWrap.hidden = !(esDiario || esSemanal);
        alcWrap.className = `ad-exp-grid ${mostrarRango ? 'ad-exp-cols-3' : 'ad-exp-cols-1'}`;
      }
      if (alcDiaF) alcDiaF.hidden = !esDiario;
      if (alcSemF) alcSemF.hidden = !esSemanal;
      if (desdeF) desdeF.hidden = !mostrarRango;
      if (hastaF) hastaF.hidden = !mostrarRango;
      if (refWrap) refWrap.hidden = !(esSemanal && (alcanceSemVal === 'semana' || alcanceSemVal === 'mes'));
      if (mesesWrap) mesesWrap.hidden = !esMensual;
      if (semesWrap) semesWrap.hidden = !esSemestral;
      if (anioWrap) anioWrap.hidden = !esAnual;
      if (modoF) modoF.hidden = false;
      if (filtrosRow) filtrosRow.className = 'ad-exp-grid ad-exp-cols-3';
      if (obsTxtF) obsTxtF.hidden = (colFinalVal !== 'obs');
      if (obsRow) obsRow.className = `ad-exp-grid ${colFinalVal === 'obs' ? 'ad-exp-cols-2' : 'ad-exp-cols-1'}`;
    };

    function abrirModalExportar(descargar) {
      accionExportDescargar = descargar;
      const mapaPeriodo = { dia: 'diario', semana: 'semanal', mes: 'mensual', semestre: 'semestral', anual: 'anual' };
      periodoExport = mapaPeriodo[periodoVista] || 'diario';
      const dlg = q('#ad-modal-export');
      q('#ad-export-title').innerHTML = descargar
        ? `${SVG.pdf} Descargar PDF — Asistencia Docente`
        : `${SVG.imprimir} Imprimir — Asistencia Docente`;
      qa('#ad-export-periods .ad-period-card').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.periodo === periodoExport)));
      q('#ad-exp-modo').value = cfg.modoRegistro || 'hora';
      q('#ad-exp-cat').value = categoriaActiva;
      q('#ad-exp-turno').value = turnoFiltro;
      const setIsoField = (el, iso) => {
        if (!el) return;
        el.dataset.iso = iso || fechaActiva;
        el.value = formatearDMY(el.dataset.iso);
      };
      const inpDesde = q('#ad-exp-fecha-desde');
      const inpHasta = q('#ad-exp-fecha-hasta');
      const inpRef = q('#ad-exp-fecha-ref');
      if (inpDesde && !inpDesde.dataset.iso) setIsoField(inpDesde, fechaActiva);
      if (inpHasta && !inpHasta.dataset.iso) setIsoField(inpHasta, fechaActiva);
      if (inpRef) setIsoField(inpRef, fechaActiva);
      actualizarPreviewsFechasExport();
      const mesActualIdx = new Date((fechaActiva || hoyIsoLocal()) + 'T12:00:00').getMonth();
      qa('#ad-exp-meses-grid [data-exp-mes]').forEach(chk => {
        chk.checked = (Number(chk.dataset.expMes) === mesActualIdx);
      });
      qa('#ad-exp-semestres-grid [data-exp-sem]').forEach(chk => {
        chk.checked = (chk.dataset.expSem === semestre);
      });
      if (inpDesde && inpHasta) inpHasta.min = inpDesde.value || '';
      actualizarVisibilidadExport();
      q('#ad-exp-run-btn').textContent = descargar ? 'Descargar PDF' : 'Imprimir ahora';
      dlg.showModal();
    }

    const fmtFechaBonita = (iso) => {
      if (!iso) return '';
      const d = new Date(iso + 'T12:00:00');
      if (Number.isNaN(d.getTime())) return '';
      const dia = diaSemanaDeIso(iso);
      return `${dia} ${d.getDate()} de ${MESES_ES[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`;
    };
    const actualizarPreviewsFechasExport = () => {
      const dTxt = q('#ad-exp-fecha-desde-txt');
      const hTxt = q('#ad-exp-fecha-hasta-txt');
      const rTxt = q('#ad-exp-fecha-ref-txt');
      if (dTxt) dTxt.textContent = fmtFechaBonita(q('#ad-exp-fecha-desde')?.dataset.iso || '');
      if (hTxt) hTxt.textContent = fmtFechaBonita(q('#ad-exp-fecha-hasta')?.dataset.iso || '');
      if (rTxt) rTxt.textContent = fmtFechaBonita(q('#ad-exp-fecha-ref')?.dataset.iso || '');
    };

    const inpExpDesde = q('#ad-exp-fecha-desde');
    const inpExpHasta = q('#ad-exp-fecha-hasta');
    const inpExpRef = q('#ad-exp-fecha-ref');
    const selExpAlc = q('#ad-exp-alcance');
    const selExpAlcSem = q('#ad-exp-alc-sem');
    const selExpColFinal = q('#ad-exp-col-final');
    if (selExpAlc) selExpAlc.onchange = () => { actualizarVisibilidadExport(); actualizarPreviewsFechasExport(); };
    if (selExpAlcSem) selExpAlcSem.onchange = () => { actualizarVisibilidadExport(); actualizarPreviewsFechasExport(); };
    if (selExpColFinal) selExpColFinal.onchange = actualizarVisibilidadExport;
    if (inpExpDesde) {
      inpExpDesde.onclick = () => {
        abrirCalendarioRango(inpExpDesde.dataset.iso || fechaActiva, inpExpHasta?.dataset.iso || fechaActiva, 'inicio', (ini) => {
          inpExpDesde.dataset.iso = ini;
          inpExpDesde.value = formatearDMY(ini);
          actualizarPreviewsFechasExport();
        });
      };
    }
    if (inpExpHasta) {
      inpExpHasta.onclick = () => {
        abrirCalendarioRango(inpExpDesde?.dataset.iso || fechaActiva, inpExpHasta.dataset.iso || fechaActiva, 'fin', (_ini, fin) => {
          inpExpHasta.dataset.iso = fin;
          inpExpHasta.value = formatearDMY(fin);
          actualizarPreviewsFechasExport();
        });
      };
    }
    if (inpExpRef) {
      inpExpRef.onclick = () => {
        calModo = 'single';
        calSeleccion = inpExpRef.dataset.iso || fechaActiva;
        calMes = new Date(calSeleccion.slice(0, 7) + '-01T12:00:00');
        calRangoCb = (isoSel) => {
          inpExpRef.dataset.iso = isoSel;
          inpExpRef.value = formatearDMY(isoSel);
          actualizarPreviewsFechasExport();
        };
        calModo = 'rango-inicio';
        calRangoIni = calSeleccion;
        calRangoFin = calSeleccion;
        pintarCalendarioDoc();
        if (calDlg && !calDlg.open) calDlg.showModal();
      };
    }

    qa('#ad-export-periods .ad-period-card').forEach(card => {
      card.onclick = () => {
        periodoExport = card.dataset.periodo;
        qa('#ad-export-periods .ad-period-card').forEach(c => c.setAttribute('aria-pressed', String(c === card)));
        actualizarVisibilidadExport();
      };
    });

    q('#ad-exp-run-btn').onclick = async () => {
      const dlg = q('#ad-modal-export');
      const modoSel = q('#ad-exp-modo').value;
      const catSel = q('#ad-exp-cat').value;
      const turSel = q('#ad-exp-turno').value;
      const colFinalSel = q('#ad-exp-col-final')?.value || 'obs';
      const obsTxtSel = q('#ad-exp-obs-txt')?.value.trim() || '';
      const incSello = q('#ad-exp-sello') ? q('#ad-exp-sello').checked : true;
      const alcanceSel = q('#ad-exp-alcance')?.value || 'dia';
      const alcSemSel = q('#ad-exp-alc-sem')?.value || 'semana';
      const fDesde = q('#ad-exp-fecha-desde')?.dataset.iso || fechaActiva;
      const fHasta = q('#ad-exp-fecha-hasta')?.dataset.iso || fechaActiva;
      const fRefSel = (periodoExport === 'semanal' || periodoExport === 'mensual')
        ? (q('#ad-exp-fecha-ref')?.dataset.iso || fechaActiva)
        : (alcanceSel === 'rango' ? fDesde : fechaActiva);
      const mesesSel = periodoExport === 'mensual'
        ? qa('#ad-exp-meses-grid [data-exp-mes]:checked').map(el => Number(el.dataset.expMes))
        : null;
      const semesSel = periodoExport === 'semestral'
        ? qa('#ad-exp-semestres-grid [data-exp-sem]:checked').map(el => el.dataset.expSem)
        : null;
      const gestionExp = periodoExport === 'anual' ? (q('#ad-exp-anio-sel')?.value || gestion) : gestion;
      dlg.close();
      await exportarDocumentoAsistenciaDocente({
        descargar: accionExportDescargar,
        periodo: periodoExport,
        modo: modoSel,
        categoria: catSel,
        turnoFiltro: turSel,
        fechaRef: fRefSel,
        gestion: gestionExp,
        semestre,
        columnaFinal: colFinalSel,
        observacionTexto: obsTxtSel,
        incluirSelloDirector: incSello,
        alcanceDiario: alcanceSel,
        alcanceSemanal: alcSemSel,
        fechaDesde: fDesde,
        fechaHasta: fHasta,
        mesesSeleccionados: (mesesSel && mesesSel.length) ? mesesSel : null,
        semestresSeleccionados: (semesSel && semesSel.length) ? semesSel : null,
        onStatus: setStatus
      });
    };

    q('.ad-trigger-print').onclick = () => abrirModalExportar(false);
    q('.ad-trigger-pdf').onclick = () => abrirModalExportar(true);

    /* ─── 7. MODO ULTRA INSTINTO (OCULTO — SE ACTIVA CON 5 CLICS EN "N°") + NAVEGACIÓN POR DÍA ─── */
    let ultraClicks = 0;
    let ultraLastClickTs = 0;
    q('#ad-body-content').addEventListener('click', (ev) => {
      const thFecha = ev.target?.closest?.('th[data-select-date]');
      if (thFecha && thFecha.dataset.selectDate) {
        const nuevaFecha = thFecha.dataset.selectDate;
        if (nuevaFecha !== fechaActiva) {
          fechaActiva = nuevaFecha;
          renderTodo();
        }
        return;
      }
      const thNum = ev.target?.closest?.('th.col-sticky-num');
      if (!thNum) return;
      const now = Date.now();
      if (now - ultraLastClickTs > 2600) ultraClicks = 0;
      ultraLastClickTs = now;
      ultraClicks++;
      if (ultraClicks >= 5) {
        ultraClicks = 0;
        abrirModoUltraInstinto();
      }
    });

    function abrirModoUltraInstinto() {
      const dlg = q('#ad-modal-ultra');
      if (!dlg) return;

      const tabs = qa('[data-ultra-tab]');
      const panes = {
        dia: q('#ad-ultra-pane-dia'),
        futuro: q('#ad-ultra-pane-futuro'),
        print: q('#ad-ultra-pane-print')
      };
      const cambiarTabUltra = (k) => {
        tabs.forEach(b => b.setAttribute('aria-selected', String(b.dataset.ultraTab === k)));
        Object.entries(panes).forEach(([id, el]) => {
          if (!el) return;
          el.hidden = (id !== k);
          el.style.display = (id === k) ? 'flex' : 'none';
        });
      };
      tabs.forEach(b => { b.onclick = () => cambiarTabUltra(b.dataset.ultraTab); });

      // Desplegable moderno verde redondeado para "Azar: Ambos / Solo Entrada / Solo Salida"
      const randDd = q('#ad-ultra-rand-dd');
      const randBtn = q('#ad-ultra-rand-btn');
      const randMenu = q('#ad-ultra-rand-menu');
      const randLbl = q('#ad-ultra-rand-lbl');
      const randInp = q('#ad-ultra-rand-modo');
      if (randDd && randBtn && randMenu && randLbl && randInp && !randDd.dataset.bound) {
        randDd.dataset.bound = '1';
        const cerrarRand = () => { randMenu.hidden = true; randBtn.setAttribute('aria-expanded', 'false'); };
        randBtn.onclick = (ev) => {
          ev.stopPropagation();
          const abrir = randMenu.hidden;
          randMenu.hidden = !abrir;
          randBtn.setAttribute('aria-expanded', String(abrir));
        };
        randMenu.querySelectorAll('.ad-rand-opt').forEach(opt => {
          opt.onclick = (ev) => {
            ev.stopPropagation();
            randInp.value = opt.dataset.randVal;
            randLbl.textContent = opt.textContent;
            randMenu.querySelectorAll('.ad-rand-opt').forEach(o => {
              const act = o === opt;
              o.classList.toggle('is-active', act);
              o.setAttribute('aria-selected', String(act));
            });
            cerrarRand();
          };
        });
        document.addEventListener('click', (ev) => {
          if (!randMenu.hidden && !ev.target.closest?.('#ad-ultra-rand-dd')) cerrarRand();
        });
      }

      /* ── Pestaña 1: Editor del Día ── */
      const inpFecha = q('#ad-ultra-fecha');
      const selVent = q('#ad-ultra-vent-ent');
      const selCat = q('#ad-ultra-cat-fil');
      const tbody = q('#ad-ultra-tbody');
      const msgDia = q('#ad-ultra-dia-msg');

      const getIsoUltra = (el, fb) => (el && el.dataset && el.dataset.iso) ? el.dataset.iso : (el?.value && /^\d{4}-\d{2}-\d{2}$/.test(el.value) ? el.value : fb);
      const setIsoUltra = (el, iso) => {
        if (!el) return;
        el.dataset.iso = iso;
        el.value = formatearDMY(iso);
      };
      setIsoUltra(inpFecha, fechaActiva);
      inpFecha.onclick = () => {
        abrirCalendarioRango(getIsoUltra(inpFecha, fechaActiva), getIsoUltra(inpFecha, fechaActiva), 'inicio', (isoSel) => {
          setIsoUltra(inpFecha, isoSel);
          msgDia.textContent = '';
          renderTablaUltra();
        });
      };

      const obtenerPersonalUltraDia = () => {
        const f = getIsoUltra(inpFecha, fechaActiva);
        const cat = selCat.value || 'todos';
        return obtenerPersonalCEA(f).filter(p => cat === 'todos' || p.categoria === cat);
      };

      const renderTablaUltra = () => {
        const f = getIsoUltra(inpFecha, fechaActiva);
        const g = f.slice(0, 4) || gestion;
        const regDia = obtenerRegistroDia(g, f);
        const lista = obtenerPersonalUltraDia();

        tbody.innerHTML = lista.map(p => {
          const m = regDia[p.id] || {};
          const st = m.estado || '';
          const hEnt = m.horaEntrada || m.hora || '';
          const hSal = m.horaSalida || '';
          return `
            <tr data-u-pid="${esc(p.id)}">
              <td style="text-align:left">
                <strong style="color:#f8fafc;font-size:0.8rem;display:block">${esc(p.nombre)}</strong>
                <small style="color:#93c5fd;font-size:0.69rem">${esc(p.cargo)} · Turno ${esc(p.turno)}</small>
              </td>
              <td>
                <select class="ad-u-estado">
                  <option value="" ${!st ? 'selected' : ''}>Sin marca</option>
                  <option value="P" ${st === 'P' ? 'selected' : ''}>Presente (P)</option>
                  <option value="A" ${st === 'A' ? 'selected' : ''}>Atraso (A)</option>
                  <option value="F" ${st === 'F' ? 'selected' : ''}>Falta (F)</option>
                  <option value="L" ${st === 'L' ? 'selected' : ''}>Licencia (L)</option>
                </select>
              </td>
              <td><input type="text" class="ad-u-ent" value="${esc(hEnt)}" placeholder="07:57:37"></td>
              <td><input type="text" class="ad-u-sal" value="${esc(hSal)}" placeholder="12:22:15"></td>
              <td>
                <button type="button" class="ad-btn-secondary ad-u-rand-row" style="min-height:30px;padding:0 9px;font-size:0.82rem" title="Generar entrada y salida aleatorias">Azar</button>
              </td>
            </tr>
          `;
        }).join('');

        tbody.querySelectorAll('.ad-u-rand-row').forEach(btn => {
          btn.onclick = () => {
            const tr = btn.closest('tr');
            const pid = tr.dataset.uPid;
            const fAct = getIsoUltra(inpFecha, fechaActiva);
            const p = obtenerPersonalCEA(fAct).find(x => x.id === pid);
            if (!p) return;
            const vent = Number(selVent.value || 5);
            const modoAzar = q('#ad-ultra-rand-modo')?.value || 'ambos';
            tr.querySelector('.ad-u-estado').value = 'P';
            if (modoAzar === 'ambos' || modoAzar === 'entrada') {
              tr.querySelector('.ad-u-ent').value = generarEntradaAleatoria(p, fAct, vent);
            }
            if (modoAzar === 'ambos' || modoAzar === 'salida') {
              tr.querySelector('.ad-u-sal').value = generarSalidaAleatoria(p, fAct, 7);
            }
          };
        });
      };

      // Selección persistente de fila al hacer clic en cualquier fila de Ultra Instinto
      tbody.onclick = (ev) => {
        const tr = ev.target?.closest?.('tr[data-u-pid]');
        if (!tr) return;
        const estabaSel = tr.classList.contains('is-selected');
        tbody.querySelectorAll('tr.is-selected').forEach(r => r.classList.remove('is-selected'));
        if (!estabaSel || ev.target.closest('input, select, button')) {
          tr.classList.add('is-selected');
        }
      };

      inpFecha.onchange = () => { msgDia.textContent = ''; renderTablaUltra(); };
      selCat.onchange = () => { msgDia.textContent = ''; renderTablaUltra(); };

      const guardarFilasTablaUltra = (mensajeOk) => {
        const f = getIsoUltra(inpFecha, fechaActiva);
        const g = f.slice(0, 4) || gestion;
        const todosP = obtenerPersonalCEA(f);
        tbody.querySelectorAll('tr[data-u-pid]').forEach(tr => {
          const p = todosP.find(x => x.id === tr.dataset.uPid);
          if (!p) return;
          const st = tr.querySelector('.ad-u-estado').value;
          const ent = tr.querySelector('.ad-u-ent').value.trim();
          const sal = tr.querySelector('.ad-u-sal').value.trim();
          if (!st) {
            registrarMarcaPersonal(g, f, p, '', 'manual');
          } else {
            const hFinal = ent || (st === 'P' ? generarEntradaAleatoria(p, f, Number(selVent.value || 5)) : horaActualExacta());
            let gpsUltra = null;
            if (typeof window.subcentrosCEA === 'object' && typeof window.generarGpsAleatorioSubcentro === 'function') {
              const asig = window.subcentrosCEA.obtenerAsignacionPersona(p.id);
              const subId = (asig.sedes || []).find(id => id !== 'central');
              if (subId) gpsUltra = window.generarGpsAleatorioSubcentro(subId, f, g);
            }
            registrarMarcaPersonal(g, f, p, st, gpsUltra ? 'subcentro_gps' : 'facial', {
              hora: hFinal,
              horaEntrada: hFinal,
              horaSalida: sal || null,
              salidaMetodo: sal ? 'facial' : null,
              gps: gpsUltra || undefined
            });
          }
        });
        msgDia.textContent = mensajeOk || `Cambios guardados para el ${formatearDMY(f)}.`;
        renderTodo();
      };

      q('#ad-ultra-save-dia').onclick = () => guardarFilasTablaUltra();

      q('#ad-ultra-q-all-p').onclick = () => {
        const f = getIsoUltra(inpFecha, fechaActiva);
        const vent = Number(selVent.value || 5);
        const modoAzar = q('#ad-ultra-rand-modo')?.value || 'ambos';
        const todosP = obtenerPersonalCEA(f);
        const usados = { usadosSeg: [], usadosSS: new Set() };
        tbody.querySelectorAll('tr[data-u-pid]').forEach(tr => {
          const p = todosP.find(x => x.id === tr.dataset.uPid);
          if (!p) return;
          tr.querySelector('.ad-u-estado').value = 'P';
          if (modoAzar === 'ambos' || modoAzar === 'entrada') {
            tr.querySelector('.ad-u-ent').value = generarEntradaAleatoria(p, f, vent, usados);
          }
          if (modoAzar === 'ambos' || modoAzar === 'salida') {
            tr.querySelector('.ad-u-sal').value = generarSalidaAleatoria(p, f, 7, usados);
          }
        });
        const lblModo = modoAzar === 'entrada' ? 'solo Entrada' : (modoAzar === 'salida' ? 'solo Salida' : 'Entrada y Salida');
        msgDia.textContent = `Horas aleatorias únicas generadas (${lblModo}, separación mín. 15–18 s y segundos distintos). Pulsa "Guardar todos los cambios" para confirmar.`;
      };

      q('#ad-ultra-q-fix-a').onclick = () => {
        const f = getIsoUltra(inpFecha, fechaActiva);
        const vent = Number(selVent.value || 5);
        const modoAzar = q('#ad-ultra-rand-modo')?.value || 'ambos';
        const todosP = obtenerPersonalCEA(f);
        let n = 0;
        tbody.querySelectorAll('tr[data-u-pid]').forEach(tr => {
          if (tr.querySelector('.ad-u-estado').value !== 'A') return;
          const p = todosP.find(x => x.id === tr.dataset.uPid);
          if (!p) return;
          tr.querySelector('.ad-u-estado').value = 'P';
          if (modoAzar === 'ambos' || modoAzar === 'entrada') {
            tr.querySelector('.ad-u-ent').value = generarEntradaAleatoria(p, f, vent);
          }
          if (modoAzar === 'ambos' || modoAzar === 'salida') {
            tr.querySelector('.ad-u-sal').value = generarSalidaAleatoria(p, f, 7);
          }
          n++;
        });
        msgDia.textContent = n ? `${n} atraso(s) ajustados a Presente. Pulsa Guardar.` : 'No hay atrasos en esta fecha.';
      };

      q('#ad-ultra-q-fix-f').onclick = () => {
        const f = getIsoUltra(inpFecha, fechaActiva);
        const vent = Number(selVent.value || 5);
        const modoAzar = q('#ad-ultra-rand-modo')?.value || 'ambos';
        const todosP = obtenerPersonalCEA(f);
        let n = 0;
        tbody.querySelectorAll('tr[data-u-pid]').forEach(tr => {
          const st = tr.querySelector('.ad-u-estado').value;
          if (st !== 'F' && st !== '') return;
          const p = todosP.find(x => x.id === tr.dataset.uPid);
          if (!p) return;
          tr.querySelector('.ad-u-estado').value = 'P';
          if (modoAzar === 'ambos' || modoAzar === 'entrada') {
            tr.querySelector('.ad-u-ent').value = generarEntradaAleatoria(p, f, vent);
          }
          if (modoAzar === 'ambos' || modoAzar === 'salida') {
            tr.querySelector('.ad-u-sal').value = generarSalidaAleatoria(p, f, 7);
          }
          n++;
        });
        msgDia.textContent = n ? `${n} registro(s) justificados como Presente con horas aleatorias. Pulsa Guardar.` : 'No hay faltas o sin marca en esta fecha.';
      };

      q('#ad-ultra-q-fill-sal').onclick = () => {
        const f = inpFecha.value || fechaActiva;
        const todosP = obtenerPersonalCEA(f);
        let n = 0;
        tbody.querySelectorAll('tr[data-u-pid]').forEach(tr => {
          const st = tr.querySelector('.ad-u-estado').value;
          const salInp = tr.querySelector('.ad-u-sal');
          if ((st === 'P' || st === 'A') && !salInp.value.trim()) {
            const p = todosP.find(x => x.id === tr.dataset.uPid);
            if (!p) return;
            salInp.value = generarSalidaAleatoria(p, f, 7);
            n++;
          }
        });
        msgDia.textContent = n ? `${n} salida(s) completadas aleatoriamente. Pulsa Guardar.` : 'Todas las salidas ya estaban completas.';
      };

      q('#ad-ultra-q-reroll').onclick = () => {
        const f = inpFecha.value || fechaActiva;
        const vent = Number(selVent.value || 5);
        const modoAzar = q('#ad-ultra-rand-modo')?.value || 'ambos';
        const todosP = obtenerPersonalCEA(f);
        tbody.querySelectorAll('tr[data-u-pid]').forEach(tr => {
          const st = tr.querySelector('.ad-u-estado').value;
          if (st !== 'P' && st !== 'A') return;
          const p = todosP.find(x => x.id === tr.dataset.uPid);
          if (!p) return;
          if (modoAzar === 'ambos' || modoAzar === 'entrada') {
            tr.querySelector('.ad-u-ent').value = generarEntradaAleatoria(p, f, vent);
          }
          if (modoAzar === 'ambos' || modoAzar === 'salida') {
            tr.querySelector('.ad-u-sal').value = generarSalidaAleatoria(p, f, 7);
          }
        });
        const lblM = modoAzar === 'entrada' ? 'entradas' : (modoAzar === 'salida' ? 'salidas' : 'entradas y salidas');
        msgDia.textContent = `Nuevas ${lblM} aleatorias generadas. Pulsa Guardar.`;
      };

      q('#ad-ultra-q-clear').onclick = () => {
        tbody.querySelectorAll('tr[data-u-pid]').forEach(tr => {
          tr.querySelector('.ad-u-estado').value = '';
          tr.querySelector('.ad-u-ent').value = '';
          tr.querySelector('.ad-u-sal').value = '';
        });
        guardarFilasTablaUltra('Marcas limpiadas para esta fecha.');
      };

      /* ── Pestaña 2: Automatización y Días a Futuro ── */
      const selTarget = q('#ad-ultra-fut-target');
      const selFutEst = q('#ad-ultra-fut-estado');
      const selFutAntes = q('#ad-ultra-fut-antes');
      const inpDesde = q('#ad-ultra-fut-desde');
      const inpHasta = q('#ad-ultra-fut-hasta');
      const chkIncSal = q('#ad-ultra-fut-inc-sal');
      const msgFut = q('#ad-ultra-fut-msg');

      const todosHoy = obtenerPersonalCEA(fechaActiva);
      selTarget.innerHTML = `
        <optgroup label="Grupos">
          <option value="__TODOS__">Todo el Personal (${todosHoy.length})</option>
          <option value="__CAT_administrativo__">Solo Administrativo</option>
          <option value="__CAT_humanistica__">Solo Área Humanística</option>
          <option value="__CAT_tecnica__">Solo Área Técnica</option>
        </optgroup>
        <optgroup label="Administrativo">
          ${todosHoy.filter(p => p.categoria === 'administrativo').map(p => `<option value="${esc(p.id)}">${esc(p.nombre)} (${esc(p.cargo)})</option>`).join('')}
        </optgroup>
        <optgroup label="Área Humanística">
          ${todosHoy.filter(p => p.categoria === 'humanistica').map(p => `<option value="${esc(p.id)}">${esc(p.nombre)} (${esc(p.cargo)})</option>`).join('')}
        </optgroup>
        <optgroup label="Área Técnica">
          ${todosHoy.filter(p => p.categoria === 'tecnica').map(p => `<option value="${esc(p.id)}">${esc(p.nombre)} (${esc(p.cargo)})</option>`).join('')}
        </optgroup>
      `;

      const setUltraIso = (el, iso) => {
        if (!el) return;
        el.dataset.iso = iso;
        el.value = formatearDMY(iso);
      };
      const mananaArr = obtenerFechasHabilesFuturas(hoyIsoLocal(), 1);
      const isoIniDef = mananaArr[0] || desplazarIso(hoyIsoLocal(), 1);
      setUltraIso(inpDesde, isoIniDef);
      setUltraIso(inpHasta, isoIniDef);
      if (inpDesde) {
        inpDesde.onclick = () => {
          abrirCalendarioRango(inpDesde.dataset.iso || isoIniDef, inpHasta?.dataset.iso || isoIniDef, 'inicio', (ini) => {
            setUltraIso(inpDesde, ini);
          });
        };
      }
      if (inpHasta) {
        inpHasta.onclick = () => {
          abrirCalendarioRango(inpDesde?.dataset.iso || isoIniDef, inpHasta.dataset.iso || isoIniDef, 'fin', (_ini, fin) => {
            setUltraIso(inpHasta, fin);
          });
        };
      }

      qa('[data-fut-days]').forEach(btn => {
        btn.onclick = () => {
          const n = Number(btn.dataset.futDays || 1);
          const dias = obtenerFechasHabilesFuturas(hoyIsoLocal(), n);
          if (dias.length) {
            setUltraIso(inpDesde, dias[0]);
            setUltraIso(inpHasta, dias[dias.length - 1]);
            msgFut.textContent = `Rango seleccionado: ${dias.length} día(s) hábil(es) (${formatearDMY(dias[0])} al ${formatearDMY(dias[dias.length - 1])}).`;
          }
        };
      });

      q('#ad-ultra-fut-apply').onclick = () => {
        const fechas = obtenerFechasHabilesEnRango(inpDesde.dataset.iso || inpDesde.value, inpHasta.dataset.iso || inpHasta.value);
        if (!fechas.length) {
          msgFut.textContent = 'Seleccione un rango de fechas válido.';
          return;
        }
        const target = selTarget.value;
        const st = selFutEst.value;
        const ventAntes = Number(selFutAntes.value || 10);
        const incSal = chkIncSal.checked;
        let totalMarcas = 0;

        fechas.forEach(fIso => {
          const g = fIso.slice(0, 4) || gestion;
          const usadosDia = { usadosSeg: [], usadosSS: new Set() };
          const personalDia = obtenerPersonalCEA(fIso).filter(p => {
            if (target === '__TODOS__') return true;
            if (target.startsWith('__CAT_')) return p.categoria === target.replace('__CAT_', '').replace('__', '');
            return p.id === target;
          });
          personalDia.forEach(p => {
            const hEnt = st === 'P' ? generarEntradaAleatoria(p, fIso, ventAntes, usadosDia) : horaActualExacta();
            const hSal = (incSal && (st === 'P' || st === 'A')) ? generarSalidaAleatoria(p, fIso, 7, usadosDia) : null;
            registrarMarcaPersonal(g, fIso, p, st, 'facial', {
              hora: hEnt,
              horaEntrada: hEnt,
              horaSalida: hSal,
              salidaMetodo: hSal ? 'facial' : null
            });
            totalMarcas++;
          });
        });

        msgFut.textContent = `Automatización aplicada: ${totalMarcas} registro(s) en ${fechas.length} día(s) con horas aleatorias únicas.`;
        renderTablaUltra();
        renderTodo();
      };

      /* ── Pestaña 3: Ultra Print / PDF ── */
      const upFechaRef = q('#ad-up-fecha-ref');
      const upEmAuto = q('#ad-up-emision-auto');
      const upEmCustom = q('#ad-up-emision-custom');
      const upEmFecha = q('#ad-up-em-fecha');
      const upEmHoraBase = q('#ad-up-em-hora-base');
      const upEmHoraExacta = q('#ad-up-em-hora-exacta');

      setIsoUltra(upFechaRef, fechaActiva);
      const ayerDef = desplazarIso(hoyIsoLocal(), -1);
      setIsoUltra(upEmFecha, ayerDef);
      upFechaRef.onclick = () => {
        abrirCalendarioRango(getIsoUltra(upFechaRef, fechaActiva), getIsoUltra(upFechaRef, fechaActiva), 'inicio', (isoSel) => {
          setIsoUltra(upFechaRef, isoSel);
        });
      };
      upEmFecha.onclick = () => {
        abrirCalendarioRango(getIsoUltra(upEmFecha, ayerDef), getIsoUltra(upEmFecha, ayerDef), 'inicio', (isoSel) => {
          setIsoUltra(upEmFecha, isoSel);
        });
      };
      upEmHoraBase.value = '12';

      const generarHoraEmisionAleatoria = () => {
        const hh = String(upEmHoraBase.value || '12').padStart(2, '0');
        const mm = String(Math.floor(Math.random() * 60)).padStart(2, '0');
        const ss = String(Math.floor(Math.random() * 60)).padStart(2, '0');
        upEmHoraExacta.value = `${hh}:${mm}:${ss}`;
      };
      generarHoraEmisionAleatoria();

      upEmAuto.onchange = () => {
        upEmCustom.style.display = upEmAuto.checked ? 'none' : 'grid';
      };
      upEmHoraBase.onchange = generarHoraEmisionAleatoria;
      q('#ad-up-em-rand-btn').onclick = generarHoraEmisionAleatoria;

      const chkAutoFill = q('#ad-up-autofill-chk');
      const boxAutoFill = q('#ad-up-autofill-opts');
      const selAutoFillModo = q('#ad-up-autofill-modo');
      if (chkAutoFill && boxAutoFill) {
        chkAutoFill.onchange = () => { boxAutoFill.style.display = chkAutoFill.checked ? 'grid' : 'none'; };
      }

      const ejecutarUltraPrint = async (descargar) => {
        const emisionTxt = upEmAuto.checked
          ? `${formatearDMY(hoyIsoLocal())} ${horaActualExacta()}`
          : `${formatearDMY(getIsoUltra(upEmFecha, hoyIsoLocal()))} ${(upEmHoraExacta.value || horaActualExacta()).trim()}`;
        const per = q('#ad-up-periodo').value;
        const fRef = getIsoUltra(upFechaRef, fechaActiva);
        const gRef = fRef.slice(0, 4) || gestion;
        const cat = q('#ad-up-cat').value;
        const tur = q('#ad-up-turno').value;

        let dataOverride = null;
        if (chkAutoFill?.checked) {
          const guardarPerm = selAutoFillModo?.value === 'guardar';
          const rangoInfo = obtenerFechasPeriodo(per, fRef, gRef, semestre);
          const fechasLlenar = rangoInfo.fechas && rangoInfo.fechas.length ? rangoInfo.fechas : [fRef];
          const baseData = JSON.parse(JSON.stringify(leerTodoAsistencia()[String(gRef)] || {}));
          const vent = Number(q('#ad-ultra-vent-ent')?.value || 5);
          fechasLlenar.forEach(f => {
            if (!baseData[f]) baseData[f] = {};
            const lista = obtenerPersonalCEA(f).filter(p => {
              if (cat !== 'todos' && p.categoria !== cat) return false;
              if (tur !== 'todos') {
                const tn = normalizar(p.turno);
                if (tur === 'manana' && !tn.includes('manana')) return false;
                if (tur === 'tarde' && !tn.includes('tarde')) return false;
              }
              return true;
            });
            lista.forEach(p => {
              const hEnt = generarEntradaAleatoria(p, f, vent);
              const hSal = generarSalidaAleatoria(p, f, 7);
              const marca = {
                estado: 'P',
                hora: hEnt,
                horaEntrada: hEnt,
                horaSalida: hSal,
                fecha: f,
                diaSemana: diaSemanaDeIso(f),
                turno: p.turno || derivarTurnoDesdeHorario(p, f),
                metodo: 'facial',
                nombreSnap: p.nombre,
                cargoSnap: p.cargo,
                categoriaSnap: p.categoria
              };
              baseData[f][p.id] = marca;
              if (guardarPerm) {
                registrarMarcaPersonal(gRef, f, p, 'P', 'facial', { hora: hEnt, horaEntrada: hEnt, horaSalida: hSal, salidaMetodo: 'facial' });
              }
            });
          });
          if (!guardarPerm) dataOverride = baseData;
          else renderTodo();
        }

        dlg.close();
        await exportarDocumentoAsistenciaDocente({
          descargar,
          periodo: per,
          modo: q('#ad-up-modo').value,
          categoria: cat,
          turnoFiltro: tur,
          fechaRef: fRef,
          gestion: gRef,
          semestre,
          emisionPersonalizada: emisionTxt,
          dataGestionOverride: dataOverride,
          onStatus: setStatus
        });
      };

      q('#ad-up-btn-print').onclick = () => ejecutarUltraPrint(false);
      q('#ad-up-btn-pdf').onclick = () => ejecutarUltraPrint(true);

      cambiarTabUltra('dia');
      renderTablaUltra();
      dlg.showModal();
    }

    // Botón unificado Configuración y Opciones
    const cfgMenuDlg = q('#ad-modal-opciones-cfg');
    if (q('#ad-btn-open-cfg-menu')) {
      q('#ad-btn-open-cfg-menu').onclick = () => {
        qa('[data-cfg-modo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cfgModo === cfg.modoRegistro)));
        if (cfgMenuDlg && !cfgMenuDlg.open) cfgMenuDlg.showModal();
      };
    }
    qa('[data-cfg-modo]').forEach(btn => {
      btn.onclick = () => {
        cfg.modoRegistro = btn.dataset.cfgModo;
        guardarConfig(cfg);
        qa('[data-cfg-modo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cfgModo === cfg.modoRegistro)));
        renderTodo();
      };
    });
    qa('[data-cfg-action]').forEach(btn => {
      btn.onclick = () => {
        cfgMenuDlg?.close();
        q(btn.dataset.cfgAction)?.click();
      };
    });
    if (q('#ad-cfg-open-subcentros')) {
      q('#ad-cfg-open-subcentros').onclick = () => {
        cfgMenuDlg?.close();
        window.abrirGestorSubcentrosDirector?.();
      };
    }
    if (q('#ad-cfg-open-encargado')) {
      q('#ad-cfg-open-encargado').onclick = () => {
        cfgMenuDlg?.close();
        window.abrirDirectorEncargadoModal?.();
      };
    }

    // Render inicial
    renderTodo();
    window.refrescarTopbarCalif?.();
  };
})();
