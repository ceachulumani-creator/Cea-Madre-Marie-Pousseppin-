(function () {
  'use strict';

  const colores = {negro:'#161616', azul:'#1645a0'};
  const areasAntiguas = {sistemas:'tec-sis', 'tec-sistemas':'tec-sis', 'sistemas informaticos':'tec-sis',
    'tec-agropecuaria':'tec-agr', agropecuaria:'tec-agr', secretariado:'tec-sec',
    gastronomia:'tec-gas', belleza:'tec-bel', textil:'tec-tex'};
  const lado = 1000, alto = 480, maxPuntos = 2000;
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
  function dibujar(lienzo, trazos, color, acabado = 'natural') {
    const ctx = lienzo.getContext('2d');
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    ctx.fillStyle = colores[color];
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
      const presionReal = trazo.some(punto => punto.length === 3 && punto[2] !== 500);
      const puntos = trazo.map(([x, y, presion]) => [x, y, (presion ?? 500) / 1000]);
      const contorno = window.ceaTrazoLibre(puntos, {
        ...(acabados[acabado] || acabados.natural), thinning:.55, simulatePressure:!presionReal, last:true
      });
      if (!contorno.length) continue;
      ctx.beginPath();
      ctx.moveTo(...contorno[0]);
      for (const punto of contorno.slice(1)) ctx.lineTo(...punto);
      ctx.closePath();
      ctx.fill();
    }
  }

  function imagen(area, rol = 'docente') {
    if (sesion()?.role !== rol) return '';
    const firma = firmaActual();
    const claveArea = valor => {
      const clave = String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
      return Object.hasOwn(areasAntiguas, clave) ? areasAntiguas[clave] : clave;
    };
    if (!firma?.habilitada || (rol === 'docente' && (!area || claveArea(area) !== claveArea(firma.areaKey)))) return '';
    const seleccionada = firma.firmas[firma.seleccion];
    if (!seleccionada) return '';
    if (!confirmado.imagen) confirmado.imagen = imagenTrazo(seleccionada, 'azul');
    return '<img data-firma-docente alt="Firma del ' + rol + '" src="' + confirmado.imagen +
      '" style="display:block;width:100%;height:18mm;max-width:48mm;object-fit:contain;object-position:center bottom;margin:0 auto">';
  }

  function imagenTrazo(firma, color = firma.color) {
    const original = Object.assign(document.createElement('canvas'), {width:lado, height:alto});
    dibujar(original, firma.trazos, color, firma.acabado);
    const puntos = firma.trazos.flat();
    const xs = puntos.map(p => p[0]), ys = puntos.map(p => p[1]);
    const izquierda = Math.max(0, Math.min(...xs) - 10), arriba = Math.max(0, Math.min(...ys) - 10);
    const ancho = Math.min(lado, Math.max(...xs) + 10) - izquierda;
    const altura = Math.min(alto, Math.max(...ys) + 10) - arriba;
    const recorte = Object.assign(document.createElement('canvas'), {width:ancho, height:altura});
    recorte.getContext('2d').drawImage(original, izquierda, arriba, ancho, altura, 0, 0, ancho, altura);
    return recorte.toDataURL('image/png');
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
    const flecha = sentido => `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g ${sentido === 'adelante' ? 'transform="translate(24 0) scale(-1 1)"' : ''}><path d="M8 3 4 7l4 4M4 7h9a6 6 0 0 1 0 12h-2"/></g></svg>`;
    const dialogo = document.createElement('dialog');
    dialogo.className = 'firma-docente-dialogo';
    dialogo.innerHTML = `<h3>Firma digital</h3><p>Dibuja tu firma con el mouse o con el dedo.</p>
      <label>Color de tinta <select><option value="negro">Negro</option><option value="azul">Azul bolígrafo</option></select></label>
      <div class="firma-docente-lienzo"><canvas width="${lado}" height="${alto}" aria-label="Recuadro para dibujar la firma"></canvas></div>
      <div class="firma-docente-botones"><button type="button" data-deshacer title="Deshacer" aria-label="Deshacer">${flecha('atrás')}</button>
      <button type="button" data-rehacer title="Rehacer" aria-label="Rehacer">${flecha('adelante')}</button><button type="button" data-borrar>Borrar todo</button></div>
      <button type="button" data-restablecer-firma hidden>Volver al acabado automático</button>
      <p role="status" aria-live="polite"></p><div class="firma-docente-botones">
      <button type="button" data-cancelar>Cancelar</button><button type="button" data-confirmar>Guardar firma</button></div>`;
    const lienzo = dialogo.querySelector('canvas'), tinta = dialogo.querySelector('select');
    const deshacer = dialogo.querySelector('[data-deshacer]'), rehacer = dialogo.querySelector('[data-rehacer]');
    const borrar = dialogo.querySelector('[data-borrar]'), confirmar = dialogo.querySelector('[data-confirmar]');
    const cancelar = dialogo.querySelector('[data-cancelar]'), estado = dialogo.querySelector('[role=status]');
    const trazos = structuredClone(original?.trazos || []), futuros = [];
    const restablecer = dialogo.querySelector('[data-restablecer-firma]');
    let puntero = null, ocupadaEditor = false;
    let acabado = original?.acabado || 'natural';
    const presion = evento => evento.pointerType === 'pen' && evento.pressure > 0
      ? [Math.round(evento.pressure * 1000)] : [];
    const tieneTrazo = () => trazos.some(trazo => trazo.length > 1);
    tinta.value = original?.color || 'azul';
    const puntos = () => trazos.reduce((total, trazo) => total + trazo.length, 0);
    function actualizar() {
      dibujar(lienzo, trazos, tinta.value, acabado);
      deshacer.disabled = ocupadaEditor || puntero !== null || !trazos.length;
      rehacer.disabled = ocupadaEditor || puntero !== null || !futuros.length;
      borrar.disabled = deshacer.disabled;
      confirmar.disabled = ocupadaEditor || puntero !== null || !tieneTrazo();
      tinta.disabled = ocupadaEditor;
      cancelar.disabled = ocupadaEditor;
      restablecer.hidden = acabado === 'natural';
      restablecer.disabled = ocupadaEditor || puntero !== null;
    }
    function posicion(evento) {
      const rect = lienzo.getBoundingClientRect();
      return [Math.round(Math.min(lado, Math.max(0, (evento.clientX - rect.left) * lado / rect.width))),
        Math.round(Math.min(alto, Math.max(0, (evento.clientY - rect.top) * alto / rect.height)))];
    }
    lienzo.onpointerdown = evento => {
      if (ocupadaEditor || puntero !== null || evento.button !== 0 || puntos() >= maxPuntos) return;
      evento.preventDefault();
      puntero = evento.pointerId;
      lienzo.setPointerCapture(puntero);
      trazos.push([[...posicion(evento), ...presion(evento)]]);
      futuros.length = 0;
      actualizar();
    };
    lienzo.onpointermove = evento => {
      if (evento.pointerId !== puntero) return;
      const trazo = trazos.at(-1);
      let disponibles = maxPuntos - puntos();
      const muestras = evento.getCoalescedEvents?.();
      for (const muestra of muestras?.length ? muestras : [evento]) {
        if (!disponibles) break;
        const anterior = trazo.at(-1), actual = posicion(muestra);
        const distancia = Math.hypot(actual[0] - anterior[0], actual[1] - anterior[1]);
        if (distancia < 3) continue;
        const peso = distancia < 11 ? .56 : .77;
        trazo.push([...actual.map((valor, eje) => Math.round(anterior[eje] * (1 - peso) + valor * peso)), ...presion(muestra)]);
        disponibles--;
      }
      dibujar(lienzo, trazos, tinta.value, acabado);
    };
    lienzo.onpointerup = lienzo.onpointercancel = lienzo.onlostpointercapture = evento => {
      if (evento.pointerId !== puntero) return;
      puntero = null;
      actualizar();
    };
    deshacer.onclick = () => { futuros.push(trazos.pop()); actualizar(); };
    rehacer.onclick = () => { trazos.push(futuros.pop()); actualizar(); };
    borrar.onclick = () => { trazos.length = futuros.length = 0; actualizar(); };
    tinta.onchange = actualizar;
    restablecer.onclick = () => { acabado = 'natural'; estado.textContent = ''; actualizar(); };
    cancelar.onclick = () => dialogo.close();
    confirmar.onclick = async () => {
      ocupada = ocupadaEditor = true;
      estado.textContent = 'Guardando firma…';
      actualizar();
      try {
        await guardar({revision:firma.revision, indiceFirma:indice, seleccion:indice, trazos, color:tinta.value, acabado, habilitada:firma.habilitada}, token);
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
    dialogo.addEventListener('cancel', evento => { if (ocupadaEditor) evento.preventDefault(); });
    dialogo.onclose = () => dialogo.remove();
    document.body.append(dialogo);
    actualizar();
    window.mostrarDialogoAcademico(dialogo);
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
    const selector = area.querySelector('[data-seleccionar-firma]'), vista = area.querySelector('[data-vista-firma]');
    const estado = area.querySelector('[role=status]');
    function actualizar(mensaje) {
      const firma = firmaActual(), firmas = firma?.firmas || [];
      boton.disabled = ocupada || !firma;
      boton.textContent = firmas.length ? 'Editar firma seleccionada' : 'Dibujar firma';
      agregar.hidden = !firmas.length || Boolean(firma?.formatoAnterior);
      agregar.disabled = ocupada || firmas.length >= 3;
      selector.disabled = ocupada || !firmas.length;
      selector.replaceChildren(...firmas.map((_, i) => new Option('Firma ' + (i + 1), String(i))));
      if (firma?.seleccion != null) selector.value = String(firma.seleccion);
      vista.hidden = !firmas.length;
      if (firmas.length) vista.src = imagenTrazo(firmas[firma.seleccion]);
      else vista.removeAttribute('src');
      interruptor.disabled = ocupada || !firmas.length;
      interruptor.checked = Boolean(firma?.habilitada);
      estado.textContent = mensaje || (firma?.formatoAnterior ? 'Puedes usar tu firma. Actualiza Apps Script para guardar hasta tres firmas.' : '');
    }
    boton.onclick = () => editar(area, firmaActual()?.seleccion ?? 0, actualizar);
    agregar.onclick = () => editar(area, firmaActual()?.firmas.length, actualizar);
    async function cambiarPreferencias(cambio, exito) {
      const firma = firmaActual();
      if (!firma || ocupada) return;
      ocupada = true;
      actualizar('Guardando configuración…');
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
