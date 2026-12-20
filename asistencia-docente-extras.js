(() => {
  'use strict';

  const LS_ASISTENCIA = 'cea_asistencia_docente_v1';
  const LS_ENCARGADO = 'cea_director_encargado_v1';
  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

  function leerLS(key, fb) {
    try {
      const r = localStorage.getItem(key);
      return r ? JSON.parse(r) : fb;
    } catch (_) {
      return fb;
    }
  }
  function guardarLS(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch (_) {}
  }
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function norm(s) {
    return String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  }
  function fmtDMY(iso) {
    if (!iso || typeof iso !== 'string') return '';
    const p = iso.slice(0, 10).split('-');
    return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : iso;
  }
  function hoyIso() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  function dmy(iso) {
    if (!iso || iso.length < 10) return iso || '';
    const [y, m, d] = iso.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }
  function hhmmToMin(s) {
    const m = String(s || '').match(/(\d{1,2})\s*:\s*(\d{2})/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  }
  function diaNombre(iso) {
    return DIAS[new Date(iso + 'T12:00:00').getDay()] || 'Lunes';
  }
  function obtenerDocentesLista() {
    const map = leerLS('cea_docentes', {}) || {};
    const elim = new Set(leerLS('cea_docentes_eliminados', []) || []);
    const vistos = new Set();
    const out = [];
    Object.entries(map).forEach(([k, nom]) => {
      const clean = String(nom || '').trim();
      if (!clean || clean === '—' || elim.has(k)) return;
      if (!k.startsWith('hum-') && !k.startsWith('tec-')) return;
      const n = norm(clean);
      if (vistos.has(n)) return;
      vistos.add(n);
      out.push({ id: `${k.startsWith('hum-') ? 'hum' : 'tec'}-${n.replace(/[^a-z0-9]+/g, '-')}`, key: k, nombre: clean, area: k.startsWith('hum-') ? 'Humanística' : 'Técnica' });
    });
    out.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    return out;
  }

  // ─── 1. DIRECTOR ENCARGADO (Permiso temporal o permanente para llamar asistencia) ───
  window.esDocenteDirectorEncargado = function (docInfo) {
    const cfg = leerLS(LS_ENCARGADO, null);
    if (!cfg || !cfg.activo || !cfg.nombre) return false;
    const nomDoc = norm(docInfo?.name || docInfo?.nombre || docInfo?.user || '');
    if (!nomDoc || (norm(cfg.nombre) !== nomDoc && !norm(cfg.nombre).includes(nomDoc) && !nomDoc.includes(norm(cfg.nombre)))) {
      return false;
    }
    if (cfg.modo === 'fechas') {
      const hoy = hoyIso();
      if (cfg.fechaIni && hoy < cfg.fechaIni) return false;
      if (cfg.fechaFin && hoy > cfg.fechaFin) return false;
    }
    if (!cfg.todoElDia && cfg.horaIni && cfg.horaFin) {
      const now = new Date();
      const mNow = now.getHours() * 60 + now.getMinutes();
      const mIni = hhmmToMin(cfg.horaIni);
      const mFin = hhmmToMin(cfg.horaFin);
      if (mIni !== null && mFin !== null && (mNow < mIni || mNow > mFin)) return false;
    }
    return true;
  };

  window.abrirDirectorEncargadoModal = function () {
    let dlg = document.getElementById('ad-modal-dir-encargado');
    if (dlg) dlg.remove();
    const cfg = leerLS(LS_ENCARGADO, {
      activo: false,
      nombre: '',
      modo: 'permanente',
      fechaIni: hoyIso(),
      fechaFin: hoyIso(),
      todoElDia: true,
      horaIni: '07:30',
      horaFin: '19:00'
    });
    const docs = obtenerDocentesLista();

    dlg = document.createElement('dialog');
    dlg.id = 'ad-modal-dir-encargado';
    dlg.className = 'ad-modal';
    dlg.style.width = 'min(540px, 94vw)';
    dlg.innerHTML = `
      <div class="ad-modal-head">
        <h3>Director Encargado — Permiso para Llamar Lista</h3>
        <button type="button" class="ad-modal-close" id="de-close" aria-label="Cerrar">&times;</button>
      </div>
      <div class="ad-modal-body" style="gap:12px">
        <p style="margin:0;font-size:0.8rem;color:#cbd5e1;line-height:1.45">Designa a un docente como <strong>Director Encargado</strong> para que pueda llamar Asistencia Docente desde su propia cuenta durante un periodo permanente o en fechas y horarios específicos.</p>

        <label class="ad-auto-toggle" style="width:fit-content">
          <input type="checkbox" id="de-activo" ${cfg.activo ? 'checked' : ''}>
          <span>Habilitar Director Encargado</span>
        </label>

        <div class="ad-field">
          <label for="de-docente">Docente designado</label>
          <select id="de-docente" class="ad-nice-select">
            <option value="">— Seleccionar docente —</option>
            ${docs.map(d => `<option value="${esc(d.nombre)}" ${norm(cfg.nombre) === norm(d.nombre) ? 'selected' : ''}>${esc(d.nombre)} (${esc(d.area)})</option>`).join('')}
          </select>
        </div>

        <div class="ad-field">
          <label for="de-modo">Vigencia del permiso</label>
          <select id="de-modo" class="ad-nice-select">
            <option value="permanente" ${cfg.modo !== 'fechas' ? 'selected' : ''}>Permanente (hasta desactivar)</option>
            <option value="fechas" ${cfg.modo === 'fechas' ? 'selected' : ''}>Solo en determinadas fechas</option>
          </select>
        </div>

        <div class="ad-form-row" id="de-fechas-box" style="display:${cfg.modo === 'fechas' ? 'grid' : 'none'}">
          <div class="ad-field">
            <label for="de-f-ini">Desde fecha</label>
            <input type="date" id="de-f-ini" value="${esc(cfg.fechaIni || hoyIso())}">
          </div>
          <div class="ad-field">
            <label for="de-f-fin">Hasta fecha</label>
            <input type="date" id="de-f-fin" value="${esc(cfg.fechaFin || hoyIso())}">
          </div>
        </div>

        <div style="padding:10px 12px;border-radius:12px;background:#0f1d3d;border:1px solid #254078;display:flex;flex-direction:column;gap:8px">
          <label class="ad-auto-toggle" style="width:fit-content">
            <input type="checkbox" id="de-todo-dia" ${cfg.todoElDia !== false ? 'checked' : ''}>
            <span>Permitir todo el día</span>
          </label>
          <div class="ad-form-row" id="de-horas-box" style="display:${cfg.todoElDia === false ? 'grid' : 'none'}">
            <div class="ad-field">
              <label for="de-h-ini">Desde hora (24h)</label>
              <input type="text" id="de-h-ini" value="${esc(cfg.horaIni || '07:30')}" placeholder="07:30">
            </div>
            <div class="ad-field">
              <label for="de-h-fin">Hasta hora (24h)</label>
              <input type="text" id="de-h-fin" value="${esc(cfg.horaFin || '19:00')}" placeholder="19:00">
            </div>
          </div>
        </div>

        <div class="ad-modal-footer">
          <span id="de-msg" style="margin-right:auto;font-size:0.76rem;color:#86efac;font-weight:700"></span>
          <button type="button" class="ad-btn-secondary" id="de-cancel">Cancelar</button>
          <button type="button" class="ad-btn-primary" id="de-save" style="text-shadow:0 1.5px 3px rgba(2,6,23,0.75)">Guardar delegación</button>
        </div>
      </div>
    `;
    document.body.append(dlg);
    const q = s => dlg.querySelector(s);
    const cerrar = () => { dlg.close(); dlg.remove(); };
    q('#de-close').onclick = cerrar;
    q('#de-cancel').onclick = cerrar;
    q('#de-modo').onchange = () => { q('#de-fechas-box').style.display = q('#de-modo').value === 'fechas' ? 'grid' : 'none'; };
    q('#de-todo-dia').onchange = () => { q('#de-horas-box').style.display = q('#de-todo-dia').checked ? 'none' : 'grid'; };
    q('#de-save').onclick = () => {
      const next = {
        activo: q('#de-activo').checked,
        nombre: q('#de-docente').value,
        modo: q('#de-modo').value,
        fechaIni: q('#de-f-ini').value,
        fechaFin: q('#de-f-fin').value,
        todoElDia: q('#de-todo-dia').checked,
        horaIni: q('#de-h-ini').value.trim() || '07:30',
        horaFin: q('#de-h-fin').value.trim() || '19:00'
      };
      guardarLS(LS_ENCARGADO, next);
      q('#de-msg').textContent = next.activo && next.nombre ? `${next.nombre} habilitado como Director Encargado.` : 'Delegación desactivada.';
      setTimeout(cerrar, 750);
    };
    dlg.showModal();
  };

  // ─── 2. FICHA INDIVIDUAL DE DOCENTE / ADMINISTRATIVO (MÉTRICAS + NOTAS + PDF/IMPRIMIR) ───
  function calcularResumenNotasDocente(persona, gestion, semestre) {
    const registros = leerLS('cea_calificaciones_registros', []) || [];
    const nomNorm = norm(persona.nombre);
    const areaKeys = new Set(Array.isArray(persona.areaKeys) ? persona.areaKeys : []);
    const delDocente = registros.filter(r => {
      if (!r) return false;
      if (String(r.gestion || '') && String(r.gestion) !== String(gestion)) return false;
      if (r.areaKey && areaKeys.has(r.areaKey)) return true;
      const docNom = norm(r.docenteNombre || r.docente || '');
      return docNom && (docNom === nomNorm || docNom.includes(nomNorm) || nomNorm.includes(docNom));
    });
    const total = delDocente.length;
    const publicadas = delDocente.filter(r => String(r.estado || '').toUpperCase() === 'PUBLICADO').length;
    const enEdicion = Math.max(0, total - publicadas);
    const pct = total ? Math.round((publicadas / total) * 100) : 0;
    return { total, publicadas, enEdicion, pct, planillas: delDocente };
  }

  function imprimirReporteIndividual(persona, dataGestion, fechasLista, tituloRango, descargar, opts = {}) {
    const gestion = opts.gestion || (fechasLista[0] || hoyIso()).slice(0, 4);
    const semestre = opts.semestre || 'Primer Semestre';
    const catLbl = persona.categoria === 'administrativo' ? 'Personal Administrativo' : (persona.categoria === 'humanistica' ? 'Área Humanística' : 'Área Técnica');
    const rows = fechasLista.map((f, i) => {
      const m = dataGestion[f]?.[persona.id] || {};
      const st = m.estado || '';
      const stLbl = st === 'P' ? 'Presente' : st === 'A' ? 'Atraso' : st === 'F' ? 'Falta' : st === 'L' ? 'Licencia' : 'Sin registro';
      return `
        <tr>
          <td>${i + 1}</td>
          <td>${dmy(f)}</td>
          <td>${diaNombre(f)}</td>
          <td class="st-${st}">${stLbl}</td>
          <td>${esc(m.horaEntrada || m.hora || '—')}</td>
          <td>${esc(m.horaSalida || '—')}</td>
          <td>${esc(m.metodo === 'qr' ? 'QR' : m.metodo === 'facial' ? 'Facial' : m.metodo === 'subcentro_gps' ? 'Subcentro GPS' : (st ? 'Manual' : '—'))}</td>
        </tr>
      `;
    }).join('');
    let cP = 0, cA = 0, cF = 0, cL = 0;
    fechasLista.forEach(f => {
      const st = dataGestion[f]?.[persona.id]?.estado;
      if (st === 'P') cP++; else if (st === 'A') cA++; else if (st === 'F') cF++; else if (st === 'L') cL++;
    });
    const tot = cP + cA + cF + cL;
    const pct = tot ? Math.round(((cP + cA) / tot) * 100) : 0;
    const now = new Date();
    const emision = `${dmy(hoyIso())} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const dirTexto = (leerLS('cea_textos', {})?.director_nombre) || document.getElementById('display-director-nombre')?.textContent?.trim() || 'DIRECCIÓN CEA';
    const logoSrc = (location.protocol === 'file:' && window.KARDEX_LOGO_BASE64) ? window.KARDEX_LOGO_BASE64 : 'logo.png';

    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Reporte Individual — ${esc(persona.nombre)}</title>
      <style>
        @page{size:letter portrait;margin:9mm 10mm}
        *{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}
        body{font:8.5pt Arial,sans-serif;color:#0f172a;margin:0;background:#fff}
        .head{display:flex;align-items:center;justify-content:space-between;border:1pt solid #acc3b2;border-bottom:2.2pt solid #063b17;border-radius:7pt;padding:7pt 10pt;margin-bottom:7pt;background:#f8fbf9}
        .meta{display:grid;grid-template-columns:repeat(3,1fr);gap:4pt 10pt;background:#f1f7f2;border:0.8pt solid #acc3b2;padding:6pt 10pt;border-radius:6pt;margin-bottom:7pt;font-size:7.9pt}
        .kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:5pt;margin-bottom:7pt}
        .kpi{border:0.8pt solid #acc3b2;border-radius:6pt;padding:4pt 6pt;text-align:center;background:#fff}
        .kpi b{display:block;font-size:11pt;color:#063b17}
        .kpi span{font-size:6.8pt;color:#475569;text-transform:uppercase;font-weight:700}
        .tbl-wrap{border:0.8pt solid #acc3b2;border-radius:6pt;overflow:hidden}
        table{width:100%;border-collapse:collapse;font-size:7.7pt}
        th,td{border-bottom:0.5pt solid #cbd5e1;border-right:0.5pt solid #dbe3dd;padding:3.2pt 4.5pt;text-align:center}
        th:last-child,td:last-child{border-right:0}
        tbody tr:last-child td{border-bottom:0}
        th{background:#e7f3ea;color:#063b17;font-weight:700;text-transform:uppercase;font-size:7pt}
        tbody tr:nth-child(even) td{background:#f8fbf9}
        .st-P{background:#dcfce7!important;color:#14532d;font-weight:700}
        .st-A{background:#fef3c7!important;color:#92400e;font-weight:700}
        .st-F{background:#fee2e2!important;color:#991b1b;font-weight:700}
        .st-L{background:#e0f2fe!important;color:#075985;font-weight:700}
        .firmas{display:flex;justify-content:center;gap:28pt;margin-top:16mm;text-align:center;font-size:7.5pt}
        .firma-box{display:inline-block;width:auto;border-top:0.9pt solid #0f172a;padding:3pt 6pt 0;white-space:nowrap}
      </style></head><body>
      <div class="head">
        <div style="display:flex;align-items:center;gap:8pt">
          <img src="${logoSrc}" alt="CEA" style="height:14mm;width:auto">
          <div>
            <div style="font-size:6.8pt;font-weight:700;color:#0c5825">CENTRO DE EDUCACIÓN ALTERNATIVA</div>
            <h2 style="margin:0;color:#063b17;font-size:11.5pt">CEA "MADRE MARIE POUSSEPIN"</h2>
            <div style="font-size:6.8pt;color:#475569">Chulumani – Sud Yungas – La Paz · Bolivia</div>
          </div>
        </div>
        <div style="text-align:right">
          <div style="font-size:9.2pt;font-weight:800;color:#063b17">REPORTE INDIVIDUAL DE ASISTENCIA</div>
          <div style="font-size:7.4pt;color:#334155"><strong>Periodo:</strong> ${esc(tituloRango)}</div>
          <div style="font-size:6.8pt;color:#475569">Gestión ${esc(gestion)} · ${esc(semestre)} · Emitido: ${emision}</div>
        </div>
      </div>
      <div class="meta">
        <div><strong>Personal:</strong> ${esc(persona.nombre)}</div>
        <div><strong>Cargo / Área:</strong> ${esc(persona.cargo || '')}</div>
        <div><strong>Categoría:</strong> ${esc(catLbl)}</div>
        <div><strong>Turno:</strong> ${esc(persona.turno || 'Mañana')}</div>
        <div><strong>Días evaluados:</strong> ${fechasLista.length}</div>
        <div><strong>Con registro:</strong> ${tot}</div>
      </div>
      <div class="kpis">
        <div class="kpi"><b>${cP}</b><span>Presentes</span></div>
        <div class="kpi"><b>${cA}</b><span>Atrasos</span></div>
        <div class="kpi"><b>${cF}</b><span>Faltas</span></div>
        <div class="kpi"><b>${cL}</b><span>Licencias</span></div>
        <div class="kpi" style="background:#e7f3ea"><b>${pct}%</b><span>Asistencia</span></div>
      </div>
      <div class="tbl-wrap">
        <table><thead><tr><th style="width:24pt">N°</th><th style="width:58pt">Fecha</th><th style="width:58pt">Día</th><th style="width:66pt">Estado</th><th style="width:56pt">Entrada</th><th style="width:56pt">Salida</th><th style="width:68pt">Medio</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="7" style="padding:10pt;color:#64748b">Sin registros en el rango seleccionado.</td></tr>'}</tbody></table>
      </div>
      <div class="firmas">
        ${(persona.id === 'adm-director' || /director/i.test(persona.cargo || ''))
          ? `<div class="firma-box"><strong>${esc(dirTexto)}</strong><br><strong>DIRECTOR(A)</strong><br><span style="font-size:6.4pt;color:#475569">CEA "Madre Marie Poussepín"</span></div>`
          : `<div class="firma-box"><strong>${esc(persona.nombre)}</strong><br>Docente / Interesado(a)<br><span style="font-size:6.4pt;color:#475569">CEA "Madre Marie Poussepín"</span></div>
             <div class="firma-box"><strong>${esc(dirTexto)}</strong><br><strong>DIRECTOR(A)</strong><br><span style="font-size:6.4pt;color:#475569">CEA "Madre Marie Poussepín"</span></div>`}
      </div></body></html>`;

    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;left:-15000px;top:0;width:210mm;height:297mm;border:0;pointer-events:none';
    document.body.append(frame);
    const w = frame.contentWindow;
    w.document.write(html);
    w.document.close();

    if (descargar && typeof window.prepararHojasAsistencia === 'function' && typeof window.crearPdfAsistencia === 'function') {
      void (async () => {
        try {
          const hojas = await window.prepararHojasAsistencia(w.document, 'portrait');
          const pdf = await window.crearPdfAsistencia(hojas, 'portrait');
          const blob = pdf.output('blob');
          const nombre = `Asistencia_${norm(persona.nombre).replace(/\s+/g, '_')}.pdf`;
          frame.remove();
          if (typeof window.presentarPdfListoCEA === 'function') window.presentarPdfListoCEA(blob, nombre);
          else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = nombre; document.body.append(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 60000);
          }
        } catch (_) {
          frame.remove();
        }
      })();
    } else {
      w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), { once: true });
      setTimeout(() => { if (frame.isConnected) frame.remove(); }, 120000);
      w.focus();
      w.print();
    }
  }

  window.abrirFichaIndividualDocente = function (persona, opts = {}) {
    if (!persona) return;
    const gestion = String(opts.gestion || new Date().getFullYear());
    const semestre = opts.semestre || 'Primer Semestre';
    const fechaActiva = opts.fechaActiva || hoyIso();
    const dataGestion = (leerLS(LS_ASISTENCIA, {}) || {})[gestion] || {};
    const todasFechas = Object.keys(dataGestion).sort();

    // Calcular % del semestre actual
    const esPrimero = String(semestre).toLowerCase().includes('primer');
    const mIni = esPrimero ? 0 : 6;
    const mFin = esPrimero ? 5 : 11;
    const fechasSem = todasFechas.filter(f => {
      const m = Number(f.slice(5, 7)) - 1;
      return m >= mIni && m <= mFin;
    });

    const contar = (lista) => {
      let P = 0, A = 0, F = 0, L = 0;
      lista.forEach(f => {
        const st = dataGestion[f]?.[persona.id]?.estado;
        if (st === 'P') P++; else if (st === 'A') A++; else if (st === 'F') F++; else if (st === 'L') L++;
      });
      const tot = P + A + F + L;
      const pct = tot ? Math.round(((P + A) / tot) * 100) : 0;
      return { P, A, F, L, tot, pct };
    };

    const stSem = contar(fechasSem);
    const notas = calcularResumenNotasDocente(persona, gestion, semestre);

    let dlg = document.getElementById('ad-modal-ficha-doc');
    if (dlg) dlg.remove();
    dlg = document.createElement('dialog');
    dlg.id = 'ad-modal-ficha-doc';
    dlg.className = 'ad-modal is-wide';
    dlg.innerHTML = `
      <div class="ad-modal-head">
        <h3>Ficha Individual — ${esc(persona.nombre)}</h3>
        <button type="button" class="ad-modal-close" id="fi-close" aria-label="Cerrar">&times;</button>
      </div>
      <div class="ad-modal-body" style="gap:12px">
        <div class="ad-ficha-hero">
          <div style="display:flex;align-items:center;gap:12px;min-width:0">
            ${opts.fotoAvatar ? `<img src="${opts.fotoAvatar}" alt="" class="ad-ficha-avatar">` : `<div class="ad-ficha-avatar is-init">${esc(String(persona.nombre || 'P').slice(0, 2).toUpperCase())}</div>`}
            <div>
              <strong style="font-size:1.05rem;color:#fff;display:block">${esc(persona.nombre)}</strong>
              <div style="font-size:0.78rem;color:#93c5fd">${esc(persona.cargo || '')} · Turno ${esc(persona.turno || '')}</div>
            </div>
          </div>
          <div class="ad-ficha-pct-box">
            <span>Asistencia del ${esc(semestre)}</span>
            <strong>${stSem.pct}%</strong>
            <small>P ${stSem.P} · A ${stSem.A} · F ${stSem.F} · L ${stSem.L}</small>
          </div>
        </div>

        ${persona.categoria !== 'administrativo' ? `
          <div class="ad-ficha-notas-box">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
              <strong>Estado de subida de notas (${esc(gestion)})</strong>
              <span style="font-size:0.78rem;color:${notas.pct === 100 && notas.total ? '#86efac' : '#fde68a'};font-weight:800">
                ${notas.total ? `${notas.publicadas}/${notas.total} publicadas (${notas.enEdicion} pendiente${notas.enEdicion === 1 ? '' : 's'})` : 'Sin planillas registradas'}
              </span>
            </div>
            <div class="as-progress-track" style="margin-top:6px"><div class="as-progress-fill-ok" style="width:${notas.pct}%"></div></div>
          </div>
        ` : ''}

        <div class="ad-reg-tabs" role="tablist">
          <button type="button" class="ad-reg-tab" data-fi-tab="semanal" aria-selected="true">Semanal</button>
          <button type="button" class="ad-reg-tab" data-fi-tab="mensual" aria-selected="false">Mensual</button>
          <button type="button" class="ad-reg-tab" data-fi-tab="semestral" aria-selected="false">Semestral</button>
          <button type="button" class="ad-reg-tab" data-fi-tab="anual" aria-selected="false">Anual</button>
        </div>

        <div id="fi-breadcrumb" style="display:none;align-items:center;gap:8px;font-size:0.78rem;color:#93c5fd"></div>
        <div id="fi-tab-content" class="ad-ficha-grid"></div>

        <div class="sub-card" style="display:flex;flex-direction:column;gap:8px">
          <strong style="font-size:0.84rem;color:#dbeafe">Imprimir o guardar PDF individual por rango de fechas</strong>
          <div class="ad-form-row">
            <div class="ad-field">
              <label for="fi-rango-preset">Periodo rápido</label>
              <select id="fi-rango-preset" class="ad-nice-select">
                <option value="custom">Rango personalizado</option>
                <option value="dia">Día exacto (${dmy(fechaActiva)})</option>
                <option value="semana">Semana actual</option>
                <option value="mes">Mes actual</option>
                <option value="semestre">Semestre actual</option>
                <option value="anio">Año entero (${gestion})</option>
              </select>
            </div>
            <div class="ad-field">
              <label for="fi-desde">Desde</label>
              <input type="text" readonly id="fi-desde" data-iso="${fechaActiva}" value="${fmtDMY(fechaActiva)}" style="cursor:pointer" placeholder="Elegir inicio…">
            </div>
            <div class="ad-field">
              <label for="fi-hasta">Hasta</label>
              <input type="text" readonly id="fi-hasta" data-iso="${fechaActiva}" value="${fmtDMY(fechaActiva)}" style="cursor:pointer" placeholder="Elegir final…">
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px">
            <button type="button" class="ad-btn-secondary" id="fi-btn-print">Imprimir Individual</button>
            <button type="button" class="ad-btn-primary" id="fi-btn-pdf">Descargar PDF Individual</button>
          </div>
        </div>
      </div>
    `;
    document.body.append(dlg);
    const q = s => dlg.querySelector(s);
    const cerrar = () => { dlg.close(); dlg.remove(); };
    q('#fi-close').onclick = cerrar;

    const breadcrumb = q('#fi-breadcrumb');
    const construirSemanasMes = (y, mIdx) => {
      const ultimo = new Date(y, mIdx + 1, 0).getDate();
      const out = [];
      let cur = [];
      for (let day = 1; day <= ultimo; day++) {
        const dt = new Date(y, mIdx, day);
        if (dt.getDay() === 0) continue;
        cur.push(`${y}-${String(mIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
        if (dt.getDay() === 6 || day === ultimo) { out.push(cur); cur = []; }
      }
      return out;
    };

    const renderDiasLista = (fechasArr, onBack) => {
      const cont = q('#fi-tab-content');
      if (onBack) {
        breadcrumb.style.display = 'flex';
        breadcrumb.innerHTML = `<button type="button" class="ad-btn-secondary" id="fi-back-btn" style="min-height:28px;padding:0 10px;font-size:0.74rem">← Volver</button><span>Días individuales de la semana seleccionada</span>`;
        breadcrumb.querySelector('#fi-back-btn').onclick = onBack;
      } else {
        breadcrumb.style.display = 'none';
      }
      cont.innerHTML = fechasArr.map(f => {
        const m = dataGestion[f]?.[persona.id] || {};
        const st = m.estado || '';
        return `<div class="ad-ficha-mini st-${st}"><strong>${diaNombre(f)}</strong><small>${dmy(f)}</small><span>${st || '—'} ${m.horaEntrada ? m.horaEntrada.slice(0, 5) : ''}</span></div>`;
      }).join('');
    };

    const renderSemanasMes = (y, mIdx, onBack) => {
      const cont = q('#fi-tab-content');
      if (onBack) {
        breadcrumb.style.display = 'flex';
        breadcrumb.innerHTML = `<button type="button" class="ad-btn-secondary" id="fi-back-btn" style="min-height:28px;padding:0 10px;font-size:0.74rem">← Volver a meses</button><span>Semanas de ${MESES[mIdx]} ${y} (clic para ver días)</span>`;
        breadcrumb.querySelector('#fi-back-btn').onclick = onBack;
      } else {
        breadcrumb.style.display = 'none';
      }
      const semanas = construirSemanasMes(y, mIdx);
      cont.innerHTML = semanas.map((arr, idx) => {
        const c = contar(arr);
        const rangoTxt = `${arr[0].slice(8, 10)}–${arr[arr.length - 1].slice(8, 10)} ${MESES[mIdx].slice(0, 3)}`;
        return `<button type="button" class="ad-ficha-mini is-clickable" data-sem-idx="${idx}"><strong>Semana ${idx + 1} (${rangoTxt})</strong><span>${c.tot ? c.pct + '%' : '—'}</span><small>P ${c.P} · A ${c.A} · F ${c.F} · L ${c.L}</small></button>`;
      }).join('');
      cont.querySelectorAll('[data-sem-idx]').forEach(btn => {
        btn.onclick = () => renderDiasLista(semanas[Number(btn.dataset.semIdx)], () => renderSemanasMes(y, mIdx, onBack));
      });
    };

    const renderTab = (tab) => {
      dlg.querySelectorAll('[data-fi-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.fiTab === tab)));
      const cont = q('#fi-tab-content');
      const dRef = new Date(fechaActiva + 'T12:00:00');
      if (tab === 'semanal') {
        const diff = (dRef.getDay() + 6) % 7;
        const lun = new Date(dRef); lun.setDate(dRef.getDate() - diff);
        const diasSem = [];
        for (let i = 0; i < 6; i++) {
          const cur = new Date(lun); cur.setDate(lun.getDate() + i);
          diasSem.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`);
        }
        renderDiasLista(diasSem, null);
      } else if (tab === 'mensual') {
        renderSemanasMes(dRef.getFullYear(), dRef.getMonth(), null);
      } else if (tab === 'semestral' || tab === 'anual') {
        breadcrumb.style.display = 'none';
        const idxMeses = tab === 'semestral'
          ? Array.from({ length: 6 }, (_, i) => mIni + i)
          : Array.from({ length: 12 }, (_, i) => i);
        cont.innerHTML = idxMeses.map(mi => {
          const pref = `${gestion}-${String(mi + 1).padStart(2, '0')}`;
          const fs = todasFechas.filter(f => f.startsWith(pref));
          const c = contar(fs);
          return `<button type="button" class="ad-ficha-mini is-clickable" data-mes-idx="${mi}"><strong>${MESES[mi]}</strong><span>${c.tot ? c.pct + '%' : '—'}</span><small>P ${c.P} · A ${c.A} · F ${c.F} · L ${c.L}</small></button>`;
        }).join('');
        cont.querySelectorAll('[data-mes-idx]').forEach(btn => {
          btn.onclick = () => renderSemanasMes(Number(gestion), Number(btn.dataset.mesIdx), () => renderTab(tab));
        });
      }
    };
    dlg.querySelectorAll('[data-fi-tab]').forEach(b => { b.onclick = () => renderTab(b.dataset.fiTab); });

    const setFiIso = (el, iso) => {
      if (!el) return;
      el.dataset.iso = iso;
      el.value = fmtDMY(iso);
    };
    const fiDesde = q('#fi-desde');
    const fiHasta = q('#fi-hasta');
    if (fiDesde) {
      fiDesde.onclick = () => {
        if (typeof window.abrirCalendarioRangoCEA === 'function') {
          window.abrirCalendarioRangoCEA(fiDesde.dataset.iso || fechaActiva, fiHasta?.dataset.iso || fechaActiva, 'inicio', (ini) => {
            setFiIso(fiDesde, ini);
          });
        }
      };
    }
    if (fiHasta) {
      fiHasta.onclick = () => {
        if (typeof window.abrirCalendarioRangoCEA === 'function') {
          window.abrirCalendarioRangoCEA(fiDesde?.dataset.iso || fechaActiva, fiHasta.dataset.iso || fechaActiva, 'fin', (_ini, fin) => {
            setFiIso(fiHasta, fin);
          });
        }
      };
    }

    const aplicarPreset = () => {
      const p = q('#fi-rango-preset').value;
      const d = new Date(fechaActiva + 'T12:00:00');
      const pad = n => String(n).padStart(2, '0');
      if (p === 'dia') { setFiIso(fiDesde, fechaActiva); setFiIso(fiHasta, fechaActiva); }
      else if (p === 'semana') {
        const lun = new Date(d); lun.setDate(d.getDate() - ((d.getDay() + 6) % 7));
        const sab = new Date(lun); sab.setDate(lun.getDate() + 5);
        setFiIso(fiDesde, `${lun.getFullYear()}-${pad(lun.getMonth() + 1)}-${pad(lun.getDate())}`);
        setFiIso(fiHasta, `${sab.getFullYear()}-${pad(sab.getMonth() + 1)}-${pad(sab.getDate())}`);
      } else if (p === 'mes') {
        const ult = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        setFiIso(fiDesde, `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`);
        setFiIso(fiHasta, `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(ult)}`);
      } else if (p === 'semestre') {
        setFiIso(fiDesde, esPrimero ? `${gestion}-01-01` : `${gestion}-07-01`);
        setFiIso(fiHasta, esPrimero ? `${gestion}-06-30` : `${gestion}-12-31`);
      } else if (p === 'anio') {
        setFiIso(fiDesde, `${gestion}-01-01`);
        setFiIso(fiHasta, `${gestion}-12-31`);
      }
    };
    q('#fi-rango-preset').onchange = aplicarPreset;

    const exportar = (descargar) => {
      const d1 = q('#fi-desde')?.dataset.iso || fechaActiva;
      const d2 = q('#fi-hasta')?.dataset.iso || fechaActiva;
      const lo = d1 <= d2 ? d1 : d2;
      const hi = d1 <= d2 ? d2 : d1;
      const fechasSel = [];
      let cur = new Date(lo + 'T12:00:00');
      const end = new Date(hi + 'T12:00:00');
      let guard = 0;
      while (cur <= end && guard < 400) {
        if (cur.getDay() !== 0) {
          fechasSel.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`);
        }
        cur.setDate(cur.getDate() + 1);
        guard++;
      }
      imprimirReporteIndividual(persona, dataGestion, fechasSel, `${dmy(lo)} al ${dmy(hi)}`, descargar, { gestion, semestre });
    };
    q('#fi-btn-print').onclick = () => exportar(false);
    q('#fi-btn-pdf').onclick = () => exportar(true);

    renderTab('semanal');
    dlg.showModal();
  };
})();
