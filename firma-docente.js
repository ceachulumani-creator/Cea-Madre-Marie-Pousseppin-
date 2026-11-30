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
      const presionRegistrada = trazo.some(punto => punto.length === 3);
      const puntos = trazo.map(([x, y, presion]) => [x, y, (presion ?? 500) / 1000]);
      const contorno = window.ceaTrazoLibre(puntos, {
        ...(acabados[acabado] || acabados.natural), thinning:.55, simulatePressure:!presionRegistrada, last:true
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
    dialogo.innerHTML = `<h3>Firma digital</h3><p>Firma con el ratón, el dedo o el teclado.</p>
      <div class="firma-docente-ajustes">
        <label>Tinta <select data-tinta><option value="negro">Negro</option><option value="azul">Azul bolígrafo</option></select></label>
        <label><input type="checkbox" data-estabilizador checked> Estabilizador de líneas</label>
      </div>
      <div class="firma-docente-lienzo">
        <canvas tabindex="0" width="${lado}" height="${alto}" aria-label="Lienzo para dibujar la firma" aria-describedby="firma-guia-teclado"></canvas>
        <span class="firma-docente-cursor" aria-hidden="true" hidden></span>
      </div>
      <p id="firma-guia-teclado" class="firma-docente-ayuda">El recuadro es una guía. Con el teclado, usa las flechas para moverte y Espacio para bajar o levantar la punta.</p>
      <div class="firma-docente-botones"><button type="button" data-deshacer title="Deshacer" aria-label="Deshacer">${flecha('atrás')}</button>
      <button type="button" data-rehacer title="Rehacer" aria-label="Rehacer">${flecha('adelante')}</button><button type="button" data-borrar>Borrar todo</button></div>
      <p role="status" aria-live="polite"></p><div class="firma-docente-botones">
      <button type="button" data-cancelar>Cancelar</button><button type="button" data-confirmar>Guardar firma</button></div>`;
    const lienzo = dialogo.querySelector('canvas'), tinta = dialogo.querySelector('[data-tinta]');
    const estabilizador = dialogo.querySelector('[data-estabilizador]');
    const cursor = dialogo.querySelector('.firma-docente-cursor');
    const deshacer = dialogo.querySelector('[data-deshacer]'), rehacer = dialogo.querySelector('[data-rehacer]');
    const borrar = dialogo.querySelector('[data-borrar]'), confirmar = dialogo.querySelector('[data-confirmar]');
    const cancelar = dialogo.querySelector('[data-cancelar]'), estado = dialogo.querySelector('[role=status]');
    const trazos = structuredClone(original?.trazos || []), futuros = [];
    let puntero = null, ocupadaEditor = false, dibujandoConTeclado = false;
    let posicionTeclado = [lado * .15, Math.round(alto * .65)];
    const acabado = original?.acabado || 'natural';
    let gesto = null;

    function iniciarTrazo(posicion, tiempo, presion = null) {
      gesto = {distancia:0, inicio:tiempo, anterior:posicion, tiempoAnterior:tiempo, muestras:[{distancia:0, tiempo:0}], lapiz:presion !== null};
      trazos.push([[...posicion, presion ?? 900]]);
      futuros.length = 0;
    }

    function agregarPunto(posicion, tiempo, presion = null, finalizar = false) {
      const trazo = trazos.at(-1);
      const anterior = trazo.at(-1);
      const distancia = Math.hypot(posicion[0] - gesto.anterior[0], posicion[1] - gesto.anterior[1]);
      const velocidad = distancia / Math.max(1, tiempo - gesto.tiempoAnterior);
      const peso = estabilizador.checked && !finalizar ? Math.min(.85, .25 + velocidad * .35) : 1;
      const punto = posicion.map((valor, eje) => Math.round(anterior[eje] + (valor - anterior[eje]) * peso));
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
    tinta.value = original?.color || 'azul';
    const puntos = () => trazos.reduce((total, trazo) => total + trazo.length, 0);
    const pintar = () => {
      if (gesto && !gesto.lapiz) aplicarGrosorPorVelocidad(trazos.at(-1), gesto.muestras);
      dibujar(lienzo, trazos, tinta.value, acabado);
    };

    function actualizar() {
      pintar();
      const dibujando = puntero !== null || dibujandoConTeclado;
      deshacer.disabled = ocupadaEditor || dibujando || !trazos.length;
      rehacer.disabled = ocupadaEditor || dibujando || !futuros.length;
      borrar.disabled = deshacer.disabled;
      confirmar.disabled = ocupadaEditor || dibujando || !tieneTrazo();
      tinta.disabled = estabilizador.disabled = cancelar.disabled = ocupadaEditor;
      cursor.classList.toggle('punta-activa', dibujandoConTeclado);
    }

    function terminarTrazo() {
      if (gesto && !gesto.lapiz) aplicarGrosorPorVelocidad(trazos.at(-1), gesto.muestras);
      gesto = null;
      if (trazos.at(-1)?.length === 1) trazos.pop();
      actualizar();
    }
    function posicion(evento) {
      const rect = lienzo.getBoundingClientRect();
      return [Math.round(Math.min(lado, Math.max(0, (evento.clientX - rect.left) * lado / rect.width))),
        Math.round(Math.min(alto, Math.max(0, (evento.clientY - rect.top) * alto / rect.height)))];
    }
    lienzo.onpointerdown = evento => {
      if (ocupadaEditor || puntero !== null || evento.button !== 0 || puntos() >= maxPuntos) return;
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
      if (evento.pointerId !== puntero) return;
      if (evento.type === 'pointerup' && trazos.at(-1).length > 1 && puntos() < maxPuntos) {
        agregarPunto(posicion(evento), evento.timeStamp, null, true);
      }
      puntero = null;
      terminarTrazo();
    };

    const direcciones = {ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0]};
    lienzo.onkeydown = evento => {
      const direccion = direcciones[evento.key];
      if (ocupadaEditor || puntero !== null || !(direccion || evento.code === 'Space')) return;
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
    deshacer.onclick = () => { futuros.push(trazos.pop()); actualizar(); };
    rehacer.onclick = () => { trazos.push(futuros.pop()); actualizar(); };
    borrar.onclick = () => { trazos.length = futuros.length = 0; actualizar(); };
    tinta.onchange = actualizar;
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
    dialogo.addEventListener('cancel', evento => {
      if (ocupadaEditor || dibujandoConTeclado) evento.preventDefault();
      if (dibujandoConTeclado) {
        dibujandoConTeclado = false;
        terminarTrazo();
      }
    });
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
