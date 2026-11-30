/* Animación global de guardado: contracción con check, partículas, pulso sonar y ventana proyectada. */
(function () {
  'use strict';

  const SOUND_ENABLED = true;
  let audioCtx = null;
  let autoCloseTimer = null;
  let lastSaveBtn = null;
  let lastSaveRect = null;
  let lastCelebratedAt = 0;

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

  function launchProjectionModal(originBtn, rectSnap, title = '¡Guardado correctamente!', subtitle = 'Los cambios se almacenaron con éxito') {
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
    const ringColor = '#10b981';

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
    modal.className = 'cea-projection-modal';
    modal.setAttribute('role', 'status');
    modal.innerHTML = `
      <div class="cea-proj-row">
        <div class="cea-proj-check" aria-hidden="true">✓</div>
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
    return (originBtn?.isConnected ? originBtn : null) || (lastSaveBtn?.isConnected ? lastSaveBtn : null);
  }

  function startMorph(originBtn) {
    const btn = resolveBtn(originBtn);
    if (!btn) return null;
    const r = btn.getBoundingClientRect();
    if (r.width) lastSaveRect = { left: r.left, top: r.top, width: r.width, height: r.height };
    btn.classList.remove('cea-save-check-ready');
    btn.classList.add('cea-save-morph');
    return btn;
  }

  function cancelMorph(originBtn) {
    const btn = resolveBtn(originBtn);
    if (!btn) return;
    btn.classList.remove('cea-save-check-ready', 'cea-save-morph');
  }

  function finishSuccess(originBtn, title, subtitle, onDone) {
    lastCelebratedAt = Date.now();
    const btn = resolveBtn(originBtn);
    const rectSnap = (btn?.getBoundingClientRect?.().width ? btn.getBoundingClientRect() : null) || lastSaveRect;

    if (btn) {
      if (!btn.classList.contains('cea-save-morph')) {
        btn.classList.add('cea-save-morph');
      }
      // Paso 2: Aparece el check en el centro del círculo
      setTimeout(() => {
        if (btn.isConnected) btn.classList.add('cea-save-check-ready');
      }, 60);

      // Paso 3: Recién después del check salen las ondas sonar, partículas y ventana al centro
      setTimeout(() => {
        const { stage } = ensureStage();
        const rNow = btn.isConnected && btn.getBoundingClientRect().width ? btn.getBoundingClientRect() : rectSnap;
        const cx = rNow ? rNow.left + rNow.width / 2 : window.innerWidth / 2;
        const cy = rNow ? rNow.top + rNow.height / 2 : window.innerHeight - 60;
        if (btn.isConnected) emitParticles(btn, ['#34d399', '#a7f3d0', '#ffffff', '#6ee7b7'], 28);
        for (let i = 0; i < 2; i++) {
          const ring = document.createElement('div');
          ring.className = 'cea-sonar-pulse-ring';
          ring.style.left = `${cx}px`;
          ring.style.top = `${cy}px`;
          ring.style.animationDelay = `${i * 0.16}s`;
          stage.appendChild(ring);
        }
        launchProjectionModal(btn, rNow || rectSnap, title, subtitle);
      }, 260);

      setTimeout(() => {
        btn.classList.remove('cea-save-check-ready', 'cea-save-morph');
        if (typeof onDone === 'function') onDone();
      }, 1550);
    } else {
      setTimeout(() => {
        launchProjectionModal(null, rectSnap, title, subtitle);
        if (typeof onDone === 'function') onDone();
      }, 120);
    }
  }

  function celebrate(originBtn, title, subtitle, onDone) {
    lastCelebratedAt = Date.now();
    const btn = startMorph(originBtn);
    if (btn) {
      setTimeout(() => {
        finishSuccess(btn, title, subtitle, onDone);
      }, 300);
    } else {
      finishSuccess(null, title, subtitle, onDone);
    }
  }

  function isSaveButton(btn) {
    if (!btn || btn.disabled) return false;
    if (btn.matches('.guardar, .btn-topbar-guardar, [data-movil-guardar], [data-guardar-boletin], [data-guardar], [data-accion="guardar"]')) return true;
    const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
    return /\bguardar\b/i.test(txt) && !/pdf|sin guardar|cancelar|cerrar/i.test(txt);
  }

  function isAsyncHandledSave(btn) {
    return Boolean(
      btn.closest('.asis, .calif-actions-bar, .notas-movil-pie, .calif-acciones-barra-superior') ||
      btn.matches('.guardar, .btn-topbar-guardar, [data-movil-guardar], [data-guardar-boletin], [data-guardar]')
    );
  }

  document.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('button, [role="button"], input[type="submit"]');
    if (!isSaveButton(btn)) return;
    lastSaveBtn = btn;
    const r = btn.getBoundingClientRect();
    lastSaveRect = r.width ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;

    if (!isAsyncHandledSave(btn)) {
      const clickedAt = Date.now();
      setTimeout(() => {
        if (lastCelebratedAt >= clickedAt) return;
        celebrate(btn);
      }, 220);
    }
  }, true);

  window.ceaSaveFx = { startMorph, finishSuccess, cancelMorph, celebrate, close: closeProjectionModal };
})();
