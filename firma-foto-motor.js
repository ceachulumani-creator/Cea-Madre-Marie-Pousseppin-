(function () {
  'use strict';

  const limite = 1950;
  const paleta = { negro: '#161616', azul: '#1645a0' };
  const valorInicial = { sombra: 'auto', tinta: 'auto', densidad: 50, intensidad: 50, grosor: 0, lineas: 35, ruido: 35 };
  const vecinos = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const limitar = (v, min, max) => Math.max(min, Math.min(max, v));

  function extremos(origen, ancho, alto, radio, maximo, vertical) {
    const salida = new Uint8Array(origen.length);
    const pasos = vertical ? alto : ancho;
    const filas = vertical ? ancho : alto;
    const avance = vertical ? ancho : 1;
    const filaPaso = vertical ? 1 : ancho;
    const cola = new Int32Array(pasos);
    for (let fila = 0; fila < filas; fila++) {
      const base = fila * filaPaso;
      let primero = 0, ultimo = 0, agregado = 0;
      for (let pos = 0; pos < pasos; pos++) {
        while (primero < ultimo && cola[primero] < pos - radio) primero++;
        while (agregado < pasos && agregado <= pos + radio) {
          const nuevo = origen[base + agregado * avance];
          while (primero < ultimo) {
            const anterior = origen[base + cola[ultimo - 1] * avance];
            if (maximo ? anterior > nuevo : anterior < nuevo) break;
            ultimo--;
          }
          cola[ultimo++] = agregado++;
        }
        salida[base + pos * avance] = origen[base + cola[primero] * avance];
      }
    }
    return salida;
  }

  function morfologia(datos, w, h, radio, maximo) {
    return extremos(extremos(datos, w, h, radio, maximo, false), w, h, radio, maximo, true);
  }

  function fondo(datos, w, h, radio) {
    return morfologia(morfologia(datos, w, h, radio, true), w, h, radio, false);
  }

  function preparar({ data, width: w, height: h }) {
    const gris = new Uint8Array(w * h), rojo = new Uint8Array(w * h), azul = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < gris.length; i++, j += 4) {
      rojo[i] = data[j];
      azul[i] = data[j + 2];
      gris[i] = Math.round(rojo[i] * .299 + data[j + 1] * .587 + azul[i] * .114);
    }
    const radio = limitar(Math.round(Math.min(w, h) * .04), 5, 30);
    const papel = fondo(gris, w, h, radio), papelLocal = fondo(gris, w, h, Math.max(4, Math.round(radio * .65)));
    const papelRojo = fondo(rojo, w, h, radio), papelAzul = fondo(azul, w, h, radio);
    const mapas = { normal: new Float32Array(gris.length), suave: new Float32Array(gris.length),
      intensa: new Float32Array(gris.length), azul: new Float32Array(gris.length) };
    let azules = 0, trazos = 0;
    for (let i = 0; i < gris.length; i++) {
      const local = Math.max(0, 1 - gris[i] / Math.max(15, papelLocal[i]));
      const tinte = azul[i] / Math.max(15, papelAzul[i]) - rojo[i] / Math.max(15, papelRojo[i]);
      mapas.normal[i] = Math.max(0, (220 - gris[i]) / 255);
      mapas.suave[i] = Math.max(0, 1 - gris[i] / Math.max(20, papel[i]));
      mapas.intensa[i] = local;
      mapas.azul[i] = Math.max(local * .72, tinte * 1.45);
      if (local > .17) {
        trazos++;
        if (azul[i] >= rojo[i] + 7 || tinte > .075) azules++;
      }
    }
    return { mapas, w, h, tinta: azules > trazos * .24 ? 'azul' : 'negro' };
  }

  function filtrar(mascara, w, h, areaMinima) {
    const visto = new Uint8Array(mascara.length);
    const cola = new Int32Array(mascara.length);
    let partes = 0, pixels = 0;
    for (let inicio = 0; inicio < mascara.length; inicio++) {
      if (!mascara[inicio] || visto[inicio]) continue;
      cola[0] = inicio;
      visto[inicio] = 1;
      let n = 1, minX = w, maxX = 0, minY = h, maxY = 0;
      for (let i = 0; i < n; i++) {
        const p = cola[i], x = p % w, y = Math.floor(p / w);
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        for (const [dx, dy] of vecinos) {
          if (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h) continue;
          const sig = p + dx + dy * w;
          if (mascara[sig] && !visto[sig]) { visto[sig] = 1; cola[n++] = sig; }
        }
      }
      if (n < areaMinima && Math.max(maxX - minX, maxY - minY) < areaMinima * .44) {
        for (let i = 0; i < n; i++) mascara[cola[i]] = 0;
      } else {
        partes++;
        pixels += n;
      }
    }
    return { mascara, partes, pixels };
  }

  function generar(preparada, modo, umbral, ruido) {
    const { mapas, w, h } = preparada;
    const mascara = Uint8Array.from(mapas[modo], v => v >= umbral ? 1 : 0);
    return filtrar(mascara, w, h, Math.max(3, 2 + ruido * .47) * Math.max(.55, Math.max(w, h) / 750));
  }

  function elegir(preparada, opciones) {
    const { mapas, w, h } = preparada;
    const referencia = filtrar(Uint8Array.from(mapas.intensa, (v, i) => Math.max(v, mapas.azul[i]) > .155 ? 1 : 0), w, h, 12);
    const cerca = morfologia(referencia.mascara, w, h, 2, true);
    const modos = opciones.sombra === 'auto' ? Object.keys(mapas) : [opciones.sombra];
    let mejor = null;
    for (const modo of modos) {
      const base = modo === 'normal' ? .22 : .125;
      const corte = base + (50 - opciones.densidad) * .0015 + (50 - opciones.intensidad) * .0007;
      const niveles = opciones.sombra === 'auto' ? [-.028, 0, .04] : [0];
      for (const delta of niveles) {
        const resultado = generar(preparada, modo, limitar(corte + delta, .034, .45), opciones.ruido);
        if (resultado.pixels < 7) continue;
        let acuerdo = 0, recuperados = 0;
        for (let i = 0; i < cerca.length; i++) {
          if (resultado.mascara[i]) { acuerdo += cerca[i]; recuperados += referencia.mascara[i]; }
        }
        const proporcion = (resultado.pixels + 1) / (referencia.pixels + 1);
        const puntuacion = 2.7 * acuerdo / resultado.pixels + 2.4 * recuperados / Math.max(1, referencia.pixels)
          - .52 * Math.abs(Math.log(proporcion)) - resultado.partes * .008
          - (modo === 'intensa' && preparada.tinta === 'azul' ? .08 : 0);
        if (!mejor || puntuacion > mejor.puntuacion) mejor = { ...resultado, puntuacion };
      }
    }
    return mejor?.mascara;
  }

  function simplificar(puntos, tolerancia) {
    const incluir = new Uint8Array(puntos.length);
    incluir[0] = incluir[puntos.length - 1] = 1;
    const pendientes = [[0, puntos.length - 1]];
    while (pendientes.length) {
      const [a, b] = pendientes.pop(), [x, y] = puntos[a], [u, v] = puntos[b];
      const dx = u - x, dy = v - y, longitud = dx * dx + dy * dy;
      let maximo = tolerancia * tolerancia, indice = -1;
      for (let i = a + 1; i < b; i++) {
        const [px, py] = puntos[i];
        const t = longitud ? limitar(((px - x) * dx + (py - y) * dy) / longitud, 0, 1) : 0;
        const d = (px - x - t * dx) ** 2 + (py - y - t * dy) ** 2;
        if (d > maximo) { maximo = d; indice = i; }
      }
      if (indice >= 0) { incluir[indice] = 1; pendientes.push([a, indice], [indice, b]); }
    }
    return puntos.filter((_, i) => incluir[i]);
  }

  function bordes(mascara, w, h) {
    const paso = w + 1;
    const aristas = new Uint8Array(paso * (h + 1));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x, esquina = y * paso + x;
      if (!mascara[p]) continue;
      if (!y || !mascara[p - w]) aristas[esquina] |= 1;
      if (x === w - 1 || !mascara[p + 1]) aristas[esquina + 1] |= 2;
      if (y === h - 1 || !mascara[p + w]) aristas[esquina + paso + 1] |= 4;
      if (!x || !mascara[p - 1]) aristas[esquina + paso] |= 8;
    }
    const contornos = [];
    const avances = [1, paso, -1, -paso];
    for (let inicio = 0; inicio < aristas.length; inicio++) {
      while (aristas[inicio]) {
        let p = inicio, direccion = Math.log2(aristas[inicio] & -aristas[inicio]);
        const camino = [];
        do {
          camino.push([p % paso, Math.floor(p / paso)]);
          aristas[p] &= ~(1 << direccion);
          p += avances[direccion];
          if (p === inicio || !aristas[p]) break;
          direccion = [1, 0, 3, 2].map(giro => (direccion + giro) % 4).find(d => aristas[p] & (1 << d));
        } while (true);
        if (p === inicio && camino.length >= 4) contornos.push(camino);
      }
    }
    return contornos;
  }

  function componentes(imagen, opciones = valorInicial) {
    const preparada = preparar(imagen);
    const { w, h } = preparada;
    let mascara = elegir(preparada, opciones);
    if (!mascara) return null;
    if (opciones.lineas >= 45) {
      const radio = opciones.lineas > 80 ? 2 : 1;
      mascara = morfologia(morfologia(mascara, w, h, radio, true), w, h, radio, false);
    }
    if (opciones.grosor) mascara = morfologia(mascara, w, h, Math.abs(opciones.grosor), opciones.grosor > 0);
    const originales = bordes(mascara, w, h);
    if (!originales.length) return null;
    let tolerancia = .42 + opciones.lineas * .013, trazos;
    do {
      trazos = originales.map(puntos => {
        const reducido = simplificar([...puntos, puntos[0]], tolerancia).slice(0, -1);
        return reducido.length < 3 && puntos.length <= 12 ? puntos : reducido;
      }).filter(puntos => puntos.length >= 3);
      tolerancia *= 1.5;
    } while (trazos.reduce((n, t) => n + t.length, 0) > limite && tolerancia < 25);
    if (!trazos.length || trazos.reduce((n, t) => n + t.length, 0) > limite) {
      throw Error('Quedan demasiadas marcas. Recorta alrededor de la firma o aumenta la limpieza.');
    }
    let x = w, y = h, derecha = 0, abajo = 0;
    for (const trazo of trazos) for (const punto of trazo) {
      x = Math.min(x, punto[0]); y = Math.min(y, punto[1]);
      derecha = Math.max(derecha, punto[0]); abajo = Math.max(abajo, punto[1]);
    }
    return { trazos, caja: { x, y, ancho: derecha - x, alto: abajo - y },
      tinta: opciones.tinta === 'auto' ? preparada.tinta : opciones.tinta };
  }

  function pintar(ctx, trazos, color, convertir = punto => punto) {
    ctx.fillStyle = paleta[color];
    ctx.beginPath();
    for (const trazo of trazos) {
      ctx.moveTo(...convertir(trazo[0]));
      for (let i = 1; i < trazo.length; i++) ctx.lineTo(...convertir(trazo[i]));
      ctx.closePath();
    }
    ctx.fill('evenodd');
  }

  window.ceaExtraerFirmaFoto = { componentes, pintar, valorInicial };
})();
