(() => {
  'use strict';

  const LS_SUB_CFG = 'cea_subcentros_cfg_v1';
  const LS_SUB_DOC = 'cea_subcentros_docentes_v1';
  const LS_SUB_QUEUE = 'cea_subcentros_cola_offline_v1';
  const LS_DEVICE_ID = 'cea_device_id_v1';
  const LS_ASISTENCIA = 'cea_asistencia_docente_v1';
  const LS_ADMIN_STAFF = 'cea_asistencia_docente_admin_v1';

  const DIAS_SEMANA_HAB = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const DIAS_ALL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

  function leerLS(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function guardarLS(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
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

  function norm(s) {
    return String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  }

  function hoyIso() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function horaExacta() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  function diaSemanaDeIso(iso) {
    const d = new Date((iso || hoyIso()) + 'T12:00:00');
    return DIAS_ALL[d.getDay()] || 'Lunes';
  }

  function obtenerDeviceId() {
    let id = leerLS(LS_DEVICE_ID, '');
    if (!id) {
      id = 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
      guardarLS(LS_DEVICE_ID, id);
    }
    return id;
  }

  // Distancia Haversine en metros entre 2 coordenadas GPS
  function distanciaMetros(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = x => (x * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // Genera una coordenada aleatoria dentro de un radio (por defecto 8 a 75 m)
  function desplazarGpsAleatorio(latBase, lngBase, radioMax = 80) {
    const maxR = Math.max(12, Math.min(Number(radioMax) || 80, Number(radioMax) - 5 || 75));
    const minR = Math.min(8, maxR * 0.2);
    const dist = minR + Math.random() * Math.max(1, maxR - minR);
    const ang = Math.random() * Math.PI * 2;
    const dLat = (dist * Math.cos(ang)) / 111320;
    const dLng = (dist * Math.sin(ang)) / (111320 * Math.cos((latBase * Math.PI) / 180) || 1);
    return {
      lat: Number((latBase + dLat).toFixed(6)),
      lng: Number((lngBase + dLng).toFixed(6)),
      distancia: Math.round(dist)
    };
  }

  // Lee sedes/subcentros desde Horarios (SOLO LECTURA, jamás modifica Horarios)
  function obtenerSedesDesdeHorarios() {
    const listaTec = leerLS('cea_sedes_lista', []) || [];
    const listaHum = leerLS('cea_sedes_lista_hum', []) || [];
    const mapa = new Map();
    const agregar = (s, origen) => {
      if (!s || !s.key) return;
      const key = String(s.key).trim();
      if (!mapa.has(key)) {
        mapa.set(key, {
          id: key,
          nombre: String(s.nombre || key).trim(),
          esCentral: key === 'central',
          origenHorario: origen
        });
      }
    };
    agregar({ key: 'central', nombre: 'Sede Central — CEA' }, 'sistema');
    if (Array.isArray(listaTec)) listaTec.forEach(s => agregar(s, 'tecnica'));
    if (Array.isArray(listaHum)) listaHum.forEach(s => agregar(s, 'humanistica'));
    return [...mapa.values()];
  }

  // Lee qué días tiene horario un subcentro como guía (SOLO LECTURA)
  function obtenerDiasGuiaHorario(sedeId) {
    if (!sedeId || sedeId === 'central') return [...DIAS_SEMANA_HAB];
    const detectados = new Set();
    try {
      const kTec = `cea_horarios_matriz_${sedeId}`;
      const kHum = `cea_horarios_matriz_hum_${sedeId}`;
      [leerLS(kTec, null), leerLS(kHum, null)].forEach(mat => {
        if (!mat || typeof mat !== 'object') return;
        const raw = norm(JSON.stringify(mat));
        DIAS_SEMANA_HAB.forEach(dia => {
          const dn = norm(dia);
          if (raw.includes(`"${dn}"`) && !raw.includes(`"${dn}":[]`)) detectados.add(dia);
        });
      });
    } catch (_) {}
    return detectados.size ? [...detectados] : ['Lunes', 'Miércoles', 'Viernes'];
  }

  function leerSubcentrosCfg() {
    const guardado = leerLS(LS_SUB_CFG, null) || {};
    const desdeHorarios = obtenerSedesDesdeHorarios();
    const out = {};

    // Incluir todas las sedes de horarios como base
    desdeHorarios.forEach(s => {
      const ex = guardado[s.id] || {};
      out[s.id] = {
        id: s.id,
        nombre: ex.nombre || s.nombre,
        esCentral: s.id === 'central',
        lat: ex.lat !== undefined ? Number(ex.lat) : null,
        lng: ex.lng !== undefined ? Number(ex.lng) : null,
        radio: Number(ex.radio) > 0 ? Number(ex.radio) : 80,
        diasGuia: Array.isArray(ex.diasGuia) && ex.diasGuia.length ? ex.diasGuia : obtenerDiasGuiaHorario(s.id),
        horaEntrada: ex.horaEntrada || '08:00',
        horaSalida: ex.horaSalida || '12:20',
        origenHorario: ex.origenHorario || s.origenHorario
      };
    });

    // Incluir subcentros creados manualmente solo para asistencia
    Object.entries(guardado).forEach(([id, val]) => {
      if (!out[id] && val && typeof val === 'object') {
        out[id] = {
          id,
          nombre: val.nombre || id,
          esCentral: id === 'central',
          lat: val.lat !== undefined && val.lat !== null ? Number(val.lat) : null,
          lng: val.lng !== undefined && val.lng !== null ? Number(val.lng) : null,
          radio: Number(val.radio) > 0 ? Number(val.radio) : 80,
          diasGuia: Array.isArray(val.diasGuia) && val.diasGuia.length ? val.diasGuia : ['Lunes', 'Miércoles', 'Viernes'],
          horaEntrada: val.horaEntrada || '08:00',
          horaSalida: val.horaSalida || '12:20',
          origenHorario: 'manual'
        };
      }
    });

    return out;
  }

  function guardarSubcentrosCfg(cfg) {
    guardarLS(LS_SUB_CFG, cfg);
  }

  function leerAsignacionesDoc() {
    return leerLS(LS_SUB_DOC, {}) || {};
  }

  function guardarAsignacionesDoc(map) {
    guardarLS(LS_SUB_DOC, map);
  }

  function obtenerPersonalDisponible() {
    const lista = [];
    const adm = leerLS(LS_ADMIN_STAFF, []);
    if (Array.isArray(adm)) {
      adm.forEach(a => {
        if (a && a.id && a.nombre) {
          lista.push({ id: a.id, nombre: a.nombre, cargo: a.cargo || 'Administrativo', categoria: 'administrativo' });
        }
      });
    }
    const docentes = leerLS('cea_docentes', {}) || {};
    const eliminados = new Set(leerLS('cea_docentes_eliminados', []) || []);
    const vistos = new Set();
    Object.entries(docentes).forEach(([k, nom]) => {
      const clean = String(nom || '').trim();
      if (!clean || clean === '—' || eliminados.has(k)) return;
      if (!k.startsWith('hum-') && !k.startsWith('tec-')) return;
      const n = norm(clean);
      if (vistos.has(n)) return;
      vistos.add(n);
      const pref = k.startsWith('hum-') ? 'hum' : 'tec';
      const slug = n.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      lista.push({
        id: `${pref}-${slug || 'doc'}`,
        nombre: clean,
        cargo: k.startsWith('hum-') ? 'Área Humanística' : 'Área Técnica',
        categoria: k.startsWith('hum-') ? 'humanistica' : 'tecnica'
      });
    });
    lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    return lista;
  }

  function obtenerAsignacionPersona(personaId) {
    const all = leerAsignacionesDoc();
    return all[personaId] || { sedes: ['central'], diasPorSede: {} };
  }

  function obtenerColaOffline() {
    return leerLS(LS_SUB_QUEUE, []) || [];
  }

  function guardarColaOffline(cola) {
    guardarLS(LS_SUB_QUEUE, cola);
  }

  // Sincronización automática cuando vuelve internet
  async function sincronizarColaOffline() {
    if (!navigator.onLine) return { synced: 0, pending: obtenerColaOffline().length };
    const cola = obtenerColaOffline();
    if (!cola.length) return { synced: 0, pending: 0 };

    const todo = leerLS(LS_ASISTENCIA, {}) || {};
    let synced = 0;
    cola.forEach(item => {
      const g = String(item.gestion || (item.fecha || hoyIso()).slice(0, 4));
      if (!todo[g]) todo[g] = {};
      if (!todo[g][item.fecha]) todo[g][item.fecha] = {};
      todo[g][item.fecha][item.personaId] = {
        ...(todo[g][item.fecha][item.personaId] || {}),
        estado: item.estado || 'P',
        hora: item.hora,
        horaEntrada: item.tipo === 'entrada' ? item.hora : (todo[g][item.fecha][item.personaId]?.horaEntrada || item.hora),
        horaSalida: item.tipo === 'salida' ? item.hora : (todo[g][item.fecha][item.personaId]?.horaSalida || null),
        fecha: item.fecha,
        diaSemana: diaSemanaDeIso(item.fecha),
        turno: item.turno || 'Subcentro',
        metodo: 'subcentro_gps',
        nombreSnap: item.nombre,
        cargoSnap: item.subcentroNombre,
        gps: {
          subcentroId: item.subcentroId,
          subcentroNombre: item.subcentroNombre,
          lat: item.lat,
          lng: item.lng,
          precision: item.precision,
          distancia: item.distancia,
          fueraRango: !!item.fueraRango,
          foto: item.foto || '',
          deviceId: item.deviceId,
          offlineOriginal: true,
          sincronizadoEn: new Date().toISOString()
        }
      };
      synced++;
    });
    guardarLS(LS_ASISTENCIA, todo);
    guardarColaOffline([]);
    return { synced, pending: 0 };
  }

  window.addEventListener('online', () => {
    void sincronizarColaOffline();
  });

  // ─── Punto Base y GPS Aleatorio (±80 m) para Modo Ultra Instinto / Super Saiyajin ───
  window.generarGpsAleatorioSubcentro = function (subcentroId, fechaIso, gestion) {
    const cfgs = leerSubcentrosCfg();
    const sub = cfgs[subcentroId] || Object.values(cfgs).find(s => !s.esCentral) || cfgs.central;
    const f = fechaIso || hoyIso();
    const g = String(gestion || f.slice(0, 4));
    const todo = leerLS(LS_ASISTENCIA, {}) || {};
    const regDia = (todo[g] && todo[g][f]) || {};

    // 1. Buscar la primera asistencia REAL tomada en ese subcentro ese día
    let baseLat = null;
    let baseLng = null;
    let origen = 'config';
    for (const m of Object.values(regDia)) {
      if (m && m.gps && m.gps.subcentroId === (sub?.id) && typeof m.gps.lat === 'number' && typeof m.gps.lng === 'number' && !m.gps.aleatorioUltra) {
        baseLat = m.gps.lat;
        baseLng = m.gps.lng;
        origen = 'primera_asistencia';
        break;
      }
    }

    // 2. Si no hubo primera asistencia hoy, usar la coordenada configurada del subcentro
    if (baseLat === null && sub && typeof sub.lat === 'number' && typeof sub.lng === 'number') {
      baseLat = sub.lat;
      baseLng = sub.lng;
    }

    if (baseLat === null || baseLng === null) {
      return null;
    }

    const radio = Number(sub?.radio) || 80;
    const punto = desplazarGpsAleatorio(baseLat, baseLng, radio);
    return {
      subcentroId: sub?.id || 'central',
      subcentroNombre: sub?.nombre || 'Subcentro',
      lat: punto.lat,
      lng: punto.lng,
      precision: Math.round(6 + Math.random() * 14),
      distancia: punto.distancia,
      fueraRango: false,
      aleatorioUltra: true,
      origenBase: origen
    };
  };

  // Helpers globales expuestos
  window.subcentrosCEA = {
    leerCfg: leerSubcentrosCfg,
    leerAsignaciones: leerAsignacionesDoc,
    obtenerAsignacionPersona,
    obtenerColaOffline,
    sincronizarColaOffline,
    distanciaMetros
  };

  // Extrae latitud/longitud desde enlaces de Google Maps, DMS o texto "lat, lng"
  function parsearCoordsGoogleMaps(texto) {
    const raw = String(texto || '').trim();
    if (!raw) return null;
    let s = raw;
    try { s = decodeURIComponent(raw); } catch (_) {}

    // Detectar link corto de Google Maps que no incluye coordenadas en el texto
    if (/maps\.app\.goo\.gl|goo\.gl\/maps/i.test(s) && !/@-?\d+\.\d+/.test(s)) {
      return { shortLink: true };
    }

    // Formato DMS (ej. 16°24'32.4"S 67°31'37.2"W)
    const dmsRe = /(\d{1,3})°\s*(\d{1,2})['′]\s*(\d{1,2}(?:\.\d+)?)["″]?\s*([NSns])\s*,?\s*(\d{1,3})°\s*(\d{1,2})['′]\s*(\d{1,2}(?:\.\d+)?)["″]?\s*([EWOewo])/;
    const dm = s.match(dmsRe);
    if (dm) {
      let lat = Number(dm[1]) + Number(dm[2]) / 60 + Number(dm[3]) / 3600;
      let lng = Number(dm[5]) + Number(dm[6]) / 60 + Number(dm[7]) / 3600;
      if (/s/i.test(dm[4])) lat = -lat;
      if (/[wo]/i.test(dm[8])) lng = -lng;
      if (isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
      }
    }

    const patterns = [
      /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
      /@(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/,
      /[?&](?:q|ll|query|center|daddr|saddr|destination)=(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/i,
      /\/place\/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/i,
      /\/search\/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/i,
      /^\s*(-?\d{1,2}\.\d+)\s*[,;\s]+\s*(-?\d{1,3}\.\d+)\s*$/
    ];
    for (const re of patterns) {
      const m = s.match(re);
      if (m) {
        const lat = Number(m[1]);
        const lng = Number(m[2]);
        if (isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
          return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
        }
      }
    }
    return null;
  }

  // Carga bajo demanda de Leaflet para el selector de mapa interactivo
  let leafletPromesa = null;
  function cargarLeaflet() {
    if (window.L && typeof window.L.map === 'function') return Promise.resolve(window.L);
    if (leafletPromesa) return leafletPromesa;
    leafletPromesa = new Promise((resolve, reject) => {
      if (!document.getElementById('leaflet-css-cdn')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css-cdn';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.async = true;
      script.onload = () => resolve(window.L);
      script.onerror = () => { leafletPromesa = null; reject(new Error('No se pudo cargar el mapa. Verifica tu conexión a internet.')); };
      document.head.appendChild(script);
    });
    return leafletPromesa;
  }

  async function abrirSelectorMapaInteractivo({ nombre, latIni, lngIni, radio, onSelect }) {
    let mapDlg = document.getElementById('ad-modal-map-picker');
    if (mapDlg) mapDlg.remove();

    const startLat = (latIni !== null && !isNaN(latIni)) ? Number(latIni) : -16.4090;
    const startLng = (lngIni !== null && !isNaN(lngIni)) ? Number(lngIni) : -67.5270;
    const rMetros = Math.max(20, Number(radio) || 80);

    mapDlg = document.createElement('dialog');
    mapDlg.id = 'ad-modal-map-picker';
    mapDlg.className = 'ad-modal is-wide';
    mapDlg.style.width = 'min(820px, 95vw)';
    mapDlg.innerHTML = `
      <div class="ad-modal-head">
        <h3>Elegir ubicación en el mapa — ${esc(nombre || 'Sede')}</h3>
        <button type="button" class="ad-modal-close" id="mp-close" aria-label="Cerrar">&times;</button>
      </div>
      <div class="ad-modal-body" style="gap:10px">
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
          <input type="text" id="mp-search" placeholder="Buscar lugar (ej. Chulumani, Huancané, Villa Esperanza…)" style="flex:1 1 220px;min-height:34px;padding:0 12px;border-radius:8px;border:1px solid #3b5fa8;background:#081229;color:#f8fafc;font-size:0.8rem">
          <button type="button" class="ad-btn-secondary" id="mp-search-btn" style="min-height:34px;padding:0 12px;font-size:0.76rem">Buscar</button>
          <button type="button" class="ad-btn-secondary" id="mp-my-gps" style="min-height:34px;padding:0 12px;font-size:0.76rem">Mi ubicación</button>
          <button type="button" class="ad-btn-secondary" id="mp-layer-toggle" style="min-height:34px;padding:0 12px;font-size:0.76rem">Satélite</button>
        </div>
        <div id="mp-canvas" style="width:100%;height:380px;border-radius:12px;overflow:hidden;border:1.5px solid #3b5fa8;background:#0b1633;display:flex;align-items:center;justify-content:center;color:#93c5fd;font-size:0.85rem">Cargando mapa interactivo…</div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
          <span id="mp-coords-lbl" style="font-size:0.8rem;color:#cbd5e1;font-weight:700">Haz clic en el mapa o arrastra el marcador azul.</span>
          <div style="display:flex;gap:8px">
            <button type="button" class="ad-btn-secondary" id="mp-cancel" style="min-height:36px">Cancelar</button>
            <button type="button" class="ad-btn-primary" id="mp-confirm" style="min-height:36px">Usar esta ubicación</button>
          </div>
        </div>
      </div>
    `;
    document.body.append(mapDlg);
    mapDlg.showModal();

    const q = sel => mapDlg.querySelector(sel);
    const cerrar = () => { mapDlg.close(); mapDlg.remove(); };
    q('#mp-close').onclick = cerrar;
    q('#mp-cancel').onclick = cerrar;

    let selLat = Number(startLat.toFixed(6));
    let selLng = Number(startLng.toFixed(6));
    const lbl = q('#mp-coords-lbl');
    lbl.textContent = `Seleccionado: ${selLat}, ${selLng} (radio ${rMetros} m)`;

    try {
      const L = await cargarLeaflet();
      const mapEl = q('#mp-canvas');
      mapEl.textContent = '';
      const map = L.map(mapEl).setView([selLat, selLng], 17);

      const calles = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        attribution: '© Google Maps'
      }).addTo(map);
      const hibrido = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        attribution: '© Google Maps'
      });
      const satelite = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        attribution: '© Google Maps'
      });
      const capas = [
        { name: 'Satélite', layer: calles },
        { name: 'Híbrido', layer: satelite },
        { name: 'Calles', layer: hibrido }
      ];
      let capaIdx = 0;

      const marker = L.marker([selLat, selLng], { draggable: true }).addTo(map);
      const circle = L.circle([selLat, selLng], { radius: rMetros, color: '#10b981', fillColor: '#10b981', fillOpacity: 0.18, weight: 2 }).addTo(map);

      const actualizarPunto = (lat, lng, center = false) => {
        selLat = Number(lat.toFixed(6));
        selLng = Number(lng.toFixed(6));
        marker.setLatLng([selLat, selLng]);
        circle.setLatLng([selLat, selLng]);
        if (center) map.setView([selLat, selLng], 18);
        lbl.textContent = `Seleccionado: ${selLat}, ${selLng} (radio ${rMetros} m)`;
      };

      map.on('click', (e) => actualizarPunto(e.latlng.lat, e.latlng.lng));
      marker.on('dragend', () => {
        const p = marker.getLatLng();
        actualizarPunto(p.lat, p.lng);
      });

      q('#mp-layer-toggle').onclick = () => {
        map.removeLayer(capas[capaIdx].layer);
        capaIdx = (capaIdx + 1) % capas.length;
        capas[capaIdx].layer.addTo(map);
        q('#mp-layer-toggle').textContent = capas[capaIdx].name;
      };

      q('#mp-my-gps').onclick = () => {
        if (!navigator.geolocation) return;
        lbl.textContent = 'Buscando tu ubicación GPS actual…';
        navigator.geolocation.getCurrentPosition(pos => {
          actualizarPunto(pos.coords.latitude, pos.coords.longitude, true);
        }, err => {
          lbl.textContent = 'No se pudo obtener GPS: ' + err.message;
        }, { enableHighAccuracy: true, timeout: 15000 });
      };

      const buscarLugar = async () => {
        const txt = q('#mp-search').value.trim();
        if (!txt) return;
        const parsed = parsearCoordsGoogleMaps(txt);
        if (parsed && typeof parsed.lat === 'number') {
          actualizarPunto(parsed.lat, parsed.lng, true);
          return;
        }
        lbl.textContent = 'Buscando…';
        try {
          const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(txt)}`);
          const res = await resp.json();
          if (Array.isArray(res) && res[0]) {
            actualizarPunto(Number(res[0].lat), Number(res[0].lon), true);
          } else {
            lbl.textContent = 'No se encontró ese lugar. Intenta con más detalle.';
          }
        } catch (_) {
          lbl.textContent = 'Sin conexión para buscar lugares.';
        }
      };
      q('#mp-search-btn').onclick = buscarLugar;
      q('#mp-search').onkeydown = (e) => { if (e.key === 'Enter') buscarLugar(); };

      setTimeout(() => map.invalidateSize(), 180);
    } catch (err) {
      q('#mp-canvas').textContent = err.message || 'No se pudo abrir el mapa.';
    }

    q('#mp-confirm').onclick = () => {
      if (typeof onSelect === 'function') onSelect(selLat, selLng);
      cerrar();
    };
  }

  // ─── Modal Director: Configurar Subcentros, GPS, Google Maps, Días por Sede y Docentes ───
  window.abrirGestorSubcentrosDirector = function () {
    let dlg = document.getElementById('ad-modal-subcentros');
    if (dlg) dlg.remove();

    dlg = document.createElement('dialog');
    dlg.id = 'ad-modal-subcentros';
    dlg.className = 'ad-modal is-wide';
    dlg.innerHTML = `
      <div class="ad-modal-head">
        <h3>Subcentros, GPS y Docentes Asignados</h3>
        <button type="button" class="ad-modal-close" id="sub-dlg-close" aria-label="Cerrar">&times;</button>
      </div>
      <div class="ad-modal-body" style="gap:12px">
        <div class="ad-reg-tabs" role="tablist">
          <button type="button" class="ad-reg-tab" data-sub-tab="sedes" aria-selected="true">Subcentros y GPS</button>
          <button type="button" class="ad-reg-tab" data-sub-tab="docentes" aria-selected="false">Asignar Docentes y Días</button>
        </div>

        <div id="sub-pane-sedes" style="display:flex;flex-direction:column;gap:10px">
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:end;padding:10px;border-radius:12px;background:#0f1d3d;border:1px solid #254078">
            <div class="ad-field" style="flex:1 1 200px">
              <label for="sub-new-name">Nuevo subcentro (solo asistencia, no altera Horarios)</label>
              <input type="text" id="sub-new-name" placeholder="Ej. Subcentro Villa Esperanza">
            </div>
            <button type="button" class="ad-btn-primary" id="sub-add-btn" style="min-height:36px">+ Agregar Subcentro</button>
          </div>
          <div id="sub-sedes-list" style="display:flex;flex-direction:column;gap:9px;max-height:54vh;overflow:auto;padding-right:4px"></div>
        </div>

        <div id="sub-pane-docentes" hidden style="display:none;flex-direction:column;gap:10px">
          <p style="margin:0;font-size:0.78rem;color:#93c5fd">Selecciona en qué sede(s) trabaja cada persona (<strong>Sede Central</strong>, <strong>Subcentro</strong> o <strong>ambas</strong>) y configura de forma individual qué días asiste a cada sede.</p>
          <div style="display:flex;gap:8px;align-items:center">
            <input type="search" id="sub-doc-search" placeholder="Buscar docente o administrativo…" style="flex:1;min-height:36px;padding:0 12px;border-radius:999px;border:1px solid #3b5fa8;background:#081229;color:#f8fafc;font-size:0.8rem">
          </div>
          <div id="sub-doc-list" style="display:flex;flex-direction:column;gap:8px;max-height:50vh;overflow:auto;padding-right:4px"></div>
        </div>

        <div class="ad-modal-footer">
          <span id="sub-status-msg" style="margin-right:auto;font-size:0.76rem;color:#86efac;font-weight:700"></span>
          <button type="button" class="ad-btn-secondary" id="sub-dlg-ok">Cerrar</button>
        </div>
      </div>
    `;
    document.body.append(dlg);

    const q = sel => dlg.querySelector(sel);
    const setMsg = (txt) => { const el = q('#sub-status-msg'); if (el) el.textContent = txt || ''; };
    const cerrar = () => { dlg.close(); dlg.remove(); };
    q('#sub-dlg-close').onclick = cerrar;
    q('#sub-dlg-ok').onclick = cerrar;

    const cambiarTab = (k) => {
      dlg.querySelectorAll('[data-sub-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.subTab === k)));
      q('#sub-pane-sedes').hidden = k !== 'sedes';
      q('#sub-pane-sedes').style.display = k === 'sedes' ? 'flex' : 'none';
      q('#sub-pane-docentes').hidden = k !== 'docentes';
      q('#sub-pane-docentes').style.display = k === 'docentes' ? 'flex' : 'none';
      if (k === 'docentes') renderDocentes();
      else renderSedes();
    };
    dlg.querySelectorAll('[data-sub-tab]').forEach(b => { b.onclick = () => cambiarTab(b.dataset.subTab); });

    function renderSedes() {
      const cfgs = leerSubcentrosCfg();
      const cont = q('#sub-sedes-list');
      const items = Object.values(cfgs);
      cont.innerHTML = items.map(s => {
        const diasAct = new Set(Array.isArray(s.diasGuia) && s.diasGuia.length ? s.diasGuia : DIAS_SEMANA_HAB);
        const mapsUrl = (s.lat !== null && s.lng !== null && !isNaN(s.lat) && !isNaN(s.lng))
          ? `https://www.google.com/maps?q=${s.lat},${s.lng}`
          : `https://www.google.com/maps/search/${encodeURIComponent(s.nombre + ' Bolivia')}`;
        return `
        <div class="sub-card" data-sede-id="${esc(s.id)}">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px">
            <div>
              <strong style="color:#f8fafc;font-size:0.88rem">${esc(s.nombre)}</strong>
              <span class="ad-badge ${s.esCentral ? 'ad-badge-manana' : 'ad-badge-hum'}" style="margin-left:6px">${s.esCentral ? 'Sede Central' : 'Subcentro'}</span>
              <span class="ad-badge ad-badge-tec" style="margin-left:4px">${s.origenHorario === 'manual' ? 'Manual' : 'Guía desde Horario'}</span>
            </div>
            ${!s.esCentral && s.origenHorario === 'manual' ? `<button type="button" class="ad-btn-danger" data-del-sede="${esc(s.id)}" style="min-height:28px;font-size:0.72rem;padding:0 10px">Quitar</button>` : ''}
          </div>
          <div class="ad-form-row" style="margin-top:8px">
            <div class="ad-field">
              <label>Latitud GPS</label>
              <input type="number" step="0.000001" data-lat="${esc(s.id)}" value="${s.lat !== null && !isNaN(s.lat) ? s.lat : ''}" placeholder="-16.409000">
            </div>
            <div class="ad-field">
              <label>Longitud GPS</label>
              <input type="number" step="0.000001" data-lng="${esc(s.id)}" value="${s.lng !== null && !isNaN(s.lng) ? s.lng : ''}" placeholder="-67.527000">
            </div>
            <div class="ad-field" style="max-width:110px">
              <label>Radio (m)</label>
              <input type="number" min="20" max="500" data-radio="${esc(s.id)}" value="${s.radio || 80}">
            </div>
            <div class="ad-field" style="max-width:115px">
              <label>Entrada guía</label>
              <input type="time" data-ent="${esc(s.id)}" value="${esc(s.horaEntrada || '08:00')}">
            </div>
            <div class="ad-field" style="max-width:115px">
              <label>Salida guía</label>
              <input type="time" data-sal="${esc(s.id)}" value="${esc(s.horaSalida || '12:20')}">
            </div>
          </div>

          <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:5px;align-items:center">
            <small style="color:#93c5fd;font-weight:700;margin-right:4px">Días de clase de esta sede:</small>
            ${DIAS_SEMANA_HAB.map(d => `
              <button type="button" class="sub-dia-btn ${diasAct.has(d) ? 'is-on' : ''}" data-sede-dia="${esc(s.id)}|${esc(d)}">${d.slice(0, 3)}</button>
            `).join('')}
          </div>

          <div class="sub-maps-row">
            <input type="text" class="sub-maps-input" data-maps-paste="${esc(s.id)}" placeholder="Pega enlace de Google Maps o coords (-16.409, -67.527)">
            <button type="button" class="ad-btn-secondary" data-maps-apply="${esc(s.id)}" style="min-height:30px;font-size:0.73rem;padding:0 10px">Aplicar link</button>
            <button type="button" class="ad-btn-primary" data-map-pick="${esc(s.id)}" style="min-height:30px;font-size:0.73rem;padding:0 11px">Elegir en el mapa</button>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px">
            <button type="button" class="ad-btn-secondary" data-use-gps="${esc(s.id)}" style="min-height:30px;font-size:0.74rem;padding:0 10px">Usar mi ubicación GPS actual</button>
            <button type="button" class="ad-btn-primary" data-save-sede="${esc(s.id)}" style="min-height:30px;font-size:0.74rem;padding:0 12px">Guardar GPS</button>
          </div>
        </div>
      `;
      }).join('');

      cont.querySelectorAll('[data-sede-dia]').forEach(btn => {
        btn.onclick = () => {
          const [sid, dia] = btn.dataset.sedeDia.split('|');
          const all = leerSubcentrosCfg();
          const set = new Set(Array.isArray(all[sid]?.diasGuia) ? all[sid].diasGuia : DIAS_SEMANA_HAB);
          if (set.has(dia)) set.delete(dia); else set.add(dia);
          all[sid] = { ...all[sid], diasGuia: [...set] };
          guardarSubcentrosCfg(all);
          setMsg(`Días actualizados para ${all[sid].nombre}.`);
          renderSedes();
        };
      });

      const aplicarLinkEnSede = (sid) => {
        const raw = cont.querySelector(`[data-maps-paste="${sid}"]`).value;
        const c = parsearCoordsGoogleMaps(raw);
        if (c && c.shortLink) {
          setMsg('Los enlaces cortos (maps.app.goo.gl) no traen coordenadas. Usa "Elegir en el mapa" o copia los números "lat, lng".');
          return;
        }
        if (!c) {
          setMsg('No se encontraron coordenadas válidas. Usa "Elegir en el mapa" o pega "lat, lng".');
          return;
        }
        cont.querySelector(`[data-lat="${sid}"]`).value = c.lat;
        cont.querySelector(`[data-lng="${sid}"]`).value = c.lng;
        const all = leerSubcentrosCfg();
        all[sid] = { ...all[sid], lat: c.lat, lng: c.lng };
        guardarSubcentrosCfg(all);
        setMsg(`Ubicación aplicada y guardada automáticamente: ${c.lat}, ${c.lng}`);
      };

      cont.querySelectorAll('[data-maps-apply]').forEach(btn => {
        btn.onclick = () => aplicarLinkEnSede(btn.dataset.mapsApply);
      });

      cont.querySelectorAll('[data-maps-paste]').forEach(inp => {
        inp.addEventListener('paste', () => {
          setTimeout(() => {
            if (inp.value.trim()) aplicarLinkEnSede(inp.dataset.mapsPaste);
          }, 50);
        });
      });

      cont.querySelectorAll('[data-map-pick]').forEach(btn => {
        btn.onclick = () => {
          const sid = btn.dataset.mapPick;
          const all = leerSubcentrosCfg();
          const s = all[sid] || {};
          const latVal = cont.querySelector(`[data-lat="${sid}"]`).value;
          const lngVal = cont.querySelector(`[data-lng="${sid}"]`).value;
          const radVal = cont.querySelector(`[data-radio="${sid}"]`).value;
          abrirSelectorMapaInteractivo({
            nombre: s.nombre,
            latIni: latVal !== '' ? Number(latVal) : s.lat,
            lngIni: lngVal !== '' ? Number(lngVal) : s.lng,
            radio: Number(radVal) || s.radio || 80,
            onSelect: (lat, lng) => {
              cont.querySelector(`[data-lat="${sid}"]`).value = lat;
              cont.querySelector(`[data-lng="${sid}"]`).value = lng;
              const cfgsNow = leerSubcentrosCfg();
              cfgsNow[sid] = { ...cfgsNow[sid], lat, lng };
              guardarSubcentrosCfg(cfgsNow);
              setMsg(`Ubicación seleccionada y guardada para ${cfgsNow[sid].nombre}: ${lat}, ${lng}`);
            }
          });
        };
      });

      cont.querySelectorAll('[data-use-gps]').forEach(btn => {
        btn.onclick = () => {
          const sid = btn.dataset.useGps;
          if (!navigator.geolocation) { setMsg('Este dispositivo no soporta GPS.'); return; }
          setMsg('Obteniendo ubicación GPS satelital…');
          navigator.geolocation.getCurrentPosition(pos => {
            cont.querySelector(`[data-lat="${sid}"]`).value = pos.coords.latitude.toFixed(6);
            cont.querySelector(`[data-lng="${sid}"]`).value = pos.coords.longitude.toFixed(6);
            setMsg(`Ubicación detectada (precisión ±${Math.round(pos.coords.accuracy)} m). Pulsa Guardar GPS.`);
          }, err => setMsg('No se pudo obtener GPS: ' + err.message), { enableHighAccuracy: true, timeout: 15000 });
        };
      });

      cont.querySelectorAll('[data-save-sede]').forEach(btn => {
        btn.onclick = () => {
          const sid = btn.dataset.saveSede;
          const all = leerSubcentrosCfg();
          const latRaw = cont.querySelector(`[data-lat="${sid}"]`).value;
          const lngRaw = cont.querySelector(`[data-lng="${sid}"]`).value;
          const radio = Math.max(20, Number(cont.querySelector(`[data-radio="${sid}"]`).value) || 80);
          const ent = cont.querySelector(`[data-ent="${sid}"]`).value || '08:00';
          const sal = cont.querySelector(`[data-sal="${sid}"]`).value || '12:20';
          all[sid] = {
            ...all[sid],
            lat: latRaw !== '' ? Number(latRaw) : null,
            lng: lngRaw !== '' ? Number(lngRaw) : null,
            radio,
            horaEntrada: ent,
            horaSalida: sal
          };
          guardarSubcentrosCfg(all);
          setMsg(`GPS guardado para ${all[sid].nombre} (radio ${radio} m).`);
        };
      });

      cont.querySelectorAll('[data-del-sede]').forEach(btn => {
        btn.onclick = () => {
          const sid = btn.dataset.delSede;
          const raw = leerLS(LS_SUB_CFG, {});
          delete raw[sid];
          guardarLS(LS_SUB_CFG, raw);
          renderSedes();
          setMsg('Subcentro quitado.');
        };
      });
    }

    q('#sub-add-btn').onclick = () => {
      const inp = q('#sub-new-name');
      const nombre = String(inp.value || '').trim();
      if (!nombre) return;
      const id = 'sub-' + norm(nombre).replace(/[^a-z0-9]+/g, '-').slice(0, 24);
      const all = leerSubcentrosCfg();
      all[id] = {
        id,
        nombre,
        esCentral: false,
        lat: null,
        lng: null,
        radio: 80,
        diasGuia: ['Lunes', 'Miércoles', 'Viernes'],
        horaEntrada: '08:00',
        horaSalida: '12:20',
        origenHorario: 'manual'
      };
      guardarSubcentrosCfg(all);
      inp.value = '';
      renderSedes();
      setMsg(`Subcentro "${nombre}" creado.`);
    };

    function renderDocentes() {
      const cfgs = Object.values(leerSubcentrosCfg());
      const asigs = leerAsignacionesDoc();
      const busq = norm(q('#sub-doc-search').value);
      const personal = obtenerPersonalDisponible().filter(p => !busq || norm(p.nombre + ' ' + p.cargo).includes(busq));
      const cont = q('#sub-doc-list');

      cont.innerHTML = personal.map(p => {
        const a = asigs[p.id] || { sedes: ['central'], diasPorSede: {} };
        const sedesSet = new Set(Array.isArray(a.sedes) && a.sedes.length ? a.sedes : ['central']);
        const checksSedes = cfgs.map(s => `
          <label class="sub-chip-check ${sedesSet.has(s.id) ? 'is-on' : ''}">
            <input type="checkbox" data-doc-sede="${esc(p.id)}|${esc(s.id)}" ${sedesSet.has(s.id) ? 'checked' : ''}>
            <span>${esc(s.esCentral ? 'Sede Central' : s.nombre)}</span>
          </label>
        `).join('');

        // Mostrar días editables tanto de SEDE CENTRAL como de cada SUBCENTRO habilitado
        const bloquesDias = cfgs.filter(s => sedesSet.has(s.id)).map(s => {
          const diasDefault = Array.isArray(s.diasGuia) && s.diasGuia.length ? s.diasGuia : DIAS_SEMANA_HAB;
          const diasAct = new Set((a.diasPorSede && Array.isArray(a.diasPorSede[s.id])) ? a.diasPorSede[s.id] : diasDefault);
          return `
            <div style="margin-top:6px;padding-top:6px;border-top:1px dashed rgba(96,165,250,0.28);display:flex;flex-wrap:wrap;gap:5px;align-items:center">
              <small style="color:${s.esCentral ? '#fde68a' : '#93c5fd'};font-weight:700;margin-right:4px">${esc(s.esCentral ? 'Sede Central' : s.nombre)}:</small>
              ${DIAS_SEMANA_HAB.map(d => `
                <button type="button" class="sub-dia-btn ${diasAct.has(d) ? 'is-on' : ''}" data-doc-dia="${esc(p.id)}|${esc(s.id)}|${esc(d)}">${d.slice(0, 3)}</button>
              `).join('')}
            </div>
          `;
        }).join('');

        return `
          <div class="sub-card">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px">
              <div>
                <strong style="color:#f8fafc;font-size:0.83rem">${esc(p.nombre)}</strong>
                <small style="color:#94a3b8;margin-left:6px">${esc(p.cargo)}</small>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:5px">${checksSedes}</div>
            </div>
            ${bloquesDias}
          </div>
        `;
      }).join('');

      cont.querySelectorAll('[data-doc-sede]').forEach(chk => {
        chk.onchange = () => {
          const [pid, sid] = chk.dataset.docSede.split('|');
          const all = leerAsignacionesDoc();
          const cur = all[pid] || { sedes: ['central'], diasPorSede: {} };
          const set = new Set(Array.isArray(cur.sedes) ? cur.sedes : ['central']);
          if (chk.checked) set.add(sid); else set.delete(sid);
          if (!set.size) set.add('central');
          all[pid] = { sedes: [...set], diasPorSede: cur.diasPorSede || {} };
          guardarAsignacionesDoc(all);
          setMsg('Asignación actualizada.');
          renderDocentes();
        };
      });

      cont.querySelectorAll('[data-doc-dia]').forEach(btn => {
        btn.onclick = () => {
          const [pid, sid, dia] = btn.dataset.docDia.split('|');
          const all = leerAsignacionesDoc();
          const subCfg = leerSubcentrosCfg()[sid];
          const cur = all[pid] || { sedes: ['central', sid], diasPorSede: {} };
          const dps = cur.diasPorSede || {};
          const set = new Set(Array.isArray(dps[sid]) ? dps[sid] : (subCfg?.diasGuia || DIAS_SEMANA_HAB));
          if (set.has(dia)) set.delete(dia); else set.add(dia);
          dps[sid] = [...set];
          all[pid] = { ...cur, diasPorSede: dps };
          guardarAsignacionesDoc(all);
          setMsg(`Días actualizados (${dia}).`);
          renderDocentes();
        };
      });
    }

    q('#sub-doc-search').oninput = renderDocentes;
    renderSedes();
    dlg.showModal();
  };

  // ─── Personal Administrativo Editable con Usuario, Contraseña y Permisos (Portero / Regente) ───
  function leerAdminsCfg() {
    const arr = leerLS(LS_ADMIN_STAFF, []);
    return Array.isArray(arr) ? arr : [];
  }

  window.abrirPersonalAdminDirector = function (onUpdated) {
    let dlg = document.getElementById('ad-modal-admin-vinculado');
    if (dlg) dlg.remove();

    dlg = document.createElement('dialog');
    dlg.id = 'ad-modal-admin-vinculado';
    dlg.className = 'ad-modal is-wide';
    dlg.innerHTML = `
      <div class="ad-modal-head">
        <h3>Personal Administrativo (Portero, Regente, Secretario)</h3>
        <button type="button" class="ad-modal-close" id="adm-v-close" aria-label="Cerrar">&times;</button>
      </div>
      <div class="ad-modal-body" style="gap:12px">
        <p style="margin:0;font-size:0.79rem;color:#93c5fd">Vinculado con <strong>Docentes y Usuarios</strong> y <strong>Asistencia Docente</strong>. El portero o regente solo accede a los módulos que el Director habilite (Inventario está activo por defecto).</p>

        <div class="sub-card">
          <div class="ad-form-row">
            <div class="ad-field">
              <label for="adm-v-nom">Nombre completo</label>
              <input type="text" id="adm-v-nom" placeholder="Ej. Sr. Carlos Quispe">
            </div>
            <div class="ad-field">
              <label for="adm-v-cargo">Cargo</label>
              <select id="adm-v-cargo">
                <option value="Portero(a)">Portero(a)</option>
                <option value="Regente">Regente</option>
                <option value="Secretario(a)">Secretario(a)</option>
                <option value="Director(a)">Director(a)</option>
                <option value="Administrativo">Administrativo</option>
              </select>
            </div>
            <div class="ad-field">
              <label for="adm-v-turno">Turno</label>
              <select id="adm-v-turno">
                <option value="Mañana y Tarde">Mañana y Tarde</option>
                <option value="Mañana">Mañana</option>
                <option value="Tarde">Tarde</option>
              </select>
            </div>
          </div>
          <div class="ad-form-row" style="margin-top:8px">
            <div class="ad-field">
              <label for="adm-v-user">Usuario de acceso</label>
              <input type="text" id="adm-v-user" placeholder="Ej. portero2026" autocomplete="off">
            </div>
            <div class="ad-field">
              <label for="adm-v-pass">Contraseña</label>
              <input type="text" id="adm-v-pass" placeholder="Ej. 123456" autocomplete="off">
            </div>
            <div style="display:flex;align-items:end">
              <button type="button" class="ad-btn-primary" id="adm-v-add" style="min-height:36px">+ Agregar</button>
            </div>
          </div>
        </div>

        <div id="adm-v-list" style="display:flex;flex-direction:column;gap:8px;max-height:48vh;overflow:auto"></div>

        <div class="ad-modal-footer">
          <span id="adm-v-msg" style="margin-right:auto;font-size:0.76rem;color:#86efac;font-weight:700"></span>
          <button type="button" class="ad-btn-secondary" id="adm-v-ok">Cerrar</button>
        </div>
      </div>
    `;
    document.body.append(dlg);

    const q = sel => dlg.querySelector(sel);
    const setMsg = t => { q('#adm-v-msg').textContent = t || ''; };
    const cerrar = () => { dlg.close(); dlg.remove(); if (typeof onUpdated === 'function') onUpdated(); };
    q('#adm-v-close').onclick = cerrar;
    q('#adm-v-ok').onclick = cerrar;

    const renderLista = () => {
      const admins = leerAdminsCfg();
      const cont = q('#adm-v-list');
      if (!admins.length) {
        cont.innerHTML = `<div style="text-align:center;padding:18px;color:#94a3b8;font-size:0.82rem">Sin personal administrativo registrado.</div>`;
        return;
      }
      cont.innerHTML = admins.map((a, idx) => {
        const perm = a.permisos || { inventario: true, llamarAsistencia: false };
        return `
          <div class="sub-card" data-adm-idx="${idx}">
            <div class="ad-form-row">
              <div class="ad-field">
                <label>Nombre</label>
                <input type="text" data-ef="nombre" value="${esc(a.nombre || '')}">
              </div>
              <div class="ad-field" style="max-width:155px">
                <label>Cargo</label>
                <select data-ef="cargo">
                  ${['Director(a)', 'Regente', 'Portero(a)', 'Secretario(a)', 'Administrativo'].map(c => `<option value="${c}" ${a.cargo === c ? 'selected' : ''}>${c}</option>`).join('')}
                </select>
              </div>
              <div class="ad-field" style="max-width:145px">
                <label>Turno</label>
                <select data-ef="turnoDefault">
                  ${['Mañana y Tarde', 'Mañana', 'Tarde'].map(t => `<option value="${t}" ${(a.turnoDefault || 'Mañana y Tarde') === t ? 'selected' : ''}>${t}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="ad-form-row" style="margin-top:8px">
              <div class="ad-field">
                <label>Usuario</label>
                <input type="text" data-ef="usuario" value="${esc(a.usuario || '')}" placeholder="Sin acceso aún">
              </div>
              <div class="ad-field">
                <label>Contraseña</label>
                <input type="text" data-ef="pass" value="${esc(a.pass || '')}" placeholder="Sin contraseña">
              </div>
              <div style="display:flex;align-items:end;gap:6px">
                <button type="button" class="ad-btn-primary" data-save-adm="${idx}" style="min-height:34px;font-size:0.75rem;padding:0 12px">Guardar</button>
                <button type="button" class="ad-btn-danger" data-del-adm="${idx}" style="min-height:34px;font-size:0.75rem;padding:0 10px">Quitar</button>
              </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:8px;padding-top:8px;border-top:1px dashed rgba(96,165,250,0.25)">
              <label class="sub-chip-check ${perm.inventario !== false ? 'is-on' : ''}">
                <input type="checkbox" data-ep="inventario" ${perm.inventario !== false ? 'checked' : ''}>
                <span>Acceso a Control de Inventario</span>
              </label>
              <label class="sub-chip-check ${perm.llamarAsistencia ? 'is-on' : ''}">
                <input type="checkbox" data-ep="llamarAsistencia" ${perm.llamarAsistencia ? 'checked' : ''}>
                <span>Permitir llamar Asistencia Docente</span>
              </label>
            </div>
          </div>
        `;
      }).join('');

      cont.querySelectorAll('[data-save-adm]').forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.dataset.saveAdm);
          const card = cont.querySelector(`[data-adm-idx="${i}"]`);
          const arr = leerAdminsCfg();
          if (!arr[i]) return;
          arr[i] = {
            ...arr[i],
            nombre: card.querySelector('[data-ef="nombre"]').value.trim() || arr[i].nombre,
            cargo: card.querySelector('[data-ef="cargo"]').value,
            turnoDefault: card.querySelector('[data-ef="turnoDefault"]').value,
            usuario: card.querySelector('[data-ef="usuario"]').value.trim(),
            pass: card.querySelector('[data-ef="pass"]').value.trim(),
            permisos: {
              inventario: card.querySelector('[data-ep="inventario"]').checked,
              llamarAsistencia: card.querySelector('[data-ep="llamarAsistencia"]').checked
            }
          };
          guardarLS(LS_ADMIN_STAFF, arr);
          setMsg(`Cambios guardados para ${arr[i].nombre}.`);
          renderLista();
        };
      });

      cont.querySelectorAll('[data-del-adm]').forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.dataset.delAdm);
          const arr = leerAdminsCfg();
          arr.splice(i, 1);
          guardarLS(LS_ADMIN_STAFF, arr);
          setMsg('Personal quitado.');
          renderLista();
        };
      });
    };

    q('#adm-v-add').onclick = () => {
      const nombre = q('#adm-v-nom').value.trim();
      if (!nombre) return;
      const arr = leerAdminsCfg();
      const cargo = q('#adm-v-cargo').value;
      arr.push({
        id: 'adm-' + norm(cargo + '-' + nombre).replace(/[^a-z0-9]+/g, '-').slice(0, 24) + '-' + Date.now().toString(36).slice(-3),
        nombre,
        cargo,
        categoria: 'administrativo',
        turnoDefault: q('#adm-v-turno').value,
        usuario: q('#adm-v-user').value.trim(),
        pass: q('#adm-v-pass').value.trim(),
        permisos: { inventario: true, llamarAsistencia: false }
      });
      guardarLS(LS_ADMIN_STAFF, arr);
      q('#adm-v-nom').value = '';
      q('#adm-v-user').value = '';
      q('#adm-v-pass').value = '';
      setMsg(`Agregado: ${nombre}`);
      renderLista();
    };

    renderLista();
    dlg.showModal();
  };

  // Validación de inicio de sesión para Portero / Regente / Secretario
  window.validarLoginPersonalAdmin = function (user, pass) {
    const u = String(user || '').trim().toLowerCase();
    const p = String(pass || '').trim();
    if (!u || !p) return null;
    const admins = leerAdminsCfg();
    return admins.find(a => a.usuario && String(a.usuario).trim().toLowerCase() === u && String(a.pass || '') === p) || null;
  };

  // Panel restringido para Portero / Regente (solo los módulos autorizados por el Director)
  window.abrirPanelPersonalAdmin = function (cuenta) {
    const prev = document.getElementById('adm-restricted-panel');
    if (prev) prev.remove();
    const perm = cuenta.permisos || { inventario: true, llamarAsistencia: false };
    const overlay = document.createElement('div');
    overlay.id = 'adm-restricted-panel';
    overlay.className = 'adm-restricted-overlay';
    overlay.innerHTML = `
      <header class="adm-restricted-head">
        <div>
          <strong style="font-size:1rem;color:#fff">${esc(cuenta.nombre)}</strong>
          <div style="font-size:0.75rem;color:#93c5fd">${esc(cuenta.cargo || 'Administrativo')} · Acceso Autorizado</div>
        </div>
        <div class="adm-restricted-nav">
          ${perm.inventario !== false ? `<button type="button" class="ad-btn-primary" id="adm-r-inv" style="min-height:34px">Control de Inventario</button>` : ''}
          ${perm.llamarAsistencia ? `<button type="button" class="ad-btn-secondary" id="adm-r-asis" style="min-height:34px">Llamar Asistencia</button>` : ''}
          <button type="button" class="ad-btn-danger" id="adm-r-salir" style="min-height:34px">Cerrar sesión</button>
        </div>
      </header>
      <main class="adm-restricted-body" id="adm-r-stage"></main>
    `;
    document.body.append(overlay);

    const stage = overlay.querySelector('#adm-r-stage');
    const gestion = String(new Date().getFullYear());
    const abrirInv = () => {
      stage.innerHTML = '';
      window.mostrarControlInventario?.(stage, { rol: 'docente', docInfo: { name: cuenta.nombre, areaKey: 'adm' }, gestion, semestre: 'Primer Semestre' });
    };
    const abrirAsis = () => {
      stage.innerHTML = '';
      window.mostrarAsistenciaDocente?.(stage, gestion, 'Primer Semestre');
    };
    if (overlay.querySelector('#adm-r-inv')) overlay.querySelector('#adm-r-inv').onclick = abrirInv;
    if (overlay.querySelector('#adm-r-asis')) overlay.querySelector('#adm-r-asis').onclick = abrirAsis;
    overlay.querySelector('#adm-r-salir').onclick = () => overlay.remove();

    if (perm.inventario !== false) abrirInv();
    else if (perm.llamarAsistencia) abrirAsis();
    else stage.innerHTML = `<div style="padding:28px;text-align:center;color:#94a3b8">El Director aún no ha habilitado módulos para tu cuenta.</div>`;
  };

  // ─── Pantalla MODO DOCENTE: Asistencia de Subcentro (Offline + GPS + Cámara en vivo) ───
  window.mostrarAsistenciaSubcentroDocente = function (stage, opts = {}) {
    if (!stage) return;
    const docInfo = opts.docInfo || {};
    const gestion = opts.gestion || String(new Date().getFullYear());
    const nombreDoc = String(docInfo.name || docInfo.nombre || docInfo.user || 'Docente').trim();
    const areaPref = String(docInfo.areaKey || '').startsWith('hum-') ? 'hum' : 'tec';
    const docSlug = `${areaPref}-${norm(nombreDoc).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

    // Intentar encontrar ID exacto en la lista de personal
    const personal = obtenerPersonalDisponible();
    const match = personal.find(p => norm(p.nombre) === norm(nombreDoc)) || { id: docSlug, nombre: nombreDoc };
    const personaId = match.id;
    const asig = obtenerAsignacionPersona(personaId);
    const cfgs = leerSubcentrosCfg();
    const sedesDoc = (asig.sedes || ['central']).map(id => cfgs[id]).filter(Boolean);
    const subDefault = sedesDoc.find(s => !s.esCentral) || sedesDoc[0] || cfgs.central;

    let streamCam = null;
    let gpsActual = null;
    let fotoCapturada = '';
    const detenerCam = () => {
      if (streamCam) {
        streamCam.getTracks().forEach(t => t.stop());
        streamCam = null;
      }
    };

    const hoy = hoyIso();
    const diaHoy = diaSemanaDeIso(hoy);
    const colaPend = obtenerColaOffline().filter(x => x.personaId === personaId).length;

    stage.innerHTML = `
      <section class="asis-doc-shell sub-doc-shell">
        <div class="sub-hero-card">
          <div>
            <h2 style="margin:0;color:#fff;font-size:1.18rem">Asistencia de Subcentro</h2>
            <p style="margin:4px 0 0;color:#93c5fd;font-size:0.82rem">${esc(nombreDoc)} · ${esc(diaHoy)} ${esc(hoy.split('-').reverse().join('/'))}</p>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="ad-badge ${navigator.onLine ? 'ad-badge-face-ok' : 'ad-badge-manana'}" id="sub-net-badge">${navigator.onLine ? 'En línea' : 'Sin internet (Offline)'}</span>
            ${colaPend ? `<span class="ad-badge ad-badge-hum" id="sub-pend-badge">${colaPend} pendiente(s)</span>` : ''}
          </div>
        </div>

        <div class="sub-grid-2">
          <div class="sub-card" style="gap:10px;display:flex;flex-direction:column">
            <div class="ad-field">
              <label for="sub-doc-sede-sel">Subcentro / Sede</label>
              <select id="sub-doc-sede-sel">
                ${(sedesDoc.length ? sedesDoc : Object.values(cfgs)).map(s => `<option value="${esc(s.id)}" ${subDefault?.id === s.id ? 'selected' : ''}>${esc(s.nombre)}</option>`).join('')}
              </select>
            </div>

            <div class="sub-gps-box" id="sub-gps-status">
              <span>Pulsa <strong>Obtener GPS</strong> para verificar tu ubicación satelital.</span>
            </div>
            <button type="button" class="ad-btn-secondary" id="sub-btn-gps">Obtener ubicación GPS</button>

            <div class="sub-cam-box">
              <video id="sub-doc-video" playsinline muted autoplay style="width:100%;height:100%;object-fit:cover;transform:scaleX(-1)"></video>
              <img id="sub-doc-preview" alt="Evidencia" style="display:none;width:100%;height:100%;object-fit:cover">
            </div>
            <div style="display:flex;gap:8px">
              <button type="button" class="ad-btn-secondary" id="sub-btn-cam" style="flex:1">Activar cámara en vivo</button>
              <button type="button" class="ad-btn-primary" id="sub-btn-snap" style="flex:1" disabled>Tomar foto evidencia</button>
            </div>
          </div>

          <div class="sub-card" style="gap:12px;display:flex;flex-direction:column;justify-content:space-between">
            <div style="display:flex;flex-direction:column;gap:8px">
              <h3 style="margin:0;color:#fff;font-size:0.95rem">Registrar asistencia</h3>
              <p style="margin:0;font-size:0.8rem;color:#cbd5e1">La cámara debe ser en vivo (no se permiten fotos de galería). Si estás en una zona sin señal de internet, el registro se guarda en tu celular y se enviará solo cuando vuelva la conexión.</p>
              <div id="sub-doc-msg" class="sub-msg-box" hidden></div>
            </div>

            <div style="display:flex;flex-direction:column;gap:9px">
              <button type="button" class="sub-mark-btn is-in" id="sub-btn-entrada">Registrar Entrada</button>
              <button type="button" class="sub-mark-btn is-out" id="sub-btn-salida">Registrar Salida</button>
            </div>

            <div id="sub-doc-history" style="font-size:0.78rem;color:#cbd5e1;border-top:1px solid rgba(59,95,168,0.35);padding-top:10px"></div>
          </div>
        </div>
      </section>
    `;

    const q = sel => stage.querySelector(sel);
    const showMsg = (txt, ok = true) => {
      const box = q('#sub-doc-msg');
      box.hidden = !txt;
      box.textContent = txt;
      box.className = 'sub-msg-box ' + (ok ? 'is-ok' : 'is-warn');
    };

    const renderHistorial = () => {
      const todo = leerLS(LS_ASISTENCIA, {}) || {};
      const m = todo[String(gestion)]?.[hoy]?.[personaId];
      const h = q('#sub-doc-history');
      if (!m || !m.estado) {
        h.innerHTML = `<span style="color:#94a3b8">Aún no registraste asistencia hoy.</span>`;
        return;
      }
      const distTxt = m.gps?.distancia !== undefined ? ` · ${m.gps.distancia} m` : '';
      h.innerHTML = `<strong>Hoy:</strong> Entrada ${esc(m.horaEntrada || m.hora || '—')}${m.horaSalida ? ` · Salida ${esc(m.horaSalida)}` : ''}${distTxt}`;
    };

    q('#sub-btn-gps').onclick = () => {
      if (!navigator.geolocation) {
        showMsg('Tu dispositivo no permite lectura GPS.', false);
        return;
      }
      q('#sub-gps-status').innerHTML = 'Buscando señal satelital GPS…';
      navigator.geolocation.getCurrentPosition(pos => {
        const sid = q('#sub-doc-sede-sel').value;
        const sede = leerSubcentrosCfg()[sid];
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const prec = Math.round(pos.coords.accuracy || 0);
        let dist = null;
        let fuera = false;
        if (sede && typeof sede.lat === 'number' && typeof sede.lng === 'number') {
          dist = Math.round(distanciaMetros(lat, lng, sede.lat, sede.lng));
          fuera = dist > (Number(sede.radio) || 80);
        }
        gpsActual = { lat, lng, precision: prec, distancia: dist, fueraRango: fuera };
        q('#sub-gps-status').innerHTML = dist !== null
          ? `<strong style="color:${fuera ? '#fde68a' : '#86efac'}">GPS listo (±${prec} m)</strong> · Estás a <strong>${dist} m</strong> de ${esc(sede.nombre)} (permitido: ${sede.radio || 80} m)`
          : `<strong style="color:#86efac">GPS listo (±${prec} m)</strong> · Coordenadas ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      }, err => {
        q('#sub-gps-status').innerHTML = `<span style="color:#fca5a5">No se pudo obtener GPS: ${esc(err.message)}</span>`;
      }, { enableHighAccuracy: true, timeout: 18000 });
    };

    q('#sub-btn-cam').onclick = async () => {
      try {
        detenerCam();
        streamCam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        const vid = q('#sub-doc-video');
        const img = q('#sub-doc-preview');
        vid.style.display = 'block';
        img.style.display = 'none';
        vid.srcObject = streamCam;
        q('#sub-btn-snap').disabled = false;
      } catch (err) {
        showMsg('No se pudo abrir la cámara en vivo: ' + err.message, false);
      }
    };

    q('#sub-btn-snap').onclick = () => {
      const vid = q('#sub-doc-video');
      if (!vid.videoWidth) return;
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = Math.round(320 * (vid.videoHeight / vid.videoWidth));
      c.getContext('2d').drawImage(vid, 0, 0, c.width, c.height);
      fotoCapturada = c.toDataURL('image/jpeg', 0.72);
      const img = q('#sub-doc-preview');
      img.src = fotoCapturada;
      img.style.display = 'block';
      vid.style.display = 'none';
      detenerCam();
      showMsg('Foto en vivo capturada correctamente.', true);
    };

    const registrar = async (tipo) => {
      const sid = q('#sub-doc-sede-sel').value;
      const sede = leerSubcentrosCfg()[sid];
      if (!sede) return;
      if (!fotoCapturada) {
        showMsg('Primero activa la cámara en vivo y toma tu foto evidencia.', false);
        return;
      }

      const hora = horaExacta();
      const payload = {
        gestion: String(gestion),
        fecha: hoy,
        personaId,
        nombre: nombreDoc,
        subcentroId: sede.id,
        subcentroNombre: sede.nombre,
        tipo,
        estado: 'P',
        hora,
        turno: sede.esCentral ? 'Mañana y Tarde' : sede.nombre,
        lat: gpsActual?.lat ?? null,
        lng: gpsActual?.lng ?? null,
        precision: gpsActual?.precision ?? null,
        distancia: gpsActual?.distancia ?? null,
        fueraRango: !!gpsActual?.fueraRango,
        foto: fotoCapturada,
        deviceId: obtenerDeviceId()
      };

      // Guardar inmediatamente en registro local del día
      const todo = leerLS(LS_ASISTENCIA, {}) || {};
      if (!todo[payload.gestion]) todo[payload.gestion] = {};
      if (!todo[payload.gestion][hoy]) todo[payload.gestion][hoy] = {};
      const prev = todo[payload.gestion][hoy][personaId] || {};
      todo[payload.gestion][hoy][personaId] = {
        ...prev,
        estado: prev.estado || 'P',
        hora: prev.hora || hora,
        horaEntrada: tipo === 'entrada' ? hora : (prev.horaEntrada || hora),
        horaSalida: tipo === 'salida' ? hora : (prev.horaSalida || null),
        fecha: hoy,
        diaSemana: diaHoy,
        turno: payload.turno,
        metodo: 'subcentro_gps',
        nombreSnap: nombreDoc,
        cargoSnap: sede.nombre,
        gps: {
          subcentroId: sede.id,
          subcentroNombre: sede.nombre,
          lat: payload.lat,
          lng: payload.lng,
          precision: payload.precision,
          distancia: payload.distancia,
          fueraRango: payload.fueraRango,
          foto: payload.foto,
          deviceId: payload.deviceId,
          offlineOriginal: !navigator.onLine
        }
      };
      guardarLS(LS_ASISTENCIA, todo);

      // Si NO hay internet: encolar y mostrar exactamente el aviso pedido
      if (!navigator.onLine) {
        const cola = obtenerColaOffline();
        cola.push(payload);
        guardarColaOffline(cola);
        showMsg('Registro tomado. Se sincronizará en cuanto haya internet.', true);
      } else {
        // Si HAY internet: guardar en silencio (sin aviso de offline)
        showMsg('');
      }
      renderHistorial();
    };

    q('#sub-btn-entrada').onclick = () => registrar('entrada');
    q('#sub-btn-salida').onclick = () => registrar('salida');
    renderHistorial();
  };
})();
