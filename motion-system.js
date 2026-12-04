/* =========================================================
   SISTEMA DE MOVIMIENTO Y SCROLL SUAVE (GSAP + SCROLLTRIGGER + LENIS)
   CEA Madre Marie Poussepin
   ========================================================= */
(function (window, document) {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  let lenisInstance = null;
  let tickerCallback = null;
  let unsubscribeScroll = null;
  let matchMediaCtx = null;
  let bodyObserver = null;
  let refreshTimer = null;

  const NAV_OFFSET = -78;

  function esPanelActivo() {
    const cl = document.body?.classList;
    if (!cl) return false;
    if (cl.contains('docente-panel-active') || cl.contains('admin-panel-active')) return true;
    return !!document.querySelector(
      'dialog[open], .modal-edit-live.activo, .calif-modal-overlay:not(.calif-modal-hidden), .calif-modal-confirm-overlay, #modal-opciones-borrado-afiliacion'
    );
  }

  function debePrevenirLenis(node) {
    if (!node || typeof node.closest !== 'function') return false;
    return !!node.closest(
      '[data-lenis-prevent], #docente-panel, #admin-panel, dialog[open], ' +
      '.modal-edit-live, .modal-edit-live-overlay, .calif-modal-overlay, ' +
      '.calif-modal-confirm-overlay, #modal-opciones-borrado-afiliacion, ' +
      '.academic-drawer, .mobile-drawer, .calif-table-responsive, ' +
      '.calif-dropdown-menu, .criterios-tabla-wrap, .lreg-table-wrap, select'
    );
  }

  function sincronizarEstadoLenis() {
    if (!lenisInstance) return;
    if (esPanelActivo()) {
      lenisInstance.stop();
    } else {
      lenisInstance.start();
    }
  }

  function programarRefresh(ms) {
    if (typeof window.ScrollTrigger === 'undefined') return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      try {
        if (!esPanelActivo()) {
          window.ScrollTrigger.refresh();
        }
      } catch (e) {}
    }, ms || 140);
  }

  function iniciarSistemaMovimiento() {
    if (window.matchMedia && window.matchMedia('print').matches) return;

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const Lenis = window.Lenis;
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (gsap && ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      gsap.defaults({ duration: 0.55, ease: 'power2.out' });
    }

    // ── 1. Lenis Smooth Scroll (solo vista pública y sin prefers-reduced-motion) ──
    if (Lenis && !reducedMotion) {
      lenisInstance = new Lenis({
        autoRaf: false,
        lerp: 0.1,
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.05,
        anchors: { offset: NAV_OFFSET },
        allowNestedScroll: true,
        prevent: debePrevenirLenis
      });

      if (gsap && ScrollTrigger) {
        unsubscribeScroll = lenisInstance.on('scroll', ScrollTrigger.update);
        tickerCallback = (time) => lenisInstance.raf(time * 1000);
        gsap.ticker.add(tickerCallback);
        gsap.ticker.lagSmoothing(0);
      } else {
        let rafId = 0;
        const loop = (time) => {
          lenisInstance?.raf(time);
          rafId = window.requestAnimationFrame(loop);
        };
        rafId = window.requestAnimationFrame(loop);
        unsubscribeScroll = () => window.cancelAnimationFrame(rafId);
      }

      sincronizarEstadoLenis();

      bodyObserver = new MutationObserver(() => {
        sincronizarEstadoLenis();
      });
      bodyObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ['class'],
        childList: true,
        subtree: false
      });
    }

    // ── 2. Animaciones GSAP + ScrollTrigger respetando prefers-reduced-motion ──
    if (!gsap) return;

    matchMediaCtx = gsap.matchMedia();
    matchMediaCtx.add(
      {
        isDesktop: '(min-width: 901px)',
        isMobile: '(max-width: 900px)',
        reduceMotion: '(prefers-reduced-motion: reduce)'
      },
      (context) => {
        const { reduceMotion: rm, isDesktop } = context.conditions;
        if (rm || esPanelActivo()) return;

        // Entrada sutil del Hero
        const heroItems = document.querySelectorAll(
          '#inicio #hero-titulo-text, #inicio #hero-subtitulo-text, #inicio .hero-btn-group, #inicio #heroVideoDock'
        );
        if (heroItems.length) {
          gsap.from(heroItems, {
            y: 22,
            autoAlpha: 0,
            duration: 0.65,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility'
          });
        }

        // Parallax suave del fondo del hero en escritorio
        if (ScrollTrigger && isDesktop) {
          const heroBg = document.querySelector('#inicio .hero-bg-img');
          if (heroBg) {
            gsap.to(heroBg, {
              yPercent: 10,
              ease: 'none',
              scrollTrigger: {
                trigger: '#inicio .hero',
                start: 'top top',
                end: 'bottom top',
                scrub: 0.6
              }
            });
          }
        }

        // Revelado agrupado de tarjetas y títulos públicos con ScrollTrigger.batch
        if (ScrollTrigger) {
          const targets = Array.from(
            document.querySelectorAll(
              '#inicio .section-title, #inicio .calif-student-lookup-card, #inicio .doc-card-estatico, ' +
              '#oferta .section-title, #oferta .oferta-preview-card, #oferta .malla-showcase-card, #oferta .malla-paso-card, ' +
              '#horarios .section-title, #galeria .section-title, #inscripcion .section-title, #contacto .section-title'
            )
          ).filter((el) => !el.closest('#admin, #docente-panel, #admin-panel'));

          if (targets.length) {
            gsap.set(targets, { y: 20, opacity: 0 });
            ScrollTrigger.batch(targets, {
              interval: 0.08,
              batchMax: 6,
              start: 'top 90%',
              once: true,
              onEnter: (batch) => {
                gsap.to(batch, {
                  y: 0,
                  opacity: 1,
                  duration: 0.5,
                  stagger: 0.07,
                  ease: 'power2.out',
                  overwrite: 'auto',
                  clearProps: 'transform,opacity'
                });
              }
            });
          }
        }
      }
    );

    window.addEventListener('load', () => programarRefresh(220), { once: true });
    window.addEventListener('resize', () => programarRefresh(200), { passive: true });
    window.addEventListener('beforeprint', () => {
      if (lenisInstance) lenisInstance.stop();
      if (window.gsap) {
        window.gsap.set(
          '#inicio .section-title, #inicio .calif-student-lookup-card, #inicio .doc-card-estatico, #oferta .section-title, #oferta .oferta-preview-card, #oferta .malla-showcase-card, #oferta .malla-paso-card, #horarios .section-title, #galeria .section-title, #inscripcion .section-title, #contacto .section-title',
          { clearProps: 'transform,opacity,visibility' }
        );
      }
    });
    window.addEventListener('afterprint', sincronizarEstadoLenis);
  }

  function animarVistaPanel(contenedor) {
    if (!contenedor) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(max-width: 900px)').matches && esPanelActivo()) return;
    const target = contenedor.firstElementChild || contenedor;
    if (window.gsap) {
      window.gsap.fromTo(
        target,
        { y: 8, opacity: 0.9 },
        { y: 0, opacity: 1, duration: 0.22, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform,opacity' }
      );
    }
  }

  // Protección anti-doble clic en Imprimir / Descargar PDF sin bloquear la UI
  document.addEventListener('click', (ev) => {
    const btn = ev.target?.closest?.('.btn-topbar-imprimir, .btn-topbar-pdf, .horario-imprimir');
    if (!btn || btn.disabled) return;
    if (btn.dataset.printing === 'true') {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      return;
    }
    btn.dataset.printing = 'true';
    btn.setAttribute('aria-busy', 'true');
    clearTimeout(btn._ceaPrintTimer);
    btn._ceaPrintTimer = setTimeout(() => {
      delete btn.dataset.printing;
      btn.removeAttribute('aria-busy');
    }, 750);
  }, true);

  window.addEventListener('afterprint', () => {
    document.querySelectorAll('[data-printing="true"]').forEach((btn) => {
      clearTimeout(btn._ceaPrintTimer);
      delete btn.dataset.printing;
      btn.removeAttribute('aria-busy');
    });
  });

  function destruir() {
    clearTimeout(refreshTimer);
    if (window.gsap && tickerCallback) {
      window.gsap.ticker.remove(tickerCallback);
    }
    if (typeof unsubscribeScroll === 'function') unsubscribeScroll();
    if (lenisInstance) lenisInstance.destroy();
    if (matchMediaCtx) matchMediaCtx.revert();
    if (bodyObserver) bodyObserver.disconnect();
    lenisInstance = null;
    tickerCallback = null;
    unsubscribeScroll = null;
    matchMediaCtx = null;
    bodyObserver = null;
  }

  window.ceaMotion = {
    get lenis() {
      return lenisInstance;
    },
    refresh: programarRefresh,
    syncLenis: sincronizarEstadoLenis,
    animateView: animarVistaPanel,
    scrollTo: function (target, opts) {
      if (lenisInstance && !esPanelActivo()) {
        lenisInstance.scrollTo(target, { offset: NAV_OFFSET, ...(opts || {}) });
      } else {
        const el = typeof target === 'string' ? document.querySelector(target) : target;
        el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      }
    },
    destroy: destruir
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarSistemaMovimiento, { once: true });
  } else {
    iniciarSistemaMovimiento();
  }
})(window, document);
