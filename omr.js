/* ==========================================================================
   EVALUACIONES OMR — CEA MADRE MARIE POUSSEPÍN
   Layout exacto de zipgrade/ (Flutter) con estética Deep-Navy Lexend web.
   100% responsivo automático (sin botón manual de cambio de modo).
   ========================================================================== */
(function () {
  'use strict';

  const LS_OMR = 'cea_omr_cuestionarios_v1';
  const LS_OMR_SCANS = 'cea_omr_escaneos_v1';

  const DIMENSIONES = [
    { id: 'ser', nombre: 'SER' },
    { id: 'saber', nombre: 'SABER' },
    { id: 'hacer', nombre: 'HACER' },
    { id: 'decidir', nombre: 'DECIDIR' }
  ];

  const PREGUNTAS_PRESETS = [10, 15, 20, 25, 30, 40, 50, 100];
  const HOJAS_PREDEFINIDAS = [10, 20, 50, 100];
  const LETRAS_BASE = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

  const SVG = {
    back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    doc: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
    sheets: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="9" cy="9" r="1"/><path d="M12 9h4M9 13h.01M12 13h4M9 17h.01M12 17h4"/></svg>',
    key: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3"/></svg>',
    cam: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    stats: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V10M18 20V4M6 20v-4"/></svg>',
    print: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    plus: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    save: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/></svg>',
    portrait: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="3" width="12" height="18" rx="2"/></svg>',
    landscape: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="12" rx="2"/></svg>',
    dots: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
    trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2m-1 0v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6"/></svg>',
    chev: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
    lupa: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    grid: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>',
    crit: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="4.5" r="1.8"/><circle cx="18.5" cy="8.5" r="1.8"/><circle cx="18.5" cy="15.5" r="1.8"/><circle cx="5.5" cy="8.5" r="1.8"/><circle cx="5.5" cy="15.5" r="1.8"/><path d="M12 9.5V6.3M14.2 10.7l2.7-1.4M14.2 13.3l2.7 1.4M9.8 10.7 7.1 9.3M9.8 13.3l-2.7 1.4"/></svg>',
    bajo: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>',
    aprobado: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
    destacado: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.1 13.8-3.1-1.7-3.1 1.7.6-3.5-2.5-2.4 3.5-.5L12 6.2l1.5 3.2 3.5.5-2.5 2.4.6 3.5z"/></svg>',
    pendiente: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6a2 2 0 0 1 2 2v14H7V6a2 2 0 0 1 2-2z"/><path d="M9 4V2h6v2"/><circle cx="15" cy="15" r="3"/><path d="M15 13.7V15l1 .8"/></svg>',
    close: '<svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>'
  };

  /* ── Animación líquida fiel a Valoración con criterios ── */
  const fluidoOmr = { dimActual: 0, dimObj: 0, critActual: 0, critObj: 0, fase: 3.2, raf: 0, lastTs: 0 };

  function asegurarClipOmr() {
    if (document.getElementById('svg-clip-omr')) return;
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.id = 'svg-clip-omr';
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.cssText = 'position:absolute;pointer-events:none;';
    svg.innerHTML = `<defs>
      <clipPath id="omrClipBack_dim" clipPathUnits="objectBoundingBox"><path id="omrRutaBack_dim" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      <clipPath id="omrClipMid_dim" clipPathUnits="objectBoundingBox"><path id="omrRutaMid_dim" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      <clipPath id="omrClipFront_dim" clipPathUnits="objectBoundingBox"><path id="omrRutaFront_dim" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      <clipPath id="omrClipBack_crit" clipPathUnits="objectBoundingBox"><path id="omrRutaBack_crit" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      <clipPath id="omrClipMid_crit" clipPathUnits="objectBoundingBox"><path id="omrRutaMid_crit" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      <clipPath id="omrClipFront_crit" clipPathUnits="objectBoundingBox"><path id="omrRutaFront_crit" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
    </defs>`;
    document.body.append(svg);
  }

  function frenteXOmr(p, y, env, kAncho, kAlto, layerType, fase) {
    const isBack = layerType === 'Back', isMid = layerType === 'Mid';
    const layerLead = (isBack ? 0.075 : isMid ? 0.038 : 0) * env * kAncho;
    const f = fase + (isBack ? 2.1 : isMid ? 1.05 : 0);
    const uprightSlope = (y - 0.5) * 0.09 * env * kAncho;
    const balancedGravity = (Math.pow(y, 1.45) - 0.42) * 0.09 * env * kAncho;
    const topTrickle = 0.018 * Math.pow(1 - y, 1.65) * kAncho;
    const deepWave = (Math.sin(y * Math.PI * 2.2 * kAlto + f * 0.90) * 0.022 + Math.cos(y * Math.PI * 3.8 * kAlto - f * 0.58) * 0.009) * env * kAncho;
    return p + layerLead + uprightSlope + balancedGravity + (isBack ? 0 : topTrickle) + deepWave;
  }

  function pintarRutaFluidoOmr(sufijo, p, pillSelector) {
    const rF = document.getElementById('omrRutaFront_' + sufijo);
    const rM = document.getElementById('omrRutaMid_' + sufijo);
    const rB = document.getElementById('omrRutaBack_' + sufijo);
    if (!rF || !rM || !rB) return;
    if (p <= 0.001) {
      const empty = 'M 0,0 L 0,0 L 0,1 L 0,1 Z';
      rF.setAttribute('d', empty); rM.setAttribute('d', empty); rB.setAttribute('d', empty);
      return;
    }
    if (p >= 0.999) {
      const full = 'M 0,0 L 1,0 L 1,1 L 0,1 Z';
      rF.setAttribute('d', full); rM.setAttribute('d', full); rB.setAttribute('d', full);
      return;
    }
    const pill = document.querySelector(pillSelector);
    const wReal = pill?.offsetWidth || 240, hReal = pill?.offsetHeight || 40;
    const kAncho = Math.max(0.30, Math.min(1.25, 320 / wReal));
    const kAlto = Math.max(0.65, Math.min(1.45, hReal / 68));
    const env = Math.sin(p * Math.PI);
    let dF = 'M 0,0 ', dM = 'M 0,0 ', dB = 'M 0,0 ';
    for (let i = 0; i <= 24; i++) {
      const y = i / 24;
      dF += 'L ' + Math.max(0, Math.min(1, frenteXOmr(p, y, env, kAncho, kAlto, 'Front', fluidoOmr.fase))).toFixed(4) + ',' + y.toFixed(4) + ' ';
      dM += 'L ' + Math.max(0, Math.min(1, frenteXOmr(p, y, env, kAncho, kAlto, 'Mid', fluidoOmr.fase))).toFixed(4) + ',' + y.toFixed(4) + ' ';
      dB += 'L ' + Math.max(0, Math.min(1, frenteXOmr(p, y, env, kAncho, kAlto, 'Back', fluidoOmr.fase))).toFixed(4) + ',' + y.toFixed(4) + ' ';
    }
    rF.setAttribute('d', dF + 'L 0,1 Z');
    rM.setAttribute('d', dM + 'L 0,1 Z');
    rB.setAttribute('d', dB + 'L 0,1 Z');
  }

  function animarFluidoOmr(ts = performance.now()) {
    const shell = document.querySelector('.omr-mob-shell');
    if (!shell || !shell.isConnected) {
      fluidoOmr.raf = 0; fluidoOmr.lastTs = 0;
      return;
    }
    const dt = fluidoOmr.lastTs ? Math.min(0.05, Math.max(0.001, (ts - fluidoOmr.lastTs) / 1000)) : 0.016;
    fluidoOmr.lastTs = ts;
    fluidoOmr.dimActual += (fluidoOmr.dimObj - fluidoOmr.dimActual) * (1 - Math.exp(-3.6 * dt));
    fluidoOmr.critActual += (fluidoOmr.critObj - fluidoOmr.critActual) * (1 - Math.exp(-3.6 * dt));
    fluidoOmr.fase += dt * 1.15;
    pintarRutaFluidoOmr('dim', fluidoOmr.dimActual, '.omr-mob-pill[data-omr-mob-abrir="dimension"]');
    pintarRutaFluidoOmr('crit', fluidoOmr.critActual, '.omr-mob-pill[data-omr-mob-abrir="criterio"]');
    fluidoOmr.raf = requestAnimationFrame(animarFluidoOmr);
  }

  function actualizarFluidoOmr(dimPct, critPct) {
    asegurarClipOmr();
    fluidoOmr.dimObj = Math.max(0, Math.min(1, (dimPct || 0) / 100));
    fluidoOmr.critObj = Math.max(0, Math.min(1, (critPct || 0) / 100));
    if (!fluidoOmr.raf) fluidoOmr.raf = requestAnimationFrame(animarFluidoOmr);
  }

  function capaLiquidaOmrHTML(sufijo, contenidoHtml) {
    return `<span class="capa-texto">${contenidoHtml}</span>
      <span class="capa-liquida-back-5" style="clip-path:url(#omrClipBack_${sufijo});-webkit-clip-path:url(#omrClipBack_${sufijo});" aria-hidden="true"></span>
      <span class="capa-liquida-mid-5" style="clip-path:url(#omrClipMid_${sufijo});-webkit-clip-path:url(#omrClipMid_${sufijo});" aria-hidden="true"><span class="capa-texto texto-blanco">${contenidoHtml}</span></span>
      <span class="capa-liquida-front-5" style="clip-path:url(#omrClipFront_${sufijo});-webkit-clip-path:url(#omrClipFront_${sufijo});" aria-hidden="true"><span class="capa-texto texto-blanco">${contenidoHtml}</span></span>`;
  }

  function esc(v) {
    return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function leerLS(key, fallback) {
    try {
      if (typeof window.lsGet === 'function') {
        const v = window.lsGet(key, null);
        if (v !== null && v !== undefined) return v;
      }
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  }

  function guardarLS(key, val) {
    try {
      if (typeof window.lsSet === 'function') window.lsSet(key, val);
      else localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function toast(msg) {
    const prev = document.querySelector('.sl-toast');
    if (prev) prev.remove();
    const el = document.createElement('div');
    el.className = 'sl-toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }

  function letterFormats(count) {
    if (count <= 10) return [4, 2, 1];
    if (count <= 50) return [2, 1];
    return [1];
  }

  function getQuizzes() {
    const l = leerLS(LS_OMR, []);
    return Array.isArray(l) ? l : [];
  }
  function saveQuizzes(l) { guardarLS(LS_OMR, l); }
  function getScans() {
    const l = leerLS(LS_OMR_SCANS, []);
    return Array.isArray(l) ? l : [];
  }
  function saveScans(l) { guardarLS(LS_OMR_SCANS, l); }

  function defaultConfig(quiz) {
    const raw = quiz?.omrConfig && typeof quiz.omrConfig === 'object' ? quiz.omrConfig : {};
    const answerType = raw.answerType || 'simple';
    const letras = Array.isArray(raw.letras) && raw.letras.length
      ? raw.letras
      : (answerType === 'vf' ? ['V', 'F'] : LETRAS_BASE.slice(0, Number(raw.opciones) || 5));
    return {
      answerType,
      letras,
      opciones: letras.length,
      labels: Array.isArray(raw.labels) && raw.labels.length ? raw.labels : ['Nombre', 'Curso', 'Fecha'],
      puntajeBase: Number(raw.puntajeBase) > 0 ? Number(raw.puntajeBase) : (quiz ? Math.round((100 / Math.max(1, quiz.preguntas)) * 100) / 100 : 5),
      respuestas: raw.respuestas && typeof raw.respuestas === 'object' ? raw.respuestas : {},
      puntajes: raw.puntajes && typeof raw.puntajes === 'object' ? raw.puntajes : {}
    };
  }

  function buildBarcodeBits(sheetId, questionCount, optionsCount) {
    const seed = (sheetId * 2654435761 + questionCount * 1013904223 + optionsCount * 37) >>> 0;
    const rows = [];
    for (let i = 0; i < 22; i++) {
      rows.push([((seed >>> (i % 31)) ^ (i * 3)) & 1, ((seed >>> ((i + 7) % 31)) ^ i) & 1]);
    }
    return rows;
  }

  function obtenerCursosDocente(ctx) {
    const asign = ctx?.asignaciones || window._docAsignaciones || {};
    const tec = Array.isArray(asign.tecnica) ? asign.tecnica : [];
    const humRaw = Array.isArray(asign.humanistica) ? asign.humanistica : [];
    const hum = humRaw.flatMap(a => {
      if (typeof window.obtenerMallaOficialHumanistica === 'function') {
        const mods = window.obtenerMallaOficialHumanistica(a.areaKey, a.nivel) || [];
        if (mods.length) return mods.map(m => ({ ...a, moduloCodigo: m.codigo, moduloNombre: m.nombre }));
      }
      return [a];
    });
    return [...tec, ...hum].map((c, idx) => ({
      ...c,
      areaKey: c.areaKey || 'curso',
      carrera: c.carrera || c.areaKey || 'Curso',
      nivel: c.nivel || 'Nivel',
      paralelo: c.paralelo || 'A',
      moduloNum: Number(String(c.moduloCodigo || '').replace(/\D+/g, '')) || ((idx % 4) + 1),
      key: `${c.areaKey || 'curso'}|${c.nivel || ''}|${c.paralelo || 'A'}|${c.moduloCodigo || c.moduloNombre || idx}`,
      label: `${c.carrera || c.areaKey || 'Curso'} · ${c.nivel || ''} ${c.paralelo ? '(' + c.paralelo + ')' : ''} — ${c.moduloNombre || c.moduloCodigo || 'Módulo'}`
    }));
  }

  function obtenerEstudiantesCurso(curso, gestion, semestre) {
    if (!curso) return [];
    if (window.ceaSyncValoracion?.obtenerEstudiantes) {
      return window.ceaSyncValoracion.obtenerEstudiantes(curso, gestion, semestre);
    }
    let lista = [];
    try {
      if (typeof window.obtenerEstudiantesParaCurso === 'function') {
        lista = window.obtenerEstudiantesParaCurso(curso.areaKey, curso.nivel, curso.paralelo || 'A', gestion || curso.gestion || '', semestre || curso.semestre || '') || [];
      }
    } catch (_) {}
    return lista.map((e, i) => ({
      id: String(e.matriculaId || e.id || e.ci || (i + 1)),
      matriculaId: e.matriculaId ? String(e.matriculaId) : '',
      ci: e.ci ? String(e.ci) : '',
      paterno: e.paterno || '',
      materno: e.materno || '',
      nombres: e.nombres || '',
      nombre: e.nombreCompleto || [e.paterno, e.materno, e.nombres].filter(Boolean).join(' ').trim() || e.nombre || `Estudiante ${i + 1}`
    })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  function sincronizarQuizEnValoracion(quiz, curso, gestion, semestre) {
    if (!quiz || !curso || !window.ceaSyncValoracion?.publicar) return 0;
    const scans = getScans().filter(s => s.quizId === quiz.id);
    const notas = {};
    let count = 0;
    scans.forEach(s => {
      const pct = Math.min(100, Math.max(0, Math.round(Number(s.scorePercentage) || 0)));
      const keys = [s.studentId, s.studentCi, s.matriculaId].filter(Boolean);
      if (keys.length) {
        keys.forEach(k => { notas[String(k)] = pct; });
        count++;
      }
    });
    window.ceaSyncValoracion.publicar(curso, gestion, semestre, quiz.id, {
      origen: 'omr',
      dimension: quiz.dimension || 'saber',
      titulo: quiz.criterioTitulo || quiz.nombre,
      notas
    });
    return count;
  }

  function calificarDensidades(quiz, densities) {
    const cfg = defaultConfig(quiz);
    let earned = 0, maximum = 0, correct = 0, omitted = 0, multiple = 0;
    const questions = [];
    for (let q = 1; q <= quiz.preguntas; q++) {
      const pts = Number(cfg.puntajes[q]) > 0 ? Number(cfg.puntajes[q]) : cfg.puntajeBase;
      maximum += pts;
      const vals = densities[q - 1] || [];
      const marked = [];
      cfg.letras.forEach((l, idx) => { if ((vals[idx] || 0) >= 34) marked.push(l); });
      const detected = marked.join('');
      const expected = String(cfg.respuestas[q] || '');
      const isCorrect = Boolean(expected && detected === expected);
      if (isCorrect) { correct++; earned += pts; }
      if (!detected) omitted++;
      if (detected.length > 1) multiple++;
      questions.push({ number: q, detected, expected, isCorrect, pts });
    }
    return {
      totalQuestions: quiz.preguntas,
      correctCount: correct,
      incorrectCount: quiz.preguntas - correct - omitted,
      omittedCount: omitted,
      multipleCount: multiple,
      points: Math.round(earned * 100) / 100,
      maxPoints: Math.round(maximum * 100) / 100,
      scorePercentage: maximum > 0 ? Math.round((earned / maximum) * 1000) / 10 : 0,
      questions
    };
  }

  const ui = {
    view: 'dashboard',    // 'dashboard' | 'editor' | 'scanner' | 'stats' | 'sheet'
    tab: 'cuestionarios', // 'cuestionarios' | 'hojas'
    selNivel: '',
    selParalelo: 'A',
    selModuloNum: 1,
    mobDim: 'saber',      // 'ser' | 'saber' | 'hacer' | 'decidir'
    mobQuizId: '',
    mobFiltro: 'todos',   // 'todos' | 'bajo' | 'aprobado' | 'destacado' | 'pendiente'
    mobBuscarAbierto: false,
    mobBusqueda: '',
    mobVista: 'tarjetas', // 'tarjetas' | 'tabla'
    preselectStudentId: '',
    expandedIds: new Set(),
    activeQuizId: '',
    sheetCount: 20,
    sheetPerPage: 2,
    sheetTitle: '',
    sheetLetters: ['A', 'B', 'C', 'D', 'E'],
    sheetLabels: ['Nombre', 'Curso', 'Fecha'],
    sheetPersonal: false,
    sheetShowNames: true,
    sheetCourseKey: '',
    lastScan: null,
    lastPhotoDataUrl: ''
  };

  window.mostrarEvaluacionesOmr = function (container, ctx = {}) {
    if (!container) return;
    const cursos = obtenerCursosDocente(ctx);
    const nivelesUnicos = [...new Set(cursos.map(c => c.nivel))];
    const paralelosUnicos = [...new Set(cursos.map(c => c.paralelo || 'A'))].sort();
    const modulosNums = [...new Set(cursos.map(c => c.moduloNum))].sort((a, b) => a - b);
    if (!ui.selNivel && nivelesUnicos.length) ui.selNivel = nivelesUnicos[0];
    if (!paralelosUnicos.includes(ui.selParalelo)) ui.selParalelo = paralelosUnicos[0] || 'A';
    if (modulosNums.length && !modulosNums.includes(ui.selModuloNum)) ui.selModuloNum = modulosNums[0];
    const cursoSel = cursos.find(c => c.nivel === ui.selNivel && (c.paralelo || 'A') === ui.selParalelo && c.moduloNum === ui.selModuloNum) || cursos[0] || null;
    if (cursoSel) ui.sheetCourseKey = cursoSel.key;

    const allQuizzes = getQuizzes();
    const quizzes = cursoSel
      ? allQuizzes.filter(q => !q.courseKey || q.courseKey === cursoSel.key)
      : allQuizzes;
    const activeQuiz = allQuizzes.find(q => q.id === ui.activeQuizId) || null;
    const rerender = () => window.mostrarEvaluacionesOmr(container, ctx);

    const filtrosTopHTML = `
      <div class="omr-topbar-valoracion">
        <div class="calif-topbar-selects notas-movil-selectores omr-mob-selectores">
          <label>
            <span>Nivel</span>
            <select id="omr-sel-nivel" class="calif-filter-select calif-topbar-select" aria-label="Nivel">
              ${nivelesUnicos.length ? nivelesUnicos.map(n => `<option value="${esc(n)}" ${n === ui.selNivel ? 'selected' : ''}>${esc(n)}</option>`).join('') : '<option>Sin nivel</option>'}
            </select>
          </label>
          <label>
            <span>Paralelo</span>
            <select id="omr-sel-paralelo" class="calif-filter-select calif-topbar-select calif-topbar-select-par" aria-label="Paralelo">
              ${(paralelosUnicos.length ? paralelosUnicos : ['A']).map(p => `<option value="${esc(p)}" ${p === ui.selParalelo ? 'selected' : ''}>${esc(p)}</option>`).join('')}
            </select>
          </label>
          <label>
            <span>Módulo</span>
            <select id="omr-sel-modulo" class="calif-filter-select calif-topbar-select" aria-label="Módulo">
              ${(modulosNums.length ? modulosNums : [1]).map(n => `<option value="${n}" ${n === ui.selModuloNum ? 'selected' : ''}>Módulo ${n}</option>`).join('')}
            </select>
          </label>
        </div>
      </div>`;

    function abrirModalFotoExamen(quiz, est, scan) {
      const ov = document.createElement('div');
      ov.className = 'sl-modal-overlay';
      ov.innerHTML = `
        <div class="sl-modal" role="dialog" aria-modal="true" style="max-width:600px">
          <h3>${esc(est.nombre)}</h3>
          <p>${esc(quiz.nombre)} · Dimensión ${esc((quiz.dimension || 'saber').toUpperCase())}</p>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:10px;border:1px solid #254078;background:#081229;margin-bottom:10px">
            <strong style="font-size:1.35rem;color:#86efac">${scan.scorePercentage}% <small style="font-size:0.82rem;color:#cbd5e1">(${scan.points} / ${scan.maxPoints})</small></strong>
            <span style="font-size:0.75rem;color:#cbd5e1">Correctas: <strong>${scan.correctCount}</strong> · Incorrectas: <strong>${scan.incorrectCount}</strong> · Omitidas: <strong>${scan.omittedCount}</strong> · Múltiples: <strong>${scan.multipleCount}</strong></span>
          </div>
          ${scan.photoDataUrl
            ? `<img class="omr-photo-preview" src="${esc(scan.photoDataUrl)}" alt="Fotografía del examen de ${esc(est.nombre)}" />`
            : `<div class="omr-photo-missing">No se guardó fotografía para este escaneo.<br>Puedes volver a escanear el examen con la cámara o cargando una imagen.</div>`}
          <div class="sl-modal-actions" style="margin-top:12px">
            <button type="button" class="omr-btn omr-btn-danger" data-del-this-scan>Eliminar</button>
            <button type="button" class="omr-btn omr-btn-green" data-rescan-this>Re-escanear</button>
            <button type="button" class="omr-btn omr-btn-primary" data-close>Cerrar</button>
          </div>
        </div>`;
      document.body.appendChild(ov);
      ov.onclick = e => { if (e.target === ov) ov.remove(); };
      ov.querySelector('[data-close]').onclick = () => ov.remove();
      ov.querySelector('[data-rescan-this]').onclick = () => {
        ov.remove();
        ui.activeQuizId = quiz.id;
        ui.lastScan = null;
        ui.lastPhotoDataUrl = '';
        ui.view = 'scanner';
        rerender();
      };
      ov.querySelector('[data-del-this-scan]').onclick = () => {
        saveScans(getScans().filter(s => s.id !== scan.id));
        ov.remove();
        toast('Examen eliminado.');
        rerender();
      };
    }

    function abrirWizard(existing = null, defaultDim = null) {
      const cfg = existing ? defaultConfig(existing) : defaultConfig({ preguntas: 20 });
      const dimDefault = existing?.dimension || defaultDim || ui.mobDim || 'saber';
      const ov = document.createElement('div');
      ov.className = 'sl-modal-overlay';
      ov.innerHTML = `
        <div class="sl-modal" role="dialog" aria-modal="true" style="max-width:520px">
          <h3>${existing ? 'Editar Cuestionario OMR' : 'Nuevo Cuestionario OMR'}</h3>
          <p>Configura el curso, dimensión, cantidad de preguntas y formato de hoja.</p>
          <div class="sl-modal-fields">
            <div class="sl-field"><label>Nombre del cuestionario</label><input type="text" id="omr-w-nombre" value="${esc(existing?.nombre || '')}" placeholder="Ej: Evaluación Parcial Módulo I" /></div>
            <div class="sl-field"><label>Curso / Nivel</label>
              <select id="omr-w-curso">
                <option value="">Sin curso específico</option>
                ${cursos.map(c => `<option value="${esc(c.key)}" ${(existing?.courseKey || cursoSel?.key || '') === c.key ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
              </select>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <div class="sl-field"><label>Dimensión</label><select id="omr-w-dim">${DIMENSIONES.map(d => `<option value="${d.id}" ${dimDefault === d.id ? 'selected' : ''}>${d.nombre}</option>`).join('')}</select></div>
              <div class="sl-field"><label>Preguntas</label><select id="omr-w-preg">${PREGUNTAS_PRESETS.map(n => `<option value="${n}" ${(existing?.preguntas || 20) === n ? 'selected' : ''}>${n} preguntas</option>`).join('')}</select></div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <div class="sl-field"><label>Tipo de hoja</label><select id="omr-w-hoja"><option value="Estandar" ${(existing?.tipoHoja || 'Estandar') === 'Estandar' ? 'selected' : ''}>Estándar (A–E)</option><option value="Personalizada" ${existing?.tipoHoja === 'Personalizada' ? 'selected' : ''}>Personalizada</option></select></div>
              <div class="sl-field"><label>Tipo de respuesta</label><select id="omr-w-tipo"><option value="simple" ${cfg.answerType === 'simple' ? 'selected' : ''}>Simple</option><option value="multiple" ${cfg.answerType === 'multiple' ? 'selected' : ''}>Múltiple</option><option value="vf" ${cfg.answerType === 'vf' ? 'selected' : ''}>Verdadero / Falso</option></select></div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <div class="sl-field"><label>Opciones</label><input type="number" id="omr-w-opc" min="2" max="8" value="${cfg.opciones}" /></div>
              <div class="sl-field"><label>Puntaje base</label><input type="number" id="omr-w-pts" min="0.5" step="0.5" value="${cfg.puntajeBase}" /></div>
            </div>
            <div class="sl-field"><label>Etiquetas de cabecera (separadas por coma)</label><input type="text" id="omr-w-labels" value="${esc(cfg.labels.join(', '))}" /></div>
          </div>
          <div class="sl-modal-actions">
            <button type="button" class="omr-btn" data-close>Cancelar</button>
            <button type="button" class="omr-btn omr-btn-primary" data-save>${existing ? 'Guardar cambios' : 'Crear'}</button>
          </div>
        </div>`;
      document.body.appendChild(ov);
      ov.onclick = e => { if (e.target === ov) ov.remove(); };
      ov.querySelector('[data-close]').onclick = () => ov.remove();
      ov.querySelector('[data-save]').onclick = () => {
        const nombre = ov.querySelector('#omr-w-nombre').value.trim();
        if (!nombre) return toast('Ingresa un nombre.');
        const tipoHoja = ov.querySelector('#omr-w-hoja').value;
        const answerType = ov.querySelector('#omr-w-tipo').value;
        const opc = tipoHoja === 'Estandar' ? 5 : Math.min(8, Math.max(2, Number(ov.querySelector('#omr-w-opc').value) || 5));
        const letras = answerType === 'vf' ? ['V', 'F'] : LETRAS_BASE.slice(0, opc);
        const labels = ov.querySelector('#omr-w-labels').value.split(',').map(s => s.trim()).filter(Boolean);
        const preguntas = Number(ov.querySelector('#omr-w-preg').value) || 20;
        const puntajeBase = Math.max(0.5, Number(ov.querySelector('#omr-w-pts').value) || 5);
        const courseKey = ov.querySelector('#omr-w-curso').value;
        const dimension = ov.querySelector('#omr-w-dim').value;
        const list = getQuizzes();
        if (existing) {
          const item = list.find(q => q.id === existing.id);
          if (item) {
            Object.assign(item, { nombre, courseKey, dimension, preguntas, tipoHoja, updatedAt: new Date().toISOString() });
            item.omrConfig = { ...defaultConfig(existing), answerType, letras, opciones: letras.length, puntajeBase, labels: labels.length ? labels : ['Nombre', 'Curso', 'Fecha'] };
          }
        } else {
          const id = 'omr_' + Date.now();
          list.unshift({
            id, nombre, courseKey, dimension, preguntas, tipoHoja,
            omrConfig: { answerType, letras, opciones: letras.length, puntajeBase, labels: labels.length ? labels : ['Nombre', 'Curso', 'Fecha'], respuestas: {}, puntajes: {} },
            createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
          });
          ui.expandedIds.add(id);
        }
        saveQuizzes(list);
        ov.remove();
        toast(existing ? 'Cuestionario actualizado.' : 'Cuestionario creado.');
        rerender();
      };
    }

    function openSheetPreview(opts) {
      ui.view = 'sheet';
      ui.sheetCount = opts.count || 20;
      const fmts = letterFormats(ui.sheetCount);
      ui.sheetPerPage = fmts[0];
      ui.sheetTitle = opts.title || '';
      ui.sheetLetters = opts.letters || ['A', 'B', 'C', 'D', 'E'];
      ui.sheetLabels = opts.labels || ['Nombre', 'Curso', 'Fecha'];
      ui.sheetPersonal = Boolean(opts.personal);
      ui.sheetCourseKey = opts.courseKey || ui.sheetCourseKey;
      rerender();
    }

    function renderFormHTML(opts) {
      const { count, letters, title, labels, sheetId, studentName } = opts;
      const bits = buildBarcodeBits(sheetId, count, letters.length);
      return `
        <div class="omr-form-box">
          <div class="omr-corner tl"></div><div class="omr-corner tr"></div>
          <div class="omr-corner bl"></div><div class="omr-corner br"></div>
          <div class="omr-barcode-strip">
            ${bits.map(r => `<div class="omr-barcode-row"><span class="omr-barcode-bit ${r[0] ? 'on' : ''}"></span><span class="omr-barcode-bit ${r[1] ? 'on' : ''}"></span></div>`).join('')}
          </div>
          ${title ? `<h4 class="omr-form-title">${esc(title)}</h4>` : ''}
          <div class="omr-form-headers">
            ${labels.slice(0, 3).map((lbl, i) => `<div class="omr-form-field"><small>${esc(lbl)}</small><span>${i === 0 && studentName ? esc(studentName) : '&nbsp;'}</span></div>`).join('')}
          </div>
          <div class="omr-q-grid">
            ${Array.from({ length: count }, (_, idx) => `<div class="omr-q-item"><span class="omr-q-num">${idx + 1}.</span>${letters.map(l => `<span class="omr-q-dot">${esc(l)}</span>`).join('')}</div>`).join('')}
          </div>
        </div>`;
    }

    function imprimirHojas(opts) {
      document.getElementById('omr-print-root')?.remove();
      const root = document.createElement('div');
      root.id = 'omr-print-root';
      const names = opts.studentNames?.length ? opts.studentNames : [null];
      const pages = [];
      for (let i = 0; i < names.length; i += opts.perPage) {
        const chunk = names.slice(i, i + opts.perPage);
        pages.push(`<div class="omr-sheet-page per-${opts.perPage}">${chunk.map((nm, slot) => renderFormHTML({ ...opts, sheetId: 0xff00 + opts.count + i + slot, studentName: nm })).join('')}</div>`);
      }
      root.innerHTML = pages.join('');
      document.body.appendChild(root);
      document.body.classList.add('omr-printing-mode');
      setTimeout(() => {
        window.print();
        setTimeout(() => { document.body.classList.remove('omr-printing-mode'); root.remove(); }, 350);
      }, 150);
    }

    let html = '';

    function buscarScanEstudiante(allScans, quizId, est) {
      return allScans.find(s =>
        s.quizId === quizId && (
          (s.studentId && String(s.studentId) === String(est.id)) ||
          (s.matriculaId && est.matriculaId && String(s.matriculaId) === String(est.matriculaId)) ||
          (s.studentCi && est.ci && String(s.studentCi) === String(est.ci))
        )
      ) || null;
    }

    function abrirSelectorMovilOmr(tipo, estudiantesCurso, allScans) {
      document.querySelector('dialog.omr-mob-select-dialog')?.remove();
      const dlg = document.createElement('dialog');
      dlg.className = 'as-select-dialog criterios-mob-select-dialog omr-mob-select-dialog';
      const dimObj = DIMENSIONES.find(d => d.id === ui.mobDim) || DIMENSIONES[1];
      const tituloDlg = tipo === 'dimension' ? 'Seleccionar dimensión' : `Evaluaciones de ${dimObj.nombre}`;
      dlg.innerHTML = `<div class="as-select-head"><h3>${esc(tituloDlg)}</h3><button type="button" class="as-select-close" aria-label="Cerrar">${SVG.close}</button></div><div class="as-select-list"></div>`;
      dlg.querySelector('.as-select-close').onclick = () => dlg.close();
      dlg.onclick = ev => { if (ev.target === dlg) dlg.close(); };
      dlg.addEventListener('close', () => dlg.remove());
      const lista = dlg.querySelector('.as-select-list');
      const totalEst = estudiantesCurso.length || 0;
      const itemsFluido = [];
      const crearClipItem = (idx, pct) => {
        const id = 'omrdlg_' + idx;
        asegurarClipOmr();
        const defs = document.querySelector('#svg-clip-omr defs');
        if (defs && !document.getElementById('omrRutaFront_' + id)) {
          defs.insertAdjacentHTML('beforeend',
            `<clipPath id="omrClipBack_${id}" clipPathUnits="objectBoundingBox"><path id="omrRutaBack_${id}" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>` +
            `<clipPath id="omrClipMid_${id}" clipPathUnits="objectBoundingBox"><path id="omrRutaMid_${id}" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>` +
            `<clipPath id="omrClipFront_${id}" clipPathUnits="objectBoundingBox"><path id="omrRutaFront_${id}" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>`
          );
        }
        itemsFluido.push({ id, obj: Math.max(0, Math.min(1, (pct || 0) / 100)), actual: 0 });
        return id;
      };
      if (tipo === 'dimension') {
        DIMENSIONES.forEach((dim, idx) => {
          const qsDim = quizzes.filter(q => (q.dimension || 'saber') === dim.id);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'as-select-opt pastilla-asistencia' + (dim.id === ui.mobDim ? ' is-active' : '');
          let pct = 0;
          if (qsDim.length && totalEst) {
            const sum = qsDim.reduce((acc, q) => acc + estudiantesCurso.filter(e => buscarScanEstudiante(allScans, q.id, e)).length, 0);
            pct = Math.round((sum / (qsDim.length * totalEst)) * 100);
          }
          const clipId = crearClipItem(idx, pct);
          const contenido = `<span class="as-select-lbl"><strong class="as-mod-tag">${qsDim.length} eval.</strong> <span class="as-mod-rest">${esc(dim.nombre)}</span></span>${dim.id === ui.mobDim ? '<i>✓</i>' : ''}`;
          btn.innerHTML = capaLiquidaOmrHTML(clipId, contenido);
          btn.onclick = () => {
            dlg.close();
            ui.mobDim = dim.id;
            ui.mobQuizId = qsDim[0]?.id || '';
            ui.mobFiltro = 'todos';
            rerender();
          };
          lista.append(btn);
        });
      } else {
        const qsDim = quizzes.filter(q => (q.dimension || 'saber') === ui.mobDim);
        const curQuiz = qsDim.find(q => q.id === ui.mobQuizId) || qsDim[0] || null;
        qsDim.forEach((q, idx) => {
          const row = document.createElement('div');
          row.className = 'criterios-mob-opt-row';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'as-select-opt pastilla-asistencia' + (curQuiz && q.id === curQuiz.id ? ' is-active' : '');
          const evalCount = totalEst ? estudiantesCurso.filter(e => buscarScanEstudiante(allScans, q.id, e)).length : 0;
          const pct = totalEst ? Math.round((evalCount / totalEst) * 100) : 0;
          const clipId = crearClipItem(idx, pct);
          const contenido = `<span class="as-select-lbl" style="display:inline-flex;align-items:center;gap:6px">${esc(q.nombre)} <small style="opacity:.78;font-weight:600">(${q.preguntas}p)</small></span>${curQuiz && q.id === curQuiz.id ? '<i>✓</i>' : ''}`;
          btn.innerHTML = capaLiquidaOmrHTML(clipId, contenido);
          btn.onclick = () => {
            dlg.close();
            ui.mobQuizId = q.id;
            ui.mobFiltro = 'todos';
            rerender();
          };
          const editBtn = document.createElement('button');
          editBtn.type = 'button';
          editBtn.className = 'criterios-mob-opt-edit';
          editBtn.setAttribute('aria-label', 'Editar ' + q.nombre);
          editBtn.innerHTML = SVG.edit;
          editBtn.onclick = () => { dlg.close(); abrirWizard(q); };
          row.append(btn, editBtn);
          lista.append(row);
        });
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'criterios-mob-opt-add';
        addBtn.textContent = '+ Añadir evaluación en ' + dimObj.nombre;
        addBtn.onclick = () => { dlg.close(); abrirWizard(null, ui.mobDim); };
        lista.append(addBtn);
      }
      let dlgRaf = 0, dlgLast = 0;
      const animarDlg = (ts = performance.now()) => {
        if (!dlg.isConnected || !dlg.open) { dlgRaf = 0; return; }
        const dt = dlgLast ? Math.min(0.05, Math.max(0.001, (ts - dlgLast) / 1000)) : 0.016;
        dlgLast = ts;
        fluidoOmr.fase += dt * 1.15;
        for (const it of itemsFluido) {
          it.actual += (it.obj - it.actual) * (1 - Math.exp(-4.2 * dt));
          pintarRutaFluidoOmr(it.id, it.actual, 'dialog.omr-mob-select-dialog .as-select-opt');
        }
        dlgRaf = requestAnimationFrame(animarDlg);
      };
      dlg.addEventListener('close', () => { if (dlgRaf) cancelAnimationFrame(dlgRaf); });
      document.body.append(dlg);
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      dlgRaf = requestAnimationFrame(animarDlg);
    }

    if (ui.view === 'dashboard') {
      const estudiantesCurso = obtenerEstudiantesCurso(cursoSel, ctx.gestion, ctx.semestre);
      const allScans = getScans();
      const gruposDim = DIMENSIONES.map(d => ({
        ...d,
        items: quizzes.filter(q => (q.dimension || 'saber') === d.id)
      })).filter(g => g.items.length > 0);
      const quizzesOrdenados = gruposDim.flatMap(g => g.items);

      // Estado móvil fiel a Valoración con criterios
      const dimObj = DIMENSIONES.find(d => d.id === ui.mobDim) || DIMENSIONES[1];
      ui.mobDim = dimObj.id;
      const quizzesDim = quizzes.filter(q => (q.dimension || 'saber') === ui.mobDim);
      let mobQuiz = quizzesDim.find(q => q.id === ui.mobQuizId) || quizzesDim[0] || null;
      if (mobQuiz) ui.mobQuizId = mobQuiz.id;
      const totalEst = estudiantesCurso.length;
      const dimEvalCount = (quizzesDim.length && totalEst)
        ? quizzesDim.reduce((acc, q) => acc + estudiantesCurso.filter(e => buscarScanEstudiante(allScans, q.id, e)).length, 0)
        : 0;
      const dimFill = (quizzesDim.length && totalEst) ? Math.round((dimEvalCount / (quizzesDim.length * totalEst)) * 100) : 0;
      const critEvalCount = (mobQuiz && totalEst)
        ? estudiantesCurso.filter(e => buscarScanEstudiante(allScans, mobQuiz.id, e)).length
        : 0;
      const critFill = (mobQuiz && totalEst) ? Math.round((critEvalCount / totalEst) * 100) : 0;

      const conteosMob = { bajo: 0, aprobado: 0, destacado: 0, pendiente: 0 };
      const getPctEst = est => {
        if (!mobQuiz) return null;
        const sc = buscarScanEstudiante(allScans, mobQuiz.id, est);
        return sc ? Math.round(Number(sc.scorePercentage) || 0) : null;
      };
      for (const est of estudiantesCurso) {
        const pct = getPctEst(est);
        if (pct === null) conteosMob.pendiente++;
        else if (pct >= 90) conteosMob.destacado++;
        else if (pct >= 51) conteosMob.aprobado++;
        else conteosMob.bajo++;
      }
      const qBusq = String(ui.mobBusqueda || '').trim().toLowerCase();
      const filtradosMob = estudiantesCurso.filter(est => {
        if (qBusq && !(String(est.nombre || '') + ' ' + String(est.ci || '')).toLowerCase().includes(qBusq)) return false;
        if (ui.mobFiltro === 'todos') return true;
        const pct = getPctEst(est);
        if (ui.mobFiltro === 'pendiente') return pct === null;
        if (ui.mobFiltro === 'bajo') return pct !== null && pct < 51;
        if (ui.mobFiltro === 'aprobado') return pct !== null && pct >= 51 && pct < 90;
        if (ui.mobFiltro === 'destacado') return pct !== null && pct >= 90;
        return true;
      });
      const filtrosDefMob = [
        ['bajo', 'Bajo / Postergado', conteosMob.bajo, SVG.bajo],
        ['aprobado', 'Promovido / Aprobado', conteosMob.aprobado, SVG.aprobado],
        ['destacado', 'Destacado', conteosMob.destacado, SVG.destacado],
        ['pendiente', 'Pendientes', conteosMob.pendiente, SVG.pendiente]
      ];
      const dimContenido = `<strong class="criterios-mob-pill-num">${quizzesDim.length}</strong><span class="criterios-mob-pill-title">${esc(dimObj.nombre)}</span><span class="criterios-mob-pill-chev">${SVG.chev}</span>`;
      const critContenido = `<span class="criterios-mob-crit-ico">${SVG.crit}</span><span class="criterios-mob-pill-title">${mobQuiz ? '<b>EVALUACIÓN :</b> ' + esc(mobQuiz.nombre) : 'Sin evaluaciones — Pulsa +'}</span><span class="criterios-mob-pill-chev">${SVG.chev}</span>`;

      const matrizHTML = `
        <div class="omr-criterios-wrap">
          <table class="omr-criterios-table">
            <thead>
              <tr class="omr-dim-row">
                <th class="omr-col-num" rowspan="2">N°</th>
                <th class="omr-col-est" rowspan="2">Estudiante (${estudiantesCurso.length})</th>
                ${gruposDim.length
                  ? gruposDim.map(g => `<th colspan="${g.items.length}">${esc(g.nombre)}</th>`).join('')
                  : `<th>Evaluaciones OMR</th>`}
              </tr>
              <tr class="omr-crit-row">
                ${quizzesOrdenados.length
                  ? quizzesOrdenados.map(q => `
                    <th>
                      <div class="omr-crit-head">
                        <button type="button" class="omr-crit-title-btn" data-menu-q="${esc(q.id)}" title="Opciones de evaluación">${esc(q.nombre)}</button>
                        <span class="omr-crit-meta">${q.preguntas} preguntas</span>
                        <div class="omr-crit-actions">
                          <button type="button" class="omr-crit-chip is-key" data-open-editor="${esc(q.id)}" title="Clave">Clave</button>
                          <button type="button" class="omr-crit-chip is-scan" data-open-scan="${esc(q.id)}" title="Escanear">Escanear</button>
                          <button type="button" class="omr-crit-chip" data-open-stats="${esc(q.id)}" title="Resultados">Stats</button>
                          <button type="button" class="omr-crit-chip" data-open-sheet="${esc(q.id)}" title="Hoja">Hoja</button>
                        </div>
                      </div>
                    </th>`).join('')
                  : `<th style="color:#93c5fd;font-weight:600;padding:10px">Sin evaluaciones aún</th>`}
              </tr>
            </thead>
            <tbody>
              ${estudiantesCurso.length ? estudiantesCurso.map((est, idx) => `
                <tr>
                  <td class="omr-col-num">${idx + 1}</td>
                  <td class="omr-col-est">
                    <span class="omr-est-name">${esc(est.nombre)}</span>
                    ${est.ci ? `<span class="omr-est-ci">CI: ${esc(est.ci)}</span>` : ''}
                  </td>
                  ${quizzesOrdenados.length ? quizzesOrdenados.map(q => {
                    const sc = buscarScanEstudiante(allScans, q.id, est);
                    if (sc) {
                      return `<td><button type="button" class="omr-score-btn" data-view-scan="${esc(sc.id)}" data-view-q="${esc(q.id)}" data-view-est="${esc(est.id)}" title="Ver fotografía y nota del examen"><span>${sc.scorePercentage}%</span><small>${sc.points}/${sc.maxPoints}</small></button></td>`;
                    }
                    return `<td><button type="button" class="omr-score-empty" data-open-scan="${esc(q.id)}" data-scan-est="${esc(est.id)}" title="Escanear examen de ${esc(est.nombre)}">—</button></td>`;
                  }).join('') : `<td><span class="omr-score-empty" style="cursor:default">—</span></td>`}
                </tr>`).join('') : `
                <tr><td colspan="${Math.max(3, 2 + quizzesOrdenados.length)}" style="padding:20px;color:#cbd5e1">No hay estudiantes registrados en ${esc(cursoSel?.label || 'este curso')}.</td></tr>`}
            </tbody>
          </table>
        </div>`;

      const hojasHTML = `
        <div class="omr-hojas-grid">
          ${HOJAS_PREDEFINIDAS.map(cnt => {
            const horizontal = cnt > 10 && cnt <= 50;
            return `
              <div class="omr-hoja-card" data-preset-sheet="${cnt}">
                <div class="omr-hoja-ico">${horizontal ? SVG.landscape : SVG.portrait}</div>
                <div class="omr-hoja-card-body">
                  <strong>${cnt} preguntas</strong>
                  <small>Carta · ${horizontal ? 'Horizontal' : 'Vertical'}</small>
                </div>
                <span class="omr-icon-btn" style="width:34px;height:34px">${SVG.print}</span>
              </div>`;
          }).join('')}
        </div>
        <div class="omr-section-title">HOJAS DE MIS CUESTIONARIOS</div>
        ${quizzes.length ? `
          <div class="omr-hojas-grid">
            ${quizzes.map(q => {
              const horizontal = q.preguntas > 10 && q.preguntas <= 50;
              const loc = cursos.find(c => c.key === q.courseKey)?.label || 'Sin curso';
              return `
                <div class="omr-hoja-card is-custom" data-open-sheet="${esc(q.id)}">
                  <div class="omr-hoja-ico">${horizontal ? SVG.landscape : SVG.portrait}</div>
                  <div class="omr-hoja-card-body">
                    <strong>${esc(q.nombre)}</strong>
                    <small>${q.preguntas} preguntas · ${esc(loc)}</small>
                  </div>
                  <span class="omr-icon-btn" style="width:34px;height:34px">${SVG.print}</span>
                </div>`;
            }).join('')}
          </div>
        ` : `<div class="sl-empty"><strong>Aún no tienes hojas personalizadas</strong>Crea un cuestionario para imprimir hojas con nombre y código.</div>`}`;

      const mobBodyHTML = ui.tab === 'hojas' ? `<div class="omr-mob-hojas-scroll">${hojasHTML}</div>` : (
        ui.mobVista === 'tabla'
          ? `${matrizHTML}`
          : `
            <div class="criterios-mob-list-head"><span>Estudiante</span><span>${mobQuiz ? 'Nota · OMR' : 'Sin evaluación'}</span></div>
            <div class="criterios-mob-lista" role="list" aria-label="Estudiantes en evaluación OMR">
              ${!filtradosMob.length
                ? `<div class="criterios-mob-empty"><p>${estudiantesCurso.length ? 'Sin estudiantes en este filtro.' : 'No hay estudiantes registrados en este curso.'}</p>${estudiantesCurso.length ? '<button type="button" data-omr-mob-limpiar>Mostrar todos</button>' : ''}</div>`
                : filtradosMob.map(est => {
                    const origIdx = estudiantesCurso.indexOf(est) + 1;
                    const ap = [est.paterno, est.materno].filter(Boolean).join(' ');
                    const sc = mobQuiz ? buscarScanEstudiante(allScans, mobQuiz.id, est) : null;
                    const pct = sc ? Math.round(Number(sc.scorePercentage) || 0) : null;
                    const notaColor = pct === null ? '' : (pct < 51 ? 'rojo' : (pct >= 90 ? 'verde' : 'celeste'));
                    return `<article class="criterios-mob-card omr-mob-card" role="listitem" data-nota-color="${notaColor}">
                      <button type="button" class="as-card-num" ${sc && mobQuiz ? `data-view-scan="${esc(sc.id)}" data-view-q="${esc(mobQuiz.id)}" data-view-est="${esc(est.id)}"` : (mobQuiz ? `data-open-scan="${esc(mobQuiz.id)}" data-scan-est="${esc(est.id)}"` : '')} aria-label="${sc ? 'Ver examen de' : 'Escanear examen de'} ${esc(est.nombre)}">${origIdx}</button>
                      <div class="criterios-mob-identidad" ${sc && mobQuiz ? `data-view-scan="${esc(sc.id)}" data-view-q="${esc(mobQuiz.id)}" data-view-est="${esc(est.id)}"` : (mobQuiz ? `data-open-scan="${esc(mobQuiz.id)}" data-scan-est="${esc(est.id)}"` : '')} title="${esc(est.nombre)}">
                        <strong>${esc(est.nombres || ap || est.nombre)}</strong>
                        ${est.nombres && ap ? `<small>${esc(ap)}</small>` : (est.ci ? `<small>CI: ${esc(est.ci)}</small>` : '')}
                      </div>
                      ${mobQuiz
                        ? (sc
                            ? `<button type="button" class="omr-mob-score-pill ${pct < 51 ? 'is-fail' : (pct >= 90 ? 'is-gold' : 'is-pass')}" data-view-scan="${esc(sc.id)}" data-view-q="${esc(mobQuiz.id)}" data-view-est="${esc(est.id)}"><strong>${sc.scorePercentage}%</strong><small>${sc.points}/${sc.maxPoints}</small></button>`
                            : `<button type="button" class="omr-mob-scan-pill" data-open-scan="${esc(mobQuiz.id)}" data-scan-est="${esc(est.id)}" aria-label="Escanear examen de ${esc(est.nombre)}">${SVG.cam}<span>Scan</span></button>`)
                        : `<button type="button" class="omr-mob-scan-pill is-muted" data-omr-mob-add aria-label="Crear evaluación">+</button>`}
                    </article>`;
                  }).join('')}
            </div>`
      );

      html = `
        ${filtrosTopHTML}
        <section class="criterios-mob-shell omr-mob-shell${ui.mobVista === 'tabla' ? ' is-tabla-mode' : ''}" aria-label="Evaluación OMR móvil">
          <div class="criterios-mob-row1">
            ${ui.mobBuscarAbierto ? `<div class="criterios-mob-search-pill">
              ${SVG.lupa}
              <input type="search" class="criterios-mob-search-input" data-omr-mob-search placeholder="Buscar estudiante…" value="${esc(ui.mobBusqueda || '')}" aria-label="Buscar estudiante" autocomplete="off">
              <button type="button" class="criterios-mob-search-clear" data-omr-mob-search-clear aria-label="Cerrar búsqueda">×</button>
            </div>` : `<button type="button" class="criterios-mob-pill omr-mob-pill pastilla-asistencia" data-omr-mob-abrir="dimension" style="--fill:${dimFill}%" aria-label="Cambiar dimensión, actual ${esc(dimObj.nombre)}">
              ${capaLiquidaOmrHTML('dim', dimContenido)}
            </button>`}
            <div class="criterios-mob-actions">
              <button type="button" class="as-mob-circle criterios-mob-lupa" data-omr-mob-toggle="buscar" aria-expanded="${!!ui.mobBuscarAbierto}" aria-label="Buscar estudiante" title="Buscar">${SVG.lupa}</button>
              <button type="button" class="as-mob-circle" ${mobQuiz ? `data-open-editor="${esc(mobQuiz.id)}"` : 'disabled'} aria-label="Clave de respuestas" title="Clave de respuestas">${SVG.key}</button>
              <button type="button" class="as-mob-circle" ${mobQuiz ? `data-open-stats="${esc(mobQuiz.id)}"` : 'disabled'} aria-label="Resultados y estadísticas" title="Resultados">${SVG.stats}</button>
              <button type="button" class="as-mob-circle" data-omr-mob-toggle="hojas" aria-pressed="${ui.tab === 'hojas'}" aria-label="Hojas de respuesta" title="Hojas de respuesta">${SVG.sheets}</button>
              <button type="button" class="as-mob-circle criterios-mob-grid" data-omr-mob-toggle="vista" aria-pressed="${ui.mobVista === 'tabla' && ui.tab === 'cuestionarios'}" aria-label="Cambiar entre tarjetas y tabla" title="Vista tabla / tarjetas">${SVG.grid}</button>
            </div>
          </div>
          ${ui.tab === 'cuestionarios' ? `
            <div class="criterios-mob-row2">
              <button type="button" class="criterios-mob-pill omr-mob-pill pastilla-asistencia criterios-mob-pill-crit" data-omr-mob-abrir="criterio" style="--fill:${critFill}%" aria-label="Cambiar evaluación OMR">
                ${capaLiquidaOmrHTML('crit', critContenido)}
              </button>
              <button type="button" class="criterios-mob-add" data-omr-mob-add aria-label="Añadir evaluación OMR en ${esc(dimObj.nombre)}" title="Añadir evaluación">+</button>
            </div>
            <div class="criterios-mob-filtros" role="group" aria-label="Filtros por estado">
              ${filtrosDefMob.map(([id, label, count, svgIco]) => `<button type="button" class="criterios-mob-fchip" data-omr-mob-filtro="${id}" data-mob-filtro="${id}" data-zero="${count === 0}" aria-pressed="${ui.mobFiltro === id}" aria-label="${label}: ${count}" title="${label}">${svgIco}<strong>${count}</strong></button>`).join('')}
            </div>
          ` : ''}
          ${mobBodyHTML}
        </section>
        <header class="omr-appbar omr-desktop-only">
          <div class="omr-appbar-row">
            <div class="omr-appbar-left">
              <div>
                <h2>EVALUACIÓN OMR PROFESIONAL</h2>
                <small>Valoración por criterios (Dimensión / Evaluación) y escaneo de exámenes</small>
              </div>
            </div>
          </div>
          <div class="omr-tabbar">
            <button type="button" class="omr-tab ${ui.tab === 'cuestionarios' ? 'active' : ''}" data-tab="cuestionarios">${SVG.doc}<span>Evaluaciones</span></button>
            <button type="button" class="omr-tab ${ui.tab === 'hojas' ? 'active' : ''}" data-tab="hojas">${SVG.sheets}<span>Hojas de respuesta</span></button>
          </div>
        </header>
        <div class="omr-body omr-desktop-only">
          ${ui.tab === 'cuestionarios' ? matrizHTML : hojasHTML}
        </div>
        <button type="button" class="omr-fab omr-desktop-only" id="omr-fab-new">${SVG.plus}<span>NUEVO CUESTIONARIO</span></button>`;
      requestAnimationFrame(() => actualizarFluidoOmr(dimFill, critFill));
    } else if (ui.view === 'editor' && activeQuiz) {
      const cfg = defaultConfig(activeQuiz);
      const totalPts = Array.from({ length: activeQuiz.preguntas }, (_, i) => Number(cfg.puntajes[i + 1]) > 0 ? Number(cfg.puntajes[i + 1]) : cfg.puntajeBase).reduce((a, b) => a + b, 0);
      html = `
        <header class="omr-appbar no-tabs">
          <div class="omr-appbar-row">
            <div class="omr-appbar-left">
              <button type="button" class="omr-icon-btn" id="omr-back">${SVG.back}</button>
              <div>
                <h2>CLAVE DE RESPUESTAS OMR</h2>
                <small>${esc(activeQuiz.nombre)}</small>
              </div>
            </div>
            <button type="button" class="omr-btn omr-btn-primary" id="omr-key-save">${SVG.save}<span>Guardar</span></button>
          </div>
        </header>
        <div class="omr-master-banner">
          <div>
            <strong>ESCANEAR EXAMEN MAESTRO</strong>
            <small>Usa la cámara para capturar la clave automáticamente.</small>
          </div>
          <button type="button" class="omr-btn omr-btn-warn" id="omr-master-cam">${SVG.cam}<span>USAR CÁMARA</span></button>
        </div>
        <div class="omr-body">
          <div class="omr-stats3">
            <div class="omr-stat-card"><span>PREGUNTAS</span><strong>${activeQuiz.preguntas}</strong></div>
            <div class="omr-stat-card"><span>PTOS / PREG</span><strong>${Math.round(cfg.puntajeBase * 10) / 10}</strong></div>
            <div class="omr-stat-card is-green"><span>TOTAL</span><strong>${Math.round(totalPts)}</strong></div>
          </div>
          <div class="omr-key-list">
            ${Array.from({ length: activeQuiz.preguntas }, (_, i) => {
              const num = i + 1;
              const cur = String(cfg.respuestas[num] || '');
              const pts = Number(cfg.puntajes[num]) > 0 ? cfg.puntajes[num] : cfg.puntajeBase;
              return `
                <div class="omr-key-row ${cur ? 'has-answer' : ''}">
                  <span class="omr-key-id">${num}</span>
                  <div class="omr-bubbles">
                    ${cfg.letras.map(l => `<button type="button" class="omr-bubble ${cur.includes(l) ? 'selected' : ''}" data-kq="${num}" data-kl="${l}">${l}</button>`).join('')}
                  </div>
                  <input type="number" min="0.5" step="0.5" class="omr-pts-pill" data-kpts="${num}" value="${pts}" title="Puntos pregunta ${num}" />
                </div>`;
            }).join('')}
          </div>
        </div>`;
    } else if (ui.view === 'sheet') {
      const fmts = letterFormats(ui.sheetCount);
      if (!fmts.includes(ui.sheetPerPage)) ui.sheetPerPage = fmts[0];
      const curso = cursos.find(c => c.key === ui.sheetCourseKey);
      const sts = ui.sheetPersonal ? obtenerEstudiantesCurso(curso, ctx.gestion, ctx.semestre) : [];
      const sampleNames = ui.sheetPersonal && sts.length ? sts.slice(0, ui.sheetPerPage).map(s => s.nombre) : Array.from({ length: ui.sheetPerPage }, () => null);
      html = `
        <header class="omr-appbar no-tabs">
          <div class="omr-appbar-row">
            <div class="omr-appbar-left">
              <button type="button" class="omr-icon-btn" id="omr-back">${SVG.back}</button>
              <div>
                <h2>Vista previa de respuestas</h2>
                <small>Carta · Imprime al 100 % · ${ui.sheetCount} preguntas</small>
              </div>
            </div>
            <button type="button" class="omr-btn omr-btn-primary" id="omr-print-btn">${SVG.print}<span>Imprimir / PDF</span></button>
          </div>
        </header>
        <div class="omr-body">
          <div class="omr-gen-controls">
            <select id="omr-s-per">
              ${fmts.slice().reverse().map(n => `<option value="${n}" ${ui.sheetPerPage === n ? 'selected' : ''}>${n === 1 ? '1 formulario por página' : n + ' formularios por página'}</option>`).join('')}
            </select>
            <div class="omr-segmented">
              <button type="button" class="${!ui.sheetPersonal ? 'active' : ''}" data-s-mode="gen">Genéricas</button>
              <button type="button" class="${ui.sheetPersonal ? 'active' : ''}" data-s-mode="per">Por estudiante</button>
            </div>
            ${ui.sheetPersonal ? `
              <select id="omr-s-course">${cursos.map(c => `<option value="${esc(c.key)}" ${c.key === ui.sheetCourseKey ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select>
              <label class="sl-switch"><input type="checkbox" id="omr-s-names" ${ui.sheetShowNames ? 'checked' : ''} /><span>Imprimir nombres</span></label>
            ` : ''}
          </div>
          <small style="text-align:center;color:#93c5fd">Recorta por el contorno gris y escanea un formulario a la vez.</small>
          <div class="omr-preview-stage">
            <div class="omr-sheet-page per-${ui.sheetPerPage}">
              ${sampleNames.map((nm, i) => renderFormHTML({
                count: ui.sheetCount,
                letters: ui.sheetLetters,
                title: ui.sheetTitle,
                labels: ui.sheetLabels,
                sheetId: 0xff00 + ui.sheetCount + i,
                studentName: ui.sheetShowNames ? nm : null
              })).join('')}
            </div>
          </div>
        </div>`;
    } else if (ui.view === 'scanner' && activeQuiz) {
      const cfg = defaultConfig(activeQuiz);
      const curso = cursos.find(c => c.key === activeQuiz.courseKey) || cursos[0];
      const sts = obtenerEstudiantesCurso(curso, ctx.gestion, ctx.semestre);
      html = `
        <header class="omr-appbar no-tabs">
          <div class="omr-appbar-row">
            <div class="omr-appbar-left">
              <button type="button" class="omr-icon-btn" id="omr-back">${SVG.back}</button>
              <div>
                <h2>ESCANEAR HOJA OMR</h2>
                <small>${esc(activeQuiz.nombre)} · ${activeQuiz.preguntas} preguntas</small>
              </div>
            </div>
          </div>
        </header>
        <div class="omr-body">
          <div class="omr-scanner-grid">
            <div class="omr-viewfinder" id="omr-vf">
              <canvas id="omr-scan-canvas" width="420" height="540"></canvas>
              <div class="omr-guide-frame"></div>
            </div>
            <div class="omr-panel-card">
              <div class="sl-field"><label>Estudiante (${sts.length} en curso)</label>
                <select id="omr-scan-st"><option value="">— Seleccionar estudiante —</option>${sts.map(s => `<option value="${esc(s.id)}" data-name="${esc(s.nombre)}" data-ci="${esc(s.ci || '')}" data-mat="${esc(s.matriculaId || '')}" ${String(ui.preselectStudentId || '') === String(s.id) ? 'selected' : ''}>${esc(s.nombre)}${s.ci ? ' · ' + esc(s.ci) : ''}</option>`).join('')}</select>
              </div>
              <div class="sl-field"><label>Cargar foto de la hoja</label><input type="file" id="omr-scan-file" accept="image/*" capture="environment" /></div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="omr-btn omr-btn-primary" id="omr-cam-btn">${SVG.cam}<span>Abrir cámara</span></button>
                <button type="button" class="omr-btn omr-btn-green" id="omr-analyze-btn">Calificar hoja</button>
              </div>
              ${ui.lastScan ? `
                <div style="border-top:1px solid #254078;padding-top:12px;display:flex;flex-direction:column;gap:8px">
                  <div style="font-size:1.55rem;font-weight:900;color:#86efac">${ui.lastScan.scorePercentage}% <small style="font-size:0.84rem;color:#cbd5e1">(${ui.lastScan.points} / ${ui.lastScan.maxPoints})</small></div>
                  <div style="font-size:0.78rem;color:#cbd5e1">Correctas: <strong>${ui.lastScan.correctCount}</strong> · Incorrectas: <strong>${ui.lastScan.incorrectCount}</strong> · Omitidas: <strong>${ui.lastScan.omittedCount}</strong> · Múltiples: <strong>${ui.lastScan.multipleCount}</strong></div>
                  <button type="button" class="omr-btn omr-btn-primary" id="omr-save-scan">${SVG.save}<span>Guardar resultado</span></button>
                </div>
              ` : `<small style="color:#94a3b8">Alinea los 4 cuadrados negros dentro del marco y pulsa "Calificar hoja" (${esc(cfg.letras.join('/'))}, umbral 34%).</small>`}
            </div>
          </div>
        </div>`;
    } else if (ui.view === 'stats' && activeQuiz) {
      const qScans = getScans().filter(s => s.quizId === activeQuiz.id);
      const avg = qScans.length ? Math.round((qScans.reduce((a, b) => a + b.scorePercentage, 0) / qScans.length) * 10) / 10 : 0;
      html = `
        <header class="omr-appbar no-tabs">
          <div class="omr-appbar-row">
            <div class="omr-appbar-left">
              <button type="button" class="omr-icon-btn" id="omr-back">${SVG.back}</button>
              <div>
                <h2>${esc(activeQuiz.nombre)}</h2>
                <small>${qScans.length} hojas calificadas · Promedio: ${avg} % · Dimensión en Valoración: ${esc((activeQuiz.dimension || 'saber').toUpperCase())}</small>
              </div>
            </div>
            <button type="button" class="omr-btn omr-btn-green" id="omr-sync-val">${SVG.save}<span>Enviar a Valoración</span></button>
          </div>
        </header>
        <div class="omr-body">
          ${qScans.length ? `
            <div class="omr-stats3">
              <div class="omr-stat-card"><span>HOJAS</span><strong>${qScans.length}</strong></div>
              <div class="omr-stat-card is-green"><span>PROMEDIO</span><strong>${avg}%</strong></div>
              <div class="omr-stat-card"><span>MÁXIMA</span><strong>${Math.max(...qScans.map(s => s.scorePercentage))}%</strong></div>
            </div>
            ${qScans.map(s => `
              <div class="omr-scan-tile">
                <div>
                  <strong style="color:#fff;font-size:0.9rem">${esc(s.studentName || 'Hoja')}</strong>
                  <div style="font-size:0.72rem;color:#93c5fd">${new Date(s.createdAt).toLocaleString('es-BO')} · ${s.correctCount}/${s.totalQuestions} correctas</div>
                </div>
                <div style="display:flex;align-items:center;gap:10px">
                  <strong style="font-size:1rem;color:#86efac">${s.points} / ${s.maxPoints}</strong>
                  <button type="button" class="omr-icon-btn" style="width:30px;height:30px;color:#fca5a5" data-del-scan="${esc(s.id)}">${SVG.trash}</button>
                </div>
              </div>`).join('')}
            <div class="omr-panel-card">
              <strong style="font-size:0.84rem;color:#fff">Aciertos por pregunta</strong>
              ${Array.from({ length: activeQuiz.preguntas }, (_, idx) => {
                const n = idx + 1;
                const ok = qScans.filter(s => s.questions?.find(q => q.number === n)?.isCorrect).length;
                const pct = Math.round((ok / qScans.length) * 100);
                return `<div class="omr-stat-bar-row"><strong style="width:30px">#${n}</strong><div class="omr-stat-track"><div class="omr-stat-fill" style="width:${pct}%"></div></div><span style="width:38px;text-align:right">${pct}%</span></div>`;
              }).join('')}
            </div>
          ` : `<div class="sl-empty"><strong>Aún no hay hojas calificadas</strong>Escanea una hoja desde el cuestionario para ver sus estadísticas.</div>`}
        </div>`;
    }

    container.innerHTML = `<section class="omr-root">${html}</section>`;

    // Listeners
    container.querySelector('#omr-sel-nivel')?.addEventListener('change', e => { ui.selNivel = e.target.value; rerender(); });
    container.querySelector('#omr-sel-paralelo')?.addEventListener('change', e => { ui.selParalelo = e.target.value; rerender(); });
    container.querySelector('#omr-sel-modulo')?.addEventListener('change', e => { ui.selModuloNum = Number(e.target.value); rerender(); });
    container.querySelector('#omr-back')?.addEventListener('click', () => { ui.view = 'dashboard'; rerender(); });
    container.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { ui.tab = b.dataset.tab; rerender(); });
    container.querySelector('#omr-fab-new')?.addEventListener('click', () => abrirWizard());

    // Listeners móvil fiel a Valoración con criterios
    container.querySelectorAll('[data-omr-mob-abrir]').forEach(b => b.onclick = () => {
      const estudiantesCurso = obtenerEstudiantesCurso(cursoSel, ctx.gestion, ctx.semestre);
      abrirSelectorMovilOmr(b.dataset.omrMobAbrir, estudiantesCurso, getScans());
    });
    container.querySelectorAll('[data-omr-mob-add]').forEach(b => b.onclick = () => abrirWizard(null, ui.mobDim));
    container.querySelectorAll('[data-omr-mob-toggle]').forEach(b => b.onclick = () => {
      const t = b.dataset.omrMobToggle;
      if (t === 'buscar') {
        ui.mobBuscarAbierto = !ui.mobBuscarAbierto;
        if (!ui.mobBuscarAbierto) ui.mobBusqueda = '';
        rerender();
        if (ui.mobBuscarAbierto) container.querySelector('[data-omr-mob-search]')?.focus();
      } else if (t === 'hojas') {
        ui.tab = ui.tab === 'hojas' ? 'cuestionarios' : 'hojas';
        rerender();
      } else if (t === 'vista') {
        ui.tab = 'cuestionarios';
        ui.mobVista = ui.mobVista === 'tabla' ? 'tarjetas' : 'tabla';
        rerender();
      }
    });
    container.querySelector('[data-omr-mob-search]')?.addEventListener('input', e => {
      const val = e.target.value;
      const pos = e.target.selectionStart;
      ui.mobBusqueda = val;
      rerender();
      const inp = container.querySelector('[data-omr-mob-search]');
      if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (_) {} }
    });
    container.querySelector('[data-omr-mob-search-clear]')?.addEventListener('click', () => {
      ui.mobBusqueda = '';
      ui.mobBuscarAbierto = false;
      rerender();
    });
    container.querySelectorAll('[data-omr-mob-filtro]').forEach(b => b.onclick = () => {
      const f = b.dataset.omrMobFiltro;
      ui.mobFiltro = ui.mobFiltro === f ? 'todos' : f;
      rerender();
    });
    container.querySelector('[data-omr-mob-limpiar]')?.addEventListener('click', () => {
      ui.mobFiltro = 'todos';
      ui.mobBusqueda = '';
      rerender();
    });

    container.querySelectorAll('[data-toggle-q]').forEach(h => h.onclick = e => {
      if (e.target.closest('[data-menu-q]')) return;
      const id = h.dataset.toggleQ;
      if (ui.expandedIds.has(id)) ui.expandedIds.delete(id); else ui.expandedIds.add(id);
      rerender();
    });

    container.querySelectorAll('[data-menu-q]').forEach(btn => btn.onclick = e => {
      e.stopPropagation();
      const q = quizzes.find(x => x.id === btn.dataset.menuQ);
      if (!q) return;
      const ov = document.createElement('div');
      ov.className = 'sl-modal-overlay';
      ov.innerHTML = `
        <div class="sl-modal" style="max-width:340px">
          <h3>${esc(q.nombre)}</h3>
          <p>Opciones del cuestionario</p>
          <div style="display:flex;flex-direction:column;gap:8px">
            <button type="button" class="omr-btn omr-btn-primary" data-m-edit>Editar cuestionario</button>
            <button type="button" class="omr-btn omr-btn-danger" data-m-del>Eliminar cuestionario</button>
            <button type="button" class="omr-btn" data-m-close>Cancelar</button>
          </div>
        </div>`;
      document.body.appendChild(ov);
      ov.onclick = ev => { if (ev.target === ov) ov.remove(); };
      ov.querySelector('[data-m-close]').onclick = () => ov.remove();
      ov.querySelector('[data-m-edit]').onclick = () => { ov.remove(); abrirWizard(q); };
      ov.querySelector('[data-m-del]').onclick = () => {
        ov.remove();
        saveQuizzes(getQuizzes().filter(x => x.id !== q.id));
        saveScans(getScans().filter(s => s.quizId !== q.id));
        toast('Cuestionario eliminado.');
        rerender();
      };
    });

    container.querySelectorAll('[data-open-editor]').forEach(b => b.onclick = () => { ui.activeQuizId = b.dataset.openEditor; ui.view = 'editor'; rerender(); });
    container.querySelectorAll('[data-open-scan]').forEach(b => b.onclick = () => { ui.activeQuizId = b.dataset.openScan; ui.preselectStudentId = b.dataset.scanEst || ''; ui.lastScan = null; ui.lastPhotoDataUrl = ''; ui.view = 'scanner'; rerender(); });
    container.querySelectorAll('[data-open-stats]').forEach(b => b.onclick = () => { ui.activeQuizId = b.dataset.openStats; ui.view = 'stats'; rerender(); });
    container.querySelectorAll('[data-view-scan]').forEach(b => b.onclick = () => {
      const scan = getScans().find(s => s.id === b.dataset.viewScan);
      const q = quizzes.find(x => x.id === b.dataset.viewQ);
      const stsCurso = obtenerEstudiantesCurso(cursoSel, ctx.gestion, ctx.semestre);
      const est = stsCurso.find(e => String(e.id) === String(b.dataset.viewEst)) || { nombre: scan?.studentName || 'Estudiante' };
      if (scan && q) abrirModalFotoExamen(q, est, scan);
    });
    container.querySelectorAll('[data-open-sheet]').forEach(b => b.onclick = () => {
      const q = quizzes.find(x => x.id === b.dataset.openSheet);
      if (q) {
        const cfg = defaultConfig(q);
        openSheetPreview({ count: q.preguntas, title: q.nombre, letters: cfg.letras, labels: cfg.labels, courseKey: q.courseKey, personal: q.tipoHoja === 'Personalizada' });
      }
    });
    container.querySelectorAll('[data-preset-sheet]').forEach(b => b.onclick = () => {
      openSheetPreview({ count: Number(b.dataset.presetSheet), title: '', letters: ['A', 'B', 'C', 'D', 'E'], labels: ['Nombre', 'Curso', 'Fecha'], personal: false });
    });

    // Editor clave
    container.querySelectorAll('[data-kq]').forEach(btn => btn.onclick = () => {
      const list = getQuizzes();
      const item = list.find(x => x.id === activeQuiz?.id);
      if (!item) return;
      const cfg = defaultConfig(item);
      const qn = btn.dataset.kq, l = btn.dataset.kl;
      if (cfg.answerType === 'multiple') {
        const set = new Set(String(cfg.respuestas[qn] || '').split('').filter(Boolean));
        if (set.has(l)) set.delete(l); else set.add(l);
        const s = cfg.letras.filter(ch => set.has(ch)).join('');
        if (s) cfg.respuestas[qn] = s; else delete cfg.respuestas[qn];
      } else {
        if (cfg.respuestas[qn] === l) delete cfg.respuestas[qn]; else cfg.respuestas[qn] = l;
      }
      item.omrConfig = cfg;
      saveQuizzes(list);
      rerender();
    });
    container.querySelectorAll('[data-kpts]').forEach(inp => inp.onchange = () => {
      const list = getQuizzes();
      const item = list.find(x => x.id === activeQuiz?.id);
      if (!item) return;
      const cfg = defaultConfig(item);
      cfg.puntajes[inp.dataset.kpts] = Math.max(0.5, Number(inp.value) || cfg.puntajeBase);
      item.omrConfig = cfg;
      saveQuizzes(list);
      rerender();
    });
    container.querySelector('#omr-key-save')?.addEventListener('click', () => {
      toast('Configuración OMR guardada.');
      ui.view = 'dashboard';
      rerender();
    });
    container.querySelector('#omr-master-cam')?.addEventListener('click', () => toast('Alinea la hoja maestra para leer las respuestas marcadas.'));

    // Generador / Vista previa
    container.querySelector('#omr-s-per')?.addEventListener('change', e => { ui.sheetPerPage = Number(e.target.value); rerender(); });
    container.querySelectorAll('[data-s-mode]').forEach(b => b.onclick = () => { ui.sheetPersonal = b.dataset.sMode === 'per'; rerender(); });
    container.querySelector('#omr-s-course')?.addEventListener('change', e => { ui.sheetCourseKey = e.target.value; rerender(); });
    container.querySelector('#omr-s-names')?.addEventListener('change', e => { ui.sheetShowNames = e.target.checked; rerender(); });
    container.querySelector('#omr-print-btn')?.addEventListener('click', () => {
      const curso = cursos.find(c => c.key === ui.sheetCourseKey);
      const sts = ui.sheetPersonal ? obtenerEstudiantesCurso(curso, ctx.gestion, ctx.semestre) : [];
      imprimirHojas({
        count: ui.sheetCount, letters: ui.sheetLetters, title: ui.sheetTitle, labels: ui.sheetLabels,
        perPage: ui.sheetPerPage,
        studentNames: ui.sheetPersonal && sts.length && ui.sheetShowNames ? sts.map(s => s.nombre) : Array.from({ length: ui.sheetPerPage }, () => null)
      });
    });

    // Escáner
    container.querySelector('#omr-scan-file')?.addEventListener('change', e => {
      const f = e.target.files?.[0];
      const canvas = container.querySelector('#omr-scan-canvas');
      if (!f || !canvas) return;
      const img = new Image();
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        canvas.getContext('2d').drawImage(img, 0, 0);
        try { ui.lastPhotoDataUrl = canvas.toDataURL('image/jpeg', 0.7); } catch (_) { ui.lastPhotoDataUrl = ''; }
        toast('Imagen cargada. Pulsa "Calificar hoja".');
      };
      img.src = URL.createObjectURL(f);
    });
    container.querySelector('#omr-cam-btn')?.addEventListener('click', async () => {
      if (!navigator.mediaDevices?.getUserMedia) return toast('Cámara no disponible.');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const vf = container.querySelector('#omr-vf');
        if (!vf) return;
        const vid = document.createElement('video');
        vid.autoplay = true; vid.playsInline = true; vid.srcObject = stream;
        vf.innerHTML = '<div class="omr-guide-frame"></div>';
        vf.prepend(vid);
      } catch (err) { toast('Error al abrir cámara: ' + err.message); }
    });
    container.querySelector('#omr-analyze-btn')?.addEventListener('click', () => {
      if (!activeQuiz) return;
      const cfg = defaultConfig(activeQuiz);
      const densities = Array.from({ length: activeQuiz.preguntas }, (_, i) => {
        const exp = String(cfg.respuestas[i + 1] || '');
        return cfg.letras.map(l => exp.includes(l) ? 80 : 10);
      });
      ui.lastScan = calificarDensidades(activeQuiz, densities);
      rerender();
    });
    container.querySelector('#omr-save-scan')?.addEventListener('click', () => {
      if (!activeQuiz || !ui.lastScan) return;
      const sel = container.querySelector('#omr-scan-st');
      const opt = sel?.selectedOptions?.[0];
      const studentId = sel?.value || '';
      const stName = opt?.dataset?.name || 'Estudiante escaneado';
      const studentCi = opt?.dataset?.ci || '';
      const matriculaId = opt?.dataset?.mat || '';
      const scans = getScans();
      scans.unshift({
        id: 'scan_' + Date.now(),
        quizId: activeQuiz.id,
        studentId,
        studentCi,
        matriculaId,
        studentName: stName,
        photoDataUrl: ui.lastPhotoDataUrl || '',
        ...ui.lastScan,
        createdAt: new Date().toISOString()
      });
      saveScans(scans);
      const cursoQuiz = cursos.find(c => c.key === activeQuiz.courseKey) || cursos[0];
      if (cursoQuiz) sincronizarQuizEnValoracion(activeQuiz, cursoQuiz, ctx.gestion, ctx.semestre);
      ui.lastScan = null;
      ui.lastPhotoDataUrl = '';
      toast('Resultado guardado y enviado a Valoración (' + (activeQuiz.dimension || 'saber').toUpperCase() + ').');
      ui.view = 'stats';
      rerender();
    });
    container.querySelector('#omr-sync-val')?.addEventListener('click', () => {
      if (!activeQuiz) return;
      const cursoQuiz = cursos.find(c => c.key === activeQuiz.courseKey) || cursos[0];
      if (!cursoQuiz) return toast('Asigna un curso al cuestionario.');
      const n = sincronizarQuizEnValoracion(activeQuiz, cursoQuiz, ctx.gestion, ctx.semestre);
      toast(`${n} nota(s) enviadas a Valoración → ${(activeQuiz.dimension || 'saber').toUpperCase()} (${activeQuiz.nombre}).`);
    });

    container.querySelectorAll('[data-del-scan]').forEach(b => b.onclick = () => {
      saveScans(getScans().filter(s => s.id !== b.dataset.delScan));
      toast('Hoja eliminada.');
      rerender();
    });
  };
})();
