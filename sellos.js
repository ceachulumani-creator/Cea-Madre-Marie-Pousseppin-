/* ==========================================================================
   SELLOS DIGITALES Y FÍSICOS — CEA MADRE MARIE POUSSEPÍN
   Layout exacto de SelloFisicoHubScreen (Flutter) en móvil + planilla
   estilo Valoración en escritorio, con estética Deep-Navy Lexend de la web.
   100% responsivo automático (sin botón manual de cambio de modo).
   ========================================================================== */
(function () {
  'use strict';

  const LS_CONFIG = 'cea_sellos_config_v1';
  const LS_FISICOS = 'cea_sellos_fisicos_v1';
  const LS_ASIS_STAMPS = 'cea_sellos_asis_v1';

  const ICONOS_SELLO = [
    { key: 'watch_later_outlined', label: 'Puntualidad', svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' },
    { key: 'checkroom_outlined', label: 'Uniforme', svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>' },
    { key: 'inventory_2_outlined', label: 'Material', svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8m-9 4h4"/></svg>' },
    { key: 'psychology_outlined', label: 'Participación', svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6m-5 3h4M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.2 1 2h6c0-.8.3-1.5 1-2A7 7 0 0 0 12 2z"/></svg>' },
    { key: 'menu_book_outlined', label: 'Cuaderno', svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>' },
    { key: 'star_outline', label: 'Destacado', svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' },
    { key: 'verified_outlined', label: 'Verificado', svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>' },
    { key: 'edit_note_outlined', label: 'Tarea', svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>' },
    { key: 'lightbulb_outlined', label: 'Idea', svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.2 1 2h6c0-.8.3-1.5 1-2A7 7 0 0 0 12 2z"/></svg>' },
    { key: 'groups_outlined', label: 'Trabajo grupal', svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>' }
  ];

  const DIMENSIONES = [
    { id: 'ser', nombre: 'SER', puntos: 10 },
    { id: 'saber', nombre: 'SABER', puntos: 30 },
    { id: 'hacer', nombre: 'HACER', puntos: 40 },
    { id: 'decidir', nombre: 'DECIDIR', puntos: 10 }
  ];

  const DEFAULT_SLOTS = [
    { slotIndex: 0, nombre: 'Puntualidad', icono: 'watch_later_outlined', emoji: '⏰', activo: true, isEmoji: false, dimension: 'ser' },
    { slotIndex: 1, nombre: 'Uniforme', icono: 'checkroom_outlined', emoji: '👔', activo: true, isEmoji: false, dimension: 'ser' },
    { slotIndex: 2, nombre: 'Material', icono: 'inventory_2_outlined', emoji: '🎒', activo: true, isEmoji: false, dimension: 'hacer' },
    { slotIndex: 3, nombre: 'Participación', icono: 'psychology_outlined', emoji: '💡', activo: true, isEmoji: false, dimension: 'decidir' }
  ];

  const SVG = {
    back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    school: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 10-10-5L2 10l10 5 10-5Z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    module: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    grid: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>',
    edit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>',
    save: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/></svg>',
    down: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>',
    up: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.1 13.8-3.1-1.7-3.1 1.7.6-3.5-2.5-2.4 3.5-.5L12 6.2l1.5 3.2 3.5.5-2.5 2.4.6 3.5z"/></svg>',
    pending: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6a2 2 0 0 1 2 2v14H7V6a2 2 0 0 1 2-2z"/><path d="M9 4V2h6v2"/><circle cx="15" cy="15" r="3"/><path d="M15 13.7V15l1 .8"/></svg>',
    stamp: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20h14M6 16h12v2H6zM10 16v-4a2 2 0 1 1 4 0v4"/></svg>',
    gear: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
    check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>'
  };

  function esc(v) {
    return String(v ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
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

  function guardarLS(key, value) {
    try {
      if (typeof window.lsSet === 'function') window.lsSet(key, value);
      else localStorage.setItem(key, JSON.stringify(value));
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

  function iconoParaSlot(slot) {
    if (slot?.isEmoji && slot?.emoji) {
      return `<span class="sgd-emoji-ico" aria-hidden="true">${esc(slot.emoji)}</span>`;
    }
    const found = ICONOS_SELLO.find(i => i.key === slot?.icono);
    return found ? found.svg : ICONOS_SELLO[0].svg;
  }

  function getConfig() {
    const saved = leerLS(LS_CONFIG, null);
    if (!saved || typeof saved !== 'object') {
      return {
        digitalesEnAsistencia: true,
        sealCalculationMode: 'referent',
        sealFixedGoal: 10,
        slots: DEFAULT_SLOTS.map(s => ({ ...s }))
      };
    }
    const slots = Array.isArray(saved.slots)
      ? saved.slots.map((s, idx) => ({
          slotIndex: idx,
          nombre: String(s?.nombre || DEFAULT_SLOTS[idx]?.nombre || `Sello ${idx + 1}`).trim() || `Sello ${idx + 1}`,
          icono: s?.icono || DEFAULT_SLOTS[idx]?.icono || ICONOS_SELLO[0].key,
          emoji: s?.emoji || '',
          activo: s?.activo !== false,
          isEmoji: Boolean(s?.isEmoji && s?.emoji),
          dimension: DIMENSIONES.some(d => d.id === s?.dimension) ? s.dimension : (DEFAULT_SLOTS[idx]?.dimension || 'ser')
        }))
      : DEFAULT_SLOTS.map(s => ({ ...s }));
    return {
      digitalesEnAsistencia: saved.digitalesEnAsistencia !== false,
      sealCalculationMode: saved.sealCalculationMode === 'fixed' ? 'fixed' : 'referent',
      sealFixedGoal: Math.max(1, Number(saved.sealFixedGoal) || 10),
      slots
    };
  }

  function saveConfig(cfg) {
    guardarLS(LS_CONFIG, cfg);
    try { window.dispatchEvent(new CustomEvent('cea-sellos-config-changed', { detail: cfg })); } catch (_) {}
  }

  function getAsisStore() {
    const d = leerLS(LS_ASIS_STAMPS, {});
    return d && typeof d === 'object' ? d : {};
  }

  function smartDefaultsForEstado(estado) {
    const slots = getConfig().slots;
    if (estado === 'P') {
      return slots.map((sl, i) => {
        const nom = String(sl?.nombre || '').trim().toLowerCase();
        return nom === 'puntualidad' || (i === 0 && !slots.some(x => String(x?.nombre || '').trim().toLowerCase() === 'puntualidad'));
      });
    }
    return slots.map(() => false);
  }

  function getStampsForRecord(courseKey, dateIso, studentId) {
    const rec = getAsisStore()?.[courseKey]?.[dateIso]?.[String(studentId)];
    if (!Array.isArray(rec) || !rec.length) return null;
    const len = Math.max(getConfig().slots.length || 4, rec.length);
    return Array.from({ length: len }, (_, i) => Boolean(rec[i]));
  }

  function setStampsForRecord(courseKey, dateIso, studentId, arr) {
    const store = getAsisStore();
    if (!store[courseKey]) store[courseKey] = {};
    if (!store[courseKey][dateIso]) store[courseKey][dateIso] = {};
    const len = Math.max(getConfig().slots.length || 4, Array.isArray(arr) ? arr.length : 0);
    store[courseKey][dateIso][String(studentId)] = Array.from({ length: len }, (_, i) => Boolean(arr?.[i]));
    guardarLS(LS_ASIS_STAMPS, store);
  }

  function applySmartDefaults(courseKey, dateIso, studentId, estado) {
    setStampsForRecord(courseKey, dateIso, studentId, smartDefaultsForEstado(estado));
  }

  function getFisicosStore() {
    const d = leerLS(LS_FISICOS, null);
    if (!d || typeof d !== 'object') return { evaluations: [], counts: {} };
    return {
      evaluations: Array.isArray(d.evaluations) ? d.evaluations : [],
      counts: d.counts && typeof d.counts === 'object' ? d.counts : {}
    };
  }

  function saveFisicosStore(store) {
    guardarLS(LS_FISICOS, store);
  }

  function calcularNotasDigitales(courseKey, students) {
    const cfg = getConfig();
    const activeSlots = cfg.slots.filter(s => s.activo).map(s => s.slotIndex);
    if (!activeSlots.length) return { notas: {}, conteos: {}, maxRef: 0, sesiones: 0 };
    const courseData = getAsisStore()?.[courseKey] || {};
    const fechas = Object.keys(courseData);
    const conteos = {};
    students.forEach(st => {
      let total = 0;
      fechas.forEach(f => {
        const rec = courseData[f]?.[String(st.id)];
        if (!Array.isArray(rec)) return;
        activeSlots.forEach(idx => { if (rec[idx]) total++; });
      });
      conteos[st.id] = total;
    });
    const maxFound = Object.values(conteos).reduce((m, v) => (v > m ? v : m), 0);
    const maxRef = cfg.sealCalculationMode === 'fixed' ? cfg.sealFixedGoal : maxFound;
    const notas = {};
    students.forEach(st => {
      notas[st.id] = maxRef <= 0 ? 0 : Math.min(100, Math.max(0, Math.round((conteos[st.id] / maxRef) * 100)));
    });
    return { notas, conteos, maxRef, sesiones: fechas.length };
  }

  function scoreClass(score) {
    if (!score || score <= 0) return 'sl-score-zero';
    if (score < 51) return 'sl-score-low';
    if (score >= 100) return 'sl-score-gold';
    return 'sl-score-ok';
  }

  function dimLabel(id) {
    return (DIMENSIONES.find(d => d.id === id)?.nombre || id || 'SER').toUpperCase();
  }

  const NIVEL_ACCENTS = ['#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4'];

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
      carrera: c.carrera || c.areaKey || 'Carrera',
      nivel: c.nivel || 'Nivel',
      paralelo: c.paralelo || 'A',
      moduloLabel: c.moduloNombre || c.moduloCodigo || `Módulo ${idx + 1}`,
      moduloNum: Number(String(c.moduloCodigo || '').replace(/\D+/g, '')) || ((idx % 4) + 1),
      key: `${c.areaKey || 'curso'}|${c.nivel || ''}|${c.paralelo || 'A'}|${c.moduloCodigo || c.moduloNombre || idx}`
    }));
  }

  // Puente compartido con Valoración y padrón real de estudiantes (idéntico a Asistencia)
  function claveValoracion(curso, gestion, semestre) {
    return [
      curso?.areaKey || '',
      curso?.nivel || '',
      curso?.moduloCodigo || '',
      gestion || curso?.gestion || '',
      semestre || curso?.semestre || '',
      curso?.paralelo || 'A'
    ].join('|');
  }

  function publicarCriterioExterno(curso, gestion, semestre, sourceId, payload) {
    if (!curso || !sourceId) return;
    const clave = claveValoracion(curso, gestion, semestre);
    const all = leerLS('cea_criterios_externos_sync', {}) || {};
    if (!all[clave]) all[clave] = {};
    all[clave][sourceId] = {
      ...payload,
      sourceId,
      fechaSync: Date.now()
    };
    guardarLS('cea_criterios_externos_sync', all);
    try {
      window.dispatchEvent(new CustomEvent('cea-criterios-externos-actualizados', { detail: { clave, sourceId, ...payload } }));
    } catch (_) {}
  }

  function eliminarCriterioExterno(curso, gestion, semestre, sourceId) {
    if (!curso || !sourceId) return;
    const clave = claveValoracion(curso, gestion, semestre);
    const all = leerLS('cea_criterios_externos_sync', {}) || {};
    if (all[clave]?.[sourceId]) {
      delete all[clave][sourceId];
      guardarLS('cea_criterios_externos_sync', all);
    }
  }

  function obtenerEstudiantesCurso(curso, gestion, semestre) {
    if (!curso) return [];
    const g = gestion || curso.gestion || '';
    const s = semestre || curso.semestre || '';
    let lista = [];
    try {
      if (typeof window.obtenerEstudiantesParaCurso === 'function') {
        lista = window.obtenerEstudiantesParaCurso(curso.areaKey, curso.nivel, curso.paralelo || 'A', g, s) || [];
      }
    } catch (_) {}
    if (!lista.length) {
      try {
        const regs = leerLS('cea_calificaciones_registros', []) || [];
        const dets = leerLS('cea_calificaciones_detalles', []) || [];
        const reg = regs.find(r => r.areaKey === curso.areaKey && r.nivel === curso.nivel && (r.paralelo || 'A') === (curso.paralelo || 'A'));
        if (reg) lista = dets.filter(d => String(d.registroId) === String(reg.id));
      } catch (_) {}
    }
    if (!lista.length) {
      const cached = leerLS('cea_asistencia_cache_v1', null)?.datos;
      if (cached && typeof cached === 'object') {
        const mk = Object.keys(cached).find(k => k.includes(curso.areaKey) && k.includes(curso.nivel));
        if (mk && Array.isArray(cached[mk]?.alumnos)) lista = cached[mk].alumnos;
      }
    }
    return lista.map((e, i) => {
      const apellidos = [e.paterno, e.materno].filter(Boolean).join(' ').trim();
      const nombres = String(e.nombres || '').trim();
      const full = e.nombreCompleto || [apellidos, nombres].filter(Boolean).join(' ').trim() || e.nombre || `Estudiante ${i + 1}`;
      let nomFinal = nombres;
      let apeFinal = apellidos;
      if ((!nomFinal || !apeFinal) && full) {
        const partes = full.trim().split(/\s+/);
        if (partes.length >= 3) { apeFinal = partes.slice(0, 2).join(' '); nomFinal = partes.slice(2).join(' '); }
        else if (partes.length === 2) { apeFinal = partes[0]; nomFinal = partes[1]; }
      }
      return {
        id: String(e.matriculaId || e.id || e.ci || (i + 1)),
        matriculaId: e.matriculaId ? String(e.matriculaId) : '',
        ci: e.ci ? String(e.ci) : '',
        nombres: nomFinal || full,
        apellidos: apeFinal || '',
        nombre: full,
        nivel: curso.nivel
      };
    }).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  window.ceaSyncValoracion = {
    claveValoracion,
    publicar: publicarCriterioExterno,
    eliminar: eliminarCriterioExterno,
    obtenerEstudiantes: obtenerEstudiantesCurso
  };

  function abrirConfigDigitalesModal(opciones = {}) {
    document.querySelector('dialog.criterios-sellos-cfg-modal')?.remove();
    const dlg = document.createElement('dialog');
    dlg.className = 'criterios-dialog criterios-sellos-modal criterios-sellos-cfg-modal';
    const render = () => {
      const cfg = getConfig();
      dlg.innerHTML = `
        <div class="sl-modal-head">
          <div>
            <h3>Sellos digitales</h3>
            <p>Configura los sellos que aparecen al tomar asistencia.</p>
          </div>
          <button type="button" class="criterios-mob-search-clear" data-close aria-label="Cerrar">${SVG.close}</button>
        </div>
        <div class="criterios-sellos-modal-body sl-digital-wrap" style="padding:0">
          <div class="sl-enable-banner">
            <div>
              <strong>Habilitar Sellos Digitales en Asistencia</strong>
              <small>Cuando está activo, los sellos aparecen debajo de cada estudiante al tomar lista en Asistencia.</small>
            </div>
            <label class="sl-switch">
              <input type="checkbox" data-dlg-asis ${cfg.digitalesEnAsistencia ? 'checked' : ''} />
              <span>${cfg.digitalesEnAsistencia ? 'Activo' : 'Inactivo'}</span>
            </label>
          </div>
          <div class="criterios-mob-sellos-calc">
            <div class="sl-field"><label>Cálculo automático</label>
              <select data-dlg-calc-mode>
                <option value="referent" ${cfg.sealCalculationMode === 'referent' ? 'selected' : ''}>Referente (el mejor = 100%)</option>
                <option value="fixed" ${cfg.sealCalculationMode === 'fixed' ? 'selected' : ''}>Meta fija de sellos</option>
              </select>
            </div>
            <div class="sl-field"><label>Meta fija</label><input type="number" data-dlg-calc-goal min="1" max="500" value="${cfg.sealFixedGoal}" ${cfg.sealCalculationMode === 'fixed' ? '' : 'disabled'} /></div>
            <button type="button" class="sl-btn sl-btn-primary" data-dlg-save-calc>Guardar cálculo</button>
          </div>
          <div class="sl-slots-grid" style="grid-template-columns:1fr">
            ${cfg.slots.map((slot, i) => `
              <div class="sl-slot-card ${slot.activo ? '' : 'inactive'}">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div style="display:flex;align-items:center;gap:8px">
                    <span class="sl-slot-svg">${iconoParaSlot(slot)}</span>
                    <span class="sl-dim-badge sl-dim-${esc(slot.dimension)}">${dimLabel(slot.dimension)}</span>
                  </div>
                  <label class="sl-switch"><input type="checkbox" data-dlg-slot-active="${i}" ${slot.activo ? 'checked' : ''} /></label>
                </div>
                <div class="sl-field"><label>Nombre</label><input type="text" data-dlg-slot-name="${i}" value="${esc(slot.nombre)}" /></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                  <div class="sl-field"><label>Ícono</label><select data-dlg-slot-icon="${i}">${ICONOS_SELLO.map(ic => `<option value="${ic.key}" ${slot.icono === ic.key ? 'selected' : ''}>${ic.label}</option>`).join('')}</select></div>
                  <div class="sl-field"><label>Dimensión</label><select data-dlg-slot-dim="${i}">${DIMENSIONES.map(d => `<option value="${d.id}" ${slot.dimension === d.id ? 'selected' : ''}>${d.nombre}</option>`).join('')}</select></div>
                </div>
              </div>`).join('')}
          </div>
        </div>
        <div class="sl-modal-actions">
          <button type="button" class="sl-btn" data-close>Cerrar</button>
          <button type="button" class="sl-btn sl-btn-primary" data-dlg-save-slots>${SVG.save}<span>Guardar sellos digitales</span></button>
        </div>`;
      dlg.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => dlg.close(); });
      dlg.querySelector('[data-dlg-asis]')?.addEventListener('change', e => {
        window.ceaSellos.setDigitalesEnAsistencia(e.target.checked);
        toast(e.target.checked ? 'Sellos digitales activados en Asistencia.' : 'Sellos digitales desactivados en Asistencia.');
        opciones?.onChange?.();
        render();
      });
      dlg.querySelector('[data-dlg-calc-mode]')?.addEventListener('change', e => {
        const g = dlg.querySelector('[data-dlg-calc-goal]');
        if (g) g.disabled = e.target.value !== 'fixed';
      });
      dlg.querySelector('[data-dlg-save-calc]')?.addEventListener('click', () => {
        const next = getConfig();
        next.sealCalculationMode = dlg.querySelector('[data-dlg-calc-mode]').value === 'fixed' ? 'fixed' : 'referent';
        next.sealFixedGoal = Math.max(1, Number(dlg.querySelector('[data-dlg-calc-goal]').value) || 10);
        saveConfig(next);
        toast('Cálculo automático guardado.');
        opciones?.onChange?.();
        render();
      });
      dlg.querySelectorAll('[data-dlg-slot-active]').forEach(chk => chk.addEventListener('change', e => {
        e.target.closest('.sl-slot-card')?.classList.toggle('inactive', !e.target.checked);
      }));
      dlg.querySelector('[data-dlg-save-slots]')?.addEventListener('click', () => {
        const next = getConfig();
        next.slots = next.slots.map((s, i) => {
          const iconKey = dlg.querySelector(`[data-dlg-slot-icon="${i}"]`)?.value || s.icono;
          const found = ICONOS_SELLO.find(ic => ic.key === iconKey);
          return {
            ...s,
            activo: Boolean(dlg.querySelector(`[data-dlg-slot-active="${i}"]`)?.checked),
            nombre: (dlg.querySelector(`[data-dlg-slot-name="${i}"]`)?.value || s.nombre).trim() || s.nombre,
            icono: iconKey,
            emoji: found ? found.emoji : s.emoji,
            dimension: dlg.querySelector(`[data-dlg-slot-dim="${i}"]`)?.value || s.dimension
          };
        });
        saveConfig(next);
        toast('Sellos digitales guardados.');
        opciones?.onChange?.();
        render();
      });
    };
    render();
    dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
    dlg.addEventListener('close', () => dlg.remove());
    document.body.appendChild(dlg);
    if (typeof window.mostrarDialogoAcademico === 'function') window.mostrarDialogoAcademico(dlg);
    else dlg.showModal();
  }

  function abrirModalSelloDigital(existingSlot = null, onSave = null) {
    document.querySelector('dialog.sgd-modal-dlg')?.remove();
    const dlg = document.createElement('dialog');
    dlg.className = 'sgd-modal-dlg';
    let selDim = existingSlot?.dimension || 'ser';
    let selIcono = existingSlot?.icono || ICONOS_SELLO[0].key;
    let isEmoji = Boolean(existingSlot?.isEmoji && existingSlot?.emoji);
    let customEmoji = existingSlot?.isEmoji ? (existingSlot?.emoji || '') : '';
    const icoAwardCheck = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12c0 2.76 1.12 5.26 2.93 7.07"/><path d="m8 12 2.5 2.5L16 9"/><path d="M19 16v6M16 19h6"/></svg>';
    const icoSmilePlus = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11v1a10 10 0 1 1-9-10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/><path d="M16 5h6M19 2v6"/></svg>';
    const icoKeyboard = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/></svg>';

    dlg.innerHTML = `
      <form class="sgd-modal-form" method="dialog">
        <h3 class="sgd-modal-title">${existingSlot ? 'EDITAR SELLO' : 'NUEVO SELLO'}</h3>
        <div class="sgd-input-wrap">
          <span class="sgd-input-ico">${icoAwardCheck}</span>
          <input type="text" class="sgd-text-inp" data-sgd-name value="${esc(existingSlot?.nombre || '')}" placeholder="Nombre del Sello" maxlength="40" autocomplete="off" />
        </div>
        <div class="sgd-sec-label">DIMENSIÓN ACADÉMICA</div>
        <div class="sgd-dim-row">
          ${DIMENSIONES.map(d => `<button type="button" class="sgd-dim-pill ${selDim === d.id ? 'is-active' : ''}" data-sgd-dim="${d.id}">${d.nombre}</button>`).join('')}
        </div>
        <div class="sgd-sec-label">ELEGIR ICONO O EMOJI</div>
        <div class="sgd-icon-grid">
          ${ICONOS_SELLO.map(ic => `<button type="button" class="sgd-ico-btn ${!isEmoji && selIcono === ic.key ? 'is-active' : ''}" data-sgd-ico="${esc(ic.key)}" title="${esc(ic.label)}" aria-label="${esc(ic.label)}">${ic.svg}</button>`).join('')}
          <button type="button" class="sgd-ico-btn sgd-ico-otro ${isEmoji ? 'is-active' : ''}" data-sgd-otro title="Emoji personalizado" aria-label="Otro emoji">
            ${icoSmilePlus}
            <span>OTRO</span>
          </button>
        </div>
        <div class="sgd-input-wrap sgd-emoji-wrap" data-sgd-emoji-box ${isEmoji ? '' : 'hidden'}>
          <span class="sgd-input-ico">${icoKeyboard}</span>
          <input type="text" class="sgd-text-inp" data-sgd-emoji-inp value="${esc(customEmoji)}" placeholder="Escribe un emoji personal..." maxlength="6" autocomplete="off" />
        </div>
        <div class="sgd-modal-actions">
          <button type="button" class="sgd-btn-cancel" data-sgd-cancel>CANCELAR</button>
          <button type="submit" class="sgd-btn-submit">${existingSlot ? 'GUARDAR SELLO' : 'CREAR SELLO'}</button>
        </div>
      </form>`;

    document.body.appendChild(dlg);
    dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
    dlg.addEventListener('close', () => dlg.remove());
    dlg.querySelector('[data-sgd-cancel]').onclick = () => dlg.close();

    dlg.querySelectorAll('[data-sgd-dim]').forEach(btn => btn.onclick = () => {
      selDim = btn.dataset.sgdDim;
      dlg.querySelectorAll('[data-sgd-dim]').forEach(b => b.classList.toggle('is-active', b === btn));
    });
    const emojiBox = dlg.querySelector('[data-sgd-emoji-box]');
    dlg.querySelectorAll('[data-sgd-ico]').forEach(btn => btn.onclick = () => {
      isEmoji = false;
      selIcono = btn.dataset.sgdIco;
      dlg.querySelectorAll('.sgd-ico-btn').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      if (emojiBox) emojiBox.hidden = true;
    });
    dlg.querySelector('[data-sgd-otro]').onclick = e => {
      isEmoji = true;
      dlg.querySelectorAll('.sgd-ico-btn').forEach(b => b.classList.remove('is-active'));
      e.currentTarget.classList.add('is-active');
      if (emojiBox) {
        emojiBox.hidden = false;
        dlg.querySelector('[data-sgd-emoji-inp]')?.focus();
      }
    };
    dlg.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const nombre = dlg.querySelector('[data-sgd-name]').value.trim();
      if (!nombre) {
        toast('Escribe un nombre para el sello.');
        dlg.querySelector('[data-sgd-name]').focus();
        return;
      }
      const emVal = dlg.querySelector('[data-sgd-emoji-inp]')?.value.trim() || '';
      const useEmoji = isEmoji && emVal.length > 0;
      const payload = {
        nombre,
        dimension: selDim,
        icono: selIcono,
        isEmoji: useEmoji,
        emoji: useEmoji ? emVal : '',
        activo: existingSlot ? existingSlot.activo !== false : true
      };
      dlg.close();
      if (typeof onSave === 'function') onSave(payload);
    };
    if (typeof window.mostrarDialogoAcademico === 'function') window.mostrarDialogoAcademico(dlg);
    else dlg.showModal();
    setTimeout(() => dlg.querySelector('[data-sgd-name]')?.focus(), 40);
  }

  function renderGestionDigitales(container, opts = {}) {
    if (!container) return;
    const cfg = getConfig();
    const courseKey = opts.courseKey || '';
    const students = Array.isArray(opts.students) ? opts.students : [];
    const onChange = typeof opts.onChange === 'function' ? opts.onChange : null;
    const collapsed = container.dataset.sgdCollapsed === 'true';
    const isFixed = cfg.sealCalculationMode === 'fixed';
    const digitalCalc = calcularNotasDigitales(courseKey, students);

    const icoAward = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="5"/><path d="M9.5 13 8 22l4-2.5L16 22l-1.5-9"/><polygon points="12 5.6 12.7 7.1 14.3 7.3 13.1 8.4 13.4 10 12 9.2 10.6 10 10.9 8.4 9.7 7.3 11.3 7.1 12 5.6" fill="currentColor" stroke="none"/></svg>';
    const icoChevUp = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>';
    const icoTrophy = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 4h-2V3a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v1H5a1 1 0 0 0-1 1v2a4 4 0 0 0 3.3 3.93A5 5 0 0 0 11 14.9V18H8a1 1 0 0 0 0 2h8a1 1 0 0 0 0-2h-3v-3.1a5 5 0 0 0 3.7-3.97A4 4 0 0 0 20 7V5a1 1 0 0 0-1-1ZM6 7V6h1v2.8A2 2 0 0 1 6 7Zm12 0a2 2 0 0 1-1 1.8V6h1Z"/></svg>';
    const icoFlag = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3a1 1 0 0 0-1 1v17a1 1 0 1 0 2 0v-6h11a1 1 0 0 0 .8-1.6L16.5 10l2.3-3.4A1 1 0 0 0 18 5H7V4a1 1 0 0 0-1-1Z"/></svg>';
    const icoList = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>';
    const icoEditSl = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    const icoTrashSl = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>';
    const icoRotate = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';

    container.innerHTML = `
      <div class="sgd-card ${collapsed ? 'is-collapsed' : ''}">
        <button type="button" class="sgd-header" data-sgd-collapse aria-expanded="${!collapsed}">
          <span class="sgd-head-badge">${icoAward}</span>
          <span class="sgd-head-text">
            <strong>GESTIÓN DE SELLOS DIGITALES</strong>
            <small>Configura iconos, nombres y dimensiones.</small>
          </span>
          <span class="sgd-head-chev">${icoChevUp}</span>
        </button>

        <div class="sgd-body" ${collapsed ? 'hidden' : ''}>
          <div class="sgd-enable-row">
            <div>
              <strong>Mostrar sellos en Asistencia</strong>
              <small>Activa o desactiva la fila de sellos debajo de P A F L.</small>
            </div>
            <label class="sgd-switch">
              <input type="checkbox" data-sgd-toggle-asis ${cfg.digitalesEnAsistencia ? 'checked' : ''} />
              <span class="sgd-switch-track"></span>
            </label>
          </div>

          <div class="sgd-sec-label">MODO DE CÁLCULO DE NOTA</div>
          <div class="sgd-mode-grid">
            <button type="button" class="sgd-mode-card ${!isFixed ? 'is-active' : ''}" data-sgd-mode="referent">
              <span class="sgd-mode-ico">${icoTrophy}</span>
              <strong>REFERENTE 100</strong>
              <small>El mayor puntaje es 100.</small>
            </button>
            <button type="button" class="sgd-mode-card ${isFixed ? 'is-active' : ''}" data-sgd-mode="fixed">
              <span class="sgd-mode-ico">${icoFlag}</span>
              <strong>META FIJA</strong>
              <small>Meta definida para 100.</small>
            </button>
          </div>

          ${isFixed ? `
            <div class="sgd-fixed-goal-row">
              <label for="sgd-goal-inp">Meta fija de sellos (100%)</label>
              <div class="sgd-fixed-goal-ctrl">
                <input id="sgd-goal-inp" type="number" min="1" max="500" inputmode="numeric" data-sgd-goal value="${cfg.sealFixedGoal}" />
                <button type="button" class="sgd-btn-sm-primary" data-sgd-save-goal>Guardar</button>
              </div>
            </div>
          ` : ''}

          <div class="sgd-list-wrap">
            <div class="sgd-sec-label sgd-sec-label-ico">${icoList}<span>LISTADO DE SELLOS ACTIVOS</span></div>
            <div class="sgd-seal-list">
              ${cfg.slots.length ? cfg.slots.map((slot, idx) => `
                <div class="sgd-seal-row ${slot.activo ? '' : 'is-inactive'}">
                  <span class="sgd-seal-ico-box">${iconoParaSlot(slot)}</span>
                  <div class="sgd-seal-info">
                    <strong>${esc(slot.nombre)}</strong>
                    <div class="sgd-seal-meta">
                      <span class="sl-dim-badge sl-dim-${esc(slot.dimension)}">${esc(dimLabel(slot.dimension))}</span>
                      <small>Espacio ${idx + 1}</small>
                    </div>
                  </div>
                  <label class="sgd-switch" aria-label="Activar ${esc(slot.nombre)}">
                    <input type="checkbox" data-sgd-slot-toggle="${idx}" ${slot.activo ? 'checked' : ''} />
                    <span class="sgd-switch-track"></span>
                  </label>
                  <button type="button" class="sgd-act-btn is-edit" data-sgd-slot-edit="${idx}" title="Editar ${esc(slot.nombre)}" aria-label="Editar ${esc(slot.nombre)}">${icoEditSl}</button>
                  <button type="button" class="sgd-act-btn is-del" data-sgd-slot-del="${idx}" title="Eliminar ${esc(slot.nombre)}" aria-label="Eliminar ${esc(slot.nombre)}">${icoTrashSl}</button>
                </div>
              `).join('') : '<div class="sgd-empty-list">No hay sellos configurados. Añade uno con <strong>+ AÑADIR SELLO</strong> o restaura los predeterminados.</div>'}
            </div>

            <div class="sgd-footer-actions">
              <button type="button" class="sgd-add-btn" data-sgd-add>
                ${SVG.plus}
                <span>AÑADIR SELLO</span>
              </button>
              <button type="button" class="sgd-foot-ico is-danger" data-sgd-clear-all title="Eliminar todos los sellos configurados" aria-label="Eliminar todos los sellos configurados">${icoTrashSl}</button>
              <button type="button" class="sgd-foot-ico is-reset" data-sgd-reset title="Restaurar sellos por defecto" aria-label="Restaurar sellos por defecto">${icoRotate}</button>
            </div>
          </div>

          ${students.length ? `
            <div class="sl-table-wrap sgd-summary-table">
              <table class="sl-table">
                <thead><tr><th style="width:40px">N°</th><th class="sl-col-name">Estudiante</th><th>Sellos (${digitalCalc.sesiones} ses.)</th><th>Nota %</th></tr></thead>
                <tbody>
                  ${students.map((st, idx) => `
                    <tr>
                      <td>${idx + 1}</td>
                      <td class="sl-col-name">${esc(st.nombre)}</td>
                      <td><strong>${digitalCalc.conteos[st.id] || 0}</strong> / ${digitalCalc.maxRef || 0}</td>
                      <td><span class="sl-score-badge ${scoreClass(digitalCalc.notas[st.id] || 0)}">${digitalCalc.notas[st.id] || 0}%</span></td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}
        </div>
      </div>`;

    const rerender = () => {
      renderGestionDigitales(container, opts);
      if (onChange) onChange();
    };

    container.querySelector('[data-sgd-collapse]')?.addEventListener('click', () => {
      container.dataset.sgdCollapsed = container.dataset.sgdCollapsed === 'true' ? 'false' : 'true';
      renderGestionDigitales(container, opts);
    });
    container.querySelector('[data-sgd-toggle-asis]')?.addEventListener('change', e => {
      const next = getConfig();
      next.digitalesEnAsistencia = e.target.checked;
      saveConfig(next);
      toast(e.target.checked ? 'Sellos digitales activados en Asistencia.' : 'Sellos digitales desactivados en Asistencia.');
      rerender();
    });
    container.querySelectorAll('[data-sgd-mode]').forEach(btn => btn.onclick = () => {
      const next = getConfig();
      next.sealCalculationMode = btn.dataset.sgdMode === 'fixed' ? 'fixed' : 'referent';
      saveConfig(next);
      rerender();
    });
    container.querySelector('[data-sgd-save-goal]')?.addEventListener('click', () => {
      const next = getConfig();
      next.sealFixedGoal = Math.max(1, Number(container.querySelector('[data-sgd-goal]')?.value) || 10);
      saveConfig(next);
      toast('Meta fija guardada.');
      rerender();
    });
    container.querySelectorAll('[data-sgd-slot-toggle]').forEach(chk => chk.addEventListener('change', e => {
      const idx = Number(e.target.dataset.sgdSlotToggle);
      const next = getConfig();
      if (next.slots[idx]) next.slots[idx].activo = e.target.checked;
      saveConfig(next);
      rerender();
    }));
    container.querySelectorAll('[data-sgd-slot-edit]').forEach(btn => btn.onclick = () => {
      const idx = Number(btn.dataset.sgdSlotEdit);
      const cur = getConfig().slots[idx];
      if (!cur) return;
      abrirModalSelloDigital(cur, payload => {
        const next = getConfig();
        next.slots[idx] = { ...next.slots[idx], ...payload, slotIndex: idx };
        saveConfig(next);
        toast('Sello digital actualizado.');
        rerender();
      });
    });
    container.querySelectorAll('[data-sgd-slot-del]').forEach(btn => btn.onclick = () => {
      const idx = Number(btn.dataset.sgdSlotDel);
      const next = getConfig();
      next.slots.splice(idx, 1);
      next.slots = next.slots.map((s, i) => ({ ...s, slotIndex: i }));
      saveConfig(next);
      toast('Sello eliminado.');
      rerender();
    });
    container.querySelector('[data-sgd-add]')?.addEventListener('click', () => {
      abrirModalSelloDigital(null, payload => {
        const next = getConfig();
        next.slots.push({ ...payload, slotIndex: next.slots.length });
        saveConfig(next);
        toast('Sello digital añadido.');
        rerender();
      });
    });
    container.querySelector('[data-sgd-clear-all]')?.addEventListener('click', () => {
      const next = getConfig();
      if (!next.slots.length) {
        toast('No hay sellos configurados para eliminar.');
        return;
      }
      next.slots = [];
      saveConfig(next);
      toast('Todos los sellos configurados fueron eliminados.');
      rerender();
    });
    container.querySelector('[data-sgd-reset]')?.addEventListener('click', () => {
      const next = getConfig();
      next.slots = DEFAULT_SLOTS.map(s => ({ ...s }));
      saveConfig(next);
      toast('Sellos predeterminados restaurados.');
      rerender();
    });
  }

  window.ceaSellos = {
    getConfig,
    saveConfig,
    getFisicosStore,
    saveFisicosStore,
    ICONOS_SELLO,
    DIMENSIONES,
    SVG,
    scoreClass,
    abrirConfigDigitalesModal,
    abrirModalSelloDigital,
    renderGestionDigitales,
    isDigitalesEnAsistencia: () => getConfig().digitalesEnAsistencia,
    setDigitalesEnAsistencia(enabled) {
      const cfg = getConfig();
      cfg.digitalesEnAsistencia = Boolean(enabled);
      saveConfig(cfg);
      return cfg;
    },
    iconoParaSlot,
    smartDefaultsForEstado,
    getStampsForRecord,
    setStampsForRecord,
    applySmartDefaults,
    calcularNotasDigitales
  };

  const ui = {
    screen: 'nivel',     // 'nivel' | 'general' | 'digitales' | 'config'
    tab: 'registro',     // 'registro' | 'resumen' | 'digitales' | 'config'
    selCarrera: '',
    selParalelo: 'A',
    selModuloNum: 1,
    selNivelKey: '',
    selDim: '',
    activeSealId: '',
    creatingSeal: false,
    isSearching: false,
    search: '',
    filter: '',
    resumenDetalle: false,
    collapsedNiveles: new Set(),
    dirty: false
  };

  window.mostrarSellosDocente = function (container, ctx = {}) {
    if (!container) return;
    const isMobile = window.matchMedia('(max-width: 900px)').matches;
    const cursos = obtenerCursosDocente(ctx);
    const carreras = [...new Set(cursos.map(c => c.carrera))];
    if (!ui.selCarrera && carreras.length) ui.selCarrera = carreras[0];
    const cursosCarrera = cursos.filter(c => c.carrera === ui.selCarrera);
    const nivelesUnicos = [...new Set(cursosCarrera.map(c => c.nivel))];
    const paralelosUnicos = [...new Set(cursosCarrera.map(c => c.paralelo || 'A'))].sort();
    if (!paralelosUnicos.includes(ui.selParalelo)) ui.selParalelo = paralelosUnicos[0] || 'A';
    const modulosNums = [...new Set(cursosCarrera.map(c => c.moduloNum))].sort((a, b) => a - b);
    if (modulosNums.length && !modulosNums.includes(ui.selModuloNum)) ui.selModuloNum = modulosNums[0];

    const effectiveScreen = ui.screen === 'dashboard' ? 'nivel' : ui.screen;
    if (!ui.selNivelKey && nivelesUnicos.length) ui.selNivelKey = nivelesUnicos[0];

    const isGeneral = effectiveScreen === 'general';
    const isDigitales = effectiveScreen === 'digitales' || ui.tab === 'digitales';
    const isConfig = ui.tab === 'config';

    const cursosActivos = isGeneral
      ? cursosCarrera.filter(c => c.moduloNum === ui.selModuloNum && (c.paralelo || 'A') === ui.selParalelo)
      : cursosCarrera.filter(c => c.nivel === ui.selNivelKey && c.moduloNum === ui.selModuloNum && (c.paralelo || 'A') === ui.selParalelo);
    const cursoPrincipal = cursosActivos[0] || cursosCarrera[0] || null;

    const students = [];
    const seenIds = new Set();
    cursosActivos.forEach(c => {
      obtenerEstudiantesCurso(c, ctx.gestion, ctx.semestre).forEach(st => {
        if (!seenIds.has(st.id)) {
          seenIds.add(st.id);
          students.push({ ...st, courseKey: c.key, nivel: c.nivel });
        }
      });
    });

    const cfg = getConfig();
    const fisicos = getFisicosStore();
    const sealsAll = fisicos.evaluations.filter(e =>
      isGeneral
        ? cursosActivos.some(c => c.key === e.courseKey)
        : (cursoPrincipal && e.courseKey === cursoPrincipal.key)
    );
    const sealsDim = ui.selDim ? sealsAll.filter(s => s.dimension === ui.selDim) : sealsAll;
    const activeSeal = sealsAll.find(s => s.id === ui.activeSealId) || null;
    if (ui.activeSealId && !activeSeal) ui.activeSealId = '';

    const rerender = () => window.mostrarSellosDocente(container, ctx);

    function getMax(seal) {
      if (!seal) return 10;
      if (!seal.autoMax) return Math.max(1, Number(seal.maxSeals) || 10);
      const m = fisicos.counts[seal.id] || {};
      const maxF = Object.values(m).reduce((acc, v) => Math.max(acc, Number(v) || 0), 0);
      return Math.max(1, maxF);
    }

    function getCount(sealId, stId) {
      const v = fisicos.counts?.[sealId]?.[String(stId)];
      return v === undefined || v === null || v === '' ? '' : Number(v);
    }

    function setCount(sealId, stId, val) {
      const store = getFisicosStore();
      if (!store.counts[sealId]) store.counts[sealId] = {};
      if (val === '' || val === null || Number.isNaN(Number(val))) {
        delete store.counts[sealId][String(stId)];
      } else {
        store.counts[sealId][String(stId)] = Math.max(0, Math.round(Number(val)));
      }
      saveFisicosStore(store);
      ui.dirty = true;
      const seal = store.evaluations.find(e => e.id === sealId);
      if (seal && cursoPrincipal) {
        const notas = {};
        const max = !seal.autoMax
          ? Math.max(1, Number(seal.maxSeals) || 10)
          : Math.max(1, Object.values(store.counts[sealId] || {}).reduce((acc, v) => Math.max(acc, Number(v) || 0), 0));
        students.forEach(st => {
          const raw = store.counts[sealId]?.[String(st.id)];
          if (raw === undefined || raw === null || raw === '') return;
          const pct = Math.min(100, Math.max(0, Math.round((Number(raw) / max) * 100)));
          notas[st.id] = pct;
          if (st.ci) notas[st.ci] = pct;
          if (st.matriculaId) notas[st.matriculaId] = pct;
        });
        publicarCriterioExterno(cursoPrincipal, ctx.gestion, ctx.semestre, seal.id, {
          origen: 'sellos',
          dimension: seal.dimension,
          titulo: seal.criterioTitulo || seal.nombre,
          notas
        });
      }
    }

    function getGrade(seal, stId) {
      const c = getCount(seal.id, stId);
      if (c === '') return null;
      return Math.min(100, Math.max(0, Math.round((Number(c) / getMax(seal)) * 100)));
    }

    function getGeneralAvg(stId, ignoreDim = false) {
      const list = ignoreDim ? sealsAll : sealsDim;
      if (!list.length) return 0;
      const sum = list.reduce((acc, s) => acc + (getGrade(s, stId) ?? 0), 0);
      return Math.round(sum / list.length);
    }

    function getContextualScore(stId) {
      if (activeSeal) return getGrade(activeSeal, stId) ?? 0;
      return getGeneralAvg(stId, ui.tab === 'resumen');
    }

    function sealProgressPct(seal) {
      if (!seal || !students.length) return 0;
      const filled = students.filter(st => {
        const c = getCount(seal.id, st.id);
        return c !== '' && Number(c) > 0;
      }).length;
      return Math.round((filled / students.length) * 100);
    }

    function dimProgressPct(dim) {
      const list = dim ? sealsAll.filter(s => s.dimension === dim) : sealsAll;
      if (!list.length || !students.length) return 0;
      let total = 0, filled = 0;
      list.forEach(s => students.forEach(st => {
        total++;
        const c = getCount(s.id, st.id);
        if (c !== '' && Number(c) > 0) filled++;
      }));
      return total ? Math.round((filled / total) * 100) : 0;
    }

    // Conteos exactos con umbral 51% (verde >= 51, rojo < 51)
    const counts = { reprobados: 0, aprobados: 0, destacados: 0, sinSello: 0 };
    students.forEach(st => {
      const sc = ui.tab === 'resumen' ? getGeneralAvg(st.id, true) : getContextualScore(st.id);
      if (sc <= 0) counts.sinSello++;
      else if (sc >= 100) counts.destacados++;
      else if (sc >= 51) counts.aprobados++;
      else counts.reprobados++;
    });

    const filteredStudents = students.filter((st, idx) => {
      if (ui.search) {
        const q = ui.search.toLowerCase();
        if (!st.nombre.toLowerCase().includes(q) && String(idx + 1) !== q && !String(st.ci).includes(q)) return false;
      }
      if (!ui.filter) return true;
      const sc = ui.tab === 'resumen' ? getGeneralAvg(st.id, true) : getContextualScore(st.id);
      if (ui.filter === 'reprobados') return sc > 0 && sc < 51;
      if (ui.filter === 'aprobados') return sc >= 51 && sc < 100;
      if (ui.filter === 'destacados') return sc >= 100;
      if (ui.filter === 'sinSello') return sc <= 0;
      return true;
    });

    function abrirDesgloseModal(st) {
      const ov = document.createElement('div');
      ov.className = 'sl-modal-overlay';
      const byDim = DIMENSIONES.map(d => ({
        dim: d,
        seals: sealsAll.filter(s => s.dimension === d.id)
      })).filter(g => g.seals.length);
      ov.innerHTML = `
        <div class="sl-modal" role="dialog" aria-modal="true">
          <h3>${esc(st.nombre)}</h3>
          <p>Desglose de sellos físicos por dimensión · Promedio general: <strong>${getGeneralAvg(st.id, true)}%</strong></p>
          ${byDim.length ? byDim.map(g => `
            <div style="margin-bottom:10px;border:1px solid #254078;border-radius:12px;overflow:hidden">
              <div style="background:#122247;padding:7px 12px;display:flex;justify-content:space-between;align-items:center">
                <span class="sl-dim-badge sl-dim-${g.dim.id}">${g.dim.nombre}</span>
                <small style="color:#93c5fd;font-weight:700">${g.seals.length} sellos</small>
              </div>
              <div style="padding:8px 10px;display:flex;flex-direction:column;gap:8px">
                ${g.seals.map(s => {
                  const gPct = getGrade(s, st.id) ?? 0;
                  return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                    <div style="min-width:0;flex:1">
                      <div style="font-size:0.8rem;font-weight:700;color:#fff">${esc(s.nombre)}</div>
                      <small style="color:#94a3b8;font-size:0.7rem">Meta: ${getMax(s)}${s.autoMax ? ' (Auto)' : ''}</small>
                    </div>
                    <input type="number" min="0" class="sl-cell-input" style="width:54px;height:32px" data-modal-seal="${esc(s.id)}" value="${getCount(s.id, st.id)}" />
                    <span class="sl-score-badge ${scoreClass(gPct)}">${gPct}%</span>
                  </div>`;
                }).join('')}
              </div>
            </div>
          `).join('') : '<p>No hay sellos físicos creados en este módulo.</p>'}
          <div class="sl-modal-actions">
            <button type="button" class="sl-btn" data-close>Cerrar</button>
            ${byDim.length ? '<button type="button" class="sl-btn sl-btn-primary" data-save>Guardar</button>' : ''}
          </div>
        </div>`;
      document.body.appendChild(ov);
      ov.onclick = e => { if (e.target === ov) ov.remove(); };
      ov.querySelector('[data-close]').onclick = () => ov.remove();
      ov.querySelector('[data-save]')?.addEventListener('click', () => {
        ov.querySelectorAll('[data-modal-seal]').forEach(inp => setCount(inp.dataset.modalSeal, st.id, inp.value));
        ui.dirty = false;
        ov.remove();
        toast('Sellos actualizados.');
        rerender();
      });
    }

    function abrirModalSello(existing = null) {
      const ov = document.createElement('div');
      ov.className = 'sl-modal-overlay';
      ov.innerHTML = `
        <div class="sl-modal" role="dialog" aria-modal="true">
          <h3>${existing ? 'Editar Sello Físico' : 'Nuevo Sello Físico'}</h3>
          <p>${esc(ui.selCarrera)} · Módulo ${ui.selModuloNum}</p>
          <div class="sl-modal-fields">
            <div class="sl-field"><label>Nombre del sello</label><input type="text" id="sl-m-nombre" value="${esc(existing?.nombre || '')}" placeholder="Ej: Sellos Cuaderno Tema 1" /></div>
            <div class="sl-field"><label>Dimensión</label>
              <select id="sl-m-dim">${DIMENSIONES.map(d => `<option value="${d.id}" ${(existing?.dimension || ui.selDim || 'hacer') === d.id ? 'selected' : ''}>${d.nombre} (${d.puntos} pts)</option>`).join('')}</select>
            </div>
            <div class="sl-field"><label>Tope máximo de sellos</label><input type="number" id="sl-m-max" min="1" max="200" value="${esc(existing?.maxSeals || 10)}" /></div>
            <label class="sl-switch"><input type="checkbox" id="sl-m-auto" ${existing ? (existing.autoMax ? 'checked' : '') : 'checked'} /><span>AUTO-MAX (el mayor = 100%)</span></label>
          </div>
          <div class="sl-modal-actions">
            <button type="button" class="sl-btn" data-close>Cancelar</button>
            <button type="button" class="sl-btn sl-btn-primary" data-save>${existing ? 'Guardar cambios' : 'Crear sello'}</button>
          </div>
        </div>`;
      document.body.appendChild(ov);
      ov.onclick = e => { if (e.target === ov) ov.remove(); };
      ov.querySelector('[data-close]').onclick = () => ov.remove();
      ov.querySelector('[data-save]').onclick = () => {
        const nombre = ov.querySelector('#sl-m-nombre').value.trim();
        if (!nombre) return toast('Escribe un nombre para el sello.');
        const dim = ov.querySelector('#sl-m-dim').value;
        const maxSeals = Math.max(1, Number(ov.querySelector('#sl-m-max').value) || 10);
        const autoMax = ov.querySelector('#sl-m-auto').checked;
        const store = getFisicosStore();
        if (existing) {
          const item = store.evaluations.find(e => e.id === existing.id);
          if (item) Object.assign(item, { nombre, dimension: dim, maxSeals, autoMax, updatedAt: new Date().toISOString() });
        } else {
          const id = 'sello_' + Date.now();
          store.evaluations.push({
            id,
            courseKey: cursoPrincipal ? cursoPrincipal.key : 'general',
            nombre, dimension: dim, maxSeals, autoMax,
            createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
          });
          ui.activeSealId = id;
          ui.selDim = dim;
        }
        saveFisicosStore(store);
        ov.remove();
        toast(existing ? 'Sello actualizado.' : 'Sello creado.');
        rerender();
      };
    }

    function exportarCSV() {
      const headers = ['Nro', 'Estudiante', 'CI', ...sealsAll.map(s => `${s.nombre} (${dimLabel(s.dimension)})`), 'Promedio %'];
      const rows = students.map((st, idx) => [idx + 1, st.nombre, st.ci, ...sealsAll.map(s => getCount(s.id, st.id)), getGeneralAvg(st.id, true)]);
      const csv = [headers, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }));
      a.download = `sellos-mod${ui.selModuloNum}.csv`;
      a.click();
      toast('CSV exportado.');
    }

    const digitalCalc = calcularNotasDigitales(cursoPrincipal?.key || '', students);

    const appbarHTML = '';

    // ── SELECTION HEADER: Nivel | Paralelo | Módulo (exacto Asistencia/Valoración) ──
    const selectionHeaderHTML = `
      <div class="sl-selection-header">
        <label class="sl-sel-field">
          <span>Nivel</span>
          <select id="sl-sel-nivel">
            ${nivelesUnicos.length ? nivelesUnicos.map(n => `<option value="${esc(n)}" ${n === ui.selNivelKey ? 'selected' : ''}>${esc(n)}</option>`).join('') : '<option>Sin nivel</option>'}
          </select>
        </label>
        <label class="sl-sel-field">
          <span>Paralelo</span>
          <select id="sl-sel-paralelo">
            ${(paralelosUnicos.length ? paralelosUnicos : ['A']).map(p => `<option value="${esc(p)}" ${p === ui.selParalelo ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
        </label>
        <label class="sl-sel-field">
          <span>Módulo</span>
          <select id="sl-sel-modulo">
            ${(modulosNums.length ? modulosNums : [1]).map(n => `<option value="${n}" ${n === ui.selModuloNum ? 'selected' : ''}>Módulo ${n}</option>`).join('')}
          </select>
        </label>
      </div>`;

    let bodyHTML = '';

    const dimPctNow = dimProgressPct(ui.selDim);
    const critPctNow = activeSeal ? sealProgressPct(activeSeal) : 0;
    const persistentControlsRowHTML = `
        <div class="sl-controls-top">
          <div class="sl-controls-row">
            ${ui.isSearching ? `
              <div class="sl-search-wrap">
                ${SVG.search}
                <input type="text" id="sl-search-input" value="${esc(ui.search)}" placeholder="Buscar estudiante..." autofocus />
                <button type="button" class="sl-icon-btn" style="width:28px;height:28px" id="sl-search-close">${SVG.close}</button>
              </div>
            ` : `
              <div class="sl-progress-pill">
                <span class="sl-liq-back" style="width:${Math.min(100, dimPctNow + 4)}%"></span>
                <span class="sl-liq-mid" style="width:${Math.min(100, dimPctNow + 2)}%"></span>
                <span class="sl-liq-front" style="width:${dimPctNow}%"></span>
                <select id="sl-sel-dim">
                  <option value="" ${ui.selDim === '' ? 'selected' : ''}>General</option>
                  ${DIMENSIONES.map(d => `<option value="${d.id}" ${ui.selDim === d.id ? 'selected' : ''}>${d.nombre} (${d.puntos})</option>`).join('')}
                </select>
                <span class="sl-pill-pct-tag">${dimPctNow}%</span>
              </div>
              <button type="button" class="sl-icon-btn" id="sl-search-open" aria-label="Buscar" title="Buscar">${SVG.search}</button>
            `}
            <button type="button" class="sl-icon-btn ${ui.tab === 'resumen' ? 'is-active' : ''}" id="sl-quick-grid" aria-label="Resumen" title="Resumen">${SVG.grid}</button>
            <button type="button" class="sl-icon-btn ${ui.tab === 'digitales' ? 'is-active' : ''}" id="sl-quick-config" aria-label="Configuración y Sellos digitales" title="Configuración y Sellos digitales">${SVG.gear}</button>
          </div>
          ${!isDigitales && ui.selDim && !ui.isSearching ? `
            <div class="sl-criterio-bar">
              <div class="sl-criterio-main">
                <span class="sl-liq-back" style="width:${Math.min(100, critPctNow + (critPctNow > 0 ? 4 : 0))}%"></span>
                <span class="sl-liq-mid" style="width:${Math.min(100, critPctNow + (critPctNow > 0 ? 2 : 0))}%"></span>
                <span class="sl-liq-front" style="width:${critPctNow}%"></span>
                ${ui.creatingSeal ? `
                  <input type="text" id="sl-new-inline-name" placeholder="Nombre del nuevo sello..." />
                ` : `
                  <select id="sl-sel-active-seal">
                    <option value="">CRITERIO : Elegir sello…</option>
                    ${sealsDim.map(s => `<option value="${esc(s.id)}" ${s.id === ui.activeSealId ? 'selected' : ''}>CRITERIO : ${esc(s.nombre)}</option>`).join('')}
                  </select>
                  <span class="sl-pill-pct-tag">${critPctNow}%</span>
                `}
              </div>
              ${ui.creatingSeal ? `
                <button type="button" class="sl-icon-btn is-active" style="width:38px;height:38px" id="sl-new-inline-ok">${SVG.check}</button>
                <button type="button" class="sl-icon-btn" style="width:38px;height:38px" id="sl-new-inline-cancel">${SVG.close}</button>
              ` : `
                <button type="button" class="sl-add-btn" id="sl-new-inline-btn" title="Crear sello" aria-label="Crear sello">${SVG.plus}</button>
                ${activeSeal ? `<button type="button" class="sl-icon-btn" style="width:38px;height:38px" id="sl-edit-seal-btn" title="Editar" aria-label="Editar">${SVG.edit}</button>
                <button type="button" class="sl-del-btn" id="sl-del-seal-btn" title="Eliminar sello" aria-label="Eliminar sello">${SVG.trash}</button>` : ''}
              `}
            </div>
          ` : ''}
        </div>`;

    if (effectiveScreen === 'dashboard') {
      // ── DASHBOARD DE NIVELES (exacto Flutter _buildDashboardNiveles) ──
      bodyHTML = `
        <div class="sl-dashboard">
          <div class="sl-dash-label">Selecciona un nivel</div>
          <div class="sl-dash-grid">
            <button type="button" class="sl-nivel-card is-general" data-open-general>
              <div class="sl-nivel-card-ico">${SVG.grid}</div>
              <div class="sl-nivel-card-text">
                <strong>SELLOS GENERAL</strong>
                <span>Todos los niveles unificados · Módulo ${ui.selModuloNum}</span>
              </div>
              <span class="sl-nivel-count">${nivelesUnicos.length} niveles</span>
            </button>
            ${nivelesUnicos.map((niv, i) => {
              const cnt = cursosCarrera.filter(c => c.nivel === niv && c.moduloNum === ui.selModuloNum)
                .reduce((a, c) => a + obtenerEstudiantesCurso(c, ctx.gestion, ctx.semestre).length, 0);
              return `
                <button type="button" class="sl-nivel-card" style="--sl-card-accent:${NIVEL_ACCENTS[i % NIVEL_ACCENTS.length]}" data-open-nivel="${esc(niv)}">
                  <div class="sl-nivel-card-ico">${SVG.stamp}</div>
                  <div class="sl-nivel-card-text">
                    <strong>${esc(niv)}</strong>
                    <span>Sellos físicos del módulo ${ui.selModuloNum}</span>
                  </div>
                  <span class="sl-nivel-count">${cnt} est.</span>
                </button>`;
            }).join('')}
            <button type="button" class="sl-nivel-card is-digital" data-open-digitales>
              <div class="sl-nivel-card-ico">${SVG.check}</div>
              <div class="sl-nivel-card-text">
                <strong>SELLOS DIGITALES</strong>
                <span>Asistencia: ${cfg.digitalesEnAsistencia ? 'Habilitados' : 'Deshabilitados'} · ${cfg.slots.filter(s => s.activo).length}/4 activos</span>
              </div>
              <span class="sl-nivel-count">Configurar</span>
            </button>
          </div>
        </div>`;
    } else if (isDigitales) {
      // ── SELLOS DIGITALES (ASISTENCIA) ──
      bodyHTML = persistentControlsRowHTML + `
        <div class="sl-digital-wrap">
          <div class="sl-enable-banner">
            <div>
              <strong>Habilitar Sellos Digitales en Asistencia</strong>
              <small>Cuando está activo, los sellos aparecen debajo de cada estudiante al tomar lista en Asistencia.</small>
            </div>
            <label class="sl-switch">
              <input type="checkbox" id="sl-toggle-asis" ${cfg.digitalesEnAsistencia ? 'checked' : ''} />
              <span>${cfg.digitalesEnAsistencia ? 'Activo' : 'Inactivo'}</span>
            </label>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;align-items:end;background:var(--sl-surface-1);border:1px solid var(--sl-border);border-radius:14px;padding:12px">
            <div class="sl-field"><label>Cálculo automático</label>
              <select id="sl-calc-mode">
                <option value="referent" ${cfg.sealCalculationMode === 'referent' ? 'selected' : ''}>Referente (el mejor = 100%)</option>
                <option value="fixed" ${cfg.sealCalculationMode === 'fixed' ? 'selected' : ''}>Meta fija de sellos</option>
              </select>
            </div>
            <div class="sl-field"><label>Meta fija</label><input type="number" id="sl-calc-goal" min="1" max="500" value="${cfg.sealFixedGoal}" ${cfg.sealCalculationMode === 'fixed' ? '' : 'disabled'} /></div>
            <button type="button" class="sl-btn sl-btn-primary" id="sl-save-calc">Guardar cálculo</button>
          </div>
          <div class="sl-slots-grid">
            ${cfg.slots.map((slot, i) => `
              <div class="sl-slot-card ${slot.activo ? '' : 'inactive'}">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div style="display:flex;align-items:center;gap:8px">
                    <span class="sl-slot-svg">${iconoParaSlot(slot)}</span>
                    <span class="sl-dim-badge sl-dim-${esc(slot.dimension)}">${dimLabel(slot.dimension)}</span>
                  </div>
                  <label class="sl-switch"><input type="checkbox" data-slot-active="${i}" ${slot.activo ? 'checked' : ''} /></label>
                </div>
                <div class="sl-field"><label>Nombre</label><input type="text" data-slot-name="${i}" value="${esc(slot.nombre)}" /></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                  <div class="sl-field"><label>Ícono</label><select data-slot-icon="${i}">${ICONOS_SELLO.map(ic => `<option value="${ic.key}" ${slot.icono === ic.key ? 'selected' : ''}>${ic.label}</option>`).join('')}</select></div>
                  <div class="sl-field"><label>Dimensión</label><select data-slot-dim="${i}">${DIMENSIONES.map(d => `<option value="${d.id}" ${slot.dimension === d.id ? 'selected' : ''}>${d.nombre}</option>`).join('')}</select></div>
                </div>
              </div>`).join('')}
          </div>
          <div style="display:flex;justify-content:flex-end">
            <button type="button" class="sl-btn sl-btn-primary" id="sl-save-slots">${SVG.save}<span>Guardar sellos digitales</span></button>
          </div>
          <div class="sl-table-wrap" style="margin:0">
            <table class="sl-table">
              <thead><tr><th style="width:44px">N°</th><th class="sl-col-name">Estudiante</th><th>Sellos (${digitalCalc.sesiones} ses.)</th><th>Nota %</th></tr></thead>
              <tbody>
                ${students.length ? students.map((st, idx) => `
                  <tr>
                    <td>${idx + 1}</td>
                    <td class="sl-col-name">${esc(st.nombre)}</td>
                    <td><strong>${digitalCalc.conteos[st.id] || 0}</strong> / ${digitalCalc.maxRef || 0}</td>
                    <td><span class="sl-score-badge ${scoreClass(digitalCalc.notas[st.id] || 0)}">${digitalCalc.notas[st.id] || 0}%</span></td>
                  </tr>`).join('') : '<tr><td colspan="4" style="padding:22px;color:#94a3b8">Aún no hay sellos digitales registrados desde Asistencia.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;
    } else {
      // ── CONTROLES SUPERIORES + FILTROS (exacto Flutter) ──
      const controlsHTML = persistentControlsRowHTML + `
        <div class="sl-filter-row">
          <button type="button" class="sl-filter-chip is-rep ${ui.filter === 'reprobados' ? 'active' : ''} ${ui.filter && ui.filter !== 'reprobados' ? 'is-dimmed' : ''}" data-filter="reprobados">${SVG.down}<span>${counts.reprobados}</span></button>
          <button type="button" class="sl-filter-chip is-apr ${ui.filter === 'aprobados' ? 'active' : ''} ${ui.filter && ui.filter !== 'aprobados' ? 'is-dimmed' : ''}" data-filter="aprobados">${SVG.up}<span>${counts.aprobados}</span></button>
          <button type="button" class="sl-filter-chip is-des ${ui.filter === 'destacados' ? 'active' : ''} ${ui.filter && ui.filter !== 'destacados' ? 'is-dimmed' : ''}" data-filter="destacados">${SVG.star}<span>${counts.destacados}</span></button>
          <button type="button" class="sl-filter-chip is-sin ${ui.filter === 'sinSello' ? 'active' : ''} ${ui.filter && ui.filter !== 'sinSello' ? 'is-dimmed' : ''}" data-filter="sinSello">${SVG.pending}<span>${counts.sinSello}</span></button>
        </div>`;

      if (ui.tab === 'registro') {
        const curMax = activeSeal ? getMax(activeSeal) : 10;
        const configBarHTML = activeSeal ? `
          <div class="sl-config-bar">
            <span class="sl-config-bar-label">TOPE:</span>
            ${activeSeal.autoMax
              ? `<span class="sl-tope-box">${curMax}</span>`
              : `<input type="number" min="1" class="sl-tope-box" style="width:62px" id="sl-tope-input" value="${activeSeal.maxSeals || 10}" />`}
            <span style="flex:1"></span>
            <label class="sl-switch">
              <span>AUTO-MAX</span>
              <input type="checkbox" id="sl-automax-toggle" ${activeSeal.autoMax ? 'checked' : ''} />
            </label>
          </div>` : '';

        const mobileListHTML = `
          <div class="sl-student-list sl-only-mobile">
            ${filteredStudents.length ? filteredStudents.map((st, idx) => {
              const rawVal = activeSeal ? getCount(activeSeal.id, st.id) : '';
              const pct = activeSeal ? (getGrade(activeSeal, st.id) ?? 0) : getGeneralAvg(st.id);
              return `
                <div class="sl-student-row">
                  <button type="button" class="sl-row-num ${pct > 0 ? 'has-val' : ''}" data-detail-st="${esc(st.id)}">${idx + 1}</button>
                  <div class="sl-row-info" data-detail-st="${esc(st.id)}">
                    <strong>${esc(st.nombres)}</strong>
                    ${st.apellidos ? `<small>${esc(st.apellidos)}</small>` : ''}
                  </div>
                  ${activeSeal ? `
                    <div class="sl-cell-interactive">
                      <input type="number" min="0" class="sl-cell-input" data-seal-inp="${esc(activeSeal.id)}" data-st="${esc(st.id)}" value="${rawVal}" />
                      <span class="sl-cell-grade ${rawVal === '' || pct <= 0 ? '' : (pct >= 51 ? 'is-pass' : 'is-fail')}">${pct}%</span>
                    </div>
                  ` : `<span class="sl-score-badge ${scoreClass(pct)}">${pct}%</span>`}
                </div>`;
            }).join('') : '<div class="sl-empty"><strong>Sin estudiantes</strong>Cambia el filtro o verifica la matrícula de este curso.</div>'}
          </div>`;

        const desktopTableHTML = `
          <div class="sl-table-wrap sl-only-desktop">
            <table class="sl-table">
              <thead>
                <tr>
                  <th style="width:46px">N°</th>
                  <th class="sl-col-name">Estudiante</th>
                  ${sealsDim.map(s => `
                    <th>
                      <button type="button" class="sl-col-head-btn ${s.id === ui.activeSealId ? 'is-active' : ''}" data-pick-seal="${esc(s.id)}">
                        <span>${esc(s.nombre)}</span>
                        <span class="sl-dim-badge sl-dim-${esc(s.dimension)}">${dimLabel(s.dimension)}</span>
                        <small style="color:#93c5fd;font-size:0.62rem">Tope ${getMax(s)}${s.autoMax ? ' A' : ''}</small>
                      </button>
                    </th>`).join('')}
                  <th style="width:92px">Promedio</th>
                </tr>
              </thead>
              <tbody>
                ${filteredStudents.length ? filteredStudents.map((st, idx) => {
                  const avg = getGeneralAvg(st.id);
                  return `
                    <tr>
                      <td><button type="button" class="sl-row-num ${avg > 0 ? 'has-val' : ''}" style="width:28px;height:28px;font-size:0.72rem;margin:auto" data-detail-st="${esc(st.id)}">${idx + 1}</button></td>
                      <td class="sl-col-name">${esc(st.nombre)} ${st.ci ? `<small style="color:#94a3b8;font-weight:500">· ${esc(st.ci)}</small>` : ''}</td>
                      ${sealsDim.map(s => `<td><input type="number" min="0" class="sl-cell-input" style="width:56px;height:32px" data-seal-inp="${esc(s.id)}" data-st="${esc(st.id)}" value="${getCount(s.id, st.id)}" /></td>`).join('')}
                      <td><span class="sl-score-badge ${scoreClass(avg)}">${avg}%</span></td>
                    </tr>`;
                }).join('') : '<tr><td colspan="20" style="padding:26px;color:#94a3b8">Sin estudiantes para mostrar.</td></tr>'}
              </tbody>
            </table>
          </div>`;

        bodyHTML = controlsHTML + configBarHTML + mobileListHTML + desktopTableHTML;
      } else {
        // ── TAB RESUMEN (exacto Flutter _buildTabResumen) ──
        bodyHTML = controlsHTML + `
          <div class="sl-resumen-head">
            <span>${ui.resumenDetalle ? 'VISTA DETALLADA' : 'VER DETALLE DE SELLOS'}</span>
            <label class="sl-switch"><input type="checkbox" id="sl-resumen-detalle" ${ui.resumenDetalle ? 'checked' : ''} /></label>
          </div>
          ${ui.resumenDetalle ? `
            <div class="sl-table-wrap" style="margin-top:10px">
              <table class="sl-table">
                <thead><tr><th style="width:44px">N°</th><th class="sl-col-name">Estudiante</th>${sealsAll.map(s => `<th>${esc(s.nombre)}</th>`).join('')}<th>Total %</th></tr></thead>
                <tbody>
                  ${filteredStudents.map((st, idx) => `
                    <tr>
                      <td>${idx + 1}</td>
                      <td class="sl-col-name">${esc(st.nombre)}</td>
                      ${sealsAll.map(s => `<td><input type="number" min="0" class="sl-cell-input" style="width:52px;height:30px" data-seal-inp="${esc(s.id)}" data-st="${esc(st.id)}" value="${getCount(s.id, st.id)}" /></td>`).join('')}
                      <td><span class="sl-score-badge ${scoreClass(getGeneralAvg(st.id, true))}">${getGeneralAvg(st.id, true)}%</span></td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          ` : `
            <div class="sl-student-list">
              ${filteredStudents.length ? filteredStudents.map((st, idx) => {
                const total = getGeneralAvg(st.id, true);
                const filled = sealsAll.filter(s => (getGrade(s, st.id) ?? 0) > 0).length;
                const fillPct = sealsAll.length ? Math.round((filled / sealsAll.length) * 100) : 0;
                return `
                  <div class="sl-student-row" style="cursor:pointer" data-detail-st="${esc(st.id)}">
                    <span class="sl-row-num ${total > 0 ? 'has-val' : ''}">${idx + 1}</span>
                    <div class="sl-row-info">
                      <strong>${esc(st.nombres)}</strong>
                      <small>${filled}/${sealsAll.length} sellos registrados${st.apellidos ? ' · ' + esc(st.apellidos) : ''}</small>
                    </div>
                    <span class="sl-score-badge ${scoreClass(total)}">${total}%</span>
                  </div>`;
              }).join('') : '<div class="sl-empty"><strong>Sin estudiantes</strong>No hay registros para este filtro.</div>'}
            </div>
          `}`;
      }
    }

    const saveBarHTML = ui.dirty ? `
      <div class="sl-save-bar">
        <span style="font-size:0.78rem;font-weight:700;color:#fde68a">Cambios guardados en la planilla</span>
        <button type="button" class="sl-btn sl-btn-green" id="sl-save-bar-btn">${SVG.save}<span>Guardar Sellos</span></button>
      </div>` : '';

    container.innerHTML = `<section class="sl-root">${appbarHTML}${selectionHeaderHTML}${bodyHTML}${saveBarHTML}</section>`;

    // ── LISTENERS ──
    container.querySelector('#sl-back-btn')?.addEventListener('click', () => {
      ui.screen = 'dashboard';
      ui.activeSealId = '';
      ui.creatingSeal = false;
      rerender();
    });
    container.querySelector('#sl-sel-nivel')?.addEventListener('change', e => {
      ui.selNivelKey = e.target.value;
      ui.activeSealId = '';
      rerender();
    });
    container.querySelector('#sl-sel-paralelo')?.addEventListener('change', e => {
      ui.selParalelo = e.target.value;
      ui.activeSealId = '';
      rerender();
    });
    container.querySelector('#sl-sel-modulo')?.addEventListener('change', e => {
      ui.selModuloNum = Number(e.target.value);
      ui.activeSealId = '';
      rerender();
    });
    container.querySelector('[data-open-general]')?.addEventListener('click', () => {
      ui.screen = 'general'; ui.tab = 'registro'; ui.selDim = ''; ui.activeSealId = ''; rerender();
    });
    container.querySelector('[data-open-digitales]')?.addEventListener('click', () => {
      ui.screen = 'digitales'; ui.tab = 'digitales'; rerender();
    });
    container.querySelectorAll('[data-open-nivel]').forEach(b => b.onclick = () => {
      ui.screen = 'nivel'; ui.selNivelKey = b.dataset.openNivel; ui.tab = 'registro'; ui.selDim = ''; ui.activeSealId = ''; rerender();
    });
    container.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
      ui.tab = b.dataset.tab;
      if (b.dataset.tab === 'digitales') ui.screen = 'digitales';
      else if (ui.screen === 'digitales') ui.screen = ui.selNivelKey ? 'nivel' : 'general';
      rerender();
    });
    container.querySelector('#sl-quick-grid')?.addEventListener('click', () => {
      ui.tab = ui.tab === 'resumen' ? 'registro' : 'resumen';
      ui.screen = 'nivel';
      rerender();
    });
    container.querySelector('#sl-quick-config')?.addEventListener('click', () => {
      ui.tab = ui.tab === 'digitales' ? 'registro' : 'digitales';
      ui.screen = ui.tab === 'digitales' ? 'digitales' : 'nivel';
      rerender();
    });
    container.querySelector('#sl-sel-dim')?.addEventListener('change', e => {
      ui.selDim = e.target.value;
      ui.tab = 'registro';
      ui.screen = 'nivel';
      ui.activeSealId = '';
      ui.creatingSeal = false;
      rerender();
    });
    container.querySelector('#sl-sel-active-seal')?.addEventListener('change', e => {
      ui.activeSealId = e.target.value;
      rerender();
    });
    container.querySelectorAll('[data-pick-seal]').forEach(b => b.onclick = () => {
      ui.activeSealId = b.dataset.pickSeal;
      rerender();
    });
    container.querySelector('#sl-search-open')?.addEventListener('click', () => {
      ui.isSearching = true;
      rerender();
      container.querySelector('#sl-search-input')?.focus();
    });
    container.querySelector('#sl-search-close')?.addEventListener('click', () => {
      ui.isSearching = false;
      ui.search = '';
      rerender();
    });
    container.querySelector('#sl-search-input')?.addEventListener('input', e => {
      ui.search = e.target.value;
      const q = ui.search.trim().toLowerCase();
      container.querySelectorAll('.sl-student-row, .sl-table tbody tr').forEach((row, i) => {
        const txt = (row.textContent || '').toLowerCase();
        row.style.display = (!q || txt.includes(q) || String(i + 1) === q) ? '' : 'none';
      });
    });
    container.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => {
      ui.filter = ui.filter === b.dataset.filter ? '' : b.dataset.filter;
      rerender();
    });
    container.querySelector('#sl-new-seal-btn')?.addEventListener('click', () => abrirModalSello());
    container.querySelector('#sl-new-inline-btn')?.addEventListener('click', () => { ui.creatingSeal = true; rerender(); container.querySelector('#sl-new-inline-name')?.focus(); });
    container.querySelector('#sl-new-inline-cancel')?.addEventListener('click', () => { ui.creatingSeal = false; rerender(); });
    container.querySelector('#sl-new-inline-ok')?.addEventListener('click', () => {
      const nom = container.querySelector('#sl-new-inline-name')?.value.trim();
      if (!nom) return toast('Escribe un nombre para el sello.');
      const store = getFisicosStore();
      const id = 'sello_' + Date.now();
      store.evaluations.push({
        id, courseKey: cursoPrincipal ? cursoPrincipal.key : 'general',
        nombre: nom, dimension: ui.selDim || 'hacer', maxSeals: 10, autoMax: true,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
      });
      saveFisicosStore(store);
      ui.creatingSeal = false;
      ui.activeSealId = id;
      toast('Sello creado.');
      rerender();
    });
    container.querySelector('#sl-edit-seal-btn')?.addEventListener('click', () => activeSeal && abrirModalSello(activeSeal));
    container.querySelector('#sl-del-seal-btn')?.addEventListener('click', () => {
      if (!activeSeal) return;
      document.querySelector('dialog.sl-native-dlg')?.remove();
      const dlg = document.createElement('dialog');
      dlg.className = 'sl-native-dlg';
      dlg.innerHTML = `
        <div style="width:52px;height:52px;margin:0 auto 12px;border-radius:50%;background:rgba(220,38,38,0.2);border:1.5px solid #f87171;color:#fca5a5;display:grid;place-items:center">${SVG.trash}</div>
        <h3 style="margin:0 0 6px;font-size:1.06rem;font-weight:800;color:#fff">Eliminar este sello</h3>
        <p style="margin:0 0 10px;font-size:0.82rem;color:#cbd5e1">Se eliminará <strong style="color:#fff">${esc(activeSeal.nombre)}</strong> y todos los sellos registrados de este criterio.</p>
        <div style="font-size:0.74rem;color:#fca5a5;background:rgba(220,38,38,0.14);border:1px solid rgba(248,113,113,0.4);border-radius:10px;padding:7px 10px;margin-bottom:16px">Esta acción no se puede deshacer.</div>
        <div style="display:flex;justify-content:center;gap:10px">
          <button type="button" class="sl-btn" data-del-cancel>Cancelar</button>
          <button type="button" class="sl-btn" style="background:#dc2626;border-color:#f87171;color:#fff" data-del-confirm>Eliminar sello</button>
        </div>`;
      document.body.appendChild(dlg);
      dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
      dlg.addEventListener('close', () => dlg.remove());
      dlg.querySelector('[data-del-cancel]').onclick = () => dlg.close();
      dlg.querySelector('[data-del-confirm]').onclick = () => {
        const store = getFisicosStore();
        store.evaluations = store.evaluations.filter(e => e.id !== activeSeal.id);
        delete store.counts[activeSeal.id];
        saveFisicosStore(store);
        if (cursoPrincipal) eliminarCriterioExterno(cursoPrincipal, ctx.gestion, ctx.semestre, activeSeal.id);
        ui.activeSealId = '';
        dlg.close();
        toast('Sello eliminado.');
        rerender();
      };
      dlg.showModal();
    });
    container.querySelector('#sl-automax-toggle')?.addEventListener('change', e => {
      if (!activeSeal) return;
      const store = getFisicosStore();
      const item = store.evaluations.find(x => x.id === activeSeal.id);
      if (item) item.autoMax = e.target.checked;
      saveFisicosStore(store);
      rerender();
    });
    container.querySelector('#sl-tope-input')?.addEventListener('change', e => {
      if (!activeSeal) return;
      const store = getFisicosStore();
      const item = store.evaluations.find(x => x.id === activeSeal.id);
      if (item) item.maxSeals = Math.max(1, Number(e.target.value) || 1);
      saveFisicosStore(store);
      rerender();
    });
    container.querySelectorAll('[data-seal-inp]').forEach(inp => inp.addEventListener('change', () => {
      setCount(inp.dataset.sealInp, inp.dataset.st, inp.value);
      rerender();
    }));
    container.querySelectorAll('[data-detail-st]').forEach(el => el.addEventListener('click', () => {
      const st = students.find(x => x.id === el.dataset.detailSt);
      if (st) abrirDesgloseModal(st);
    }));
    container.querySelector('#sl-resumen-detalle')?.addEventListener('change', e => {
      ui.resumenDetalle = e.target.checked;
      rerender();
    });
    container.querySelector('#sl-save-bar-btn')?.addEventListener('click', () => {
      if (activeSeal && cursoPrincipal) {
        const notas = {};
        const max = getMax(activeSeal);
        students.forEach(st => {
          const raw = getCount(activeSeal.id, st.id);
          if (raw === '') return;
          const pct = Math.min(100, Math.max(0, Math.round((Number(raw) / max) * 100)));
          notas[st.id] = pct;
          if (st.ci) notas[st.ci] = pct;
          if (st.matriculaId) notas[st.matriculaId] = pct;
        });
        publicarCriterioExterno(cursoPrincipal, ctx.gestion, ctx.semestre, activeSeal.id, {
          origen: 'sellos',
          dimension: activeSeal.dimension,
          titulo: activeSeal.criterioTitulo || activeSeal.nombre,
          notas
        });
      }
      ui.dirty = false;
      toast('Sellos guardados y enviados a Valoración (' + (activeSeal ? dimLabel(activeSeal.dimension) : 'criterio') + ').');
      rerender();
    });
    container.querySelector('#sl-export-btn')?.addEventListener('click', exportarCSV);

    // Digitales
    container.querySelector('#sl-toggle-asis')?.addEventListener('change', e => {
      window.ceaSellos.setDigitalesEnAsistencia(e.target.checked);
      toast(e.target.checked ? 'Sellos digitales activados en Asistencia.' : 'Sellos digitales desactivados en Asistencia.');
      rerender();
    });
    container.querySelector('#sl-calc-mode')?.addEventListener('change', e => {
      const g = container.querySelector('#sl-calc-goal');
      if (g) g.disabled = e.target.value !== 'fixed';
    });
    container.querySelector('#sl-save-calc')?.addEventListener('click', () => {
      const next = getConfig();
      next.sealCalculationMode = container.querySelector('#sl-calc-mode').value;
      next.sealFixedGoal = Math.max(1, Number(container.querySelector('#sl-calc-goal').value) || 10);
      saveConfig(next);
      toast('Cálculo automático guardado.');
      rerender();
    });
    container.querySelector('#sl-save-slots')?.addEventListener('click', () => {
      const next = getConfig();
      next.slots = next.slots.map((s, i) => {
        const iconKey = container.querySelector(`[data-slot-icon="${i}"]`)?.value || s.icono;
        const found = ICONOS_SELLO.find(ic => ic.key === iconKey);
        return {
          ...s,
          activo: Boolean(container.querySelector(`[data-slot-active="${i}"]`)?.checked),
          nombre: (container.querySelector(`[data-slot-name="${i}"]`)?.value || s.nombre).trim() || s.nombre,
          icono: iconKey,
          emoji: found ? found.emoji : s.emoji,
          dimension: container.querySelector(`[data-slot-dim="${i}"]`)?.value || s.dimension
        };
      });
      saveConfig(next);
      toast('Sellos digitales guardados.');
      rerender();
    });
  };
})();
