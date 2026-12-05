/* Pipeline de color adaptado de fchaussin/signature-remove-bg.
MIT License

Copyright (c) 2025 signature-remove-bg contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(function () {
  'use strict';

  const limite = 1950;
  const paleta = { negro: '#161616', azul: '#1645a0' };
  const valorInicial = { sombra: 'normal', tinta: 'auto', densidad: 50, intensidad: 50, grosor: 0, lineas: 0, ruido: 0 };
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

  // La extracción sin corrección sigue el umbral, alfa y contraste de Signature Remove Background.
  const opacidad = valor => Math.min(255, Math.max(0, valor));
  const luma = (r, g, b) => .299 * r + .587 * g + .114 * b;

  function otsu(histograma, limite, porDefecto) {
    let total = 0, suma = 0;
    for (let i = 0; i < limite; i++) { total += histograma[i]; suma += i * histograma[i]; }
    let cuenta = 0, parcial = 0, valor = porDefecto, mejor = -1;
    for (let i = 0; i < limite; i++) {
      cuenta += histograma[i];
      parcial += i * histograma[i];
      if (!cuenta) continue;
      if (cuenta === total) break;
      const diferencia = parcial / cuenta - (suma - parcial) / (total - cuenta);
      const variacion = cuenta * (total - cuenta) * diferencia ** 2;
      if (variacion > mejor) { mejor = variacion; valor = i; }
    }
    return valor;
  }

  function mediana(histograma, cuenta, paso = 1) {
    let anterior, acumulado = 0;
    for (let i = 0; i < histograma.length; i++) {
      acumulado += histograma[i];
      if (anterior === undefined && acumulado > Math.floor((cuenta - 1) / 2)) anterior = i;
      if (acumulado > Math.floor(cuenta / 2)) return (i + anterior) * paso / 2;
    }
    return 0;
  }

  function valoresAutomaticos(datos, w, h, luz, histograma) {
    const temprano = otsu(histograma, 220, 220);
    const debajo = histograma.subarray(0, temprano).reduce((s, n) => s + n, 0);
    let corte = temprano;
    if (debajo >= 50) {
      corte = otsu(histograma, temprano, temprano);
      const brillantes = histograma.subarray(220).reduce((s, n) => s + n, 0);
      const cerca = histograma.subarray(Math.max(0, temprano - 10), temprano + 10).reduce((s, n) => s + n, 0);
      if (brillantes < luz.length * .05 && temprano > corte && cerca < luz.length * .03) corte = temprano - 5;
    }
    corte = limitar(corte, 50, 250);
    const limite = limitar(temprano, 50, 250);
    const tinta = new Uint32Array(1024), papel = new Uint32Array(1024);
    const cromas = new Uint32Array(256), gradientes = new Uint32Array(1450);
    let n = 0, nAzul = 0, grad = 0, brillantes = 0, suma = 0, suma2 = 0;
    for (let p = 0, i = 0; p < luz.length; p++, i += 4) {
      const v = luz[p], indice = Math.min(1023, Math.floor(v * 4));
      if (v >= limite) papel[indice]++;
      else {
        tinta[indice]++; n++;
        const [r,g,b] = [datos[i], datos[i + 1], datos[i + 2]];
        if (b > r + 30 && b > g + 20) { cromas[b - Math.max(r, g)]++; nAzul++; }
        if (p >= w && p < luz.length - w && p % w > 0 && p % w < w - 1) {
          const g = Math.hypot(luz[p + 1] - luz[p - 1], luz[p + w] - luz[p - w]);
          gradientes[Math.min(1449, Math.floor(g * 4))]++; grad++;
        }
      }
      if (v > 200) { brillantes++; suma += v; suma2 += v * v; }
    }
    if (n < 50) return { modo:'ambos', corte, azul:80, contraste:0, suavizado:30 };
    const proporcion = nAzul / n;
    const croma = nAzul >= 50 ? mediana(cromas, nAzul) : 80;
    const modo = proporcion < .25 || (nAzul >= 50 && croma < (proporcion > .8 ? 20 : 40)) ? 'oscura'
      : proporcion > .4 ? 'azul' : 'ambos';
    const desviacion = brillantes >= 50 ? Math.sqrt(Math.max(0, suma2 / brillantes - (suma / brillantes) ** 2)) : 0;
    const borde = grad >= 50 ? mediana(gradientes, grad, .25) * 1000 / Math.max(w, h) : 0;
    let suavizado = grad >= 50 ? Math.trunc(30 - borde * 1.5) : 30;
    if (desviacion > 6 && grad >= 50) suavizado = Math.max(suavizado, Math.trunc(desviacion * 2));
    const medTinta = mediana(tinta, n, .25);
    const diferencia = mediana(papel, luz.length - n, .25) - medTinta;
    let contraste = Math.max(0, Math.trunc(medTinta - 50));
    if (diferencia > 120) contraste = Math.trunc(contraste * .3);
    else if (diferencia > 80) contraste = Math.trunc(contraste * .6);
    else if (diferencia < 60) contraste = Math.trunc(contraste * diferencia / 120);
    if (desviacion > 8) contraste = Math.trunc(contraste * .7);
    return { modo, corte, azul:limitar(croma,20,200), contraste:limitar(contraste,0,100), suavizado:limitar(suavizado,0,100) };
  }

  function suavizarAlfa(alfa, w, h, radio, vertical) {
    const salida = new Float32Array(alfa.length);
    const largo = vertical ? h : w, filas = vertical ? w : h;
    const paso = vertical ? w : 1, arranque = vertical ? 1 : w;
    for (let f = 0; f < filas; f++) {
      const base = f * arranque;
      const valor = i => alfa[base + limitar(i, 0, largo - 1) * paso];
      let suma = 0;
      for (let i = -radio; i <= radio; i++) suma += valor(i);
      for (let i = 0; i < largo; i++) {
        salida[base + i * paso] = suma / (2 * radio + 1);
        suma += valor(i + radio + 1) - valor(i - radio);
      }
    }
    return salida;
  }

  function quitarLineas(luz, histograma, w, h, alfa) {
    if (Math.min(w, h) < 100) return;
    const corte = otsu(histograma, 256, 0);
    const mascara = Uint8Array.from(luz, v => Math.floor(v) <= corte ? 1 : 0);
    const filas = new Uint32Array(h), columnas = new Uint32Array(w);
    for (let p = 0; p < mascara.length; p++) if (mascara[p]) { filas[Math.floor(p / w)]++; columnas[p % w]++; }
    if (filas.filter(n => n > w * .3).length < 3 && columnas.filter(n => n > h * .3).length < 3) return;
    const abrir = (radio, vertical) => extremos(extremos(mascara, w, h, radio, false, vertical), w, h, radio, true, vertical);
    let partes = 0;
    for (const [largo,vertical] of [[w,false],[h,true]]) {
      const lineas = abrir(Math.floor(Math.max(60, Math.floor(largo / 4)) / 2), vertical);
      const medidas = filtrar(lineas, w, h, 1);
      if (medidas.partes >= 4 && medidas.pixels / (medidas.partes * largo) < Math.max(5, Math.floor(Math.min(w,h)*.015))
          && medidas.pixels < alfa.length * .10) partes = Math.max(partes, medidas.partes);
    }
    if (!partes) return;
    const fuerza = Math.min(30 + partes * 5, 80);
    const radio = Math.floor(Math.max(15, Math.floor(80 - fuerza * .65)) / 2);
    const m = abrir(radio, false), v = abrir(radio, true);
    for (let i = 0; i < m.length; i++) m[i] |= v[i];
    const lineas = morfologia(m, w, h, 1, true);
    for (let i = 0; i < alfa.length; i++) if (lineas[i]) alfa[i] = Math.max(0, alfa[i] - 255 * fuerza / 100);
  }

  function extraerPNG(imagen, opciones = valorInicial) {
    const { data, width:w, height:h } = imagen;
    const coloreada = new Uint8ClampedArray(data);
    const luz = new Float64Array(w * h), histograma = new Uint32Array(256);
    for (let p = 0, i = 0; p < luz.length; p++,i += 4) {
      luz[p] = luma(data[i],data[i+1],data[i+2]);
      histograma[Math.min(255,Math.floor(luz[p]))]++;
    }
    const valores = valoresAutomaticos(data, w, h, luz, histograma);
    const corte = limitar(valores.corte + (opciones.densidad - 50) * 1.25, 50, 250);
    const contraste = limitar(valores.contraste + opciones.intensidad - 50,0,100) / 100;
    const corregida = opciones.sombra !== 'normal';
    const preparacion = corregida ? preparar(imagen) : null;
    const mascara = preparacion ? elegir(preparacion, opciones) : null;
    let alfa = new Float32Array(luz.length);
    for (let p = 0, i = 0; p < luz.length; p++,i += 4) {
      const r=data[i], g=data[i+1], b=data[i+2];
      const oscuro = valores.modo === 'azul' ? 0 : corte - luz[p];
      const azul = valores.modo === 'oscura' ? 0 : Math.min(b - valores.azul, b - r - 30, b - g - 20);
      alfa[p] = corregida ? (mascara?.[p] ? 255 : 0) : opacidad(Math.max(oscuro, azul) * 17);
    }
    if (!corregida) quitarLineas(luz, histograma, w, h, alfa);
    for (let p = 0, i = 0; p < alfa.length; p++,i += 4) if (alfa[p] > 0 && contraste) {
      alfa[p] += (255 - alfa[p]) * contraste;
      for (let c=0; c<3; c++) coloreada[i+c] = Math.trunc(data[i+c] * (1 - contraste));
    }
    if (valores.suavizado && !corregida) {
      const radio = Math.max(1, Math.floor(valores.suavizado / 10));
      alfa = suavizarAlfa(suavizarAlfa(alfa,w,h,radio,false),w,h,radio,true);
    }
    if (opciones.ruido && !corregida) {
      const conservar = filtrar(Uint8Array.from(alfa,v=>v>0 ? 1 : 0),w,h,2+opciones.ruido*.45).mascara;
      for (let p=0;p<alfa.length;p++) if (!conservar[p]) alfa[p]=0;
    }
    if (opciones.lineas) {
      const fuerza = opciones.lineas / 100;
      const mascaraDura = Uint8Array.from(alfa,v=>v>=100 ? 1 : 0);
      const contornos = bordes(mascaraDura,w,h).map(p=>{
        const reducido=simplificar([...p,p[0]],.45+fuerza*1.5).slice(0,-1);
        return reducido.length>=3 ? reducido : p;
      });
      const plano = Object.assign(document.createElement('canvas'),{width:w,height:h}).getContext('2d',{willReadFrequently:true});
      pintar(plano,contornos,'negro');
      const solido = plano.getImageData(0,0,w,h).data;
      for (let p=0;p<alfa.length;p++) alfa[p] = alfa[p]*(1-fuerza)+solido[p*4+3]*fuerza;
    }
    if (opciones.grosor) alfa = morfologia(Uint8Array.from(alfa),w,h,Math.abs(opciones.grosor),opciones.grosor>0);

    let x=w,y=h,derecha=0,abajo=0,tonoAzul=0,opacos=0;
    for (let p=0,i=0;p<alfa.length;p++,i+=4) {
      if (alfa[p]<1) { coloreada[i+3]=0; continue; }
      coloreada[i+3] = Math.trunc(alfa[p]);
      const px=p%w,py=Math.floor(p/w);
      x=Math.min(x,px);y=Math.min(y,py);derecha=Math.max(derecha,px+1);abajo=Math.max(abajo,py+1);
      if (alfa[p]>100) {
        opacos++;
        if (data[i+2]>data[i]+15) tonoAzul++;
      }
      if (opciones.tinta !== 'auto') {
        const color=opciones.tinta==='azul' ? [22,69,160] : [22,22,22];
        coloreada.set(color,i);
      }
    }
    if (derecha<=x || abajo<=y) return null;
    const png=Object.assign(document.createElement('canvas'),{width:derecha-x,height:abajo-y});
    png.getContext('2d').putImageData(new ImageData(coloreada,w,h),-x,-y,x,y,derecha-x,abajo-y);
    return { png, tinta:opciones.tinta==='auto' ? (tonoAzul>opacos*.22 ? 'azul' : 'negro') : opciones.tinta };
  }

  window.ceaExtraerFirmaFoto = { extraerPNG, pintar, valorInicial };
})();
