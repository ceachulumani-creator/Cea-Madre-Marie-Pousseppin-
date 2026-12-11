(function () {
  'use strict';

  function cargarImagenNativa(url) {
    return new Promise((resolver, rechazar) => {
      const imagen = new Image();
      imagen.onload = () => resolver(imagen);
      imagen.onerror = () => rechazar(Error('El navegador no pudo leer la imagen.'));
      imagen.src = url;
    });
  }

  function leerDatos(archivo) {
    return new Promise((resolver, rechazar) => {
      const lector = new FileReader();
      lector.onload = () => resolver(lector.result);
      lector.onerror = () => rechazar(lector.error);
      lector.onabort = () => rechazar(Error('La lectura se interrumpió.'));
      lector.readAsDataURL(archivo);
    });
  }

  async function abrirImagen(archivo) {
    let url;
    try {
      url = URL.createObjectURL(archivo);
      const imagen = await cargarImagenNativa(url);
      return { imagen, liberar: () => URL.revokeObjectURL(url) };
    } catch {
      if (url) URL.revokeObjectURL(url);
    }
    if (typeof createImageBitmap === 'function') {
      try {
        const imagen = await createImageBitmap(archivo);
        return { imagen, liberar: () => imagen.close() };
      } catch {
        // El lector de archivos también funciona en contextos que restringen las URL blob.
      }
    }
    const imagen = await cargarImagenNativa(await leerDatos(archivo));
    return { imagen, liberar: () => {} };
  }

  window.ceaAbrirFotoFirma = function (usarFirma) {
    const motor = window.ceaExtraerFirmaFoto;
    const iconoRotar = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M5 14a9 9 0 0 1 9-9M3 11.5 5 14l2.5-2M11.5 3 14 5l-2 2.5"/></svg>`;
    const dialogo = document.createElement('dialog');
    dialogo.className = 'firma-docente-dialogo firma-foto-dialogo';
    dialogo.setAttribute('aria-label', 'Firma desde una foto');
    dialogo.innerHTML = `
      <div class="firma-dlg-head">
        <h3>Firma desde una foto</h3>
        <button type="button" data-cerrar-foto aria-label="Cerrar">×</button>
      </div>
      <div class="firma-foto-acciones" data-fuente-foto>
        <label class="firma-foto-archivo" data-elegir-foto>
          Añadir imagen <input type="file" accept="image/*" aria-label="Añadir imagen" data-archivo-foto>
        </label>
        <button type="button" data-abrir-camara>Tomar fotografía</button>
        <input type="file" accept="image/*" capture="environment" data-archivo-camara hidden>
      </div>
      <p role="status" aria-live="polite" data-estado-foto></p>
      <div data-vista-camara hidden>
        <video autoplay muted playsinline aria-label="Vista de cámara"></video>
        <div class="firma-foto-acciones">
          <button type="button" data-capturar disabled>Capturar</button>
          <button type="button" data-flash aria-pressed="false" hidden>Encender flash</button>
          <button type="button" data-parar-camara>Cerrar cámara</button>
        </div>
      </div>
      <section data-edicion-foto hidden>
        <h4>Recortar foto</h4>
        <p class="firma-foto-ayuda" id="firma-recorte-ayuda">Arrastra el recuadro para moverlo, las esquinas para recortar o las flechas curvas para girarlo.</p>
        <div class="firma-foto-escenario">
          <div class="firma-foto-recorte" data-zona-recorte>
            <img data-original alt="Fotografía original para recortar" draggable="false">
            <div class="firma-foto-sombra" data-sombra-recorte aria-hidden="true"></div>
            <div class="firma-seleccion-caja" data-marco-recorte tabindex="0" aria-label="Recuadro de recorte" aria-describedby="firma-recorte-ayuda">
              ${['nw', 'ne', 'sw', 'se'].map((esquina, i) => `
                <button type="button" class="firma-handle-rotar-esquina ${esquina}" data-handle="rotar" aria-label="Girar el recuadro">${iconoRotar}</button>
                <button type="button" class="firma-handle-esquina ${esquina}" data-handle="${esquina}" aria-label="Recortar desde la esquina ${['superior izquierda', 'superior derecha', 'inferior izquierda', 'inferior derecha'][i]}"></button>`).join('')}
            </div>
          </div>
        </div>
        <div class="firma-foto-acciones firma-foto-pie">
          <button type="button" data-restablecer-recorte>Foto completa</button>
          <button type="button" data-girar-izquierda aria-label="Girar la fotografía a la izquierda">↶ Girar izquierda</button>
          <button type="button" data-girar-derecha aria-label="Girar la fotografía a la derecha">↷ Girar derecha</button>
          <button type="button" data-siguiente-foto>Aplicar recorte</button>
        </div>
      </section>
      <section data-resultado-foto hidden>
        <h4>Vista previa</h4>
        <div class="firma-foto-papel"><img data-previa alt="Firma extraída sin fondo" draggable="false" hidden></div>
        <label class="firma-contraste-vista">Color de la vista previa
          <select data-contraste-vista>
            <option value="original">Tinta detectada</option>
            <option value="rojo">Rojo</option>
            <option value="azul">Azul</option>
            <option value="negro">Negro</option>
          </select>
        </label>

      <details class="firma-foto-ajustes">
        <summary>Ajustes de extracción</summary>
        <div>
          <label>Corrección de sombras <select data-opcion="sombra">
            <option value="auto">Automática</option><option value="normal" selected>Sin corrección</option>
            <option value="suave">Suave</option><option value="intensa">Intensa</option><option value="azul">Tinta azul</option>
          </select></label>
          <label>Color de tinta <select data-opcion="tinta">
            <option value="auto">Detectar</option><option value="negro">Negro</option><option value="azul">Azul</option>
          </select></label>
          <label>Densidad <input data-opcion="densidad" type="range" min="0" max="100" value="50"><output>50</output></label>
          <label>Intensidad <input data-opcion="intensidad" type="range" min="0" max="100" value="50"><output>50</output></label>
          <label>Grosor del trazo <input data-opcion="grosor" type="range" min="-4" max="4" value="0"><output>0</output></label>
          <label>Perfeccionar líneas <input data-opcion="lineas" type="range" min="0" max="100" value="0"><output>0</output></label>
          <label>Reducir granulado <input data-opcion="ruido" type="range" min="0" max="100" value="0"><output>0</output></label>
        </div>
      </details>
      <div class="firma-foto-acciones firma-foto-pie">
        <button type="button" data-volver-recorte>Ajustar recorte</button>
        <button type="button" data-descargar-foto disabled>Descargar PNG</button>
        <button type="button" data-usar-foto disabled>Usar firma</button>
      </div>
      </section>`;
    const $ = selector => dialogo.querySelector(selector);
    const video = $('video'), camara = $('[data-vista-camara]');
    const capturar = $('[data-capturar]'), flash = $('[data-flash]');
    const original = document.createElement('canvas');
    const vistaOriginal = $('[data-original]'), previa = $('[data-previa]');
    const contraste = $('[data-contraste-vista]');
    const coloresVista = { rojo:'#b91c1c', azul:'#1645a0', negro:'#161616' };
    const zona = $('[data-zona-recorte]'), marco = $('[data-marco-recorte]');
    const usar = $('[data-usar-foto]'), descargar = $('[data-descargar-foto]'), estado = $('[data-estado-foto]');
    const siguiente = $('[data-siguiente-foto]'), sombra = $('[data-sombra-recorte]');
    const girarIzquierda = $('[data-girar-izquierda]'), girarDerecha = $('[data-girar-derecha]');
    const opciones = { ...motor.valorInicial };
    const fotoCompleta = () => ({ cx: original.width / 2, cy: original.height / 2, w: original.width, h: original.height, angulo: 0 });
    let paso = 'fuente', recorte, datosRecortados, resultado = null;
    let temporizador, gesto, flujo, versionCamara = 0, versionFoto = 0, iluminado = false;
    const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

    function cerrarCamara() {
      versionCamara++;
      flujo?.getTracks().forEach(pista => pista.stop());
      flujo = null;
      video.srcObject = null;
      camara.hidden = true;
      capturar.disabled = true;
      flash.hidden = true;
      flash.disabled = false;
      flash.setAttribute('aria-pressed', 'false');
      flash.textContent = 'Encender flash';
      iluminado = false;
    }

    function mostrarPaso(nuevoPaso) {
      paso = nuevoPaso;
      $('[data-fuente-foto]').hidden = paso === 'resultado';
      $('[data-edicion-foto]').hidden = paso !== 'recorte';
      $('[data-resultado-foto]').hidden = paso !== 'resultado';
    }

    function rotar(x, y, angulo) {
      const c = Math.cos(angulo), s = Math.sin(angulo);
      return [x * c - y * s, x * s + y * c];
    }

    function actualizarRecorte() {
      const w = original.width, h = original.height;
      const { w: ancho, h: alto, angulo } = recorte;
      recorte.cx = limitar(recorte.cx, 0, w);
      recorte.cy = limitar(recorte.cy, 0, h);
      const { cx, cy } = recorte;
      Object.assign(marco.style, {
        left: `${(cx - ancho / 2) * 100 / w}%`, top: `${(cy - alto / 2) * 100 / h}%`,
        width: `${ancho * 100 / w}%`, height: `${alto * 100 / h}%`, transform: `rotate(${angulo}rad)`,
      });
      const puntos = [[-ancho, -alto], [ancho, -alto], [ancho, alto], [-ancho, alto]].map(([x, y]) => {
        const [rx, ry] = rotar(x / 2, y / 2, angulo);
        return `${(cx + rx) * 100 / w}% ${(cy + ry) * 100 / h}%`;
      });
      const contorno = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${puntos.join(', ')}, ${puntos[0]})`;
      sombra.hidden = (ancho === w && alto === h && !angulo) || !CSS.supports('clip-path', contorno);
      sombra.style.clipPath = contorno;
    }

    function prepararRecorte() {
      const { cx, cy, w, h, angulo } = recorte;
      if (w === original.width && h === original.height && !angulo && cx === w / 2 && cy === h / 2) {
        return original.getContext('2d').getImageData(0, 0, w, h);
      }
      const escala = Math.min(1, 2000 / Math.max(w, h));
      const recortada = Object.assign(document.createElement('canvas'), {
        width: Math.max(1, Math.round(w * escala)), height: Math.max(1, Math.round(h * escala)),
      });
      const ctx = recortada.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, recortada.width, recortada.height);
      ctx.translate(recortada.width / 2, recortada.height / 2);
      ctx.scale(escala, escala);
      ctx.rotate(-angulo);
      ctx.drawImage(original, -cx, -cy);
      return ctx.getImageData(0, 0, recortada.width, recortada.height);
    }

    function girarFotografia(grados) {
      if (!original.width || !original.height) return;
      const anterior = document.createElement('canvas');
      anterior.width = original.width; anterior.height = original.height;
      anterior.getContext('2d').drawImage(original, 0, 0);
      const giro = document.createElement('canvas');
      giro.width = anterior.height; giro.height = anterior.width;
      const ctx = giro.getContext('2d');
      ctx.translate(giro.width / 2, giro.height / 2);
      ctx.rotate(grados * Math.PI / 180);
      ctx.drawImage(anterior, -anterior.width / 2, -anterior.height / 2);
      original.width = giro.width; original.height = giro.height;
      original.getContext('2d', { willReadFrequently: true }).drawImage(giro, 0, 0);
      vistaOriginal.src = original.toDataURL('image/jpeg', .9);
      zona.style.setProperty('--foto-ratio', original.width / original.height);
      recorte = fotoCompleta();
      actualizarRecorte();
      datosRecortados = null;
      resultado = null;
      previa.hidden = true;
      usar.disabled = descargar.disabled = true;
      estado.textContent = 'Fotografía girada. Ajusta el recorte y continúa.';
      mostrarPaso('recorte');
    }

    function agendar() {
      resultado = null;
      usar.disabled = descargar.disabled = true;
      clearTimeout(temporizador);
      if (paso !== 'resultado' || !datosRecortados) return;
      estado.textContent = 'Extrayendo firma…';
      temporizador = setTimeout(() => {
        if (!dialogo.open || paso !== 'resultado') return;
        try {
          resultado = motor.extraerPNG(datosRecortados, opciones);
          if (!resultado) throw Error('No se encontraron trazos. Ajusta el recorte o la densidad.');
          pintarVista();
          estado.textContent = '';
          usar.disabled = descargar.disabled = false;
        } catch (error) {
          previa.hidden = true;
          estado.textContent = error.message;
        }
      }, 95);
    }

    function cargarImagen(imagen, w, h) {
      cerrarCamara();
      const escala = Math.min(1, 2000 / Math.max(w, h));
      original.width = Math.max(1, Math.round(w * escala));
      original.height = Math.max(1, Math.round(h * escala));
      const ctx = original.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, original.width, original.height);
      ctx.drawImage(imagen, 0, 0, original.width, original.height);
      vistaOriginal.src = original.toDataURL('image/jpeg', .9);
      previa.hidden = true;
      previa.removeAttribute('src');
      clearTimeout(temporizador);
      datosRecortados = null;
      resultado = null;
      usar.disabled = descargar.disabled = true;
      $('.firma-foto-ajustes').open = false;
      Object.assign(opciones, motor.valorInicial);
      for (const control of dialogo.querySelectorAll('[data-opcion]')) {
        control.value = opciones[control.dataset.opcion];
        if (control.type === 'range') control.nextElementSibling.value = control.value;
      }
      contraste.value = 'original';
      zona.style.setProperty('--foto-ratio', original.width / original.height);
      recorte = fotoCompleta();
      actualizarRecorte();
      datosRecortados = null;
      mostrarPaso('recorte');
      estado.textContent = 'Ajusta el recorte o gira la fotografía antes de procesarla.';
    }

    async function cargarArchivo(archivo) {
      if (!archivo) return;
      cerrarCamara();
      const actual = ++versionFoto;
      clearTimeout(temporizador);
      usar.disabled = descargar.disabled = true;
      estado.textContent = 'Abriendo imagen…';
      let recurso;
      try {
        recurso = await abrirImagen(archivo);
        if (!dialogo.open || versionFoto !== actual) return;
        const { imagen } = recurso;
        cargarImagen(imagen, imagen.naturalWidth ?? imagen.width, imagen.naturalHeight ?? imagen.height);
        $('[data-volver-recorte]').focus({ preventScroll: true });
      } catch {
        if (dialogo.open && versionFoto === actual) {
          const esHeif = /hei[cf]/i.test(archivo.type) || /\.hei[cf]$/i.test(archivo.name);
          estado.textContent = esHeif
            ? 'Tu navegador no puede abrir esta foto HEIC. Usa Tomar fotografía o guarda una copia en JPG.'
            : 'No se pudo abrir la imagen. Vuelve a elegir un archivo JPG, PNG o WebP.';
          usar.disabled = descargar.disabled = !resultado;
        }
      } finally {
        recurso?.liberar();
      }
    }

    for (const entrada of dialogo.querySelectorAll('input[type=file]')) {
      entrada.addEventListener('click', () => { entrada.value = ''; });
      entrada.addEventListener('change', () => { void cargarArchivo(entrada.files[0]); });
    }
    $('[data-abrir-camara]').onclick = async () => {
      cerrarCamara();
      const actual = versionCamara;
      if (!navigator.mediaDevices?.getUserMedia) {
        $('[data-archivo-camara]').click();
        estado.textContent = 'También puedes usar Añadir imagen.';
        return;
      }
      estado.textContent = 'Abriendo cámara…';
      try {
        const nueva = await navigator.mediaDevices.getUserMedia({
          audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } }
        });
        if (!dialogo.open || versionCamara !== actual) {
          nueva.getTracks().forEach(pista => pista.stop());
          return;
        }
        flujo = nueva;
        video.srcObject = flujo;
        camara.hidden = false;
        await video.play();
        if (versionCamara !== actual) return;
        const pista = flujo.getVideoTracks()[0];
        flash.hidden = pista.getCapabilities?.().torch !== true;
        capturar.disabled = !video.videoWidth;
        estado.textContent = '';
      } catch {
        if (versionCamara === actual) {
          cerrarCamara();
          estado.textContent = 'No se pudo acceder a la cámara. Revisa el permiso o añade una imagen.';
        }
      }
    };
    flash.onclick = async () => {
      const pista = flujo?.getVideoTracks()[0];
      if (!pista) return;
      flash.disabled = true;
      try {
        await pista.applyConstraints({ advanced: [{ torch: !iluminado }] });
        if (flujo?.getVideoTracks()[0] !== pista) return;
        iluminado = pista.getSettings?.().torch ?? !iluminado;
        flash.setAttribute('aria-pressed', String(iluminado));
        flash.textContent = iluminado ? 'Apagar flash' : 'Encender flash';
      } catch {
        if (flujo?.getVideoTracks()[0] === pista) estado.textContent = 'No se pudo cambiar el flash de esta cámara.';
      } finally {
        if (flujo?.getVideoTracks()[0] === pista) flash.disabled = false;
      }
    };
    capturar.onclick = () => {
      if (!video.videoWidth) return;
      versionFoto++;
      // Capture the current video frame before stopping the stream.
      const fotograma = document.createElement('canvas');
      const escala = Math.min(1, 2000 / Math.max(video.videoWidth, video.videoHeight));
      fotograma.width = Math.max(1, Math.round(video.videoWidth * escala));
      fotograma.height = Math.max(1, Math.round(video.videoHeight * escala));
      fotograma.getContext('2d').drawImage(video, 0, 0, fotograma.width, fotograma.height);
      cargarImagen(fotograma, fotograma.width, fotograma.height);
    };
    $('[data-parar-camara]').onclick = cerrarCamara;
    girarIzquierda.onclick = () => girarFotografia(-90);
    girarDerecha.onclick = () => girarFotografia(90);

    function punto(evento) {
      const rect = zona.getBoundingClientRect();
      return [(evento.clientX - rect.left) * original.width / rect.width,
        (evento.clientY - rect.top) * original.height / rect.height];
    }

    function ampliar(b, nombre, dx, dy) {
      const horizontal = nombre[1] === 'e' ? 1 : -1;
      const vertical = nombre[0] === 's' ? 1 : -1;
      const [localX, localY] = rotar(dx, dy, -b.angulo);
      const w = limitar(b.w + horizontal * localX, 12, original.width);
      const h = limitar(b.h + vertical * localY, 12, original.height);
      const [x, y] = rotar(horizontal * (w - b.w) / 2, vertical * (h - b.h) / 2, b.angulo);
      return { ...b, w, h, cx: b.cx + x, cy: b.cy + y };
    }

    zona.addEventListener('pointerdown', evento => {
      if (!evento.isPrimary || evento.button !== 0 || paso !== 'recorte') return;
      const [x, y] = punto(evento);
      const completo = recorte.w === original.width && recorte.h === original.height && !recorte.angulo;
      const destino = evento.target.closest('[data-handle]')?.dataset.handle;
      const tipo = destino || (marco.contains(evento.target) && !completo ? 'mover' : 'dibujar');
      gesto = { id: evento.pointerId, tipo, x, y, base: { ...recorte } };
      zona.setPointerCapture(evento.pointerId);
    });
    zona.addEventListener('pointermove', evento => {
      if (gesto?.id !== evento.pointerId) return;
      const [x, y] = punto(evento);
      const { tipo, base, x: ox, y: oy } = gesto;
      if (tipo === 'rotar') {
        const angulo = Math.atan2(y - base.cy, x - base.cx) - Math.atan2(oy - base.cy, ox - base.cx);
        recorte = { ...base, angulo: base.angulo + angulo };
      } else if (tipo === 'mover') {
        recorte = { ...base, cx: base.cx + x - ox, cy: base.cy + y - oy };
      } else if (tipo === 'dibujar') {
        const ejeX = [ox, x].map(px => limitar(px, 0, original.width));
        const ejeY = [oy, y].map(py => limitar(py, 0, original.height));
        const w = Math.abs(ejeX[1] - ejeX[0]), h = Math.abs(ejeY[1] - ejeY[0]);
        if (w < 12 || h < 12) return;
        recorte = { cx: (ejeX[0] + ejeX[1]) / 2, cy: (ejeY[0] + ejeY[1]) / 2, w, h, angulo: 0 };
      } else {
        recorte = ampliar(base, tipo, x - ox, y - oy);
      }
      actualizarRecorte();
    });
    zona.onlostpointercapture = () => { gesto = null; };
    marco.addEventListener('keydown', evento => {
      const flecha = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[evento.key];
      if (!flecha) return;
      evento.preventDefault();
      const tipo = evento.target.dataset.handle;
      const distancia = evento.shiftKey ? 12 : 3;
      if (tipo === 'rotar') recorte.angulo += (flecha[0] || flecha[1]) * (evento.shiftKey ? Math.PI / 18 : Math.PI / 180);
      else if (tipo) recorte = ampliar(recorte, tipo, distancia * flecha[0], distancia * flecha[1]);
      else {
        recorte.cx += distancia * flecha[0];
        recorte.cy += distancia * flecha[1];
      }
      actualizarRecorte();
    });
    $('[data-restablecer-recorte]').onclick = () => {
      recorte = fotoCompleta();
      actualizarRecorte();
    };
    siguiente.onclick = () => {
      datosRecortados = prepararRecorte();
      mostrarPaso('resultado');
      agendar();
    };
    $('[data-volver-recorte]').onclick = () => {
      clearTimeout(temporizador);
      datosRecortados = null;
      resultado = null;
      mostrarPaso('recorte');
      previa.hidden = true;
      estado.textContent = '';
      marco.focus({ preventScroll: true });
    };

    for (const control of dialogo.querySelectorAll('[data-opcion]')) {
      control.oninput = () => {
        const esRango = control.type === 'range';
        opciones[control.dataset.opcion] = esRango ? Number(control.value) : control.value;
        if (esRango) control.nextElementSibling.value = control.value;
        agendar();
      };
    }
    function pintarVista() {
      if (!resultado) return;
      const origen = resultado.png;
      const color = coloresVista[contraste.value];
      const png = color ? Object.assign(document.createElement('canvas'), {width:origen.width,height:origen.height}) : origen;
      if (color) {
        const ctx = png.getContext('2d');
        ctx.drawImage(origen,0,0);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, png.width, png.height);
      }
      previa.src = png.toDataURL('image/png');
      previa.hidden = false;
    }

    contraste.addEventListener('change', pintarVista);
    usar.onclick = () => {
      if (!resultado || usar.disabled) return;
      usarFirma(resultado);
      dialogo.close();
    };
    descargar.onclick = () => {
      if (!resultado || descargar.disabled) return;
      const enlace = document.createElement('a');
      enlace.href = resultado.png.toDataURL('image/png');
      enlace.download = 'firma.png';
      enlace.click();
    };
    $('[data-cerrar-foto]').onclick = () => dialogo.close();
    dialogo.onclose = () => {
      clearTimeout(temporizador);
      cerrarCamara();
      versionFoto++;
      dialogo.remove();
    };
    document.body.append(dialogo);
    dialogo.showModal();
  };
})();
