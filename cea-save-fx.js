/* Animación global de guardado: contracción con check, partículas, pulso sonar y ventana proyectada. */
(function () {
  'use strict';

  const SOUND_ENABLED = true;
  let audioCtx = null;
  let autoCloseTimer = null;
  let lastSaveRect = null;
  let interaccion = null;

  function ensureStage() {
    let backdrop = document.getElementById('ceaSaveBackdrop');
    let stage = document.getElementById('ceaSaveStage');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'ceaSaveBackdrop';
      backdrop.className = 'cea-modal-backdrop';
      backdrop.addEventListener('click', closeProjectionModal);
      document.body.appendChild(backdrop);
    }
    if (!stage) {
      stage = document.createElement('div');
      stage.id = 'ceaSaveStage';
      stage.className = 'cea-modal-stage';
      document.body.appendChild(stage);
    }
    return { backdrop, stage };
  }

  function closeProjectionModal() {
    clearTimeout(autoCloseTimer);
    const backdrop = document.getElementById('ceaSaveBackdrop');
    const stage = document.getElementById('ceaSaveStage');
    backdrop?.classList.remove('open');
    if (stage) stage.innerHTML = '';
  }

  function playSonarPing(f1 = 780, f2 = 1160) {
    if (!SOUND_ENABLED) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f1, now);
      osc.frequency.exponentialRampToValueAtTime(f2, now + 0.14);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    } catch (_) {}
  }

  function emitParticles(btn, palette, count = 28) {
    if (!btn || !btn.isConnected) return;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'cea-spark-particle';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const dist = 36 + Math.random() * 48;
      const size = 4 + Math.random() * 5;
      const color = palette[i % palette.length];
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.background = color;
      p.style.boxShadow = `0 0 8px ${color}`;
      p.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
      btn.appendChild(p);
      setTimeout(() => p.remove(), 950);
    }
  }

  function launchProjectionModal(originBtn, rectSnap, title = '¡Guardado correctamente!', subtitle = 'Los cambios se almacenaron con éxito', descartado = false) {
    closeProjectionModal();
    const { backdrop, stage } = ensureStage();
    backdrop.classList.add('open');

    const rect = (originBtn?.isConnected && originBtn.getBoundingClientRect().width)
      ? originBtn.getBoundingClientRect()
      : rectSnap;
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy = rect ? rect.top + rect.height / 2 : window.innerHeight - 60;
    const dx = cx - window.innerWidth / 2;
    const dy = cy - window.innerHeight / 2;
    const tilt = dx <= 0 ? -15 : 15;
    const ringColor = descartado ? '#94a3b8' : '#10b981';

    playSonarPing(780, 1160);

    for (let i = 0; i < 2; i++) {
      const ring = document.createElement('div');
      ring.className = 'cea-sonar-pulse-ring';
      ring.style.left = `${cx}px`;
      ring.style.top = `${cy}px`;
      ring.style.borderColor = ringColor;
      ring.style.animationDelay = `${i * 0.14}s`;
      stage.appendChild(ring);
    }

    const modal = document.createElement('div');
    modal.className = descartado ? 'cea-projection-modal cea-descartado' : 'cea-projection-modal';
    modal.setAttribute('role', 'status');
    modal.innerHTML = `
      <div class="cea-proj-row">
        <div class="cea-proj-check" aria-hidden="true">${descartado ? '↶' : '✓'}</div>
        <div>
          <div class="cea-proj-title"></div>
          <div class="cea-proj-sub"></div>
        </div>
      </div>`;
    modal.querySelector('.cea-proj-title').textContent = title;
    modal.querySelector('.cea-proj-sub').textContent = subtitle;

    autoCloseTimer = setTimeout(closeProjectionModal, 2100);
    stage.appendChild(modal);

    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches && modal.animate) {
      modal.animate(
        [
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${tilt}deg) scale(0.24)`, opacity: 0 },
          { transform: `translate(calc(-50% + ${dx * 0.16}px), calc(-50% + ${dy * 0.16 - 14}px)) rotate(${-tilt * 0.22}deg) scale(1.03)`, opacity: 1, offset: 0.74 },
          { transform: 'translate(-50%, -50%) rotate(0deg) scale(1)', opacity: 1 }
        ],
        { duration: 540, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
      );
    }
  }

  function resolveBtn(originBtn) {
    return originBtn?.isConnected ? originBtn : interaccion?.btn;
  }

  const operaciones = new WeakMap();
  const etiquetasPrevias = new WeakMap();

  function nombrar(btn, etiqueta) {
    if (!etiquetasPrevias.has(btn)) etiquetasPrevias.set(btn, btn.getAttribute('aria-label'));
    btn.setAttribute('aria-label', etiqueta);
  }

  function restaurarNombre(btn) {
    if (!etiquetasPrevias.has(btn)) return;
    const etiqueta = etiquetasPrevias.get(btn);
    if (etiqueta === null) btn.removeAttribute('aria-label');
    else btn.setAttribute('aria-label', etiqueta);
    etiquetasPrevias.delete(btn);
  }

  function startMorph(originBtn) {
    const btn = resolveBtn(originBtn);
    if (!btn) return null;
    cancelMorph(btn);
    const rect = btn.getBoundingClientRect();
    if (rect.width) lastSaveRect = rect;
    const ancho = Math.max(96, rect.width);
    btn.style.setProperty('--cea-save-width', ancho + 'px');
    btn.style.setProperty('--cea-save-end', Math.max(88, Math.round(ancho * 0.78)) + 'px');
    btn.classList.remove('cea-save-retry');
    btn.classList.add('cea-save-wait');
    nombrar(btn, 'Guardando…');
    operaciones.set(btn, {});
    return btn;
  }

  function cancelMorph(btn) {
    if (!btn) return;
    operaciones.delete(btn);
    restaurarNombre(btn);
    btn.classList.remove('cea-save-wait', 'cea-save-check-ready', 'cea-save-morph');
    btn.style.removeProperty('--cea-save-width');
    btn.style.removeProperty('--cea-save-end');
  }

  function failed(btn) {
    cancelMorph(btn);
    if (btn) {
      btn.classList.add('cea-save-retry');
      nombrar(btn, 'Reintentar');
    }
  }

  function descartar(btn) {
    launchProjectionModal(btn, btn?.getBoundingClientRect(), 'Cambios descartados', '', true);
  }

  function pulsar(btn, color = '#38bdf8') {
    const rect = btn?.getBoundingClientRect?.();
    if (!rect || !rect.width) return;
    const { stage } = ensureStage();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    playSonarPing(780, 1160);
    for (let i = 0; i < 2; i++) {
      const ring = document.createElement('div');
      ring.className = 'cea-sonar-pulse-ring';
      ring.style.left = `${cx}px`;
      ring.style.top = `${cy}px`;
      ring.style.borderColor = color;
      ring.style.animationDelay = `${i * 0.14}s`;
      stage.appendChild(ring);
      setTimeout(() => ring.remove(), 950);
    }
  }

  function aviso(texto, icono = '↶') {
    document.querySelector('.cea-save-notice')?.remove();
    const nodo = document.createElement('div');
    nodo.className = 'cea-save-notice';
    nodo.setAttribute('role', 'status');
    const simbolo = document.createElement('span');
    simbolo.setAttribute('aria-hidden', 'true');
    simbolo.textContent = icono;
    nodo.append(simbolo, texto);
    document.body.append(nodo);
    setTimeout(() => nodo.remove(), 2600);
  }

  function finishSuccess(btn, title, subtitle, onDone) {
    const rect = btn?.getBoundingClientRect() || lastSaveRect;
    if (!btn?.isConnected) {
      launchProjectionModal(null, rect, title, subtitle);
      onDone?.();
      return;
    }
    const operacion = operaciones.get(btn) || {};
    operaciones.set(btn, operacion);
    btn.classList.remove('cea-save-wait');
    btn.classList.add('cea-save-morph', 'cea-save-check-ready');
    nombrar(btn, 'Guardado');
    emitParticles(btn, ['#22c55e', '#86efac', '#ffffff'], 28);
    launchProjectionModal(btn, rect, title, subtitle);
    setTimeout(() => {
      if (operaciones.get(btn) === operacion) cancelMorph(btn);
      onDone?.();
    }, 1550);
  }

  document.addEventListener('click', e => {
    const btn = e.target.closest?.('[data-cea-accion="guardar"], .cea-save-retry');
    if (!btn || btn.disabled) return;
    const accion = {btn, tareas: []};
    interaccion = accion;
    setTimeout(async () => {
      if (interaccion === accion) interaccion = null;
      if (!accion.tareas.length) return;
      const resultados = await Promise.all(accion.tareas);
      if (operaciones.get(btn) !== accion.operacion) return;
      if (resultados.some(r => !r || (!r.pendienteLocal && r.status !== 'success'))) failed(btn);
      else if (resultados.some(r => r.pendienteLocal)) {
        cancelMorph(btn);
        aviso('Pendiente de sincronización', '◷');
      } else finishSuccess(btn);
    }, 0);
  }, true);

  // Agrupa las escrituras iniciadas por el mismo clic. Asistencia y notas validan su propia respuesta.
  function seguirEscritura(tarea) {
    const accion = interaccion;
    if (!accion) return;
    if (!accion.tareas.length) {
      startMorph(accion.btn);
      accion.operacion = operaciones.get(accion.btn);
    }
    accion.tareas.push(tarea.catch(() => null));
  }

  window.ceaSaveFx = { startMorph, finishSuccess, cancelMorph, failed, aviso, descartar, pulsar, seguirEscritura, close: closeProjectionModal };
})();
