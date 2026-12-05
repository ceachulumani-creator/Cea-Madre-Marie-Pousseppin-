(function () {
  'use strict';

  const colores = {negro:'#161616', azul:'#1645a0'};
  const areasAntiguas = {sistemas:'tec-sis', 'tec-sistemas':'tec-sis', 'sistemas informaticos':'tec-sis',
    'tec-agropecuaria':'tec-agr', agropecuaria:'tec-agr', secretariado:'tec-sec',
    gastronomia:'tec-gas', belleza:'tec-bel', textil:'tec-tex'};
  const lado = 1000, alto = 400, maxPuntos = 2400;
  const sangriaIzq = 500, sangriaDer = 500, sangriaArr = 240, sangriaAba = 320;
  const lienzoAncho = lado + sangriaIzq + sangriaDer;
  const lienzoAlto = alto + sangriaArr + sangriaAba;
  const sesion = () => window.lsGet('cea_session', null);
  const conFirma = actual => ['docente', 'director'].includes(actual?.role);
  let confirmado = null, ocupada = false;

  function cargar(firma, token) {
    const actual = sesion();
    if (!conFirma(actual) || actual.token !== token || !firma) return;
    const formatoAnterior = !Array.isArray(firma.firmas);
    if (!Array.isArray(firma.firmas) && !Array.isArray(firma.trazos)) return;
    if (confirmado?.token === token) {
      const anterior = confirmado.firma;
      if (anterior.revision > firma.revision ||
          (anterior.revision === firma.revision && (!anterior.formatoAnterior || formatoAnterior))) return;
    }
    if (formatoAnterior) {
      firma = {...firma, formatoAnterior:true, seleccion:firma.trazos.length ? 0 : null,
        firmas:firma.trazos.length ? [{trazos:firma.trazos, color:firma.color}] : []};
    }
    confirmado = {token, firma, imagen:null};
  }

  function firmaActual() {
    const actual = sesion();
    return conFirma(actual) && confirmado?.token === actual.token ? confirmado.firma : null;
  }

  const acabados = {
    natural: {size:5.5, smoothing:.5, streamline:.42},
    fino: {size:4.4, smoothing:.55, streamline:.46},
    limpio: {size:5.8, smoothing:.65, streamline:.57},
    marcado: {size:7, smoothing:.5, streamline:.44}
  };
  // La presión calculada usa el mismo formato que la presión del lápiz para
  // reproducir el grosor al volver a abrir o imprimir la firma.
  function aplicarGrosorPorVelocidad(trazo, muestras) {
    const total = muestras.at(-1);
    if (trazo.length < 2 || !total?.distancia) return;
    const rapidez = Math.min(1, Math.max(0, (total.distancia / Math.max(1, total.tiempo) - .25) / .9));
    for (let i = 0; i < trazo.length; i++) {
      const avance = muestras[i].distancia / total.distancia;
      const centro = Math.min(1, Math.min(avance, 1 - avance) / .21);
      const grosor = .9 - rapidez * (.14 + .64 * (1 - centro));
      trazo[i][2] = Math.round(grosor * 1000);
    }
  }

  function dibujarPNG(ctx, png, esquinas) {
    if (!png || !esquinas?.length || (png.complete === false) || (png.complete && !png.naturalWidth)) return;
    const [a, b, , d] = esquinas;
    ctx.save();
    ctx.transform(b[0] - a[0], b[1] - a[1], d[0] - a[0], d[1] - a[1], a[0], a[1]);
    ctx.drawImage(png, 0, 0, 1, 1);
    ctx.restore();
  }

  function empaquetarPNG(png, esquinas, color) {
    const [a, b, , d] = esquinas;
    const puntos = [a, b, d, [b[0] + d[0] - a[0], b[1] + d[1] - a[1]]];
    const xs = puntos.map(p => p[0]), ys = puntos.map(p => p[1]);
    const x = Math.floor(Math.min(...xs)), y = Math.floor(Math.min(...ys));
    const w = Math.ceil(Math.max(...xs)) - x, h = Math.ceil(Math.max(...ys)) - y;
    if (!w || !h || x < -sangriaIzq || y < -sangriaArr || x + w > lado + sangriaDer || y + h > alto + sangriaAba) {
      throw Error('Mueve o reduce la firma para que quede dentro del área azul.');
    }
    const canvas = document.createElement('canvas');
    for (let maximo = 640; maximo >= 96; maximo = Math.floor(maximo * .75)) {
      const escala = Math.min(1, maximo / Math.max(w, h));
      canvas.width = Math.max(1, Math.ceil(w * escala));
      canvas.height = Math.max(1, Math.ceil(h * escala));
      const ctx = canvas.getContext('2d');
      ctx.scale(canvas.width / w, canvas.height / h);
      ctx.translate(-x, -y);
      dibujarPNG(ctx, png, esquinas);
      const src = canvas.toDataURL('image/png');
      if (src.length <= 44000) return { tipo:'png', png:src, rect:{x,y,w,h}, color };
    }
    throw Error('La imagen pesa demasiado. Recorta más cerca de la firma.');
  }

  function dibujar(lienzo, trazos, color, acabado = 'natural', offsetX = 0, offsetY = 0, png = null) {
    const ctx = lienzo.getContext('2d');
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    ctx.save();
    ctx.translate(offsetX, offsetY);
    try {
      ctx.fillStyle = colores[color];
      if (acabado === 'png') {
        dibujarPNG(ctx, png, trazos[0]);
        return;
      }
      if (acabado === 'contorno') {
        window.ceaExtraerFirmaFoto?.pintar(ctx, trazos, color);
        return;
      }
      if (typeof window.ceaTrazoLibre !== 'function') {
        ctx.strokeStyle = colores[color];
        ctx.lineWidth = (acabados[acabado] || acabados.natural).size;
        ctx.lineCap = ctx.lineJoin = 'round';
        for (const trazo of trazos) {
          ctx.beginPath();
          ctx.moveTo(trazo[0][0], trazo[0][1]);
          for (const [x, y] of trazo.slice(1)) ctx.lineTo(x, y);
          ctx.stroke();
        }
        return;
      }
      for (const trazo of trazos) {
        const presionRegistrada = trazo.some(punto => punto.length === 3 && Number.isFinite(punto[2]) && punto[2] >= 0);
        const puntos = trazo.map(([x, y, presion]) => [x, y, Number.isFinite(presion) && presion >= 0 ? presion / 1000 : -1]);
        const contorno = window.ceaTrazoLibre(puntos, {
          ...(acabados[acabado] || acabados.natural), thinning:.58, smoothing:.68, streamline:.58,
          simulatePressure:!presionRegistrada,
          start: !presionRegistrada ? { taper: true } : undefined,
          end: !presionRegistrada ? { taper: true } : undefined, last:true
        });
        if (!contorno.length) continue;
        ctx.beginPath();
        ctx.moveTo(...contorno[0]);
        for (const punto of contorno.slice(1)) ctx.lineTo(...punto);
        ctx.closePath();
        ctx.fill();
      }
    } finally {
      ctx.restore();
    }
  }

  function desbordesTrazos(trazos) {
    const pts = trazos?.flat() || [];
    if (!pts.length) return {izq:0, der:0, arr:0, aba:0};
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of pts) {
      if (p[0] < minX) minX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] > maxY) maxY = p[1];
    }
    return {
      izq: Math.max(0, Math.ceil(-minX + 14)),
      der: Math.max(0, Math.ceil(maxX - lado + 14)),
      arr: Math.max(0, Math.ceil(-minY + 14)),
      aba: Math.max(0, Math.ceil(maxY - alto + 14))
    };
  }

  function imagen(area, rol = 'docente', {ampliada = false} = {}) {
    if (sesion()?.role !== rol) return '';
    const firma = firmaActual();
    const claveArea = valor => {
      const clave = String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
      return Object.hasOwn(areasAntiguas, clave) ? areasAntiguas[clave] : clave;
    };
    if (!firma?.habilitada || (rol === 'docente' && (!area || claveArea(area) !== claveArea(firma.areaKey)))) return '';
    const seleccionada = firma.firmas[firma.seleccion];
    if (!seleccionada) return '';
    if (!confirmado.imagen) confirmado.imagen = imagenTrazo(seleccionada, seleccionada.color || 'azul');
    return etiquetaImagen(confirmado.imagen.src, rol, ampliada, confirmado.imagen.desbordes, confirmado.imagen.rect);
  }

  function etiquetaImagen(src, rol, ampliada = true, desbordes = null, rect = null) {
    const altura = ampliada ? '20mm' : '15mm';
    const ancho = ampliada ? '50mm' : '48mm';
    if (rect) return `<div style="position:relative;width:100%;max-width:${ancho};height:${altura};margin:0 auto;overflow:visible"><img data-firma-docente alt="Firma del ${rol}" src="${src}" style="position:absolute;left:${rect.x / lado * 100}%;top:${rect.y / alto * 100}%;width:${rect.w / lado * 100}%;height:${rect.h / alto * 100}%;max-width:none!important;max-height:none!important;pointer-events:none;z-index:4"></div>`;
    if (!desbordes || (!desbordes.izq && !desbordes.der && !desbordes.arr && !desbordes.aba)) {
      return '<img data-firma-docente alt="Firma del ' + rol + '"' + (src ? ' src="' + src + '"' : ' hidden') +
        ' style="display:block;width:100%;height:' + altura + ';max-height:' + altura + '!important;max-width:' + ancho +
        ';object-fit:contain;object-position:center bottom;margin:0 auto">';
    }
    const leftPct = -(desbordes.izq / lado * 100).toFixed(3);
    const topPct = -(desbordes.arr / alto * 100).toFixed(3);
    const widthPct = ((lado + desbordes.izq + desbordes.der) / lado * 100).toFixed(3);
    const heightPct = ((alto + desbordes.arr + desbordes.aba) / alto * 100).toFixed(3);
    return '<div style="position:relative;width:100%;max-width:' + ancho + ';height:' + altura + ';margin:0 auto;overflow:visible">' +
      '<img data-firma-docente alt="Firma del ' + rol + '"' + (src ? ' src="' + src + '"' : ' hidden') +
      ' style="position:absolute;left:' + leftPct + '%;top:' + topPct + '%;width:' + widthPct + '%;height:' + heightPct +
      '%;max-width:none!important;max-height:none!important;pointer-events:none;z-index:4"></div>';
  }

  function imagenTrazo(firma, color = firma.color) {
    if (firma.tipo === 'png') return {src:firma.png, rect:firma.rect};
    const desbordes = desbordesTrazos(firma.trazos);
    const w = lado + desbordes.izq + desbordes.der;
    const h = alto + desbordes.arr + desbordes.aba;
    const original = Object.assign(document.createElement('canvas'), {width:w, height:h});
    dibujar(original, firma.trazos, color, firma.acabado, desbordes.izq, desbordes.arr);
    return {src: original.toDataURL('image/png'), desbordes};
  }

  async function solicitar(datos, token) {
    try {
      return await window.enviarGoogleSheet({token, ...datos});
    } catch (error) {
      if (error.code === 'PERMISO' && sesion()?.role === 'docente' &&
          /requiere una cuenta de direcci[oó]n/i.test(error.message)) {
        throw Error('La versión publicada de Apps Script todavía no incluye Firma digital. Actualiza la implementación para usarla con tu cuenta docente.');
      }
      throw error;
    }
  }

  async function guardar(datos, token) {
    if (!conFirma(sesion()) || sesion().token !== token) throw Error('La sesión cambió.');
    if (firmaActual()?.formatoAnterior) {
      if (datos.firmaImagen || datos.acabado === 'contorno') throw Error('Actualiza Apps Script para guardar firmas desde fotografías.');
      const {revision, habilitada, trazos, color} = datos;
      datos = {revision, habilitada};
      if (trazos) {
        datos.color = color;
        datos.trazos = trazos.map(trazo => trazo.map(punto => punto.slice(0, 2)));
      }
    }
    let respuesta;
    try {
      respuesta = await solicitar({action:'guardar-firma-docente', ...datos}, token);
    } catch (error) {
      if (error.code === 'CONFLICTO' && sesion()?.token === token) {
        const vigente = await solicitar({action:'obtener-firma-docente'}, token);
        cargar(vigente.firmaDocente, token);
      }
      throw error;
    }
    if (sesion()?.token !== token) throw Error('La sesión cambió.');
    if (!respuesta.firmaDocente) throw Error('El sistema no confirmó la firma.');
    cargar(respuesta.firmaDocente, token);
  }

  function editar(area, indice, terminar) {
    const firma = firmaActual(), token = sesion()?.token;
    if (!firma || ocupada || indice < 0 || indice >= 3 || indice > firma.firmas.length) return;
    const original = firma.firmas[indice];
    const flecha = sentido => `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g ${sentido === 'adelante' ? 'transform="translate(24 0) scale(-1 1)"' : ''}><path d="M8 3 4 7l4 4M4 7h9a6 6 0 0 1 0 12h-2"/></g></svg>`;
    const iconoLapiz = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
    const iconoRotar = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 14a9 9 0 0 1 9-9"/><path d="M3 11.5 5 14l2.5-2"/><path d="M11.5 3 14 5l-2 2.5"/></svg>`;
    const dialogo = document.createElement('dialog');
    dialogo.className = 'firma-docente-dialogo';
    dialogo.id = 'editor-firma-digital';
    dialogo.innerHTML = `
      <div class="firma-dlg-head">
        <div>
          <h3>Editar Firma Digital</h3>
          <p>Puedes firmar en toda el área azul, incluso fuera del recuadro.</p>
        </div>
        <button type="button" data-cancelar class="cea-afi-close-x firma-close-x" aria-label="Cerrar">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="firma-docente-ajustes" style="margin-top:10px">
        <span class="firma-tinta-lbl">Tinta:</span>
        <div class="firma-tinta-pills" role="group" aria-label="Color de tinta">
          <button type="button" class="firma-tinta-pill" data-tinta-pill="negro" aria-pressed="false">Negro</button>
          <button type="button" class="firma-tinta-pill" data-tinta-pill="azul" aria-pressed="false">Azul</button>
        </div>
        <button type="button" class="firma-ajustar-btn" data-modo-mover aria-pressed="false" title="Ajustar firma (mover, agrandar, achicar o girar)" aria-label="Ajustar firma">${iconoLapiz}</button>
        <button type="button" data-foto-firma>Fotografía o añadir imagen</button>
        <input type="checkbox" data-estabilizador checked hidden aria-hidden="true">
      </div>
      <div class="firma-docente-lienzo">
        ${window.vistaFirmaRegistro(`<div class="firma-superficie">
        <canvas tabindex="0" width="${lienzoAncho}" height="${lienzoAlto}" aria-label="Lienzo para dibujar la firma" aria-describedby="firma-guia-teclado"></canvas>
        <div class="firma-seleccion-caja" hidden aria-label="Recuadro de ajuste de firma">
          <button type="button" class="firma-handle-rotar-esquina nw" data-handle="rotar" title="Arrastra para girar la firma" aria-label="Girar firma">${iconoRotar}</button>
          <button type="button" class="firma-handle-rotar-esquina ne" data-handle="rotar" title="Arrastra para girar la firma" aria-label="Girar firma">${iconoRotar}</button>
          <button type="button" class="firma-handle-rotar-esquina sw" data-handle="rotar" title="Arrastra para girar la firma" aria-label="Girar firma">${iconoRotar}</button>
          <button type="button" class="firma-handle-rotar-esquina se" data-handle="rotar" title="Arrastra para girar la firma" aria-label="Girar firma">${iconoRotar}</button>
          <span class="firma-handle-esquina nw" data-handle="nw" title="Arrastra para agrandar o achicar"></span>
          <span class="firma-handle-esquina ne" data-handle="ne" title="Arrastra para agrandar o achicar"></span>
          <span class="firma-handle-esquina sw" data-handle="sw" title="Arrastra para agrandar o achicar"></span>
          <span class="firma-handle-esquina se" data-handle="se" title="Arrastra para agrandar o achicar"></span>
        </div>
        <span class="firma-docente-cursor" aria-hidden="true" hidden></span>
        </div>`)}
      </div>
      <p id="firma-guia-teclado" class="firma-docente-ayuda">Con el teclado, usa las flechas para mover el cursor y la barra espaciadora para iniciar o terminar un trazo.</p>
      <div class="firma-muestra-papel" aria-label="Vista previa de impresión">${window.vistaFirmaRegistro(etiquetaImagen('', sesion().role, true, {izq:sangriaIzq, der:sangriaDer, arr:sangriaArr, aba:sangriaAba}))}</div>
      <div class="firma-dlg-footer">
        <div class="firma-docente-botones">
          <button type="button" data-deshacer title="Atrás" aria-label="Atrás">${flecha('atrás')}</button>
          <button type="button" data-rehacer title="Adelante" aria-label="Adelante">${flecha('adelante')}</button>
          <button type="button" data-borrar>Borrar</button>
        </div>
        <div class="firma-docente-botones">
          <button type="button" data-confirmar>Guardar</button>
        </div>
      </div>
      <p role="status" aria-live="polite" class="firma-dlg-status"></p>`;
    const lienzo = dialogo.querySelector('canvas');
    let colorTinta = original?.color || 'azul';
    const tintaPills = [...dialogo.querySelectorAll('[data-tinta-pill]')];
    const estabilizador = dialogo.querySelector('[data-estabilizador]');
    const cursor = dialogo.querySelector('.firma-docente-cursor');
    const deshacer = dialogo.querySelector('[data-deshacer]'), rehacer = dialogo.querySelector('[data-rehacer]');
    const borrar = dialogo.querySelector('[data-borrar]'), confirmar = dialogo.querySelector('[data-confirmar]');
    const cancelar = dialogo.querySelector('[data-cancelar]'), estado = dialogo.querySelector('[role=status]');
    const rectOriginal = original?.tipo === 'png' ? original.rect : null;
    const esquinasDeRect = ({x,y,w,h}) => [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    const trazos = rectOriginal ? [esquinasDeRect(rectOriginal)] : structuredClone(original?.trazos || []);
    const historial = [], futuros = [];
    let fotoRaster = null;
    let puntero = null, ocupadaEditor = false, dibujandoConTeclado = false, modoMover = Boolean(rectOriginal) || original?.acabado === 'contorno';
    let posicionTeclado = [lado * .15, Math.round(alto * .65)];
    let acabado = rectOriginal ? 'png' : original?.acabado || 'natural';
    const esImagen = () => acabado === 'png' || acabado === 'contorno';
    const foto = dialogo.querySelector('[data-foto-firma]');
    const guia = dialogo.querySelector('#firma-guia-teclado');
    const guiaDibujo = guia.textContent;
    let gesto = null;
    let anguloCaja = 0, cajaBase = null;
    const superficie = dialogo.querySelector('.firma-superficie');
    const cajaSeleccion = dialogo.querySelector('.firma-seleccion-caja');
    const btnMover = dialogo.querySelector('[data-modo-mover]');
    const btnAceptarTf = dialogo.querySelector('[data-tf="aceptar"]');

    const estadoTrazos = () => ({ trazos: structuredClone(trazos), acabado, colorTinta, fotoRaster });

    function recuperarTrazos(estadoAnterior) {
      trazos.splice(0, trazos.length, ...estadoAnterior.trazos);
      acabado = estadoAnterior.acabado;
      fotoRaster = estadoAnterior.fotoRaster;
      colorTinta = estadoAnterior.colorTinta;
    }

    function guardarHistorial() {
      historial.push(estadoTrazos());
      if (historial.length > 60) historial.shift();
      futuros.length = 0;
    }

    function limitesTrazos(lista = trazos) {
      const pts = lista.flat();
      if (!pts.length) return null;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const p of pts) {
        if (p[0] < minX) minX = p[0];
        if (p[1] < minY) minY = p[1];
        if (p[0] > maxX) maxX = p[0];
        if (p[1] > maxY) maxY = p[1];
      }
      return { minX, minY, maxX, maxY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
    }

    function actualizarCajaSeleccion() {
      if (!cajaSeleccion) return;
      if (modoMover && !cajaBase) cajaBase = limitesTrazos();
      const lim = modoMover ? cajaBase : null;
      if (!lim) {
        cajaSeleccion.hidden = true;
        cajaSeleccion.style.transform = '';
        return;
      }
      const pad = 16;
      const x1 = lim.minX - pad, y1 = lim.minY - pad;
      const x2 = lim.maxX + pad, y2 = lim.maxY + pad;
      cajaSeleccion.style.left = (x1 / lado * 100) + '%';
      cajaSeleccion.style.top = (y1 / alto * 100) + '%';
      cajaSeleccion.style.width = (Math.max(32, x2 - x1) / lado * 100) + '%';
      cajaSeleccion.style.height = (Math.max(24, y2 - y1) / alto * 100) + '%';
      cajaSeleccion.style.transform = anguloCaja ? `rotate(${anguloCaja}rad)` : '';
      cajaSeleccion.hidden = false;
    }

    function transformarDesdeBase(base, centro, { dx = 0, dy = 0, escalaX = 1, escalaY = 1, ejeAng = 0, rad = 0 }) {
      const cosR = Math.cos(rad), sinR = Math.sin(rad);
      const cosE = Math.cos(ejeAng), sinE = Math.sin(ejeAng);
      for (let i = 0; i < trazos.length; i++) {
        const src = base[i], dst = trazos[i];
        if (!src || !dst) continue;
        for (let j = 0; j < src.length; j++) {
          const px = src[j][0] - centro.cx;
          const py = src[j][1] - centro.cy;
          const lx = (px * cosE + py * sinE) * escalaX;
          const ly = (-px * sinE + py * cosE) * escalaY;
          const rx = lx * cosE - ly * sinE;
          const ry = lx * sinE + ly * cosE;
          dst[j][0] = Math.round(centro.cx + rx * cosR - ry * sinR + dx);
          dst[j][1] = Math.round(centro.cy + rx * sinR + ry * cosR + dy);
        }
      }
    }

    function iniciarTrazo(posicion, tiempo, presion = null) {
      guardarHistorial();
      gesto = {distancia:0, inicio:tiempo, anterior:posicion, tiempoAnterior:tiempo, muestras:[{distancia:0, tiempo:0}], lapiz:presion !== null};
      trazos.push([[...posicion, presion ?? -1]]);
    }

    function agregarPunto(posicion, tiempo, presion = null, finalizar = false) {
      const trazo = trazos.at(-1);
      const anterior = trazo.at(-1);
      const distancia = Math.hypot(posicion[0] - gesto.anterior[0], posicion[1] - gesto.anterior[1]);
      const velocidad = distancia / Math.max(1, tiempo - gesto.tiempoAnterior);
      const peso = estabilizador.checked && !finalizar ? Math.min(.85, .25 + velocidad * .35) : 1;
      const punto = posicion.map((valor, eje) => anterior[eje] + (valor - anterior[eje]) * peso);
      if (Math.hypot(punto[0] - anterior[0], punto[1] - anterior[1]) < 3) return false;
      gesto.distancia += distancia;
      gesto.anterior = posicion;
      gesto.tiempoAnterior = tiempo;
      gesto.muestras.push({distancia:gesto.distancia, tiempo:Math.max(1, tiempo - gesto.inicio)});
      trazo.push([...punto, presion ?? anterior[2]]);
      return true;
    }
    const presionLapiz = evento => evento.pointerType === 'pen' ? Math.round(evento.pressure * 1000) : null;
    const tieneTrazo = () => trazos.some(trazo => trazo.length > 1);
    const puntos = () => trazos.reduce((total, trazo) => total + trazo.length, 0);
    const muestra = dialogo.querySelector('.firma-muestra-papel img');
    let cuadroMuestra = 0;
    function actualizarMuestra() {
      cuadroMuestra = 0;
      muestra.hidden = !tieneTrazo();
      if (muestra.hidden) muestra.removeAttribute('src');
      else muestra.src = lienzo.toDataURL('image/png');
    }
    const pintar = () => {
      if (gesto && !gesto.lapiz) aplicarGrosorPorVelocidad(trazos.at(-1), gesto.muestras);
      dibujar(lienzo, trazos, colorTinta, acabado, sangriaIzq, sangriaArr, fotoRaster);
      if (!cuadroMuestra) cuadroMuestra = requestAnimationFrame(actualizarMuestra);
    };

    function actualizar() {
      dialogo.dataset.tinta = colorTinta;
      if (!tieneTrazo()) modoMover = false;
      if (!modoMover) { anguloCaja = 0; cajaBase = null; }
      pintar();
      const dibujando = puntero !== null || dibujandoConTeclado;
      deshacer.disabled = ocupadaEditor || dibujando || !historial.length;
      rehacer.disabled = ocupadaEditor || dibujando || !futuros.length;
      borrar.disabled = ocupadaEditor || dibujando || !trazos.length;
      confirmar.disabled = ocupadaEditor || dibujando || !tieneTrazo() || (acabado === 'png' && !fotoRaster);
      tintaPills.forEach(p => {
        p.disabled = ocupadaEditor || acabado === 'png';
        p.setAttribute('aria-pressed', String(p.dataset.tintaPill === colorTinta));
      });
      estabilizador.disabled = cancelar.disabled = ocupadaEditor;
      foto.disabled = ocupadaEditor || dibujando || Boolean(tfActiva);
      guia.textContent = esImagen() ? 'Usa los tiradores para ajustar la posición, el tamaño o el giro de la firma.' : guiaDibujo;
      lienzo.setAttribute('aria-label', esImagen() ? 'Lienzo de ajuste de la firma' : 'Lienzo para dibujar la firma');
      lienzo.classList.toggle('modo-mover', modoMover);
      if (btnMover) {
        btnMover.disabled = ocupadaEditor || dibujando || !tieneTrazo();
        btnMover.setAttribute('aria-pressed', String(modoMover));
      }
      if (btnAceptarTf) {
        btnAceptarTf.hidden = !modoMover;
        btnAceptarTf.disabled = ocupadaEditor || dibujando || !tieneTrazo();
      }
      actualizarCajaSeleccion();
      cursor.classList.toggle('punta-activa', dibujandoConTeclado);
    }

    function terminarTrazo() {
      if (gesto && !gesto.lapiz) aplicarGrosorPorVelocidad(trazos.at(-1), gesto.muestras);
      gesto = null;
      if (trazos.at(-1)?.length === 1) {
        trazos.pop();
        historial.pop();
      }
      actualizar();
    }
    function posicion(evento) {
      const rect = superficie.getBoundingClientRect();
      return [
        Math.round(Math.min(lado + sangriaDer, Math.max(-sangriaIzq, (evento.clientX - rect.left) * lado / rect.width))),
        Math.round(Math.min(alto + sangriaAba, Math.max(-sangriaArr, (evento.clientY - rect.top) * alto / rect.height)))
      ];
    }

    let tfActiva = null;
    function iniciarTransformacion(evento, handle) {
      const lim = cajaBase || limitesTrazos();
      if (!lim) return;
      evento.preventDefault();
      evento.stopPropagation();
      guardarHistorial();
      const rect = superficie.getBoundingClientRect();
      const scx = rect.left + (lim.cx / lado) * rect.width;
      const scy = rect.top + (lim.cy / alto) * rect.height;
      tfActiva = {
        pointerId: evento.pointerId,
        handle,
        base: structuredClone(trazos),
        snapshotInicial: JSON.stringify(trazos),
        centro: { cx: lim.cx, cy: lim.cy },
        cajaBaseInicial: structuredClone(lim),
        anguloCajaBase: anguloCaja,
        rect,
        scx,
        scy,
        x0: evento.clientX,
        y0: evento.clientY,
        ang0: Math.atan2(evento.clientY - scy, evento.clientX - scx),
        dist0: Math.max(12, Math.hypot(evento.clientX - scx, evento.clientY - scy))
      };
      (cajaSeleccion && !cajaSeleccion.hidden ? cajaSeleccion : lienzo).setPointerCapture(evento.pointerId);
    }
    function moverTransformacion(evento) {
      if (!tfActiva || evento.pointerId !== tfActiva.pointerId) return;
      const { handle, base, centro, cajaBaseInicial, anguloCajaBase, rect, scx, scy, x0, y0, ang0, dist0 } = tfActiva;
      if (handle === 'mover') {
        const dx = (evento.clientX - x0) * lado / rect.width;
        const dy = (evento.clientY - y0) * alto / rect.height;
        transformarDesdeBase(base, centro, { dx, dy });
        cajaBase = {
          minX: cajaBaseInicial.minX + dx,
          maxX: cajaBaseInicial.maxX + dx,
          minY: cajaBaseInicial.minY + dy,
          maxY: cajaBaseInicial.maxY + dy,
          cx: cajaBaseInicial.cx + dx,
          cy: cajaBaseInicial.cy + dy
        };
      } else if (handle === 'rotar') {
        const rad = Math.atan2(evento.clientY - scy, evento.clientX - scx) - ang0;
        transformarDesdeBase(base, centro, { rad });
        anguloCaja = anguloCajaBase + rad;
      } else {
        const cosE = Math.cos(anguloCajaBase), sinE = Math.sin(anguloCajaBase);
        const dx0 = x0 - scx, dy0 = y0 - scy;
        const dx1 = evento.clientX - scx, dy1 = evento.clientY - scy;
        const lx0 = dx0 * cosE + dy0 * sinE;
        const ly0 = -dx0 * sinE + dy0 * cosE;
        const lx1 = dx1 * cosE + dy1 * sinE;
        const ly1 = -dx1 * sinE + dy1 * cosE;
        const escalaY = Math.max(0.15, Math.abs(ly0) > 6 ? Math.abs(ly1) / Math.abs(ly0) : 1);
        // Los puntos inferiores conservan el estiramiento libre. Los superiores
        // usan el cambio vertical como referencia para mantener proporción.
        const escalaX = handle === 'nw' || handle === 'ne'
          ? escalaY
          : Math.max(0.15, Math.abs(lx0) > 6 ? Math.abs(lx1) / Math.abs(lx0) : 1);
        transformarDesdeBase(base, centro, { escalaX, escalaY, ejeAng: anguloCajaBase });
        cajaBase = {
          minX: centro.cx + (cajaBaseInicial.minX - centro.cx) * escalaX,
          maxX: centro.cx + (cajaBaseInicial.maxX - centro.cx) * escalaX,
          minY: centro.cy + (cajaBaseInicial.minY - centro.cy) * escalaY,
          maxY: centro.cy + (cajaBaseInicial.maxY - centro.cy) * escalaY,
          cx: centro.cx,
          cy: centro.cy
        };
      }
      pintar();
      actualizarCajaSeleccion();
    }
    function terminarTransformacion(evento) {
      if (!tfActiva || evento.pointerId !== tfActiva.pointerId) return;
      if (JSON.stringify(trazos) === tfActiva.snapshotInicial) historial.pop();
      tfActiva = null;
      actualizar();
    }

    if (cajaSeleccion) {
      cajaSeleccion.onpointerdown = evento => {
        if (ocupadaEditor || tfActiva || puntero !== null || evento.button !== 0 || !modoMover) return;
        const handle = evento.target.closest('[data-handle]')?.dataset.handle || 'mover';
        iniciarTransformacion(evento, handle);
      };
      cajaSeleccion.onpointermove = moverTransformacion;
      cajaSeleccion.onpointerup = cajaSeleccion.onpointercancel = cajaSeleccion.onlostpointercapture = terminarTransformacion;
    }

    lienzo.onpointerdown = evento => {
      if (ocupadaEditor || puntero !== null || tfActiva || evento.button !== 0) return;
      if (modoMover && tieneTrazo()) {
        iniciarTransformacion(evento, 'mover');
        return;
      }
      if (esImagen() || puntos() >= maxPuntos) return;
      evento.preventDefault();
      if (dibujandoConTeclado) {
        dibujandoConTeclado = false;
        terminarTrazo();
      }
      cursor.hidden = true;
      puntero = evento.pointerId;
      lienzo.setPointerCapture(puntero);
      iniciarTrazo(posicion(evento), evento.timeStamp, presionLapiz(evento));
      actualizar();
    };
    lienzo.onpointermove = evento => {
      if (tfActiva) {
        moverTransformacion(evento);
        return;
      }
      if (evento.pointerId !== puntero) return;
      let disponibles = maxPuntos - puntos();
      const muestras = evento.getCoalescedEvents?.();
      for (const muestra of muestras?.length ? muestras : [evento]) {
        if (!disponibles) break;
        const presion = gesto.lapiz ? Math.round(muestra.pressure * 1000) : null;
        if (agregarPunto(posicion(muestra), muestra.timeStamp, presion)) disponibles--;
      }
      pintar();
    };
    lienzo.onpointerup = lienzo.onpointercancel = lienzo.onlostpointercapture = evento => {
      if (tfActiva) {
        terminarTransformacion(evento);
        return;
      }
      if (evento.pointerId !== puntero) return;
      if (evento.type === 'pointerup' && trazos.at(-1).length > 1 && puntos() < maxPuntos) {
        agregarPunto(posicion(evento), evento.timeStamp, null, true);
      }
      puntero = null;
      terminarTrazo();
    };

    if (btnMover) btnMover.onclick = () => {
      if (ocupadaEditor || !tieneTrazo()) return;
      modoMover = !modoMover;
      actualizar();
    };
    if (btnAceptarTf) btnAceptarTf.onclick = () => {
      modoMover = false;
      actualizar();
    };

    const direcciones = {ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0]};
    lienzo.onkeydown = evento => {
      const direccion = direcciones[evento.key];
      if (ocupadaEditor || esImagen() || puntero !== null || !(direccion || evento.code === 'Space')) return;
      evento.preventDefault();
      cursor.hidden = false;
      if (evento.code === 'Space') {
        if (!evento.repeat) {
          if (dibujandoConTeclado) {
            dibujandoConTeclado = false;
            terminarTrazo();
          } else if (puntos() < maxPuntos) {
            dibujandoConTeclado = true;
            iniciarTrazo(posicionTeclado, evento.timeStamp);
            actualizar();
          }
        }
      } else {
        const paso = evento.shiftKey ? 4 : 12;
        const siguiente = [
          Math.max(0, Math.min(lado, posicionTeclado[0] + direccion[0] * paso)),
          Math.max(0, Math.min(alto, posicionTeclado[1] + direccion[1] * paso))
        ];
        if (dibujandoConTeclado && puntos() < maxPuntos &&
            (siguiente[0] !== posicionTeclado[0] || siguiente[1] !== posicionTeclado[1])) {
          agregarPunto(siguiente, evento.timeStamp, null, true);
          pintar();
        }
        posicionTeclado = siguiente;
      }
      cursor.style.left = posicionTeclado[0] / lado * 100 + '%';
      cursor.style.top = posicionTeclado[1] / alto * 100 + '%';
    };
    lienzo.onblur = () => {
      cursor.hidden = true;
      if (!dibujandoConTeclado) return;
      dibujandoConTeclado = false;
      terminarTrazo();
    };
    deshacer.onclick = () => {
      if (!historial.length) return;
      futuros.push(estadoTrazos());
      recuperarTrazos(historial.pop());
      anguloCaja = 0; cajaBase = null;
      actualizar();
    };
    rehacer.onclick = () => {
      if (!futuros.length) return;
      historial.push(estadoTrazos());
      recuperarTrazos(futuros.pop());
      anguloCaja = 0; cajaBase = null;
      actualizar();
    };
    borrar.onclick = () => {
      if (window.confirm('¿Borrar todos los trazos de esta firma en el editor?')) {
        guardarHistorial();
        trazos.length = 0;
        acabado = 'natural';
        fotoRaster = null;
        modoMover = false;
        actualizar();
      }
    };
    tintaPills.forEach(p => {
      p.onclick = () => { colorTinta = p.dataset.tintaPill; actualizar(); };
    });
    foto.onclick = () => {
      const scrollAnterior = dialogo.scrollTop;
      window.ceaAbrirFotoFirma(({ png, tinta }) => {
        guardarHistorial();
        const escala = Math.min((lado * .78) / png.width, (alto * .72) / png.height);
        const w = Math.max(1, Math.round(png.width * escala)), h = Math.max(1, Math.round(png.height * escala));
        trazos.splice(0, trazos.length, esquinasDeRect({ x:Math.round((lado-w)/2), y:Math.round((alto-h)/2), w, h }));
        fotoRaster = png;
        acabado = 'png';
        dialogo.scrollTop = scrollAnterior;
        colorTinta = tinta;
        modoMover = true;
        anguloCaja = 0;
        cajaBase = null;
        actualizar();
      });
    };
    cancelar.onclick = () => dialogo.close();
    confirmar.onclick = async () => {
      if (acabado === 'contorno' && trazos.some(t => t.some(([x, y]) => x < -sangriaIzq || x > lado + sangriaDer || y < -sangriaArr || y > alto + sangriaAba))) {
        estado.textContent = 'Mueve o reduce la firma para que quede dentro del área azul.';
        return;
      }
      modoMover = false;
      ocupada = ocupadaEditor = true;
      estado.textContent = 'Guardando firma…';
      actualizar();
      try {
        let contenido;
        if (acabado === 'png') {
          if (!firma.tiposFirma?.includes('png')) throw Error('La versión publicada de Apps Script todavía no permite guardar firmas PNG. La imagen sigue en el editor.');
          contenido = {trazos:null, firmaImagen:empaquetarPNG(fotoRaster, trazos[0], colorTinta)};
        } else contenido = {trazos, color:colorTinta, acabado};
        await guardar({revision:firma.revision, indiceFirma:indice, seleccion:indice, ...contenido, habilitada:firma.habilitada}, token);
        ocupada = false;
        dialogo.close();
        if (area.isConnected) terminar('Firma guardada.');
      } catch (error) {
        estado.textContent = error.message;
      } finally {
        ocupada = ocupadaEditor = false;
        actualizar();
      }
    };
    dialogo.addEventListener('cancel', evento => {
      if (ocupadaEditor || dibujandoConTeclado) evento.preventDefault();
      if (dibujandoConTeclado) {
        dibujandoConTeclado = false;
        terminarTrazo();
      }
    });
    dialogo.onclose = () => { cancelAnimationFrame(cuadroMuestra); dialogo.remove(); };
    document.body.append(dialogo);
    actualizar();
    window.mostrarDialogoAcademico(dialogo);
    if (rectOriginal) {
      const png = new Image();
      png.onload = () => {
        if (acabado !== 'png' || fotoRaster || trazos.length === 0 || !dialogo.open) return;
        fotoRaster = png;
        actualizar();
      };
      png.onerror = () => { if (dialogo.open) estado.textContent = 'No se pudo leer la firma PNG guardada.'; };
      png.src = original.png;
    }
  }

  async function esperarImagenes(raiz) {
    await Promise.all(Array.from(raiz.querySelectorAll('img[data-firma-docente]'), img => img.decode?.().catch(() => {})));
  }

  window.ceaFirmaDocente = {cargar, imagen, esperarImagenes};
  window.prepararFirmaDocente = async function (area) {
    if (!area || area.dataset.lista || !conFirma(sesion())) return;
    area.dataset.lista = 'true';
    const token = sesion().token;
    const interruptor = area.querySelector('[role=switch]');
    const boton = area.querySelector('[data-editar-firma]'), agregar = area.querySelector('[data-agregar-firma]');
    const selector = area.querySelector('[data-seleccionar-firma]');
    const gridBox = area.querySelector('[data-firmas-grid]');
    const estado = area.querySelector('[role=status]');
    function actualizar(mensaje) {
      const firma = firmaActual(), firmas = firma?.firmas || [];
      boton.disabled = ocupada || !firma;
      boton.textContent = firmas.length ? 'Editar firma seleccionada' : 'Dibujar firma';
      agregar.hidden = !firmas.length || Boolean(firma?.formatoAnterior);
      agregar.disabled = ocupada || firmas.length >= 3;
      if (selector) {
        selector.disabled = ocupada || !firmas.length;
        selector.replaceChildren(...firmas.map((_, i) => new Option('Firma ' + (i + 1), String(i))));
        if (firma?.seleccion != null) selector.value = String(firma.seleccion);
      }
      if (gridBox) {
        const cards = [];
        for (let i = 0; i < 3; i++) {
          const item = firmas[i];
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'firma-slot-card' + (item ? '' : ' is-empty');
          card.disabled = ocupada || !firma || (!item && i > firmas.length);
          const seleccionada = Boolean(item && firma?.seleccion === i);
          card.setAttribute('aria-pressed', String(seleccionada));
          if (item) {
            const colorItem = item.color || 'azul';
            const {src, desbordes, rect} = imagenTrazo(item, colorItem);
            const papel = document.createElement('div');
            papel.className = 'firma-muestra-papel';
            papel.dataset.tinta = colorItem;
            papel.innerHTML = window.vistaFirmaRegistro(etiquetaImagen(src, sesion().role, true, desbordes, rect));
            card.setAttribute('aria-label', 'Firma ' + (i + 1) + (item.tipo === 'png' ? ' · PNG' : ' · Dibujada'));
            card.append(papel);
            card.onclick = () => {
              if (firma?.seleccion !== i) cambiarPreferencias({ seleccion: i }, 'Firma seleccionada.');
            };
          } else {
            const vac = document.createElement('div');
            vac.className = 'firma-slot-empty';
            vac.textContent = '+ Firma ' + (i + 1);
            card.append(vac);
            card.onclick = () => editar(area, firmas.length, actualizar);
          }
          cards.push(card);
        }
        gridBox.replaceChildren(...cards);
      }
      interruptor.disabled = ocupada || !firmas.length;
      interruptor.checked = Boolean(firma?.habilitada);
      estado.textContent = mensaje || (firma?.formatoAnterior ? 'Puedes usar tu firma. Actualiza Apps Script para guardar hasta tres firmas.' : '');
    }
    boton.onclick = () => editar(area, firmaActual()?.seleccion ?? 0, actualizar);
    agregar.onclick = () => editar(area, firmaActual()?.firmas.length, actualizar);
    async function cambiarPreferencias(cambio, exito) {
      const firma = firmaActual();
      if (!firma || ocupada) return;
      if (Object.hasOwn(cambio, 'seleccion')) {
        firma.seleccion = cambio.seleccion;
        if (confirmado) confirmado.imagen = null;
      }
      if (Object.hasOwn(cambio, 'habilitada')) firma.habilitada = cambio.habilitada;
      actualizar('Guardando…');
      ocupada = true;
      let mensaje;
      try {
        await guardar({revision:firma.revision, habilitada:firma.habilitada, ...cambio}, token);
        mensaje = exito;
      } catch (error) {
        mensaje = error.message;
      } finally {
        ocupada = false;
        actualizar(mensaje);
      }
    }
    selector.onchange = () => cambiarPreferencias({seleccion:Number(selector.value)}, 'Firma seleccionada.');
    interruptor.onchange = () => {
      const habilitada = interruptor.checked;
      void cambiarPreferencias({habilitada}, habilitada ? 'Firma habilitada para imprimir.' : 'Firma deshabilitada. Los trazos siguen guardados.');
    };
    if (firmaActual()) { actualizar(); return; }
    actualizar('Cargando firma…');
    try {
      const respuesta = await solicitar({action:'obtener-firma-docente'}, token);
      cargar(respuesta.firmaDocente, token);
      if (!firmaActual()) throw Error('El sistema no devolvió la configuración de firma.');
      actualizar();
    } catch (error) {
      actualizar(error.message);
    }
  };
})();
