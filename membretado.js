/* ═══════════════════════════════════════════════════════════════════════════
   MÓDULO: MEMBRETADO INSTITUCIONAL (CARTA Y OFICIO)
   Encabezado y pie de página con curvas, circuitos y colores verde/amarillo.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const PAPER = {
    carta: { id: 'carta', nombre: 'Tamaño Carta', desc: '21.59 × 27.94 cm', wMm: 215.9, hMm: 279.4 },
    oficio: { id: 'oficio', nombre: 'Tamaño Oficio', desc: '21.59 × 33.00 cm', wMm: 215.9, hMm: 330.0 }
  };

  let _host = null;
  let _state = {
    paper: 'carta',
    diseno: '1',
    orientacion: 'vertical',
    watermark: true,
    lineasGuia: false,
    estiloGuia: 'lineas',
    marco: false
  };

  function getDims() {
    const cfg = PAPER[_state.paper] || PAPER.carta;
    const horiz = _state.orientacion === 'horizontal';
    return {
      id: cfg.id,
      nombre: cfg.nombre,
      wMm: horiz ? cfg.hMm : cfg.wMm,
      hMm: horiz ? cfg.wMm : cfg.hMm
    };
  }

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function getLogoSrc() {
    return window.KARDEX_LOGO_BASE64 || 'logo.png';
  }

  const D2_G1 = '#0f6b32';
  const D2_G2 = '#15803d';
  const D2_Y = '#eab308';

  // Árbol equilibrado (punto intermedio, sin achatarse) saliendo directamente del borde del círculo del logo en ambos diseños
  function getLogoLeftTree() {
    const tracks = [
      // Tronco 1 (superior, nace bajo el borde del círculo en x=17.8, y=8.4)
      { pts: [[17.8, 8.4], [12.4, 8.4], [8.8, 4.8], [3.0, 4.8]], w: 0.52, c: D2_G1, a: 0.74 },
      { pts: [[8.8, 4.8], [6.4, 6.4], [3.6, 6.4]], w: 0.24, c: D2_G2, a: 0.62 },

      // Tronco 2 (central grueso, nace bajo el borde del círculo en x=16.5, y=13.2)
      { pts: [[16.5, 13.2], [8.4, 13.2], [6.2, 10.6], [2.2, 10.6]], w: 0.66, c: D2_G1, a: 0.78 },
      { pts: [[11.6, 13.2], [9.2, 10.2], [5.8, 10.2]], w: 0.3, c: D2_G2, a: 0.66 },
      { pts: [[10.2, 13.2], [7.8, 15.6], [3.4, 15.6]], w: 0.3, c: D2_G2, a: 0.66 },
      { pts: [[6.2, 10.6], [4.4, 8.8], [1.8, 8.8]], w: 0.22, c: D2_G2, a: 0.62 },

      // Tronco 3 (inferior, nace bajo el borde del círculo en x=17.8, y=17.8)
      { pts: [[17.8, 17.8], [12.6, 17.8], [9.4, 20.6], [3.0, 20.6]], w: 0.5, c: D2_G1, a: 0.74 },
      { pts: [[12.6, 17.8], [10.0, 19.2], [6.2, 19.2]], w: 0.26, c: D2_G2, a: 0.64 },
      { pts: [[9.4, 20.6], [7.0, 18.2], [4.2, 18.2]], w: 0.2, c: D2_G2, a: 0.6 }
    ];
    const nodes = [
      // Tronco 1
      { x: 3.0, y: 4.8, r: 1.0, c: D2_G1, k: 'solid', a: 0.76 },
      { x: 3.6, y: 6.4, r: 0.58, c: D2_G2, k: 'solid', a: 0.7 },

      // Tronco 2
      { x: 5.8, y: 10.2, r: 0.72, c: D2_G1, k: 'solid', a: 0.74 },
      { x: 10.2, y: 13.2, r: 0.92, c: D2_G1, k: 'solid', a: 0.76 },
      { x: 3.4, y: 15.6, r: 0.86, c: D2_G2, k: 'hollow', a: 0.74 },
      { x: 2.2, y: 10.6, r: 0.94, c: D2_Y, k: 'hollow', a: 0.7 },
      { x: 1.8, y: 8.8, r: 0.62, c: D2_G2, k: 'solid', a: 0.7 },

      // Tronco 3
      { x: 6.2, y: 19.2, r: 0.68, c: D2_G2, k: 'solid', a: 0.72 },
      { x: 4.2, y: 18.2, r: 0.48, c: D2_G2, k: 'solid', a: 0.68 },
      { x: 3.0, y: 20.6, r: 0.88, c: D2_Y, k: 'hollow', a: 0.7 }
    ];
    return { tracks, nodes };
  }

  // Diseño 1: mismo diseño de árbol de circuitos del Diseño 2 (verde oscuro sutil 90% + 10% amarillo), sin procesador
  function getD1Circuits() {
    const left = getLogoLeftTree();
    const tracks = [
      ...left.tracks,
      // Árbol sutil saliendo hacia la derecha del anillo 3-capas
      { pts: [[32.2, 8.8], [37.4, 8.8], [40.4, 6.2], [46.2, 6.2]], w: 0.44, c: D2_G1, a: 0.65 },
      { pts: [[37.4, 8.8], [40.0, 10.2], [45.0, 10.2]], w: 0.24, c: D2_G2, a: 0.6 },
      { pts: [[33.3, 12.5], [39.0, 12.5], [42.2, 14.8], [48.2, 14.8]], w: 0.46, c: D2_G1, a: 0.65 },
      { pts: [[39.0, 12.5], [41.8, 11.2], [46.8, 11.2]], w: 0.22, c: D2_G2, a: 0.58 },
      { pts: [[32.2, 17.2], [37.2, 17.2], [40.2, 19.4], [46.0, 19.4]], w: 0.38, c: D2_G1, a: 0.62 },

      // Mismo árbol del Diseño 2 en la derecha del Diseño 1 (4 troncos paralelos desde x=213.5, sin procesador)
      { pts: [[213.5, 5.2], [202.0, 5.2], [197.5, 3.0], [188.0, 3.0], [184.5, 1.6], [174.0, 1.6]], w: 0.5, c: D2_G1, a: 0.72 },
      { pts: [[202.0, 5.2], [197.0, 1.2], [190.0, 1.2]], w: 0.26, c: D2_G2, a: 0.64 },
      { pts: [[188.0, 3.0], [183.0, 4.6], [177.0, 4.6]], w: 0.28, c: D2_G2, a: 0.64 },
      { pts: [[193.0, 3.0], [190.0, 2.0], [187.0, 2.0]], w: 0.18, c: D2_G2, a: 0.58 },

      { pts: [[213.5, 7.6], [178.0, 7.6], [174.5, 6.0], [165.5, 6.0], [160.5, 4.4], [154.0, 4.4]], w: 0.7, c: D2_G1, a: 0.76 },
      { pts: [[197.0, 7.6], [193.0, 5.4], [185.0, 5.4]], w: 0.34, c: D2_G2, a: 0.66 },
      { pts: [[189.0, 7.6], [185.5, 9.0], [177.0, 9.0]], w: 0.34, c: D2_G2, a: 0.66 },
      { pts: [[178.0, 7.6], [172.5, 9.8], [164.5, 9.8]], w: 0.3, c: D2_G2, a: 0.64 },
      { pts: [[172.0, 6.0], [168.5, 3.8], [160.5, 3.8]], w: 0.32, c: D2_G2, a: 0.64 },
      { pts: [[165.5, 6.0], [162.5, 7.8], [155.5, 7.8]], w: 0.28, c: D2_G2, a: 0.62 },
      { pts: [[185.0, 7.6], [182.5, 6.5], [179.5, 6.5]], w: 0.18, c: D2_G2, a: 0.58 },

      { pts: [[213.5, 10.0], [203.0, 10.0], [197.0, 13.0], [185.5, 13.0], [178.5, 15.6], [165.0, 15.6]], w: 0.5, c: D2_G1, a: 0.72 },
      { pts: [[197.0, 13.0], [192.5, 11.2], [182.5, 11.2]], w: 0.32, c: D2_G2, a: 0.64 },
      { pts: [[185.5, 13.0], [181.0, 14.4], [171.5, 14.4]], w: 0.3, c: D2_G2, a: 0.64 },
      { pts: [[203.0, 10.0], [199.5, 11.8], [194.5, 11.8]], w: 0.22, c: D2_G2, a: 0.6 },

      { pts: [[213.5, 12.4], [205.5, 12.4], [199.0, 16.8], [186.0, 16.8], [180.0, 18.8], [166.0, 18.8]], w: 0.48, c: D2_G1, a: 0.7 },
      { pts: [[199.0, 16.8], [194.5, 15.0], [185.0, 15.0]], w: 0.28, c: D2_G2, a: 0.62 },
      { pts: [[186.0, 16.8], [182.0, 18.0], [173.0, 18.0]], w: 0.24, c: D2_G2, a: 0.6 },
      { pts: [[205.5, 12.4], [202.0, 14.2], [197.5, 14.2]], w: 0.2, c: D2_G2, a: 0.58 }
    ];
    const nodes = [
      ...left.nodes,
      { x: 46.2, y: 6.2, r: 0.65, c: D2_G2, k: 'solid', a: 0.65 },
      { x: 48.2, y: 14.8, r: 0.68, c: D2_G2, k: 'hollow', a: 0.65 },
      { x: 46.0, y: 19.4, r: 0.5, c: D2_G2, k: 'solid', a: 0.62 },

      { x: 190.0, y: 1.2, r: 0.95, c: D2_G2, k: 'hollow', a: 0.72 },
      { x: 174.0, y: 1.6, r: 1.15, c: D2_G1, k: 'solid', a: 0.76 },
      { x: 177.0, y: 4.6, r: 0.82, c: D2_G2, k: 'solid', a: 0.72 },
      { x: 187.0, y: 2.0, r: 0.48, c: D2_G2, k: 'solid', a: 0.68 },

      { x: 185.0, y: 5.4, r: 0.82, c: D2_G1, k: 'solid', a: 0.74 },
      { x: 188.0, y: 7.6, r: 1.05, c: D2_G1, k: 'solid', a: 0.76 },
      { x: 177.0, y: 9.0, r: 0.88, c: D2_G2, k: 'solid', a: 0.72 },
      { x: 164.5, y: 9.8, r: 1.05, c: D2_G2, k: 'hollow', a: 0.74 },
      { x: 160.5, y: 3.8, r: 1.05, c: D2_G2, k: 'hollow', a: 0.74 },
      { x: 154.0, y: 4.4, r: 1.15, c: D2_Y, k: 'hollow', a: 0.7 },
      { x: 155.5, y: 7.8, r: 0.88, c: D2_G1, k: 'solid', a: 0.74 },
      { x: 179.5, y: 6.5, r: 0.46, c: D2_G2, k: 'solid', a: 0.68 },

      { x: 194.5, y: 11.8, r: 0.5, c: D2_G2, k: 'solid', a: 0.68 },
      { x: 182.5, y: 11.2, r: 1.02, c: D2_G2, k: 'solid', a: 0.74 },
      { x: 171.5, y: 14.4, r: 1.15, c: D2_G1, k: 'solid', a: 0.76 },
      { x: 165.0, y: 15.6, r: 1.05, c: D2_G2, k: 'hollow', a: 0.74 },

      { x: 197.5, y: 14.2, r: 0.46, c: D2_G2, k: 'solid', a: 0.66 },
      { x: 185.0, y: 15.0, r: 0.82, c: D2_G2, k: 'solid', a: 0.7 },
      { x: 173.0, y: 18.0, r: 0.88, c: D2_G2, k: 'hollow', a: 0.7 },
      { x: 166.0, y: 18.8, r: 0.95, c: D2_Y, k: 'hollow', a: 0.68 }
    ];
    return { tracks, nodes };
  }

  // Diseño 2: árbol exacto de la imagen guindo en los 4 pines del procesador y en el lado izquierdo del emblema (verde oscuro sutil 90% + 10% amarillo)
  function getD2Circuits() {
    const left = getLogoLeftTree();
    const tracks = [
      ...left.tracks,
      // ÁRBOL EXACTO DE LA IMAGEN GUINDO saliendo de los 4 pines del procesador (x=187.2, y=6.2, 8.4, 10.6, 12.8)
      // Tronco 1 (superior en la imagen rotada: sale de y=6.2)
      { pts: [[187.2, 6.2], [176.5, 6.2], [172.0, 3.8], [163.0, 3.8], [159.5, 2.2], [150.5, 2.2]], w: 0.52, c: D2_G1, a: 0.82 },
      { pts: [[176.5, 6.2], [171.5, 1.8], [165.0, 1.8]], w: 0.26, c: D2_G2, a: 0.72 },
      { pts: [[163.0, 3.8], [158.0, 5.4], [152.5, 5.4]], w: 0.28, c: D2_G2, a: 0.72 },
      { pts: [[159.5, 2.2], [156.5, 0.9], [148.0, 0.9]], w: 0.2, c: D2_G2, a: 0.68 },
      { pts: [[168.0, 3.8], [165.0, 2.7], [162.0, 2.7]], w: 0.18, c: D2_G2, a: 0.65 },

      // Tronco 2 (central grueso principal: sale de y=8.4)
      { pts: [[187.2, 8.4], [154.0, 8.4], [150.5, 6.8], [142.0, 6.8], [137.0, 5.2], [130.5, 5.2]], w: 0.72, c: D2_G1, a: 0.85 },
      { pts: [[172.0, 8.4], [168.0, 6.0], [160.5, 6.0]], w: 0.34, c: D2_G2, a: 0.74 },
      { pts: [[164.0, 8.4], [160.5, 9.8], [152.5, 9.8]], w: 0.34, c: D2_G2, a: 0.74 },
      { pts: [[154.0, 8.4], [148.5, 10.6], [141.0, 10.6]], w: 0.3, c: D2_G2, a: 0.72 },
      { pts: [[148.0, 6.8], [144.5, 4.4], [136.5, 4.4]], w: 0.32, c: D2_G2, a: 0.72 },
      { pts: [[142.0, 6.8], [139.0, 8.6], [132.0, 8.6]], w: 0.28, c: D2_G2, a: 0.7 },
      { pts: [[160.0, 8.4], [157.5, 7.3], [154.5, 7.3]], w: 0.18, c: D2_G2, a: 0.65 },

      // Tronco 3 (inferior en la imagen rotada: sale de y=10.6)
      { pts: [[187.2, 10.6], [178.0, 10.6], [172.0, 14.2], [161.0, 14.2], [154.0, 17.0], [141.0, 17.0]], w: 0.52, c: D2_G1, a: 0.82 },
      { pts: [[172.0, 14.2], [167.5, 12.2], [158.0, 12.2]], w: 0.32, c: D2_G2, a: 0.72 },
      { pts: [[161.0, 14.2], [156.5, 15.6], [147.0, 15.6]], w: 0.3, c: D2_G2, a: 0.72 },
      { pts: [[178.0, 10.6], [174.5, 12.6], [169.5, 12.6]], w: 0.22, c: D2_G2, a: 0.68 },
      { pts: [[154.0, 17.0], [150.0, 18.8], [142.5, 18.8]], w: 0.24, c: D2_G2, a: 0.68 },

      // Tronco 4 (pin y=12.8 — 4.ª ramificación completa)
      { pts: [[187.2, 12.8], [180.5, 12.8], [174.5, 17.2], [162.5, 17.2], [156.5, 19.2], [144.0, 19.2]], w: 0.48, c: D2_G1, a: 0.7 },
      { pts: [[174.5, 17.2], [170.0, 15.6], [161.5, 15.6]], w: 0.28, c: D2_G2, a: 0.62 },
      { pts: [[162.5, 17.2], [158.5, 18.2], [150.0, 18.2]], w: 0.24, c: D2_G2, a: 0.6 },
      { pts: [[180.5, 12.8], [177.5, 14.6], [172.5, 14.6]], w: 0.2, c: D2_G2, a: 0.58 },

      // Pines restantes del procesador (arriba, derecha, abajo)
      { pts: [[191.2, 2.2], [191.2, 1.0], [181.0, 1.0]], w: 0.26, c: D2_G2, a: 0.68 },
      { pts: [[195.6, 2.2], [195.6, 1.0], [204.0, 1.0]], w: 0.26, c: D2_G2, a: 0.68 },
      { pts: [[201.8, 6.2], [207.5, 6.2], [210.5, 3.4], [214.0, 3.4]], w: 0.44, c: D2_G1, a: 0.76 },
      { pts: [[201.8, 8.4], [213.5, 8.4]], w: 0.48, c: D2_G1, a: 0.76 },
      { pts: [[201.8, 10.6], [207.5, 10.6], [210.5, 13.0], [213.8, 13.0]], w: 0.44, c: D2_G1, a: 0.76 },
      { pts: [[193.4, 16.8], [193.4, 18.6], [181.0, 18.6]], w: 0.3, c: D2_G2, a: 0.68 },
      { pts: [[197.8, 16.8], [197.8, 18.2], [208.0, 18.2]], w: 0.3, c: D2_G2, a: 0.68 }
    ];

    const nodes = [
      ...left.nodes,
      // Nodos del árbol exacto de la imagen guindo (90% verde oscuro/medio, 10% amarillo)
      // Tronco 1 (superior)
      { x: 165.0, y: 1.8, r: 1.05, c: D2_G2, k: 'hollow', a: 0.8 },
      { x: 150.5, y: 2.2, r: 1.25, c: D2_G1, k: 'solid', a: 0.85 },
      { x: 152.5, y: 5.4, r: 0.88, c: D2_G2, k: 'solid', a: 0.8 },
      { x: 148.0, y: 0.9, r: 1.0, c: D2_G2, k: 'hollow', a: 0.8 },
      { x: 162.0, y: 2.7, r: 0.52, c: D2_G2, k: 'solid', a: 0.75 },

      // Tronco 2 (central grueso)
      { x: 160.5, y: 6.0, r: 0.85, c: D2_G1, k: 'solid', a: 0.82 },
      { x: 163.5, y: 8.4, r: 1.1, c: D2_G1, k: 'solid', a: 0.85 },
      { x: 152.5, y: 9.8, r: 0.95, c: D2_G2, k: 'solid', a: 0.8 },
      { x: 141.0, y: 10.6, r: 1.15, c: D2_G2, k: 'hollow', a: 0.82 },
      { x: 136.5, y: 4.4, r: 1.15, c: D2_G2, k: 'hollow', a: 0.82 },
      { x: 130.5, y: 5.2, r: 1.25, c: D2_Y, k: 'hollow', a: 0.78 },
      { x: 132.0, y: 8.6, r: 0.92, c: D2_G1, k: 'solid', a: 0.82 },
      { x: 154.5, y: 7.3, r: 0.5, c: D2_G2, k: 'solid', a: 0.75 },

      // Tronco 3 (inferior)
      { x: 169.5, y: 12.6, r: 0.55, c: D2_G2, k: 'solid', a: 0.75 },
      { x: 158.0, y: 12.2, r: 1.1, c: D2_G2, k: 'solid', a: 0.82 },
      { x: 147.0, y: 15.6, r: 1.25, c: D2_G1, k: 'solid', a: 0.85 },
      { x: 141.0, y: 17.0, r: 1.15, c: D2_G2, k: 'hollow', a: 0.82 },
      { x: 142.5, y: 18.8, r: 1.0, c: D2_Y, k: 'hollow', a: 0.76 },

      // Tronco 4 (4.º pin y=12.8)
      { x: 172.5, y: 14.6, r: 0.46, c: D2_G2, k: 'solid', a: 0.66 },
      { x: 161.5, y: 15.6, r: 0.82, c: D2_G2, k: 'solid', a: 0.7 },
      { x: 150.0, y: 18.2, r: 0.9, c: D2_G2, k: 'hollow', a: 0.7 },
      { x: 144.0, y: 19.2, r: 0.95, c: D2_Y, k: 'hollow', a: 0.68 },

      // Derecha del procesador
      { x: 207.5, y: 6.2, r: 0.78, c: D2_G1, k: 'solid', a: 0.78 },
      { x: 214.0, y: 3.4, r: 0.52, c: D2_G2, k: 'ring', a: 0.74 },
      { x: 213.5, y: 8.4, r: 0.58, c: D2_G2, k: 'solid', a: 0.74 },
      { x: 213.8, y: 13.0, r: 0.52, c: D2_Y, k: 'ring', a: 0.74 },
      { x: 181.0, y: 18.6, r: 0.48, c: D2_G2, k: 'solid', a: 0.7 }
    ];
    return { tracks, nodes };
  }

  function shiftRightCircuits(data, dx) {
    if (!dx) return data;
    return {
      tracks: data.tracks.map(t => ({
        ...t,
        pts: t.pts.map(([x, y]) => [x > 100 ? x + dx : x, y])
      })),
      nodes: data.nodes.map(n => ({
        ...n,
        x: n.x > 100 ? n.x + dx : n.x
      }))
    };
  }

  function renderCircuitSVG(data) {
    const lines = data.tracks.map(t =>
      `<polyline points="${t.pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${t.c}" stroke-width="${t.w}" stroke-linecap="round" stroke-linejoin="round" opacity="${t.a}"/>`
    ).join('');
    const dots = data.nodes.map(n => {
      if (n.k === 'hollow') {
        return `<circle cx="${n.x}" cy="${n.y}" r="${n.r}" fill="#063b17" stroke="${n.c}" stroke-width="0.28" opacity="${n.a}"/>`;
      }
      if (n.k === 'ring') {
        return `<circle cx="${n.x}" cy="${n.y}" r="${n.r * 1.45}" fill="none" stroke="${n.c}" stroke-width="0.24" opacity="${n.a}"/><circle cx="${n.x}" cy="${n.y}" r="${n.r * 0.78}" fill="${n.c}" opacity="${n.a}"/>`;
      }
      return `<circle cx="${n.x}" cy="${n.y}" r="${n.r}" fill="${n.c}" opacity="${n.a}"/>`;
    }).join('');
    return lines + dots;
  }

  function renderHeadSVG(W = 215.9) {
    const sx = W / 215.9, dx = W - 215.9;
    const x = v => (v * sx).toFixed(2);
    return `
      <svg class="memb-head-svg" viewBox="0 0 ${W} 33" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="membGradTop" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#052e16"/>
            <stop offset="50%" stop-color="#063b17"/>
            <stop offset="100%" stop-color="#14532d"/>
          </linearGradient>
          <linearGradient id="membGradGold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#ca8a04"/>
            <stop offset="50%" stop-color="#facc15"/>
            <stop offset="100%" stop-color="#eab308"/>
          </linearGradient>
        </defs>
        <path d="M0,28.5 C${x(34)},32.5 ${x(76)},24.8 ${x(118)},27.2 C${x(158)},29.6 ${x(190)},26.8 ${W},24.8 L${W},0 L0,0 Z" fill="#bbf7d0" opacity="0.9"/>
        <path d="M0,27.0 C${x(38)},30.8 ${x(82)},23.2 ${x(124)},25.8 C${x(164)},28.2 ${x(192)},24.8 ${W},22.8 L${W},0 L0,0 Z" fill="#22c55e" opacity="0.58"/>
        <path d="M0,25.6 C${x(40)},29.2 ${x(84)},21.8 ${x(128)},24.5 C${x(166)},26.8 ${x(194)},23.4 ${W},21.4 L${W},0 L0,0 Z" fill="url(#membGradGold)"/>
        <path d="M0,24.0 C${x(42)},27.4 ${x(86)},20.2 ${x(130)},23.0 C${x(168)},25.2 ${x(195)},21.8 ${W},19.8 L${W},0 L0,0 Z" fill="#15803d"/>
        <path d="M0,22.6 C${x(44)},25.8 ${x(88)},18.8 ${x(132)},21.6 C${x(170)},23.8 ${x(196)},20.4 ${W},18.4 L${W},0 L0,0 Z" fill="url(#membGradTop)"/>
        <path d="M2,28.9 C${x(40)},32.0 ${x(84)},24.2 ${x(126)},26.8 C${x(164)},29.0 ${x(192)},25.8 ${W - 1.9},24.0" fill="none" stroke="#fde047" stroke-width="0.45" opacity="0.95"/>
        ${renderCircuitSVG(shiftRightCircuits(getD1Circuits(), dx))}
      </svg>
    `;
  }

  function renderD1MedallionSVG() {
    // 3 capas exactas estilo imagen 2: exterior delgada, media mediana, interior gruesa entrecortada con línea fina continua en medio
    return `
      <svg class="memb-d1-medallion-svg" viewBox="0 0 44 44" aria-hidden="true">
        <defs>
          <radialGradient id="d1MedBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#0d5424"/>
            <stop offset="68%" stop-color="#063b17"/>
            <stop offset="100%" stop-color="#042611"/>
          </radialGradient>
        </defs>
        <!-- Fondo verde oscuro institucional para el escudo -->
        <circle cx="22" cy="22" r="13.8" fill="url(#d1MedBg)"/>
        <!-- Capa 1 (Delgada): circunferencia continua exterior -->
        <circle cx="22" cy="22" r="20.4" fill="none" stroke="#4ade80" stroke-width="0.55" opacity="0.88"/>
        <!-- Capa 2 (Mediana): circunferencia entrecortada en dorado/verde -->
        <circle cx="22" cy="22" r="18.2" fill="none" stroke="#facc15" stroke-width="0.9" stroke-dasharray="15 3.5 9 3" opacity="0.92"/>
        <!-- Capa 3 (Gruesa entrecortada + línea fina continua en el centro de los cortes) -->
        <circle cx="22" cy="22" r="15.4" fill="none" stroke="#4ade80" stroke-width="0.5" opacity="0.95"/>
        <circle cx="22" cy="22" r="15.4" fill="none" stroke="#16a34a" stroke-width="2.2" stroke-dasharray="9.5 4.8 6.5 4.2 11.5 4.8" stroke-dashoffset="2"/>
        <circle cx="22" cy="22" r="13.8" fill="none" stroke="#eab308" stroke-width="0.45" opacity="0.9"/>
      </svg>
    `;
  }

  function renderD2EmblemSVG() {
    // Diseño 2: 3 círculos (dorado externo, tercer círculo verde disimulado, centro verde oscuro) + 4 flechas/rombos alargados que sobresalen
    return `
      <svg class="memb-d2-emblem-svg" viewBox="0 0 46 46" aria-hidden="true">
        <defs>
          <radialGradient id="d2EmbBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#0e5b27"/>
            <stop offset="65%" stop-color="#063b17"/>
            <stop offset="100%" stop-color="#052e16"/>
          </radialGradient>
          <linearGradient id="d2EmbGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fde047"/>
            <stop offset="50%" stop-color="#eab308"/>
            <stop offset="100%" stop-color="#ca8a04"/>
          </linearGradient>
        </defs>
        <!-- Círculo 1: Aro dorado externo -->
        <circle cx="23" cy="23" r="17.8" fill="url(#d2EmbGold)"/>
        <!-- Círculo 2: Tercer círculo verde disimulado -->
        <circle cx="23" cy="23" r="15.7" fill="#14532d" stroke="#166534" stroke-width="0.6" opacity="0.85"/>
        <!-- Círculo 3: Centro verde oscuro institucional -->
        <circle cx="23" cy="23" r="14.1" fill="url(#d2EmbBg)" stroke="#eab308" stroke-width="0.45"/>
        <!-- 4 Rombos/flechas alargados que sobresalen del círculo -->
        <polygon points="23,0.4 24.7,4.2 23,7.2 21.3,4.2" fill="#052e16" stroke="#fde047" stroke-width="0.32"/>
        <polygon points="23,45.6 24.7,41.8 23,38.8 21.3,41.8" fill="#052e16" stroke="#fde047" stroke-width="0.32"/>
        <polygon points="0.4,23 4.2,21.3 7.2,23 4.2,24.7" fill="#052e16" stroke="#fde047" stroke-width="0.32"/>
        <polygon points="45.6,23 41.8,21.3 38.8,23 41.8,24.7" fill="#052e16" stroke="#fde047" stroke-width="0.32"/>
      </svg>
    `;
  }

  function renderHeadSVG2(W = 215.9) {
    const sx = W / 215.9, dx = W - 215.9;
    const x = v => (v * sx).toFixed(2);
    // Pines del procesador desplazados con dx
    const px0 = 189.0 + dx, py0 = 4.0, ps = 11.0;
    const pinsTop = [191.2, 193.4, 195.6, 197.8].map(v => `<line x1="${v + dx}" y1="2.2" x2="${v + dx}" y2="${py0}" stroke="#facc15" stroke-width="0.4"/>`).join('');
    const pinsBot = [191.2, 193.4, 195.6, 197.8].map(v => `<line x1="${v + dx}" y1="${py0 + ps}" x2="${v + dx}" y2="${py0 + ps + 1.8}" stroke="#facc15" stroke-width="0.4"/>`).join('');
    const pinsLeft = [6.2, 8.4, 10.6, 12.8].map(y => `<line x1="${187.2 + dx}" y1="${y}" x2="${px0}" y2="${y}" stroke="#facc15" stroke-width="0.4"/>`).join('');
    const pinsRight = [6.2, 8.4, 10.6, 12.8].map(y => `<line x1="${px0 + ps}" y1="${y}" x2="${px0 + ps + 1.8}" y2="${y}" stroke="#facc15" stroke-width="0.4"/>`).join('');

    // Silueta de engranaje (8 dientes)
    const gcx = 194.5 + dx, gcy = 9.5, gearPts = [];
    for (let i = 0; i < 16; i++) {
      const a0 = (i * Math.PI) / 8 - 0.11;
      const a1 = (i * Math.PI) / 8 + 0.11;
      const r = i % 2 === 0 ? 3.15 : 2.35;
      gearPts.push(`${(gcx + r * Math.cos(a0)).toFixed(2)},${(gcy + r * Math.sin(a0)).toFixed(2)}`);
      gearPts.push(`${(gcx + r * Math.cos(a1)).toFixed(2)},${(gcy + r * Math.sin(a1)).toFixed(2)}`);
    }

    return `
      <svg class="memb-head-svg" viewBox="0 0 ${W} 34" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="memb2GradTop" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#052e16"/>
            <stop offset="55%" stop-color="#063b17"/>
            <stop offset="100%" stop-color="#14532d"/>
          </linearGradient>
          <filter id="cpuNeonGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="0.85" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        <path d="M0,28.8 C${x(55)},33.2 ${x(115)},29.6 ${x(168)},26.0 C${x(192)},24.4 ${x(206)},26.2 ${W},28.4 L${W},0 L0,0 Z" fill="#a7f3d0" opacity="0.82"/>
        <path d="M0,26.4 C${x(52)},30.8 ${x(110)},27.0 ${x(166)},21.0 C${x(190)},18.6 ${x(205)},20.2 ${W},22.8 L${W},0 L0,0 Z" fill="#eab308"/>
        <path d="M4,29.8 C${x(58)},32.8 ${x(118)},28.0 ${x(170)},23.2 C${x(192)},21.4 ${x(205)},22.4 ${W - 3.9},24.0" fill="none" stroke="#facc15" stroke-width="0.42" opacity="0.88"/>
        <path d="M0,24.4 C${x(52)},28.8 ${x(110)},24.8 ${x(166)},18.6 C${x(190)},16.4 ${x(205)},17.8 ${W},20.2 L${W},0 L0,0 Z" fill="#166534"/>
        <path d="M0,23.0 C${x(52)},27.0 ${x(110)},23.0 ${x(166)},16.5 C${x(190)},14.2 ${x(205)},15.4 ${W},17.6 L${W},0 L0,0 Z" fill="url(#memb2GradTop)"/>
        ${renderCircuitSVG(shiftRightCircuits(getD2Circuits(), dx))}

        <g>
          ${pinsTop}${pinsBot}${pinsLeft}${pinsRight}
          <rect x="${px0}" y="${py0}" width="${ps}" height="${ps}" rx="1.2" fill="#052e16" stroke="#fde047" stroke-width="0.65" filter="url(#cpuNeonGlow)"/>
          <rect x="${px0 + 1.3}" y="${py0 + 1.3}" width="${ps - 2.6}" height="${ps - 2.6}" rx="0.7" fill="#0b461f" stroke="#4ade80" stroke-width="0.32"/>
          <polygon points="${gearPts.join(' ')}" fill="#facc15"/>
          <circle cx="${gcx}" cy="${gcy}" r="1.15" fill="#052e16" stroke="#fde047" stroke-width="0.28"/>
        </g>
      </svg>
    `;
  }

  function renderFootSVG2(W = 215.9) {
    const sx = W / 215.9, dx = W - 215.9;
    const x = v => (v * sx).toFixed(2);
    return `
      <svg class="memb-foot-svg" viewBox="0 0 ${W} 17" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="memb2GradBot" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#14532d"/>
            <stop offset="50%" stop-color="#063b17"/>
            <stop offset="100%" stop-color="#052e16"/>
          </linearGradient>
        </defs>
        <path d="M0,4.0 C${x(48)},1.2 ${x(112)},7.6 ${x(170)},4.8 C${x(192)},3.7 ${x(206)},4.5 ${W},5.8 L${W},17 L0,17 Z" fill="#a7f3d0" opacity="0.75"/>
        <path d="M0,5.5 C${x(48)},2.5 ${x(112)},9.0 ${x(170)},6.2 C${x(192)},5.1 ${x(206)},5.9 ${W},7.2 L${W},17 L0,17 Z" fill="#eab308"/>
        <path d="M6,4.5 C${x(52)},1.8 ${x(114)},7.9 ${x(172)},5.2 C${x(193)},4.2 ${x(205)},4.8 ${W - 3.9},6.0" fill="none" stroke="#facc15" stroke-width="0.35" opacity="0.85"/>
        <path d="M0,7.0 C${x(48)},3.9 ${x(112)},10.4 ${x(170)},7.6 C${x(192)},6.5 ${x(206)},7.3 ${W},8.6 L${W},17 L0,17 Z" fill="#166534"/>
        <path d="M0,8.2 C${x(48)},5.1 ${x(112)},11.6 ${x(170)},8.8 C${x(192)},7.7 ${x(206)},8.5 ${W},9.8 L${W},17 L0,17 Z" fill="url(#memb2GradBot)"/>
        <g stroke="#fde047" stroke-width="0.3" fill="none" opacity="0.45">
          <polyline points="10,10.5 24,10.5 28,12.8 44,12.8"/>
          <circle cx="10" cy="10.5" r="0.65" fill="#fde047"/>
          <circle cx="44" cy="12.8" r="0.65" fill="#fde047"/>
          <polyline points="${172 + dx},11.2 ${186 + dx},11.2 ${190 + dx},9.0 ${205 + dx},9.0"/>
          <circle cx="${172 + dx}" cy="11.2" r="0.65" fill="#fde047"/>
          <circle cx="${205 + dx}" cy="9.0" r="0.65" fill="#fde047"/>
        </g>
      </svg>
    `;
  }

  function renderFootSVG(W = 215.9) {
    const sx = W / 215.9, dx = W - 215.9;
    const x = v => (v * sx).toFixed(2);
    return `
      <svg class="memb-foot-svg" viewBox="0 0 ${W} 17" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="membGradBot" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#14532d"/>
            <stop offset="50%" stop-color="#063b17"/>
            <stop offset="100%" stop-color="#052e16"/>
          </linearGradient>
        </defs>
        <path d="M0,4.2 C${x(52)},0.8 ${x(115)},8.2 ${W},3.5 L${W},17 L0,17 Z" fill="#bbf7d0" opacity="0.82"/>
        <path d="M0,5.6 C${x(54)},2.0 ${x(115)},9.5 ${W},4.8 L${W},17 L0,17 Z" fill="#16a34a" opacity="0.55"/>
        <path d="M0,6.6 C${x(55)},2.8 ${x(115)},10.2 ${W},5.4 L${W},17 L0,17 Z" fill="#eab308"/>
        <path d="M2,5.0 C${x(56)},1.6 ${x(116)},8.8 ${W - 1.9},4.2" fill="none" stroke="#fde047" stroke-width="0.38" opacity="0.9"/>
        <path d="M0,8.1 C${x(55)},4.2 ${x(115)},11.8 ${W},7.0 L${W},17 L0,17 Z" fill="url(#membGradBot)"/>
        <g stroke="#facc15" stroke-width="0.3" fill="none" opacity="0.55">
          <polyline points="10,9.8 24,9.8 28,12.2 44,12.2"/>
          <circle cx="10" cy="9.8" r="0.7" fill="#facc15"/>
          <circle cx="44" cy="12.2" r="0.7" fill="#facc15"/>
          <polyline points="${172 + dx},10.5 ${185 + dx},10.5 ${189 + dx},8.2 ${205 + dx},8.2"/>
          <circle cx="${172 + dx}" cy="10.5" r="0.7" fill="#fde047"/>
          <circle cx="${205 + dx}" cy="8.2" r="0.7" fill="#fde047"/>
        </g>
      </svg>
    `;
  }

  function generarHTMLHoja() {
    const dims = getDims();
    const logoSrc = getLogoSrc();
    const isD2 = _state.diseno === '1';

    const headHTML = isD2
      ? `
        ${renderHeadSVG2(dims.wMm)}
        <div class="memb-head-content">
          <div class="memb-d2-emblem">
            ${renderD2EmblemSVG()}
            <img src="${esc(logoSrc)}" alt="Logo CEA" onerror="this.style.display='none'">
          </div>
          <div class="memb-d2-text">
            <div class="memb-d2-kicker-row">
              <span class="memb-d2-kicker-bar"></span>
              <span class="memb-d2-kicker">CENTRO DE EDUCACIÓN ALTERNATIVA</span>
              <span class="memb-d2-kicker-bar"></span>
            </div>
            <h1 class="memb-d2-title">“MADRE MARIE POUSSEPÍN”</h1>
            <div class="memb-d2-sub">Educación Técnica, Humanística y Comunitaria · Formación Integral</div>
            <div class="memb-d2-meta">
              <span class="memb-d2-pill">SUBSISTEMA DE EDUCACIÓN ALTERNATIVA &nbsp;|&nbsp; SIE: 80630044</span>
              <span class="memb-d2-loc">| &nbsp;CHULUMANI - LA PAZ</span>
            </div>
          </div>
        </div>
      `
      : `
        ${renderHeadSVG(dims.wMm)}
        <div class="memb-head-content">
          <div class="memb-d1-medallion">
            ${renderD1MedallionSVG()}
            <img src="${esc(logoSrc)}" alt="Logo CEA" onerror="this.style.display='none'">
          </div>
          <div class="memb-head-center">
            <div class="memb-head-min">Estado Plurinacional de Bolivia · Ministerio de Educación</div>
            <div class="memb-head-cea">CENTRO DE EDUCACIÓN ALTERNATIVA</div>
            <div class="memb-head-name">«MADRE MARIE POUSSEPÍN»</div>
            <div class="memb-head-sub">Educación Técnica Tecnológica Productiva y Humanística</div>
          </div>
          <div class="memb-head-sie">
            <strong>SIE:</strong> 80630044<br>
            <strong>Edificio:</strong> 80630046<br>
            <strong>Chulumani</strong> - Sud Yungas<br>
            La Paz - Bolivia
          </div>
        </div>
      `;

    const guideCls = _state.estiloGuia === 'cuadricula' ? 'cuadricula' : (_state.estiloGuia === 'puntos' ? 'puntos' : '');

    return `
      <div class="memb-sheet-outer">
        <section class="memb-sheet ${dims.id} ${_state.orientacion}" data-diseno="${isD2 ? '2' : '1'}">
          ${headHTML}

          <div class="memb-body">
            ${_state.marco ? '<div class="memb-frame"></div>' : ''}
            ${_state.lineasGuia ? `<div class="memb-lines ${guideCls}"></div>` : ''}
            ${_state.watermark ? `<img class="memb-watermark" src="${esc(logoSrc)}" alt="" onerror="this.style.display='none'">` : ''}
          </div>

          <div class="memb-foot-wrap">
            ${isD2 ? renderFootSVG2(dims.wMm) : renderFootSVG(dims.wMm)}
            <div class="memb-foot-content">
              <span class="memb-foot-line1">CEA «Madre Marie Poussepín» · Chulumani, Sud Yungas - La Paz</span>
              <span class="memb-foot-line2">Formación Técnica y Humanística · SIE 80630044</span>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function imprimirMembretado() {
    const dims = getDims();
    document.querySelectorAll('iframe.memb-print-frame').forEach(f => f.remove());
    const frame = document.createElement('iframe');
    frame.className = 'memb-print-frame';
    frame.style.cssText = 'position:fixed;left:-12000px;top:0;width:340mm;height:340mm;border:0;';
    frame.onload = () => {
      frame.contentWindow.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 100), { once: true });
      frame.contentWindow.focus();
      frame.contentWindow.print();
    };
    frame.srcdoc = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Membretado CEA</title><base href="${esc(document.baseURI)}"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600;700;800;900&display=swap"><link rel="stylesheet" href="membretado.css?v=14"><style>@page{size:${dims.wMm}mm ${dims.hMm}mm;margin:0}html,body{margin:0;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}.memb-sheet{box-shadow:none!important;margin:0!important;transform:none!important}</style></head><body>${generarHTMLHoja()}</body></html>`;
    document.body.appendChild(frame);
  }

  function buildPdfFromJpeg(jpg, wMm, hMm) {
    const pt = 72 / 25.4;
    const wPt = (wMm * pt).toFixed(2), hPt = (hMm * pt).toFixed(2);
    const enc = new TextEncoder(), chunks = [], offsets = [0];
    let len = 0;
    const pb = b => { chunks.push(b); len += b.length; };
    const ps = s => pb(enc.encode(s));
    ps('%PDF-1.4\n');
    const addObj = (id, parts) => {
      offsets[id] = len; ps(`${id} 0 obj\n`);
      parts.forEach(p => typeof p === 'string' ? ps(p) : pb(p));
      ps('\nendobj\n');
    };
    addObj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    addObj(2, ['<< /Type /Pages /Count 1 /Kids [3 0 R] >>']);
    const cmd = `q ${wPt} 0 0 ${hPt} 0 0 cm /Im0 Do Q`;
    addObj(3, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`]);
    addObj(4, [`<< /Type /XObject /Subtype /Image /Width ${jpg.width} /Height ${jpg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.bytes.length} >>\nstream\n`, jpg.bytes, '\nendstream']);
    addObj(5, [`<< /Length ${cmd.length} >>\nstream\n${cmd}\nendstream`]);
    const xref = len;
    ps('xref\n0 6\n0000000000 65535 f \n');
    for (let i = 1; i <= 5; i++) ps(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    ps(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  async function renderMembretadoCanvas() {
    const dims = getDims();
    const logoImg = await new Promise(res => {
      const img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = () => res(img); img.onerror = () => res(null);
      img.src = getLogoSrc();
    });

    const W = dims.wMm, H = dims.hMm, pxPerMm = 14;
    const sx = W / 215.9, dx = W - 215.9;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(W * pxPerMm);
    canvas.height = Math.round(H * pxPerMm);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.scale(pxPerMm, pxPerMm);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    const isD2 = _state.diseno === '1';
    if (!isD2 && document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (_) {}
    }
    const fontFam = isD2 ? 'Inter, Arial, Helvetica, sans-serif' : 'Lexend, Inter, Arial, Helvetica, sans-serif';

      const drawTerm = (x, y, col, r = 0.56, alpha = 0.65) => {
        ctx.save(); ctx.globalAlpha = alpha;
        ctx.strokeStyle = col; ctx.lineWidth = 0.28;
        ctx.beginPath(); ctx.arc(x, y, r * 1.85, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };
      const drawHub = (x, y, col, r = 1.05, alpha = 0.62) => {
        ctx.save(); ctx.globalAlpha = alpha;
        ctx.fillStyle = '#052e16'; ctx.strokeStyle = col; ctx.lineWidth = 0.35;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      const drawTrack = (pts, col, lw = 0.34, alpha = 0.62) => {
        ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = lw;
        ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
        ctx.restore();
      };

      if (isD2) {
        // Onda suave verde menta inferior (34mm header)
        ctx.save(); ctx.globalAlpha = 0.82; ctx.fillStyle = '#a7f3d0';
        ctx.beginPath(); ctx.moveTo(0, 28.8);
        ctx.bezierCurveTo(55, 33.2, 115, 29.6, 168, 26.0);
        ctx.bezierCurveTo(192, 24.4, 206, 26.2, W, 28.4);
        ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.restore();

        // Onda dorada principal
        ctx.fillStyle = '#eab308';
        ctx.beginPath(); ctx.moveTo(0, 26.4);
        ctx.bezierCurveTo(52, 30.8, 110, 27.0, 166, 21.0);
        ctx.bezierCurveTo(190, 18.6, 205, 20.2, W, 22.8);
        ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();

        // Filete dorado fino inferior
        ctx.save(); ctx.globalAlpha = 0.88; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 0.42;
        ctx.beginPath(); ctx.moveTo(4, 29.8);
        ctx.bezierCurveTo(58, 32.8, 118, 28.0, 170, 23.2);
        ctx.bezierCurveTo(192, 21.4, 205, 22.4, 212, 24.0); ctx.stroke(); ctx.restore();

        // Banda verde media
        ctx.fillStyle = '#166534';
        ctx.beginPath(); ctx.moveTo(0, 24.4);
        ctx.bezierCurveTo(52, 28.8, 110, 24.8, 166, 18.6);
        ctx.bezierCurveTo(190, 16.4, 205, 17.8, W, 20.2);
        ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();

        // Cuerpo principal verde oscuro institucional
        const gradT2 = ctx.createLinearGradient(0, 0, W, 0);
        gradT2.addColorStop(0, '#052e16'); gradT2.addColorStop(0.55, '#063b17'); gradT2.addColorStop(1, '#14532d');
        ctx.fillStyle = gradT2;
        ctx.beginPath(); ctx.moveTo(0, 23.0);
        ctx.bezierCurveTo(52, 27.0, 110, 23.0, 166, 16.5);
        ctx.bezierCurveTo(190, 14.2, 205, 15.4, W, 17.6);
        ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();

        const drawCircuitCanvas = (data) => {
          data.tracks.forEach(t => {
            ctx.save(); ctx.globalAlpha = t.a; ctx.strokeStyle = t.c; ctx.lineWidth = t.w;
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath(); t.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
            ctx.restore();
          });
          data.nodes.forEach(n => {
            ctx.save(); ctx.globalAlpha = n.a;
            if (n.k === 'hollow') {
              ctx.fillStyle = '#063b17'; ctx.strokeStyle = n.c; ctx.lineWidth = 0.28;
              ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else if (n.k === 'ring') {
              ctx.strokeStyle = n.c; ctx.lineWidth = 0.24;
              ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 1.45, 0, Math.PI * 2); ctx.stroke();
              ctx.fillStyle = n.c;
              ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 0.78, 0, Math.PI * 2); ctx.fill();
            } else {
              ctx.fillStyle = n.c;
              ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          });
        };

        drawCircuitCanvas(shiftRightCircuits(getD2Circuits(), dx));

        // Procesador con borde amarillo neón brillante + silueta de engranaje
        const px0 = 189.0 + dx, py0 = 4.0, ps = 11.0, gcx = 194.5 + dx, gcy = 9.5;
        ctx.save();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 0.38;
        [191.2, 193.4, 195.6, 197.8].forEach(x => {
          ctx.beginPath(); ctx.moveTo(x + dx, 2.2); ctx.lineTo(x + dx, py0); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x + dx, py0 + ps); ctx.lineTo(x + dx, py0 + ps + 1.8); ctx.stroke();
        });
        [6.2, 8.4, 10.6, 12.8].forEach(y => {
          ctx.beginPath(); ctx.moveTo(187.2 + dx, y); ctx.lineTo(px0, y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(px0 + ps, y); ctx.lineTo(px0 + ps + 1.8, y); ctx.stroke();
        });
        ctx.save();
        ctx.fillStyle = '#052e16'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 0.65;
        ctx.shadowColor = '#fde047'; ctx.shadowBlur = 22;
        ctx.beginPath(); ctx.roundRect(px0, py0, ps, ps, 1.2); ctx.fill(); ctx.stroke();
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#0b461f'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 0.32;
        ctx.beginPath(); ctx.roundRect(px0 + 1.3, py0 + 1.3, ps - 2.6, ps - 2.6, 0.7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const a0 = (i * Math.PI) / 8 - 0.11, a1 = (i * Math.PI) / 8 + 0.11;
          const r = i % 2 === 0 ? 3.15 : 2.35;
          const x0 = gcx + r * Math.cos(a0), y0 = gcy + r * Math.sin(a0);
          const x1 = gcx + r * Math.cos(a1), y1 = gcy + r * Math.sin(a1);
          i === 0 ? ctx.moveTo(x0, y0) : ctx.lineTo(x0, y0);
          ctx.lineTo(x1, y1);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#052e16'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 0.28;
        ctx.beginPath(); ctx.arc(gcx, gcy, 1.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();

        // Emblema circular con 3 círculos y 4 flechas/rombos alargados que sobresalen
        const cx = 23.0, cy = 13.25;
        const gradGold = ctx.createLinearGradient(cx - 8.5, cy - 8.5, cx + 8.5, cy + 8.5);
        gradGold.addColorStop(0, '#fde047'); gradGold.addColorStop(0.5, '#eab308'); gradGold.addColorStop(1, '#ca8a04');
        ctx.fillStyle = gradGold; ctx.beginPath(); ctx.arc(cx, cy, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#14532d'; ctx.strokeStyle = '#166534'; ctx.lineWidth = 0.3;
        ctx.beginPath(); ctx.arc(cx, cy, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        const gradCenter = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, 6.75);
        gradCenter.addColorStop(0, '#0e5b27'); gradCenter.addColorStop(0.65, '#063b17'); gradCenter.addColorStop(1, '#052e16');
        ctx.fillStyle = gradCenter; ctx.beginPath(); ctx.arc(cx, cy, 6.75, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 0.24; ctx.stroke();
        const drawLongDiamond = (pts) => {
          ctx.fillStyle = '#052e16'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 0.16;
          ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
        };
        drawLongDiamond([[cx, cy - 10.8], [cx + 0.8, cy - 9.0], [cx, cy - 7.5], [cx - 0.8, cy - 9.0]]);
        drawLongDiamond([[cx, cy + 10.8], [cx + 0.8, cy + 9.0], [cx, cy + 7.5], [cx - 0.8, cy + 9.0]]);
        drawLongDiamond([[cx - 10.8, cy], [cx - 9.0, cy - 0.8], [cx - 7.5, cy], [cx - 9.0, cy + 0.8]]);
        drawLongDiamond([[cx + 10.8, cy], [cx + 9.0, cy - 0.8], [cx + 7.5, cy], [cx + 9.0, cy + 0.8]]);
        if (logoImg) {
          const aspect = (logoImg.width || 1) / (logoImg.height || 1);
          const lh = 11.4, lw = Math.min(11.4, lh * aspect);
          ctx.drawImage(logoImg, cx - lw / 2, cy - lh / 2, lw, lh);
        }

        // Bloque tipográfico con guion a ambos lados y título reducido
        const tx = 37.5;
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.roundRect(tx, 5.1, 7.5, 0.8, 0.4); ctx.fill();
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = '#fde047'; ctx.font = `800 2.6px ${fontFam}`;
        const kText = 'CENTRO DE EDUCACIÓN ALTERNATIVA';
        ctx.fillText(kText, tx + 9.6, 4.2);
        const kW = ctx.measureText(kText).width;
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.roundRect(tx + 9.6 + kW + 2.1, 5.1, 7.5, 0.8, 0.4); ctx.fill();

        ctx.fillStyle = '#ffffff'; ctx.font = `800 4.9px Georgia, "Times New Roman", serif`;
        ctx.fillText('“MADRE MARIE POUSSEPÍN”', tx, 7.6);
        ctx.fillStyle = '#dcfce7'; ctx.font = `500 2.45px ${fontFam}`;
        ctx.fillText('Educación Técnica, Humanística y Comunitaria · Formación Integral', tx, 13.3);

        const pillText = 'SUBSISTEMA DE EDUCACIÓN ALTERNATIVA  |  SIE: 80630044';
        ctx.font = `700 2.15px ${fontFam}`;
        const pillW = ctx.measureText(pillText).width + 4.8;
        ctx.fillStyle = 'rgba(20,83,45,0.58)';
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 0.35;
        ctx.beginPath(); ctx.roundRect(tx, 16.8, pillW, 3.9, 1.95); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillText(pillText, tx + 2.4, 17.75);
        ctx.fillText('|  CHULUMANI - LA PAZ', tx + pillW + 1.8, 17.75);
      } else {
        // Diseño 1 estilizado con múltiples curvas y colores (33mm header)
        ctx.save(); ctx.globalAlpha = 0.9; ctx.fillStyle = '#bbf7d0';
        ctx.beginPath(); ctx.moveTo(0, 28.5);
        ctx.bezierCurveTo(34, 32.5, 76, 24.8, 118, 27.2);
        ctx.bezierCurveTo(158, 29.6, 190, 26.8, W, 24.8);
        ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.restore();

        ctx.save(); ctx.globalAlpha = 0.58; ctx.fillStyle = '#22c55e';
        ctx.beginPath(); ctx.moveTo(0, 27.0);
        ctx.bezierCurveTo(38, 30.8, 82, 23.2, 124, 25.8);
        ctx.bezierCurveTo(164, 28.2, 192, 24.8, W, 22.8);
        ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.restore();

        const gradGold1 = ctx.createLinearGradient(0, 0, W, 0);
        gradGold1.addColorStop(0, '#ca8a04'); gradGold1.addColorStop(0.5, '#facc15'); gradGold1.addColorStop(1, '#eab308');
        ctx.fillStyle = gradGold1;
        ctx.beginPath(); ctx.moveTo(0, 25.6);
        ctx.bezierCurveTo(40, 29.2, 84, 21.8, 128, 24.5);
        ctx.bezierCurveTo(166, 26.8, 194, 23.4, W, 21.4);
        ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();

        ctx.fillStyle = '#15803d';
        ctx.beginPath(); ctx.moveTo(0, 24.0);
        ctx.bezierCurveTo(42, 27.4, 86, 20.2, 130, 23.0);
        ctx.bezierCurveTo(168, 25.2, 195, 21.8, W, 19.8);
        ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();

        const gradT = ctx.createLinearGradient(0, 0, W, 0);
        gradT.addColorStop(0, '#052e16'); gradT.addColorStop(0.5, '#063b17'); gradT.addColorStop(1, '#14532d');
        ctx.fillStyle = gradT;
        ctx.beginPath(); ctx.moveTo(0, 22.6);
        ctx.bezierCurveTo(44, 25.8, 88, 18.8, 132, 21.6);
        ctx.bezierCurveTo(170, 23.8, 196, 20.4, W, 18.4);
        ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();

        ctx.save(); ctx.globalAlpha = 0.95; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 0.45;
        ctx.beginPath(); ctx.moveTo(2, 28.9);
        ctx.bezierCurveTo(40, 32.0, 84, 24.2, 126, 26.8);
        ctx.bezierCurveTo(164, 29.0, 192, 25.8, 214, 24.0); ctx.stroke(); ctx.restore();

        const drawD1Canvas = (data) => {
          data.tracks.forEach(t => {
            ctx.save(); ctx.globalAlpha = t.a; ctx.strokeStyle = t.c; ctx.lineWidth = t.w;
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath(); t.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
            ctx.restore();
          });
          data.nodes.forEach(n => {
            ctx.save(); ctx.globalAlpha = n.a;
            if (n.k === 'hollow') {
              ctx.fillStyle = '#063b17'; ctx.strokeStyle = n.c; ctx.lineWidth = 0.28;
              ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else if (n.k === 'ring') {
              ctx.strokeStyle = n.c; ctx.lineWidth = 0.24;
              ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 1.45, 0, Math.PI * 2); ctx.stroke();
              ctx.fillStyle = n.c;
              ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 0.78, 0, Math.PI * 2); ctx.fill();
            } else {
              ctx.fillStyle = n.c;
              ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          });
        };
        drawD1Canvas(shiftRightCircuits(getD1Circuits(), dx));

        // Anillo 3 capas exactas estilo imagen 2 (delgada, mediana, gruesa entrecortada con línea fina continua al centro)
        const lx = 24.0, ly = 13.25;
        const medBg = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, 6.3);
        medBg.addColorStop(0, '#0d5424'); medBg.addColorStop(0.68, '#063b17'); medBg.addColorStop(1, '#042611');
        ctx.fillStyle = medBg; ctx.beginPath(); ctx.arc(lx, ly, 6.3, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        // Capa 1 (Delgada): continua exterior
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 0.25; ctx.globalAlpha = 0.88;
        ctx.beginPath(); ctx.arc(lx, ly, 9.27, 0, Math.PI * 2); ctx.stroke();

        // Capa 2 (Mediana): entrecortada dorado
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 0.41; ctx.globalAlpha = 0.92;
        ctx.setLineDash([6.8, 1.6, 4.1, 1.4]);
        ctx.beginPath(); ctx.arc(lx, ly, 8.27, 0, Math.PI * 2); ctx.stroke();

        // Capa 3 (Gruesa entrecortada + línea fina continua por el medio)
        ctx.setLineDash([]);
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 0.23; ctx.globalAlpha = 0.95;
        ctx.beginPath(); ctx.arc(lx, ly, 7.0, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 1.0; ctx.globalAlpha = 1;
        ctx.setLineDash([4.3, 2.2, 2.95, 1.9, 5.2, 2.2]);
        ctx.beginPath(); ctx.arc(lx, ly, 7.0, 0.2, Math.PI * 2 + 0.2); ctx.stroke();

        ctx.setLineDash([]);
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 0.2; ctx.globalAlpha = 0.9;
        ctx.beginPath(); ctx.arc(lx, ly, 6.27, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        if (logoImg) {
          const aspect = (logoImg.width || 1) / (logoImg.height || 1);
          const lh = 11.4, lw = Math.min(11.4, lh * aspect);
          ctx.drawImage(logoImg, lx - lw / 2, ly - lh / 2, lw, lh);
        }

        // Textos encabezado con tipografía Lexend y subtítulo nítido
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillStyle = '#fef08a'; ctx.font = `600 2.0px ${fontFam}`;
        ctx.fillText('ESTADO PLURINACIONAL DE BOLIVIA · MINISTERIO DE EDUCACIÓN', W / 2, 3.6);
        ctx.fillStyle = '#dcfce7'; ctx.font = `700 2.7px ${fontFam}`;
        ctx.fillText('CENTRO DE EDUCACIÓN ALTERNATIVA', W / 2, 6.4);
        ctx.fillStyle = '#ffffff'; ctx.font = `800 4.4px ${fontFam}`;
        ctx.fillText('«MADRE MARIE POUSSEPÍN»', W / 2, 9.7);
        ctx.fillStyle = '#fef08a'; ctx.font = `600 2.22px ${fontFam}`;
        ctx.fillText('Educación Técnica Tecnológica Productiva y Humanística', W / 2, 14.8);

        // Bloque SIE derecha
        ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.strokeStyle = 'rgba(250,204,21,0.45)'; ctx.lineWidth = 0.3;
        ctx.beginPath(); ctx.roundRect(W - 46, 3.8, 32, 13.8, 2); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'right'; ctx.fillStyle = '#ecfdf5'; ctx.font = `700 2.15px ${fontFam}`;
        ['SIE: 80630044', 'Edificio: 80630046', 'Chulumani - Sud Yungas', 'La Paz - Bolivia'].forEach((t, i) => {
          ctx.fillText(t, W - 16.2, 5.4 + i * 2.95);
        });
      }

      // Marco académico sutil opcional
      if (_state.marco) {
        const topM = (isD2 ? 34 : 33) + 5.5, botM = H - 17 - 5.5;
        ctx.save(); ctx.globalAlpha = 0.72;
        ctx.strokeStyle = '#15803d'; ctx.lineWidth = 0.42;
        ctx.beginPath(); ctx.roundRect(11.5, topM, W - 23, botM - topM, 1.5); ctx.stroke();
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 0.25;
        ctx.beginPath(); ctx.roundRect(12.75, topM + 1.25, W - 25.5, botM - topM - 2.5, 1.0); ctx.stroke();
        ctx.restore();
      }

      // Líneas guía opcionales (horizontales / cuadrícula / punteado)
      if (_state.lineasGuia) {
        const topG = (isD2 ? 34 : 33) + 10, botG = H - 23;
        if (_state.estiloGuia === 'cuadricula') {
          ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 0.25;
          for (let ly = topG; ly <= botG; ly += 6) {
            ctx.beginPath(); ctx.moveTo(18, ly); ctx.lineTo(W - 18, ly); ctx.stroke();
          }
          for (let lxG = 18; lxG <= W - 18; lxG += 6) {
            ctx.beginPath(); ctx.moveTo(lxG, topG); ctx.lineTo(lxG, botG); ctx.stroke();
          }
        } else if (_state.estiloGuia === 'puntos') {
          ctx.fillStyle = '#cbd5e1';
          for (let ly = topG; ly <= botG; ly += 6) {
            for (let lxG = 18; lxG <= W - 18; lxG += 6) {
              ctx.beginPath(); ctx.arc(lxG, ly, 0.35, 0, Math.PI * 2); ctx.fill();
            }
          }
        } else {
          ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 0.3;
          for (let ly = topG; ly < botG; ly += 8) {
            ctx.beginPath(); ctx.moveTo(18, ly); ctx.lineTo(W - 18, ly); ctx.stroke();
          }
        }
      }

      // Marca de agua central
      if (_state.watermark && logoImg) {
        ctx.save(); ctx.globalAlpha = 0.055;
        const wmW = 78, wmH = wmW * ((logoImg.height || 1) / (logoImg.width || 1));
        ctx.drawImage(logoImg, (W - wmW) / 2, 34 + (H - 51 - wmH) / 2, wmW, wmH);
        ctx.restore();
      }

      // Pie de página curvo convencional (17mm)
      const fy = H - 17;
      if (isD2) {
        ctx.save(); ctx.globalAlpha = 0.75; ctx.fillStyle = '#a7f3d0';
        ctx.beginPath(); ctx.moveTo(0, fy + 4.0);
        ctx.bezierCurveTo(48 * sx, fy + 1.2, 112 * sx, fy + 7.6, 170 * sx, fy + 4.8);
        ctx.bezierCurveTo(192 * sx, fy + 3.7, 206 * sx, fy + 4.5, W, fy + 5.8);
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill(); ctx.restore();

        ctx.fillStyle = '#eab308';
        ctx.beginPath(); ctx.moveTo(0, fy + 5.5);
        ctx.bezierCurveTo(48 * sx, fy + 2.5, 112 * sx, fy + 9.0, 170 * sx, fy + 6.2);
        ctx.bezierCurveTo(192 * sx, fy + 5.1, 206 * sx, fy + 5.9, W, fy + 7.2);
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

        ctx.save(); ctx.globalAlpha = 0.85; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 0.35;
        ctx.beginPath(); ctx.moveTo(6, fy + 4.5);
        ctx.bezierCurveTo(52 * sx, fy + 1.8, 114 * sx, fy + 7.9, 172 * sx, fy + 5.2);
        ctx.bezierCurveTo(193 * sx, fy + 4.2, 205 * sx, fy + 4.8, W - 3.9, fy + 6.0); ctx.stroke(); ctx.restore();

        ctx.fillStyle = '#166534';
        ctx.beginPath(); ctx.moveTo(0, fy + 7.0);
        ctx.bezierCurveTo(48 * sx, fy + 3.9, 112 * sx, fy + 10.4, 170 * sx, fy + 7.6);
        ctx.bezierCurveTo(192 * sx, fy + 6.5, 206 * sx, fy + 7.3, W, fy + 8.6);
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

        const gradB2 = ctx.createLinearGradient(0, 0, W, 0);
        gradB2.addColorStop(0, '#14532d'); gradB2.addColorStop(0.5, '#063b17'); gradB2.addColorStop(1, '#052e16');
        ctx.fillStyle = gradB2;
        ctx.beginPath(); ctx.moveTo(0, fy + 8.2);
        ctx.bezierCurveTo(48 * sx, fy + 5.1, 112 * sx, fy + 11.6, 170 * sx, fy + 8.8);
        ctx.bezierCurveTo(192 * sx, fy + 7.7, 206 * sx, fy + 8.5, W, fy + 9.8);
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

        drawTrack([[10, fy + 10.5], [24, fy + 10.5], [28, fy + 12.8], [44, fy + 12.8]], '#fde047', 0.3, 0.45);
        drawTerm(10, fy + 10.5, '#fde047', 0.5, 0.45); drawTerm(44, fy + 12.8, '#fde047', 0.5, 0.45);
        drawTrack([[172 + dx, fy + 11.2], [186 + dx, fy + 11.2], [190 + dx, fy + 9.0], [205 + dx, fy + 9.0]], '#fde047', 0.3, 0.45);
        drawTerm(172 + dx, fy + 11.2, '#fde047', 0.5, 0.45); drawTerm(205 + dx, fy + 9.0, '#fde047', 0.5, 0.45);
      } else {
        ctx.save(); ctx.globalAlpha = 0.82; ctx.fillStyle = '#bbf7d0';
        ctx.beginPath(); ctx.moveTo(0, fy + 4.2);
        ctx.bezierCurveTo(52 * sx, fy + 0.8, 115 * sx, fy + 8.2, W, fy + 3.5);
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill(); ctx.restore();

        ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = '#16a34a';
        ctx.beginPath(); ctx.moveTo(0, fy + 5.6);
        ctx.bezierCurveTo(54 * sx, fy + 2.0, 115 * sx, fy + 9.5, W, fy + 4.8);
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill(); ctx.restore();

        ctx.fillStyle = '#eab308';
        ctx.beginPath(); ctx.moveTo(0, fy + 6.6);
        ctx.bezierCurveTo(55 * sx, fy + 2.8, 115 * sx, fy + 10.2, W, fy + 5.4);
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

        ctx.save(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 0.38;
        ctx.beginPath(); ctx.moveTo(2, fy + 5.0);
        ctx.bezierCurveTo(56 * sx, fy + 1.6, 116 * sx, fy + 8.8, W - 1.9, fy + 4.2); ctx.stroke(); ctx.restore();

        const gradB = ctx.createLinearGradient(0, 0, W, 0);
        gradB.addColorStop(0, '#14532d'); gradB.addColorStop(0.5, '#063b17'); gradB.addColorStop(1, '#052e16');
        ctx.fillStyle = gradB;
        ctx.beginPath(); ctx.moveTo(0, fy + 8.1);
        ctx.bezierCurveTo(55 * sx, fy + 4.2, 115 * sx, fy + 11.8, W, fy + 7.0);
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

        drawTrack([[10, fy + 9.8], [24, fy + 9.8], [28, fy + 12.2], [44, fy + 12.2]], '#facc15', 0.3, 0.55);
        drawTerm(10, fy + 9.8, '#facc15', 0.52, 0.55); drawTerm(44, fy + 12.2, '#facc15', 0.52, 0.55);
        drawTrack([[172 + dx, fy + 10.5], [185 + dx, fy + 10.5], [189 + dx, fy + 8.2], [205 + dx, fy + 8.2]], '#fde047', 0.3, 0.55);
        drawTerm(172 + dx, fy + 10.5, '#fde047', 0.52, 0.55); drawTerm(205 + dx, fy + 8.2, '#fde047', 0.52, 0.55);
      }

      ctx.font = `700 2.25px ${fontFam}`; ctx.textBaseline = 'bottom';
      ctx.fillStyle = isD2 ? '#fef08a' : '#ffffff';
      ctx.textAlign = 'left'; ctx.fillText('CEA «Madre Marie Poussepín» · Chulumani, Sud Yungas - La Paz', 14, H - 2.2);
      ctx.fillStyle = isD2 ? '#dcfce7' : '#ffffff';
      ctx.textAlign = 'right'; ctx.fillText('Formación Técnica y Humanística · SIE 80630044', W - 14, H - 2.2);

    return { canvas, dims };
  }

  async function descargarPDFMembretado() {
    const btn = _host?.querySelector('#memb-btn-pdf');
    const txtOrig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Generando PDF...'; }
    try {
      const { canvas, dims } = await renderMembretadoCanvas();
      const b64 = canvas.toDataURL('image/jpeg', 0.99).split(',')[1];
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = buildPdfFromJpeg({ width: canvas.width, height: canvas.height, bytes }, dims.wMm, dims.hMm);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `Membretado_CEA_D${_state.diseno}_${dims.id}_${_state.orientacion}.pdf`;
      document.body.appendChild(a); a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
    } finally {
      window.limpiarCeaPrintFx?.();
      if (btn) { btn.disabled = false; btn.textContent = txtOrig; }
    }
  }

  async function descargarPNGMembretado() {
    const btn = _host?.querySelector('#memb-btn-png');
    const txtOrig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Generando PNG...'; }
    try {
      const { canvas, dims } = await renderMembretadoCanvas();
      const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `Membretado_CEA_D${_state.diseno}_${dims.id}_${_state.orientacion}.png`;
      document.body.appendChild(a); a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
    } finally {
      window.limpiarCeaPrintFx?.();
      if (btn) { btn.disabled = false; btn.textContent = txtOrig; }
    }
  }

  function crc32(bytes) {
    let c = -1;
    for (let i = 0; i < bytes.length; i++) {
      c ^= bytes[i];
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1));
    }
    return (c ^ -1) >>> 0;
  }

  function buildZipStore(entries) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    const u16 = v => new Uint8Array([v & 255, (v >> 8) & 255]);
    const u32 = v => new Uint8Array([v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255]);

    entries.forEach(({ name, data }) => {
      const nb = enc.encode(name);
      const db = typeof data === 'string' ? enc.encode(data) : data;
      const crc = crc32(db);
      const lfh = [
        u32(0x04034b50), u16(20), u16(0), u16(0), u16(0), u16(0),
        u32(crc), u32(db.length), u32(db.length), u16(nb.length), u16(0), nb
      ];
      const lfhLen = 30 + nb.length;
      parts.push(...lfh, db);

      central.push(
        u32(0x02014b50), u16(20), u16(20), u16(0), u16(0), u16(0), u16(0),
        u32(crc), u32(db.length), u32(db.length), u16(nb.length), u16(0), u16(0),
        u16(0), u16(0), u32(0), u32(offset), nb
      );
      offset += lfhLen + db.length;
    });

    const cdStart = offset;
    let cdSize = 0;
    central.forEach(c => { parts.push(c); cdSize += c.length; });
    parts.push(
      u32(0x06054b50), u16(0), u16(0), u16(entries.length), u16(entries.length),
      u32(cdSize), u32(cdStart), u16(0)
    );
    return new Blob(parts, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  function buildDocxFromPng(pngBytes, wMm, hMm) {
    const wTw = Math.round(wMm * 56.692913);
    const hTw = Math.round(hMm * 56.692913);
    const cx = Math.round(wMm * 36000);
    const cy = Math.round(hMm * 36000);
    const orient = wMm > hMm ? ' w:orient="landscape"' : '';

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>
        <w:sz w:val="22"/>
        <w:szCs w:val="22"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:before="0" w:after="160" w:line="276" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:spacing w:before="0" w:after="160" w:line="276" w:lineRule="auto"/>
    </w:pPr>
    <w:rPr>
      <w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>
      <w:sz w:val="22"/>
      <w:szCs w:val="22"/>
    </w:rPr>
  </w:style>
</w:styles>`;

    const headerRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/bg.png"/>
</Relationships>`;

    const headerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
       xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
       xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
       xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  <w:p>
    <w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>
    <w:r>
      <w:drawing>
        <wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="0" behindDoc="1" locked="1" layoutInCell="1" allowOverlap="1">
          <wp:simplePos x="0" y="0"/>
          <wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH>
          <wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV>
          <wp:extent cx="${cx}" cy="${cy}"/>
          <wp:effectExtent l="0" t="0" r="0" b="0"/>
          <wp:wrapNone/>
          <wp:docPr id="1" name="Membretado CEA"/>
          <wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>
          <a:graphic>
            <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
              <pic:pic>
                <pic:nvPicPr><pic:cNvPr id="0" name="bg.png"/><pic:cNvPicPr/></pic:nvPicPr>
                <pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
                <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>
              </pic:pic>
            </a:graphicData>
          </a:graphic>
        </wp:anchor>
      </w:drawing>
    </w:r>
  </w:p>
</w:hdr>`;

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    <w:p>
      <w:pPr>
        <w:pStyle w:val="Normal"/>
        <w:spacing w:before="0" w:after="160" w:line="276" w:lineRule="auto"/>
        <w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr>
      </w:pPr>
    </w:p>
    <w:sectPr>
      <w:headerReference w:type="default" r:id="rId1"/>
      <w:pgSz w:w="${wTw}" w:h="${hTw}"${orient}/>
      <w:pgMar w:top="1780" w:right="1134" w:bottom="1134" w:left="1134" w:header="0" w:footer="0" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

    return buildZipStore([
      { name: '[Content_Types].xml', data: contentTypes },
      { name: '_rels/.rels', data: rootRels },
      { name: 'word/_rels/document.xml.rels', data: docRels },
      { name: 'word/_rels/header1.xml.rels', data: headerRels },
      { name: 'word/media/bg.png', data: pngBytes },
      { name: 'word/styles.xml', data: stylesXml },
      { name: 'word/header1.xml', data: headerXml },
      { name: 'word/document.xml', data: documentXml }
    ]);
  }

  async function descargarWordMembretado() {
    const btn = _host?.querySelector('#memb-btn-docx');
    const txtOrig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Generando Word...'; }
    try {
      const { canvas, dims } = await renderMembretadoCanvas();
      const pngBlob = await new Promise(res => canvas.toBlob(res, 'image/png'));
      if (!pngBlob) return;
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
      const docxBlob = buildDocxFromPng(pngBytes, dims.wMm, dims.hMm);
      const url = URL.createObjectURL(docxBlob);
      const a = document.createElement('a');
      a.href = url; a.download = `Membretado_CEA_D${_state.diseno}_${dims.id}_${_state.orientacion}.docx`;
      document.body.appendChild(a); a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
    } finally {
      window.limpiarCeaPrintFx?.();
      if (btn) { btn.disabled = false; btn.textContent = txtOrig; }
    }
  }

  function ajustarEscalaMovil() {
    if (!_host) return;
    const sheet = _host.querySelector('.memb-sheet');
    if (!sheet) return;
    const outer = sheet.parentElement;
    if (window.innerWidth > 900) {
      sheet.style.transform = '';
      if (outer) outer.style.height = '';
      return;
    }
    const availW = Math.max(240, (_host.querySelector('.memb-stage')?.clientWidth || window.innerWidth - 32) - 20);
    const scale = Math.min(1, availW / (sheet.offsetWidth || 816));
    sheet.style.transform = `scale(${scale.toFixed(3)})`;
    if (outer) outer.style.height = `${Math.ceil((sheet.offsetHeight || 1056) * scale)}px`;
  }

  function renderUI() {
    if (!_host) return;
    _host.innerHTML = `
      <div class="memb-wrap">
        <template class="calif-acciones-superiores">
          <div class="calif-topbar-selects"></div>
          <div class="calif-estado-planilla"></div>
          <button type="button" class="btn-calif" data-topbar-extra onclick="window.__membAccion?.('png')" style="min-height:38px;height:38px;padding:0 16px;border-radius:9999px;font-weight:800;font-size:0.80rem;background:linear-gradient(135deg,#0284c7,#0369a1);color:#ffffff;border:1px solid #7dd3fc;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;box-shadow:0 3px 10px rgba(2,132,199,0.28)">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span>Descargar PNG</span>
          </button>
          <button type="button" class="btn-calif" data-topbar-extra onclick="window.__membAccion?.('docx')" style="min-height:38px;height:38px;padding:0 16px;border-radius:9999px;font-weight:800;font-size:0.80rem;background:linear-gradient(135deg,#4f46e5,#3730a3);color:#ffffff;border:1px solid #a5b4fc;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;box-shadow:0 3px 10px rgba(79,70,229,0.28)">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>
            <span>Descargar Word</span>
          </button>
          <button type="button" class="btn-calif btn-calif-secondary btn-topbar-pdf" onclick="window.__membAccion?.('pdf')">PDF</button>
          <button type="button" class="btn-calif btn-calif-secondary btn-topbar-imprimir" onclick="window.__membAccion?.('print')">Imprimir</button>
        </template>
        <div class="memb-toolbar">

          <div class="memb-controls-row">
            <div class="memb-design-group">
              <button type="button" class="memb-design-btn ${_state.diseno === '1' ? 'active' : ''}" data-memb-diseno="1">Diseño 1</button>
              <button type="button" class="memb-design-btn ${_state.diseno === '2' ? 'active' : ''}" data-memb-diseno="2">Diseño 2</button>
            </div>
            <div class="memb-orient-group">
              <button type="button" class="memb-orient-btn ${_state.orientacion === 'vertical' ? 'active' : ''}" data-memb-orient="vertical">Vertical</button>
              <button type="button" class="memb-orient-btn ${_state.orientacion === 'horizontal' ? 'active' : ''}" data-memb-orient="horizontal">Horizontal</button>
            </div>
            <div class="memb-paper-group">
              <button type="button" class="memb-paper-btn ${_state.paper === 'carta' ? 'active' : ''}" data-memb-paper="carta">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#063b17" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="7" x2="16" y2="7"/></svg>
                <div><strong>Tamaño Carta</strong><span>21.59 × 27.94 cm</span></div>
              </button>
              <button type="button" class="memb-paper-btn ${_state.paper === 'oficio' ? 'active' : ''}" data-memb-paper="oficio">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#063b17" stroke-width="2"><rect x="4" y="1" width="16" height="22" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/></svg>
                <div><strong>Tamaño Oficio</strong><span>21.59 × 33.00 cm</span></div>
              </button>
            </div>
            <div class="memb-toggles">
              <label class="memb-switch-lbl"><input type="checkbox" id="memb-chk-wm" ${_state.watermark ? 'checked' : ''}> Marca de agua</label>
              <label class="memb-switch-lbl"><input type="checkbox" id="memb-chk-frame" ${_state.marco ? 'checked' : ''}> Marco académico</label>
              <label class="memb-switch-lbl"><input type="checkbox" id="memb-chk-lines" ${_state.lineasGuia ? 'checked' : ''}> Líneas guía</label>
              ${_state.lineasGuia ? `
                <select id="memb-sel-guide-style" class="memb-guide-select" aria-label="Estilo de líneas guía">
                  <option value="lineas" ${_state.estiloGuia === 'lineas' ? 'selected' : ''}>Horizontales</option>
                  <option value="cuadricula" ${_state.estiloGuia === 'cuadricula' ? 'selected' : ''}>Cuadrícula</option>
                  <option value="puntos" ${_state.estiloGuia === 'puntos' ? 'selected' : ''}>Punteado</option>
                </select>
              ` : ''}
            </div>
          </div>
        </div>

        <div class="memb-stage">
          ${generarHTMLHoja()}
        </div>
      </div>
    `;

    _host.querySelectorAll('[data-memb-diseno]').forEach(b => {
      b.onclick = () => { _state.diseno = b.dataset.membDiseno; renderUI(); };
    });
    _host.querySelectorAll('[data-memb-orient]').forEach(b => {
      b.onclick = () => { _state.orientacion = b.dataset.membOrient; renderUI(); };
    });
    _host.querySelectorAll('[data-memb-paper]').forEach(b => {
      b.onclick = () => { _state.paper = b.dataset.membPaper; renderUI(); };
    });
    const wm = _host.querySelector('#memb-chk-wm');
    if (wm) wm.onchange = () => { _state.watermark = wm.checked; renderUI(); };
    const fr = _host.querySelector('#memb-chk-frame');
    if (fr) fr.onchange = () => { _state.marco = fr.checked; renderUI(); };
    const ln = _host.querySelector('#memb-chk-lines');
    if (ln) ln.onchange = () => { _state.lineasGuia = ln.checked; renderUI(); };
    const gs = _host.querySelector('#memb-sel-guide-style');
    if (gs) gs.onchange = () => { _state.estiloGuia = gs.value; renderUI(); };
    window.__membAccion = tipo => {
      if (tipo === 'print') imprimirMembretado();
      else if (tipo === 'pdf') descargarPDFMembretado();
      else if (tipo === 'png') descargarPNGMembretado();
      else if (tipo === 'docx') descargarWordMembretado();
    };

    requestAnimationFrame(ajustarEscalaMovil);
  }

  window.addEventListener('resize', ajustarEscalaMovil);
  window.renderVistaMembretado = function (container) {
    if (!container) return;
    _host = container;
    renderUI();
  };
})();
