/* Los paneles recrean sus barras, menús y opciones al cambiar de módulo. */
(() => {
  const controles = 'button, summary, a[href], [role="button"], input[type="button"], input[type="submit"]';
  const navegacion = 'nav, [role="navigation"], .docente-sidebar-nav, #admin-sidebar-nav, .docente-sidebar-item, .admin-sidebar-item, .admin-sidebar-subitem';
  const opcionesPdfLote = '[data-pdf-todos], [data-pdf-con], [data-pdf-sin]';

  function accion(control, etiqueta) {
    if (control.closest(navegacion)) return '';
    if (control.matches('[data-modo][data-todos], .btn-topbar-imprimir, .horario-imprimir') || /\bimprimir\b/i.test(etiqueta)) return 'imprimir';
    if (control.matches(opcionesPdfLote + ', .btn-topbar-pdf, [data-movil-pdf], [data-descargar]') ||
        (/^pdf\b/i.test(etiqueta) || (/\bpdfs?\b/i.test(etiqueta) && /guardar|descargar|exportar|generar/i.test(etiqueta))) ||
        control.matches('a[download][href$=".pdf" i]')) return 'pdf';
    if (control.matches('.cea-save-retry, .cea-save-wait, .cea-save-morph, .btn-topbar-guardar, [data-movil-guardar], [data-guardar-boletin]')) return 'guardar';
    if (/\bguardar\b/i.test(etiqueta) && !/sin guardar|cancelar|cerrar/i.test(etiqueta)) return 'guardar';
    return '';
  }

  function marcar(control) {
    const etiqueta = control.getAttribute('aria-label') || control.textContent.trim() ||
      control.value || control.title || '';
    const tipo = accion(control, etiqueta);
    if (tipo) {
      if (tipo === 'pdf' && control.textContent.trim() === 'PDF' && !control.title) control.title = 'Descargar PDF';
      if (control.dataset.ceaAccion !== tipo) control.dataset.ceaAccion = tipo;
    } else {
      control.removeAttribute('data-cea-accion');
    }
    return tipo;
  }

  function revisar(nodo) {
    if (nodo.nodeType !== Node.ELEMENT_NODE) return;
    if (nodo.matches(controles)) marcar(nodo);
    nodo.querySelectorAll(controles).forEach(marcar);
  }

  revisar(document.body);
  new MutationObserver(cambios => {
    for (const cambio of cambios) {
      const elemento = cambio.target.nodeType === Node.ELEMENT_NODE ? cambio.target : cambio.target.parentElement;
      const control = elemento?.closest(controles);
      if (control) marcar(control);
      cambio.addedNodes.forEach(revisar);
    }
  }).observe(document.body, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['aria-label', 'title', 'value', 'href', 'download']
  });

  let efecto;
  let audio;
  function sonar() {
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const oscilador = audio.createOscillator();
      const volumen = audio.createGain();
      const inicio = audio.currentTime + .28;
      oscilador.frequency.setValueAtTime(620, inicio);
      oscilador.frequency.exponentialRampToValueAtTime(1160, inicio + .14);
      volumen.gain.setValueAtTime(.001, inicio);
      volumen.gain.exponentialRampToValueAtTime(.1, inicio + .02);
      volumen.gain.exponentialRampToValueAtTime(.0001, inicio + .36);
      oscilador.connect(volumen).connect(audio.destination);
      oscilador.onended = () => { oscilador.disconnect(); volumen.disconnect(); };
      oscilador.start(inicio);
      oscilador.stop(inicio + .38);
    } catch { /* El botón también funciona sin audio. */ }
  }

  function limpiar() {
    efecto?.remove();
    efecto = null;
  }

  document.addEventListener('click', evento => {
    const boton = evento.target.closest?.(controles);
    if (!boton || boton.matches(':disabled, [aria-disabled="true"]')) return;
    const tipo = marcar(boton);
    if (tipo !== 'imprimir' && tipo !== 'pdf') return;
    const lote = boton.matches(opcionesPdfLote + ', [data-modo][data-todos], [data-cea-lote]') ||
      /\b(todos|todas|varios|varias|lote|pdfs)\b/i.test(boton.getAttribute('aria-label') || boton.textContent.trim() || boton.title);
    const rect = boton.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // Algunas barras reenvían el clic a otro botón del mismo documento.
    if (!evento.isTrusted && efecto) return;
    limpiar();
    if (evento.isTrusted) sonar();
    const fx = document.createElement('div');
    efecto = fx;
    fx.className = 'cea-print-fx';
    fx.dataset.tipo = tipo;
    fx.toggleAttribute('data-lote', lote);
    fx.toggleAttribute('data-arriba', innerHeight - rect.bottom < 64 && rect.top > 70);
    fx.setAttribute('aria-hidden', 'true');
    fx.setAttribute('popover', 'manual');
    const ancho = Math.min(innerWidth - 12, Math.max(135, rect.width));
    fx.style.width = ancho + 'px';
    fx.style.height = rect.height + 'px';
    fx.style.left = Math.max(6, Math.min(innerWidth - ancho - 6, rect.left + (rect.width - ancho) / 2)) + 'px';
    fx.style.top = rect.top + 'px';
    const papel = '<span class="cea-print-paper"><i></i><i></i><i></i><i></i><b>✓</b></span>';
    const ficha = '<span class="cea-pdf-doc">PDF</span>';
    fx.innerHTML = '<span class="cea-print-face"><i></i><b></b></span>';
    const texto = fx.querySelector('.cea-print-face b');
    texto.textContent = tipo === 'pdf' ? 'Generando PDF…' : 'Preparando…';
    fx.insertAdjacentHTML('beforeend', tipo === 'pdf' ? ficha.repeat(lote ? 5 : 1) :
      '<span class="cea-print-slot"></span>' + papel.repeat(lote ? 3 : 1));
    // Mostrar después de abrir el diálogo real mantiene visible la hoja en la capa superior.
    requestAnimationFrame(() => {
      if (efecto !== fx) return;
      document.body.append(fx);
      fx.showPopover?.();
      if (tipo === 'imprimir') setTimeout(() => { texto.textContent = 'Imprimiendo…'; }, 320);

      setTimeout(() => { if (efecto === fx) limpiar(); }, 1650);
    });
  }, true);
  window.addEventListener('resize', limpiar);
  window.addEventListener('scroll', limpiar, { capture: true, passive: true });
})();
