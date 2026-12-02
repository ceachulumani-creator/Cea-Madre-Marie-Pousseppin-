(() => {
  function cargar(doc, src) {
    return new Promise((resolve, reject) => {
      const script = doc.createElement('script');
      script.src = new URL(src, document.baseURI).href;
      script.onload = resolve;
      script.onerror = () => reject(Error('No se pudo cargar ' + src));
      doc.head.append(script);
    });
  }

  // Compacta suavemente una hoja para evitar una página extra cuando solo sobran 1 o 2 estudiantes.
  function ajustarEnHoja(pagina, limite) {
    if (pagina.getBoundingClientRect().height <= limite) return;
    const tabla = pagina.querySelector('table');
    const sello = pagina.querySelectorAll('.calif-print-sello');
    const header = pagina.querySelector('.calif-print-header');
    const meta = pagina.querySelector('.calif-print-meta-grid');
    if (header) { header.style.marginBottom = '3pt'; header.style.paddingBottom = '2pt'; }
    if (meta) { meta.style.marginBottom = '3pt'; meta.style.padding = '3pt 6pt'; }
    sello.forEach(s => { s.style.height = '15mm'; });
    if (tabla) {
      tabla.style.marginTop = '2pt';
      for (const [font, pad] of [['7.4pt', '1pt 2pt'], ['6.9pt', '0.7pt 1.5pt'], ['6.4pt', '0.5pt 1.5pt']]) {
        tabla.style.fontSize = font;
        tabla.querySelectorAll('td,th').forEach(c => { c.style.padding = pad; });
        if (pagina.getBoundingClientRect().height <= limite) return;
      }
      pagina.querySelectorAll('.rotar-wrap').forEach(w => {
        w.style.height = w.closest('.resumen-vertical') ? '64pt' : '44pt';
      });
    }
    const alto = pagina.getBoundingClientRect().height;
    if (alto > limite) {
      const factor = Math.max(0.78, (limite - 2) / alto);
      pagina.style.zoom = String(factor);
    }
  }

  // Mide y pagina las secciones HTML en Carta Horizontal (279.4 x 215.9 mm, márgenes 8mm / 9mm).
  window.paginarHojasAsistencia = async function(doc) {
    if (location.protocol === 'file:' && window.KARDEX_LOGO_BASE64) {
      doc.querySelectorAll('.calif-print-header img').forEach(img => img.src = window.KARDEX_LOGO_BASE64);
    }
    await Promise.all([...doc.images].map(img => img.decode().catch(() => {})));
    await doc.fonts?.ready;
    const limite = 199.9 * 96 / 25.4, paginas = [];
    for (const original of [...doc.body.querySelectorAll(':scope > section')]) {
      const filas = [...original.querySelector('tbody').rows], firmas = original.querySelector('.calif-print-signatures');
      const plantilla = original.cloneNode(true);
      plantilla.querySelector('tbody').replaceChildren();
      plantilla.querySelector('.calif-print-signatures')?.remove();
      original.remove();
      const grupo = [];
      function nueva() {
        const pagina = plantilla.cloneNode(true);
        doc.body.append(pagina); grupo.push(pagina); return pagina;
      }
      let pagina = nueva(), cuerpo = pagina.querySelector('tbody');
      for (const fila of filas) {
        cuerpo.append(fila);
        if (cuerpo.rows.length > 1 && pagina.getBoundingClientRect().height > limite) {
          pagina = nueva(); cuerpo = pagina.querySelector('tbody'); cuerpo.append(fila);
        }
      }
      if (firmas) {
        pagina.append(firmas);
        if (pagina.getBoundingClientRect().height > limite && cuerpo.rows.length) {
          const ultima = cuerpo.lastElementChild;
          pagina = nueva(); pagina.querySelector('tbody').append(ultima); pagina.append(firmas);
        }
      }
      // Si la última hoja quedó con menos de 3 estudiantes (1 o 2), integrarla en la hoja anterior para ahorrar papel.
      if (grupo.length > 1) {
        const ultimaHoja = grupo[grupo.length - 1];
        const prevHoja = grupo[grupo.length - 2];
        const filasUltima = [...ultimaHoja.querySelector('tbody').rows];
        if (filasUltima.length > 0 && filasUltima.length < 3) {
          const prevCuerpo = prevHoja.querySelector('tbody');
          filasUltima.forEach(f => prevCuerpo.append(f));
          const fNode = ultimaHoja.querySelector('.calif-print-signatures');
          if (fNode) prevHoja.append(fNode);
          ultimaHoja.remove();
          grupo.pop();
          ajustarEnHoja(prevHoja, limite);
        }
      }
      paginas.push(...grupo);
    }
    return paginas;
  };

  window.prepararHojasAsistencia = async function(doc, orientacion = 'landscape', onProgreso = null) {
    await cargar(doc, 'vendor/html2canvas-1.4.1.min.js');
    const paginas = await window.paginarHojasAsistencia(doc);
    const hojas = [];
    const escala = 2.4;
    const anchoMm = orientacion === 'portrait' ? 191.9 : 261.4;
    const altoMm = orientacion === 'portrait' ? 259.4 : 199.9;
    if (paginas.length > 1) {
      if (onProgreso) onProgreso(0, paginas.length);
      else window.actualizarProgresoCeaPrint?.(0, paginas.length);
    }
    for (let i = 0; i < paginas.length; i++) {
      const pagina = paginas[i];
      const canvas = await doc.defaultView.html2canvas(pagina, {
        scale: escala,
        backgroundColor: '#ffffff',
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: Math.ceil(anchoMm * 96 / 25.4),
        windowHeight: Math.ceil(altoMm * 96 / 25.4)
      });
      hojas.push({
        imagen: canvas.toDataURL('image/jpeg', 0.92),
        alto: Math.min(altoMm, anchoMm * canvas.height / canvas.width)
      });
      canvas.width = 0; canvas.height = 0;
      if (onProgreso) onProgreso(i + 1, paginas.length);
      else if (paginas.length > 1) window.actualizarProgresoCeaPrint?.(i + 1, paginas.length);
    }
    return hojas;
  };

  let motor;
  window.crearPdfAsistencia = async function(hojas, orientacion = 'landscape') {
    if (!window.jspdf?.jsPDF) {
      motor ||= cargar(document, 'vendor/jspdf-3.0.4.umd.min.js').catch(e => { motor = null; throw e; });
      await motor;
    }
    const pdf = new window.jspdf.jsPDF({ orientation: orientacion, unit: 'mm', format: 'letter', compress: true });
    const anchoMm = orientacion === 'portrait' ? 191.9 : 261.4;
    const xMm = orientacion === 'portrait' ? 12 : 9;
    const yMm = orientacion === 'portrait' ? 10 : 8;
    hojas.forEach(({ imagen, alto }, i) => {
      if (i) pdf.addPage('letter', orientacion);
      const fmt = String(imagen || '').startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      pdf.addImage(imagen, fmt, xMm, yMm, anchoMm, alto, undefined, 'FAST');
    });
    return pdf;
  };
})();
