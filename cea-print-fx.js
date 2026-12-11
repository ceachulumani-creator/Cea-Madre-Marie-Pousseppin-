/* Los paneles recrean sus barras, menús y opciones al cambiar de módulo. */
(() => {
  const controles = 'button, summary, a[href], [role="button"], input[type="button"], input[type="submit"]';
  const navegacion = 'nav, [role="navigation"], .docente-sidebar-nav, #admin-sidebar-nav, .docente-sidebar-item, .admin-sidebar-item, .admin-sidebar-subitem';
  const opcionesPdfLote = '[data-pdf-todos], [data-pdf-con], [data-pdf-sin]';

  function accion(control, etiqueta) {
    if (control.closest(navegacion) || control.hasAttribute('data-archivo-listo') || control.hasAttribute('data-no-print-fx')) return '';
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
  let progresoActivo = false;
  let timerLimpieza = null;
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
    clearTimeout(timerLimpieza);
    timerLimpieza = null;
    progresoActivo = false;
    efecto?.remove();
    efecto = null;
    document.getElementById('cea-print-backdrop-active')?.remove();
  }
  window.limpiarCeaPrintFx = limpiar;

  function actualizarProgreso(actual = 1, total = 1) {
    if (!efecto) return;
    progresoActivo = true;
    clearTimeout(timerLimpieza);
    timerLimpieza = setTimeout(() => { limpiar(); }, 15000);
    if (total && total > 1) {
      const anchoActual = parseFloat(efecto.style.width) || 0;
      const anchoMin = Math.min(innerWidth - 12, 236);
      if (anchoActual < anchoMin) {
        const leftActual = parseFloat(efecto.style.left);
        if (!Number.isNaN(leftActual) && efecto.style.left !== '50%') {
          const centro = leftActual + anchoActual / 2;
          efecto.style.left = Math.max(6, Math.min(innerWidth - anchoMin - 6, centro - anchoMin / 2)) + 'px';
        }
        efecto.style.width = anchoMin + 'px';
      }
    }
    const texto = efecto.querySelector('.cea-print-face b');
    if (texto) {
      if (total && total > 1) {
        texto.textContent = `Generando ${actual} de ${total}…`;
      } else {
        texto.textContent = efecto.dataset.tipo === 'pdf' ? 'Generando…' : 'Imprimiendo…';
      }
    }
    let fill = efecto.querySelector('.cea-pdf-progress-fill');
    if (!fill) {
      const bar = document.createElement('div');
      bar.className = 'cea-pdf-progress-bar';
      fill = document.createElement('div');
      fill.className = 'cea-pdf-progress-fill';
      bar.append(fill);
      efecto.append(bar);
    }
    if (fill && total) {
      const pct = Math.min(100, Math.max(5, Math.round((actual / total) * 100)));
      fill.style.width = pct + '%';
    }
  }
  window.actualizarProgresoCeaPrint = actualizarProgreso;

  function activarAnimacion(tipo = 'pdf', lote = false, rect = null, enDialogo = false) {
    limpiar();
    sonar();
    let telon = document.getElementById('cea-print-backdrop-active');
    if (!telon) {
      telon = document.createElement('div');
      telon.id = 'cea-print-backdrop-active';
      telon.className = 'cea-print-backdrop';
      document.body.append(telon);
    }
    const fx = document.createElement('div');
    efecto = fx;
    fx.className = 'cea-print-fx';
    fx.dataset.tipo = tipo;
    fx.toggleAttribute('data-lote', Boolean(lote));
    fx.setAttribute('aria-hidden', 'true');
    if (typeof fx.showPopover === 'function') fx.setAttribute('popover', 'manual');

    const minAncho = lote ? 230 : (tipo === 'pdf' ? 180 : 170);
    if (rect && rect.width && rect.height) {
      const ancho = Math.min(innerWidth - 12, Math.max(minAncho, rect.width));
      fx.style.width = ancho + 'px';
      fx.style.height = rect.height + 'px';
      fx.style.left = Math.max(6, Math.min(innerWidth - ancho - 6, rect.left + (rect.width - ancho) / 2)) + 'px';
      fx.style.top = rect.top + 'px';
    } else {
      fx.style.left = '50%';
      fx.style.top = '50%';
      fx.style.transform = 'translate(-50%, -50%)';
      fx.style.width = minAncho + 'px';
      fx.style.height = '42px';
    }

    const papel = '<span class="cea-print-paper"><i></i><i></i><i></i><i></i><b>✓</b></span>';
    const ficha = '<span class="cea-pdf-doc">PDF</span>';
    fx.innerHTML = '<span class="cea-print-face"><i></i><b></b></span>';
    const texto = fx.querySelector('.cea-print-face b');
    texto.textContent = tipo === 'pdf' ? 'Generando…' : 'Imprimiendo…';
    fx.insertAdjacentHTML('beforeend', tipo === 'pdf' ? ficha.repeat(lote ? 5 : 1) :
      '<span class="cea-print-slot"></span>' + papel.repeat(lote ? 3 : 1));

    requestAnimationFrame(() => {
      if (efecto !== fx) return;
      document.body.append(fx);
      fx.showPopover?.();
      if (tipo === 'imprimir') {
        timerLimpieza = setTimeout(() => { if (efecto === fx) limpiar(); }, 1050);
      } else if (!enDialogo) {
        timerLimpieza = setTimeout(() => {
          if (efecto === fx && !progresoActivo && document.querySelector('dialog[open]')) limpiar();
        }, 950);
        setTimeout(() => { if (efecto === fx && !progresoActivo) limpiar(); }, 18000);
      } else {
        timerLimpieza = setTimeout(() => { if (efecto === fx && !progresoActivo) limpiar(); }, 18000);
      }
    });
  }
  if (!HTMLAnchorElement.prototype._ceaPdfHooked) {
    HTMLAnchorElement.prototype._ceaPdfHooked = true;
    const origAnchorClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function(...args) {
      const res = origAnchorClick.apply(this, args);
      if (this.hasAttribute('download') && (/\.pdf$/i.test(this.getAttribute('download') || '') || String(this.href || '').startsWith('blob:'))) {
        setTimeout(() => { if (efecto) limpiar(); }, 350);
      }
      return res;
    };
  }
  window.activarCeaPrintFx = (tipo, lote, el) => {
    const rect = el && typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
    activarAnimacion(tipo, lote, rect, true);
  };

  document.addEventListener('click', evento => {
    const boton = evento.target.closest?.(controles);
    if (!boton || boton.matches(':disabled, [aria-disabled="true"]')) return;
    const tipo = marcar(boton);
    if (tipo !== 'imprimir' && tipo !== 'pdf') return;
    const lote = boton.matches(opcionesPdfLote + ', [data-modo][data-todos], [data-cea-lote], [data-todos]') ||
      /\b(todos|todas|varios|varias|lote|pdfs)\b/i.test(boton.getAttribute('aria-label') || boton.textContent.trim() || boton.title);
    const rect = boton.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (!evento.isTrusted && efecto) return;
    activarAnimacion(tipo, lote, rect, Boolean(boton.closest('dialog[open]')));
  }, true);

  window.addEventListener('resize', limpiar);
  window.addEventListener('scroll', limpiar, { capture: true, passive: true });
})();
