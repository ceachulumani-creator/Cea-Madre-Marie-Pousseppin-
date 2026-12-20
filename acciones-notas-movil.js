/* Acciones del registro y del boletin en pantallas pequenas. */
(function(){
  'use strict';
  let actual=null,pendiente=false,ocupado=false,exportando=false;
  const movil=()=>matchMedia('(max-width:900px)').matches;
  const visible=el=>!!el?.getClientRects().length;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icono='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
  function contexto(ignorarAncho=false){
    if((!ignorarAncho&&!movil())||!document.body.matches('.admin-panel-active,.docente-panel-active'))return null;
    const boletin=[...document.querySelectorAll('.cen-digital-viewer,.revision-notas')].find(visible);
    if(boletin)return {root:boletin,tipo:'boletin'};
    const root=[...document.querySelectorAll('#admin-planilla-container,#docente-planilla-container')].find(visible);
    return root?{root,tipo:'registro'}:null;
  }
  function estado(ctx=actual){const e=window.estadoNotasMovil?.()||{};return {pendiente:ctx?.tipo==='boletin'?e.pendienteBoletin:e.pendienteRegistro,guardando:ocupado||(ctx?.tipo==='boletin'?e.guardandoBoletin:e.guardandoRegistro)};}
  function marcar(el,clase){if(el&&!el.classList.contains(clase))el.classList.add(clase);}
  function fuentes(ctx){
    const r=ctx.root,boletin=ctx.tipo==='boletin';
    const selectores=[...r.querySelectorAll('select')].filter(s=>!s.closest('[data-notas-movil-ui],.boletin-estado-control'));
    const barraActiva = document.getElementById(document.body.classList.contains('docente-panel-active') ? 'docente-stage-topbar' : 'admin-stage-topbar');
    const controlesBoletin = barraActiva?.querySelector('[data-barra-notas="boletin"]');
    const nivel = boletin ? controlesBoletin?.querySelector('select[aria-label="Nivel"],#revision-notas-curso') : r.querySelector('.calif-course-switch select');
    const paralelo = boletin ? controlesBoletin?.querySelector('select[aria-label="Paralelo"],#revision-notas-paralelo') : null;
    const paralelos=boletin?[]:[...r.querySelectorAll('.calif-sheet-paralelos-bar .calif-paralelo-pill')];
    const modulos=[...r.querySelectorAll('button[onclick*="cambiarModuloPlanilla"],button[onclick*="cambiarModuloHumanistica"],.calif-modulo-tab-btn')];
    return {nivel,paralelo,paralelos,modulos,criterios:r.querySelector('[data-control="habilitado"]'),selectores};
  }
  function copiarSelect(origen,titulo,tipo){
    const label=document.createElement('label');label.textContent=titulo;
    const select=origen.cloneNode(true);select.removeAttribute('id');select.removeAttribute('onchange');select.removeAttribute('style');select.removeAttribute('name');select.dataset.movilSelector=tipo||titulo;select.value=origen.value;
    if(tipo==='paralelo')for(const option of select.options)option.textContent=option.textContent.replace(/^Paralelo\s*/i,'').replace(/["']/g,'').trim();
    select._fuenteNotasMovil=origen;
    select.onchange=()=>{origen.value=select.value;origen.dispatchEvent(new Event('change',{bubbles:true}));select.disabled=origen.disabled;requestAnimationFrame(()=>{if(origen.isConnected)select.value=origen.value;programar();});};
    label.append(select);return label;
  }
  function listaBotones(botones,titulo,tipo,valor){
    const label=document.createElement('label');label.textContent=titulo;
    const select=document.createElement('select');select.dataset.movilSelector=tipo;
    botones.forEach((b,i)=>{
      let texto=b.textContent.replace(/\s+/g,' ').trim();
      if(tipo==='paralelo')texto=texto.replace(/^Paralelo\s*/i,'').replace(/["']/g,'').trim();
      let fullText=texto, shortText=texto;
      if(tipo==='modulo'){
        const nom=b.querySelector('.calif-modulo-tab-name')?.textContent.trim()||texto;
        const nomLimpio=nom.replace(/^(?:m[oó]d(?:ulo)?\.?\s*\d+\s*[-–—:.\s]*)/i,'').trim()||nom;
        shortText='Mod '+(i+1);
        fullText=shortText+' '+nomLimpio;
      }
      const option=new Option(fullText,String(i));
      option.dataset.fullText=fullText;
      option.dataset.shortText=shortText;
      option.disabled=b.disabled;
      option.selected=b.classList.contains('active')||b.classList.contains('calif-modulo-tab-active')||!!(valor&&!botones.some(x=>x.classList.contains('active')||x.classList.contains('calif-modulo-tab-active'))&&b.textContent.trim()===valor);
      select.add(option);
    });
    const aplicarCorto=()=>{
      for(const o of select.options)if(o.dataset.fullText)o.textContent=o.dataset.fullText;
      const sel=select.selectedOptions?.[0];
      if(sel?.dataset.shortText)sel.textContent=sel.dataset.shortText;
    };
    if(tipo==='modulo')aplicarCorto();
    select.onchange=()=>{if(tipo==='modulo')aplicarCorto();botones[Number(select.value)]?.click();programar();};
    if(!botones.length){select.add(new Option(valor||'Sin opciones disponibles',''));select.disabled=true;}
    label.append(select);return label;
  }
  function abrirSelectorNotas(ribbon, select) {
    if (!select.options.length) return;
    let dialogo = ribbon.querySelector('.as-select-dialog');
    if (!dialogo) {
      dialogo = document.createElement('dialog');
      dialogo.className = 'as-select-dialog';
      dialogo.innerHTML = '<div class="as-select-head"><h3></h3><button type="button" class="as-select-close" aria-label="Cerrar"><svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div><div class="as-select-list"></div>';
      dialogo.querySelector('button').onclick = () => dialogo.close();
      dialogo.onclick = ev => { if (ev.target === dialogo) dialogo.close(); };
      ribbon.append(dialogo);
    }
    dialogo.querySelector('h3').textContent = 'Seleccionar ' + select.closest('label').firstChild.textContent.toLowerCase();
    const lista = dialogo.querySelector('.as-select-list');
    lista.replaceChildren();
    for (const opcion of select.options) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'as-select-opt';
      const label = opcion.dataset.fullText || opcion.textContent;
      const activo = opcion.selected;
      if (activo) boton.classList.add('is-active');
      if (select.dataset.movilSelector === 'modulo') {
        const mMod = label.match(/^(Mod\s+\d+)\s+(.+)$/i);
        if (mMod) {
          boton.innerHTML = '<span class="as-select-lbl"><strong class="as-mod-tag"></strong> <span class="as-mod-rest"></span></span>' + (activo ? '<i>✓</i>' : '');
          boton.querySelector('.as-mod-tag').textContent = mMod[1];
          boton.querySelector('.as-mod-rest').textContent = mMod[2];
        } else {
          boton.innerHTML = '<span></span>' + (activo ? '<i>✓</i>' : '');
          boton.querySelector('span').textContent = label;
        }
      } else {
        boton.innerHTML = '<span></span>' + (activo ? '<i>✓</i>' : '');
        boton.querySelector('span').textContent = label;
      }
      boton.disabled = opcion.disabled;
      boton.onclick = () => {
        dialogo.close();
        select.value = opcion.value;
        select.dispatchEvent(new Event('change', {bubbles:true}));
      };
      lista.append(boton);
    }
    if (!dialogo.open) dialogo.showModal();
  }
  function barra(ctx){
    const header=document.getElementById(document.body.classList.contains('docente-panel-active')?'docente-stage-topbar':'admin-stage-topbar');if(!header)return;
    const f=fuentes(ctx);
    if(!actual||actual.root!==ctx.root||actual.tipo!==ctx.tipo||actual.nivel!==f.nivel){
      actual?.ribbon.remove();document.querySelector('.notas-movil-menu')?.close();
      const ribbon=document.createElement('div');ribbon.className='notas-movil-ribbon';ribbon.dataset.notasMovilUi='true';
      ribbon.innerHTML='<div class="notas-movil-titulo"><span>'+(ctx.tipo==='boletin'?'':'Registro de evaluación')+'</span><button type="button" data-menu-notas aria-label="Abrir acciones del '+(ctx.tipo==='boletin'?'boletín':'registro')+'" aria-haspopup="dialog">'+icono+'<span>Opciones</span></button></div><div class="notas-movil-selectores"></div><div class="notas-movil-criterios"></div><div class="notas-movil-filtros" role="group" aria-label="Filtros de participantes"></div>';
      ribbon.dataset.vistaNotas = ctx.tipo;
      const titulo = ribbon.querySelector('.notas-movil-titulo');
      titulo.querySelector('span').textContent = 'Boletín centralizador';
      if (ctx.tipo === 'registro') {
        titulo.querySelector('span').remove();
        titulo.remove();
      }
      const pdfBtn = document.createElement('button');
      pdfBtn.type = 'button';
      pdfBtn.className = 'cea-notas-pdf';
      pdfBtn.setAttribute('aria-label','Descargar PDF');
      pdfBtn.title = 'Descargar PDF';
      pdfBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 18v-6m-3 3 3 3 3-3"/></svg>';
      pdfBtn.onclick = opcionesPDF;
      const selects=ribbon.querySelector('.notas-movil-selectores');
      if (f.nivel) {
        const campo = copiarSelect(f.nivel,'Nivel','nivel');
        selects.append(campo);
      }
      if(f.paralelo)selects.append(copiarSelect(f.paralelo,'Paralelo','paralelo'));
      else if(ctx.tipo==='registro' && f.paralelos.length)selects.append(listaBotones(f.paralelos,'Paralelo','paralelo',window.estadoNotasMovil?.().registro?.paralelo));
      if(ctx.tipo==='registro'&&f.modulos.length)selects.append(listaBotones(f.modulos,'Módulo','modulo',window.estadoNotasMovil?.().registro?.moduloCodigo));
      if (ctx.tipo === 'boletin') selects.append(pdfBtn);
      else ribbon.querySelector('.notas-movil-criterios').append(pdfBtn);
      selects.querySelectorAll('select').forEach(select => {
        select.dataset.nativo = 'true';
        const abrir = ev => {
          if (select.disabled) return;
          ev.preventDefault();
          abrirSelectorNotas(ribbon, select);
        };
        select.addEventListener('mousedown', abrir);
        select.addEventListener('touchstart', abrir, {passive:false});
      });
      header.append(ribbon);actual={...ctx,ribbon,nivel:f.nivel,tabla:null};
      const menu = ribbon.querySelector('[data-menu-notas]');
      if (menu) menu.onclick=abrirMenu;
    }
    const slot=actual.ribbon.querySelector('.notas-movil-criterios');
    if(f.criterios){
      const sobre=ctx.root.querySelector('.criterios-panel [data-control="sobre100"]');
      if(!slot.querySelector('[data-movil-criterios]')){
        slot.insertAdjacentHTML('afterbegin','<label><input type="checkbox" role="switch" data-movil-criterios> Evaluar con criterios</label>');
      }
      const input=slot.querySelector('[data-movil-criterios]');
      input.checked=f.criterios.checked;input.disabled=f.criterios.disabled;
      input.onclick=()=>{window.ceaCriterios?.cambiarInterruptor(ctx.root.querySelector('.criterios-panel'),'habilitado');programar();};
      let lblSobre=slot.querySelector('.notas-movil-sobre100');
      if(f.criterios.checked && sobre){
        if(!lblSobre){
          lblSobre=document.createElement('label');
          lblSobre.className='notas-movil-sobre100';
          lblSobre.innerHTML='<input type="checkbox" role="switch" data-movil-sobre100> Sobre 100';
          slot.querySelector('[data-movil-criterios]').closest('label').after(lblSobre);
        }
        const inSobre=lblSobre.querySelector('input');
        inSobre.checked=sobre.checked;inSobre.disabled=sobre.disabled;
        inSobre.onclick=()=>{window.ceaCriterios?.cambiarInterruptor(ctx.root.querySelector('.criterios-panel'),'sobre100');programar();};
        const pdfBtn = slot.querySelector('.cea-notas-pdf');
        if (pdfBtn) slot.append(pdfBtn);
      }else{
        lblSobre?.remove();
      }
    }else slot.querySelectorAll('label').forEach(label => label.remove());
    const fSlot=actual.ribbon.querySelector('.notas-movil-filtros');
    if(fSlot){
      const resumen=ctx.tipo==='registro'?window.obtenerResumenMovilCalif?.():null;
      if(!resumen){
        fSlot.replaceChildren();
      }else{
        const chips = [
          ['inscritos-toggle', 'Estudiantes', `${resumen.evaluados}/${resumen.totalInscritos}`, 'total', 'pendientes', 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75'],
          ['aprobados', 'Promovidos', resumen.aprobados, 'P', 'aprobados', 'M6 4l12 6-12 6M6 20h12'],
          ['reprobados', 'Postergados', resumen.reprobados, 'F', 'reprobados', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-3.5 6.5l7 7m0-7l-7 7'],
          ['pendientes', 'Pendientes', resumen.pendientes, 'A', 'pendientes', 'M6 2h12M6 22h12M8 2v4l4 6-4 6v4M16 2v4l-4 6 4 6v4'],
          ['evaluados', 'Retirados / Evaluados', resumen.evaluados, 'L', 'evaluados', 'M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17 11h6']
        ];
        const html=chips.map(([id,texto,valor,color,filtro,trazo])=>{
          const activo=(id==='inscritos-toggle')
            ? (resumen.filtro==='pendientes' && actual._chipOrigen==='inscritos-toggle')
            : (resumen.filtro===filtro && actual._chipOrigen!== 'inscritos-toggle');
          return `<button type="button" class="notas-movil-chip" data-color="${color}" data-zero="${valor===0 || valor==='0/0'}" data-movil-chip="${id}" data-filtro="${filtro}" aria-pressed="${activo}" aria-label="${texto}: ${valor}" title="${texto}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${trazo}"/></svg><strong>${valor}</strong></button>`;
        }).join('');
        if(fSlot._ultimoHtml!==html){
          fSlot._ultimoHtml=html;
          fSlot.innerHTML=html;
        }
        if(!fSlot._delegado){
          fSlot._delegado=true;
          fSlot.addEventListener('click',e=>{
            const btn=e.target.closest('.notas-movil-chip');
            if(!btn)return;
            const id=btn.dataset.movilChip, filtro=btn.dataset.filtro;
            const rNow=window.obtenerResumenMovilCalif?.();
            if(rNow && rNow.filtro===filtro && actual._chipOrigen===id){
              actual._chipOrigen=null;
              window.aplicarFiltroMovilCalif?.('todos');
            }else{
              actual._chipOrigen=id;
              if(rNow && rNow.filtro===filtro)window.aplicarFiltroMovilCalif?.('todos');
              window.aplicarFiltroMovilCalif?.(filtro);
            }
            programar();
          });
        }
      }
    }
  }
  async function guardar(ctxObj=actual){
    if(!ctxObj||estado(ctxObj).guardando)return false;
    const ctx=ctxObj;ocupado=true;actualizarPie();
    try{const ok=await (ctx.tipo==='boletin'?window.guardarNotasBoletin():window.guardarRegistroCalificaciones());if(ok!==true)throw Error('No se pudo guardar. Revisa las calificaciones e intenta nuevamente.');return true;}
    catch(e){aviso(e.message);return false;}
    finally{ocupado=false;programar();}
  }
  function aviso(texto){const el=document.querySelector('.notas-movil-pie [role=status]');if(el)el.textContent=texto;}
  async function confirmarPDF(){
    return true;
  }
  function estilosPDF(doc){
    const prefijo='.notas-pdf-contenido';
    function selectores(texto){let nivel=0,cita='',inicio=0,lista=[];for(let i=0;i<texto.length;i++){const c=texto[i];if(cita){if(c===cita&&texto[i-1]!=='\\')cita='';continue;}if(c==='"'||c==="'"){cita=c;continue;}if(c==='('||c==='[')nivel++;else if(c===')'||c===']')nivel--;else if(c===','&&!nivel){lista.push(texto.slice(inicio,i));inicio=i+1;}}lista.push(texto.slice(inicio));return lista;}
    function reglas(coleccion){return [...coleccion].map(r=>{
      if(r.selectorText&&r.style){const lista=selectores(r.selectorText).map(s=>{s=s.trim();return /^(html|body|:root)(?=$|[\s.#[:])/.test(s)?s.replace(/^(html|body|:root)/,prefijo):prefijo+' '+s;});return lista.join(',')+'{'+r.style.cssText+'}';}
      if(r.cssRules&&r.type!==6)return reglas(r.cssRules);
      return r.type===5?r.cssText:'';
    }).join('\n');}
    return [...doc.styleSheets].map(s=>{try{return reglas(s.cssRules);}catch(e){return '';}}).join('\n');
  }
  const tiempoPDF=(promesa,ms,mensaje)=>Promise.race([promesa,new Promise((_,rechazar)=>setTimeout(()=>rechazar(Error(mensaje)),ms))]);
  async function prepararImagenesPDF(doc){
    const cache=new Map();
    await Promise.all([...doc.images].map(async img=>{
      const src=img.getAttribute('src')||'';
      img.removeAttribute('srcset');img.removeAttribute('onerror');img.removeAttribute('onload');img.loading='eager';
      // El logo incorporado evita redirecciones y restricciones de origen del alojamiento.
      if(/(?:^|\/)logo\.png(?:[?#]|$)/i.test(src)&&window.KARDEX_LOGO_BASE64){img.src=window.KARDEX_LOGO_BASE64;}
      else if(!/^data:image\/(png|jpeg|webp);base64,/i.test(src)){
        try{
          const url=new URL(src,document.baseURI).href;
          if(!cache.has(url))cache.set(url,(async()=>{const res=await tiempoPDF(fetch(url,{mode:'cors',credentials:'same-origin'}),8000,'No se pudo cargar una imagen.');if(!res.ok||res.type==='opaque')throw Error('Imagen no disponible');const blob=await res.blob();if(!/^image\/(png|jpeg|webp)$/.test(blob.type))throw Error('Formato de imagen no compatible');return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});})());
          img.src=await cache.get(url);
        }catch(e){if(/logo/i.test(img.alt||'')&&window.KARDEX_LOGO_BASE64)img.src=window.KARDEX_LOGO_BASE64;else img.remove();}
      }
      if(img.isConnected)try{await tiempoPDF(img.decode(),3000,'Imagen no disponible');}catch(e){img.remove();}
    }));
    // No trasladar lienzos que ya puedan estar contaminados al documento de descarga.
    doc.querySelectorAll('canvas,video,iframe,object,embed').forEach(el=>el.remove());
  }
  function progresoPDF(){
    const d=document.createElement('dialog');d.className='criterios-dialog notas-movil-pdf-progreso';d.dataset.notasMovilUi='true';
    d.innerHTML=`
      <div style="text-align:center;padding:18px 12px">
        <div style="position:relative;width:44px;height:52px;margin:0 auto 14px;background:#ffffff;border:2.5px solid #dc2626;border-radius:7px;color:#dc2626;font-size:11px;font-weight:900;display:grid;place-items:center;box-shadow:0 10px 22px rgba(220,38,38,0.28);animation:ceaPdfVibe 0.8s ease-in-out infinite alternate">
          PDF
        </div>
        <h3 style="margin:0 0 6px 0;font-size:1.15rem;font-weight:800;color:#0f172a">Generando…</h3>
        <p role="status" aria-live="polite" style="margin:0;font-size:0.86rem;color:#64748b">Preparando las páginas del documento. Por favor espera.</p>
      </div>
    `;
    d.addEventListener('cancel',e=>e.preventDefault());document.body.append(d);window.mostrarDialogoAcademico?window.mostrarDialogoAcademico(d):d.showModal();return d;
  }
  function opcionesPDF(){
    if(actual?.tipo!=='registro'||window.hayFiltroNominaCalif?.('registro'))return pdf();
    const d=document.createElement('dialog');d.className='opciones notas-movil-pdf-alcance';d.dataset.notasMovilUi='true';
    d.innerHTML='<header><h3>Guardar PDF</h3><button type="button" class="as-opciones-x" data-cancelar aria-label="Cerrar">×</button></header><div class="notas-pdf-opciones"><button type="button" data-pdf-actual>PDF · Este módulo</button><button type="button" data-pdf-todos>PDF · Todos los módulos</button></div>';
    d.onclose=()=>d.remove();d.querySelector('[data-cancelar]').onclick=()=>d.close();d.addEventListener('click',e=>{if(e.target===d)d.close();});d.querySelector('[data-pdf-actual]').onclick=()=>{d.close();return pdf();};d.querySelector('[data-pdf-todos]').onclick=()=>{d.close();return pdf({todosModulos:true,modoImpresion:'automatico'});};document.body.append(d);window.mostrarDialogoAcademico?window.mostrarDialogoAcademico(d):d.showModal();
  }
  function cargarScriptPDF(doc, url){
    const script=doc.createElement('script');
    script.src=new URL(url,document.baseURI).href;
    const carga=new Promise((resolve,reject)=>{
      script.onload=resolve;
      script.onerror=()=>reject(Error('No se pudo cargar el generador PDF.'));
    });
    doc.head.append(script);
    return tiempoPDF(carga,15000,'No se pudo cargar el generador PDF.');
  }
  async function convertirPaginasRegistroPDF(motor,frame,papel,horizontal,progreso){
    const PDF=frame.contentWindow.jspdf?.jsPDF||frame.contentWindow.jsPDF;
    if(!PDF)throw Error('No se pudo preparar el archivo PDF.');
    const paginas=[...papel.querySelectorAll('.calif-print-pagina,.criterios-print-pagina')];
    if(!paginas.length)throw Error('El registro no contiene páginas para descargar.');
    const esHorizontal=p=>p.closest('.calif-lote-modulo')?p.closest('.calif-lote-modulo').dataset.horizontal==='true':horizontal;
    const pdf=new PDF({unit:'mm',format:'letter',orientation:esHorizontal(paginas[0])?'landscape':'portrait'});
    for(let i=0;i<paginas.length;i++){
      if(typeof window.actualizarProgresoCeaPrint==='function')window.actualizarProgresoCeaPrint(i+1,paginas.length);
      if(progreso)progreso.querySelector('[role=status]').textContent='Generando página '+(i+1)+' de '+paginas.length+'…';
      const pagina=paginas[i],horizontalPagina=esHorizontal(pagina),ancho=horizontalPagina?263.4:199.9,alto=horizontalPagina?199.9:263.4;pagina.style.width=ancho+'mm';
      // El motor toma el viewport del iframe para centrar su contenedor temporal.
      // Debe tener la misma anchura que la página, también en lotes mixtos.
      frame.style.width=Math.ceil(ancho*96/25.4)+'px';
      frame.contentDocument.documentElement.style.width=ancho+'mm';
      frame.contentDocument.body.style.width=ancho+'mm';
      const estilo=frame.contentWindow.getComputedStyle(pagina);pagina.style.fontSize=estilo.fontSize;pagina.style.fontFamily=estilo.fontFamily;
      // Capturar una copia aislada evita que el ancho y la posición del lote
      // horizontal recorten las páginas verticales en html2canvas.
      const copia=pagina.cloneNode(true),contenedor=frame.contentDocument.createElement('div');
      contenedor.style.cssText='position:absolute;left:0;top:0;width:'+ancho+'mm;background:#fff;z-index:10';
      copia.style.width=ancho+'mm';
      copia.querySelectorAll('.calif-print-signatures').forEach(sig=>{sig.style.justifyItems='center';});
      copia.querySelectorAll('.calif-print-nombre').forEach(nom=>{nom.style.justifySelf='center';nom.style.margin='0 auto';nom.style.textAlign='center';});
      contenedor.append(copia);frame.contentDocument.body.append(contenedor);
      let canvas;
      try{canvas=await tiempoPDF(motor().set({margin:8,jsPDF:{unit:'mm',format:'letter',orientation:horizontalPagina?'landscape':'portrait'},html2canvas:{scale:2,foreignObjectRendering:true,allowTaint:false,useCORS:true,imageTimeout:8000,backgroundColor:'#ffffff',scrollX:0,scrollY:0,windowWidth:Math.ceil(ancho*96/25.4)},pagebreak:{mode:[],avoid:[]}}).from(copia).toCanvas().get('canvas'),60000,'No se pudo preparar una página del PDF.');}finally{contenedor.remove();}
      if(!canvas.width||!canvas.height)throw Error('La página generada está vacía.');
      const proporcion=Math.min(ancho/canvas.width,alto/canvas.height);
      if(i)pdf.addPage('letter',horizontalPagina?'landscape':'portrait');
      pdf.addImage(canvas.toDataURL('image/jpeg',.96),'JPEG',8,8,canvas.width*proporcion,canvas.height*proporcion);
      canvas.width=1;canvas.height=1;
    }
    return pdf.output('blob');
  }
  async function pdf(documento){
    const ctx=actual||contexto(true);
    if(!documento?.html&&!documento?.todosModulos)documento=null;
    if((!ctx&&!documento)||estado(ctx).guardando||exportando||!await confirmarPDF(ctx))return;
    exportando=true;actualizarPie();let frame,progreso=null;
    try{
      if(typeof window.html2pdf!=='function'){if(movil())throw new Error('No se pudo cargar el generador PDF. Vuelve a abrir el panel e inténtalo otra vez.');aviso('Selecciona Guardar como PDF en la ventana de impresión.');ctx?.tipo==='boletin'?window.imprimirCentralizadorOficial?.():window.imprimirRegistroOficial?.(true);return;}
      if((documento?.tipo || ctx?.tipo)==='registro')await window.ceaCriterios?.awaitReady(window.estadoNotasMovil?.().registro?.id);
      const doc=documento?.todosModulos&&!documento.html?await window.documentosTodosModulosCalif(documento.modoImpresion):documento||await window.documentoNotasMovil(ctx.tipo),esRegistro=doc.tipo==='registro'||(!documento&&ctx?.tipo==='registro'),ancho=doc.horizontal?263.4:199.9,anchoPixeles=Math.ceil(ancho*96/25.4);
      aviso('Generando…'); window.activarCeaPrintFx?.('pdf', Boolean(doc.todosModulos || doc.lote));let listo;
      if(esRegistro){frame=window.crearDocumentoCalif(doc.html,doc.horizontal);listo=frame.documentoListo;}
      else{
        frame=document.createElement('iframe');frame.className='notas-movil-pdf-frame';frame.title='Documento académico PDF';frame.style.cssText='position:fixed;left:-12000px;top:0;width:'+anchoPixeles+'px;height:1000px;border:0';
        listo=new Promise((resolve,reject)=>{frame.onload=resolve;frame.onerror=()=>reject(Error('No se pudo preparar el documento PDF.'));});
        frame.srcdoc='<!doctype html><html><head><meta charset="UTF-8"><base href="'+esc(document.baseURI)+'"><link rel="stylesheet" href="calificaciones-impresion.css?v=74.04"><style>html,body{margin:0;padding:0;width:'+ancho+'mm;max-width:none;background:white}.cen-doc-page{width:100%!important;max-width:none!important;box-sizing:border-box}</style></head><body>'+doc.html+'</body></html>';
        document.body.append(frame);
      }
      await tiempoPDF(listo,15000,'No se pudo preparar el documento. Intenta nuevamente.');const contenido=frame.contentDocument;
      if(contenido.fonts?.ready)await Promise.race([contenido.fonts.ready,new Promise(r=>setTimeout(r,2000))]);
      await prepararImagenesPDF(contenido);
      const css=esRegistro?'':estilosPDF(contenido),papel=contenido.createElement('div');papel.className='notas-pdf-contenido';papel.style.cssText='width:'+ancho+'mm;max-width:none;margin:0;padding:0;background:white;color:black;font-family:Arial,Helvetica,sans-serif';
      if(!esRegistro)contenido.body.querySelectorAll('style').forEach(s=>s.remove());while(contenido.body.firstChild)papel.append(contenido.body.firstChild);contenido.body.append(papel);
      if(!esRegistro){const tema=contenido.createElement('style');tema.textContent='.notas-pdf-contenido,.notas-pdf-contenido *{all:revert;box-sizing:border-box}\n'+css+'\n.notas-pdf-contenido .criterios-print-pagina:last-child{break-after:auto!important;page-break-after:auto!important}';papel.prepend(tema);}
      if(esRegistro)window.paginarDocumentoCalif?.(contenido,doc.horizontal);
      else if(doc.tipo==='boletin')window.paginarDocumentoBoletinCalif?.(contenido);
      if(esRegistro)window.dispatchEvent(new CustomEvent('cea-documento-pdf-preparado',{detail:{documento:contenido,horizontal:doc.horizontal}}));
      if(!esRegistro)papel.querySelectorAll('.criterios-print-vertical,.criterios-print-dimension-vertical,.criterios-print-auto-vertical').forEach(el=>{
        const celda=el.closest('th');if(!celda)return;const alto=celda.getBoundingClientRect().height;
        celda.style.setProperty('position','relative');celda.style.setProperty('height',alto+'px');
        el.style.cssText+=';writing-mode:horizontal-tb!important;position:absolute;left:50%;top:50%;width:'+Math.max(28,alto-6)+'px;height:auto!important;min-height:0;max-height:none;display:block;white-space:normal;margin:0;transform:translate(-50%,-50%) rotate(-90deg);text-align:center';
      });
      let motor=window.html2pdf;
      if(esRegistro || doc.tipo==='boletin'){
        const motores=[cargarScriptPDF(contenido,'html2pdf.bundle.min.js')];
        if(esRegistro)motores.push(cargarScriptPDF(contenido,'vendor/jspdf-3.0.4.umd.min.js'));
        await Promise.all(motores);
        motor=frame.contentWindow.html2pdf;
      }
      const nombre=doc.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9_-]+/gi,'_').slice(0,180)+'.pdf';
      const archivo=esRegistro?await convertirPaginasRegistroPDF(motor,frame,papel,doc.horizontal,progreso):await tiempoPDF(motor().set({margin:8,filename:nombre,image:{type:'jpeg',quality:.96},html2canvas:{scale:Math.min(2,Math.max(1,Math.sqrt(12000000/Math.max(1,papel.scrollWidth*papel.scrollHeight)))),allowTaint:false,useCORS:true,foreignObjectRendering:esRegistro,imageTimeout:8000,scrollX:0,scrollY:0,windowWidth:anchoPixeles,onclone:doc=>{doc.querySelectorAll('.notas-pdf-contenido img').forEach(img=>{if(!/^data:image\/(png|jpeg|webp);base64,/i.test(img.src))img.remove();});}},jsPDF:{unit:'mm',format:'letter',orientation:doc.horizontal?'landscape':'portrait'},pagebreak:{mode:['css','legacy'],avoid:['tr','.criterios-print-cierre','.calif-print-signatures']}}).from(papel).outputPdf('blob'),90000,'La generación está tardando demasiado. Intenta nuevamente.');
      if(!archivo||archivo.type!=='application/pdf'||archivo.size<1000)throw Error('El documento generado está vacío.');
      if(progreso){progreso.close?.();progreso.remove?.();progreso=null;}
      window.limpiarCeaPrintFx?.(); presentarPDF(archivo,nombre);
      aviso('PDF generado correctamente.');
    }catch(e){const mensaje='No se pudo generar el PDF. '+e.message;aviso(mensaje);window.mostrarToastLive?.(mensaje);if(progreso){const dialogo=progreso;dialogo.querySelector('h3').textContent='No se pudo generar el PDF';dialogo.querySelector('p').textContent=e.message;const cerrar=document.createElement('button');cerrar.textContent='Cerrar';cerrar.onclick=()=>{dialogo.close();dialogo.remove();};dialogo.append(cerrar);progreso=null;}}
    finally{if(progreso){progreso.close?.();progreso.remove?.();}frame?.remove();exportando=false;programar();}
  }
  window.guardarDocumentoNotasPDF=pdf;
  window.presentarPdfListoCEA=presentarPDF;
  function presentarPDF(blob,nombre,metaCompartir){
    const url=URL.createObjectURL(blob),d=document.createElement('dialog');
    d.className='criterios-dialog notas-movil-pdf-listo calif-dialogo-exportar';d.dataset.notasMovilUi='true';
    d.setAttribute('aria-label','PDF listo');
    d.innerHTML=`
      <header><h3 style="text-shadow:0 1.5px 3px rgba(0,0,0,.85),0 2px 5px rgba(0,0,0,.6)">PDF listo</h3><button type="button" data-cerrar aria-label="Cerrar" style="width:34px;height:34px;min-width:34px;min-height:34px;padding:0;border-radius:50%;background:#dc2626;border:1.5px solid #fca5a5;color:#fff;display:grid;place-items:center;box-shadow:0 3px 10px rgba(0,0,0,.45)"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></header>
      <p data-archivo>${esc(nombre)}</p>
      <div class="calif-exportar-archivo" style="display:flex;flex-direction:column;gap:8px">
        <a href="${url}" target="_blank" rel="noopener" data-archivo-listo class="btn-abrir-pdf-listo" style="text-shadow:0 1.5px 3px rgba(0,0,0,.85),0 2px 5px rgba(0,0,0,.6)">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15h6"/><path d="M9 11h2"/></svg>
          <span>Abrir PDF</span>
        </a>
        <button type="button" data-compartir-wa style="display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:42px;padding:8px 14px;border-radius:10px;border:1px solid #4ade80;background:#16a34a;color:#ffffff;font-weight:800;font-size:13.5px;text-shadow:0 1.5px 3px rgba(0,0,0,.85),0 2px 5px rgba(0,0,0,.6);cursor:pointer"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg><span>Compartir</span></button>
      </div>
    `;
    const btnWa=d.querySelector('[data-compartir-wa]');
    if(btnWa){
      btnWa.onclick=async()=>{
        const texto=(metaCompartir?.texto)||`Documento: ${nombre}`;
        const titulo=(metaCompartir?.titulo)||nombre;
        try{
          const archivo=new File([blob],nombre,{type:'application/pdf'});
          if(navigator.canShare?.({files:[archivo]})){
            await navigator.share({files:[archivo],title:titulo,text:texto});
            return;
          }
        }catch(e){if(e?.name==='AbortError')return;}
        window.open('https://wa.me/?text='+encodeURIComponent(texto),'_blank','noopener');
      };
    }
    const autoLink = document.createElement('a');
    autoLink.href = url;
    autoLink.download = nombre;
    autoLink.dataset.archivoListo = '';
    document.body.appendChild(autoLink);
    autoLink.click();
    autoLink.remove();

    d.querySelector('[data-cerrar]').onclick=()=>d.close();
    d.onclose=()=>{d.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);};
    document.body.append(d);
    if (typeof window.mostrarDialogoAcademico === 'function') window.mostrarDialogoAcademico(d); else d.showModal();
  }
  const selectorNotaMovil = '.movil-nota,.movil-centralizador-nota,.criterio-nota,.criterio-promedio-input,.promedio-boletin-input';
  let focoNotaReciente = 0, alturaSinTeclado = 0, anchoTeclado = 0;
  function tecladoNotasAbierto(viewport) {
    if (!viewport) return false;
    if (anchoTeclado !== innerWidth) {
      anchoTeclado = innerWidth;
      alturaSinTeclado = 0;
    }
    const foco = document.activeElement?.matches(selectorNotaMovil);
    const alturaVisible = viewport.height * viewport.scale;
    if (!foco) alturaSinTeclado = Math.max(alturaSinTeclado, alturaVisible);
    const espacio = Math.max(innerHeight, alturaSinTeclado) - alturaVisible;
    return espacio > 100 && (foco || focoNotaReciente > Date.now());
  }

  function actualizarPie(){
    if(!actual)return;
    let pie=document.querySelector('.notas-movil-pie');
    if (!pie) {
      pie=document.createElement('div');
      pie.className='notas-movil-pie as-save-dock';
      pie.dataset.notasMovilUi='true';
      pie.innerHTML='<div class="as-dock-info"><span class="as-dock-dot" aria-hidden="true"></span><strong class="as-dock-count" role="status" aria-live="polite"></strong></div><div class="as-dock-btns"><button type="button" class="as-discard-btn" data-movil-cancelar hidden>Descartar</button><button type="button" class="guardar" data-movil-guardar hidden><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8"/></svg><span>Guardar</span></button></div>';
      actual.ribbon.parentElement.parentElement.insertBefore(pie,document.getElementById('cea-nav-movil'));
      pie.querySelector('[data-movil-guardar]').onclick=()=>guardar();
      pie.querySelector('[data-movil-cancelar]').onclick=()=>{
        window.cancelarCambiosNotasCalif(actual.tipo, document.body.classList.contains('docente-panel-active') ? 'docente' : 'admin');
        programar();
      };
    }
    if (pie._ribbon !== actual.ribbon) {
      pie.querySelector('[role=status]').textContent='';
      pie._ribbon=actual.ribbon;
      pie._pendiente=false;
    }
    const e=estado(), save=pie.querySelector('[data-movil-guardar]'), cancelar=pie.querySelector('[data-movil-cancelar]');
    save.hidden=cancelar.hidden=!e.pendiente && !e.guardando;
    save.disabled=cancelar.disabled=e.guardando || exportando;
    save.querySelector('span').textContent=e.guardando?'Guardando…':'Guardar';
    save.setAttribute('aria-busy',String(e.guardando));
    pie.dataset.pendiente=String(!!e.pendiente);
    actual.ribbon.querySelector('.cea-notas-pdf').disabled=e.guardando || exportando;
    if(e.pendiente&&!pie._pendiente&&!e.guardando&&!exportando)aviso('Cambios sin guardar');
    if(!e.pendiente&&!e.guardando&&pie.querySelector('[role=status]').textContent==='Cambios sin guardar')aviso('');
    pie._pendiente=e.pendiente;
    const viewport=window.visualViewport,desfase=viewport?Math.max(0,innerHeight-viewport.height-viewport.offsetTop):0;
    const teclado = tecladoNotasAbierto(viewport);
    const ocultarPie = teclado || (!e.pendiente && !e.guardando);
    if (pie.hidden !== ocultarPie) pie.hidden = ocultarPie;
    document.body.classList.toggle('notas-movil-teclado', teclado);
    document.documentElement.style.setProperty('--notas-movil-pie',Math.ceil(teclado ? Math.max(0, innerHeight - viewport.height) : pie.getBoundingClientRect().height + (document.getElementById('cea-nav-movil')?.offsetHeight || 0) + desfase)+'px');
    const tabla = [...actual.root.querySelectorAll('.boletin-tabla-movil,.movil-planilla-scroll,.criterios-tabla-wrap')].find(visible);
    if (tabla) {
      const limite = teclado ? (viewport?.height ?? innerHeight) + (viewport?.offsetTop || 0) : (pie.hidden ? document.getElementById('cea-nav-movil') : pie)?.getBoundingClientRect().top || innerHeight;
      document.documentElement.style.setProperty('--cea-alto-tabla',Math.max(100,Math.floor(limite-tabla.getBoundingClientRect().top-4))+'px');
    }
    const header = actual.ribbon.parentElement;
    document.documentElement.style.setProperty('--notas-movil-header', Math.ceil(header.getBoundingClientRect().height) + 'px');
    document.documentElement.style.setProperty('--notas-movil-vista', Math.floor(viewport?.height ?? innerHeight) + 'px');
  }
  function abrirMenu(){
    if(!actual)return;document.querySelector('.notas-movil-menu')?.close();
    const ctx=actual,f=fuentes(ctx),d=document.createElement('dialog');d.className='criterios-dialog notas-movil-menu';d.dataset.notasMovilUi='true';
    d.innerHTML='<div class="notas-menu-titulo"><h3>Opciones del '+(ctx.tipo==='boletin'?'boletín':'registro')+'</h3><button type="button" aria-label="Cerrar opciones" data-cerrar>×</button></div><div class="notas-menu-selectores"></div><div class="notas-menu-acciones"></div>';
    const selects=d.querySelector('.notas-menu-selectores'),acciones=d.querySelector('.notas-menu-acciones'),usados=new Set();
    const cerrar=()=>d.close();d.querySelector('[data-cerrar]').onclick=cerrar;d.onclose=()=>d.remove();
    if(f.nivel)selects.append(copiarSelect(f.nivel,'Nivel','nivel-menu'));
    if(f.paralelo)selects.append(copiarSelect(f.paralelo,'Paralelo','paralelo-menu'));else selects.append(listaBotones(f.paralelos,'Paralelo','paralelo-menu',window.estadoNotasMovil?.().registro?.paralelo));
    if(f.modulos.length)selects.append(listaBotones(f.modulos,'Módulo','modulo'));
    const otras=ctx.tipo==='boletin'?f.selectores:[...ctx.ribbon.closest('header').querySelectorAll('select')].filter(s=>!s.closest('[data-notas-movil-ui]')&&!s.closest('.calif-topbar-selects'));
    otras.filter(s=>s!==f.nivel&&s!==f.paralelo&&!s.disabled).forEach(s=>{const label=s.parentElement.querySelector('label')?.textContent.trim()||s.closest('label')?.firstChild?.textContent.trim()||'Selección';selects.append(copiarSelect(s,label));});
    for (const [origen, texto] of [[f.criterios, 'Evaluar con criterios'],
      [ctx.root.querySelector('[data-control=sobre100]'), 'Evaluar criterios sobre 100']]) {
      if (!origen) continue;
      const label = document.createElement('label');
      label.className = 'notas-menu-switch-row';
      const span = document.createElement('span');
      span.textContent = texto;
      const control = origen.cloneNode();
      control.removeAttribute('id');
      control.removeAttribute('style');
      control.setAttribute('role', 'switch');
      control.className = 'notas-menu-switch';
      control.checked = origen.checked;
      control.onchange = () => {
        window.ceaCriterios?.cambiarInterruptor(ctx.root.querySelector('.criterios-panel'), origen.dataset.control, control.checked);
        if (origen.dataset.control === 'habilitado') cerrar();
        programar();
      };
      label.append(span, control);
      selects.append(label);
    }
    const nombreModulo=ctx.root.querySelector('[data-nombre-modulo-humanistica]');if(nombreModulo){const label=document.createElement('label');label.textContent='Nombre del módulo';const input=nombreModulo.cloneNode();input.removeAttribute('id');input.value=nombreModulo.value;input.oninput=()=>{nombreModulo.value=input.value;};label.append(input);selects.append(label);}
    ctx.root.querySelectorAll('input[type=checkbox]').forEach(origen=>{if(origen.closest('table,.criterios-panel,[data-notas-movil-ui]'))return;const label=document.createElement('label'),input=origen.cloneNode();input.removeAttribute('id');input.removeAttribute('onchange');input.removeAttribute('onclick');input.checked=origen.checked;input.onchange=()=>{origen.checked=input.checked;origen.dispatchEvent(new Event('change',{bubbles:true}));};label.append(input,' '+(origen.closest('label')?.textContent.replace(/\s+/g,' ').trim()||'Notas subidas'));selects.append(label);});
    const agregar=(texto,fn,disabled=false)=>{const b=document.createElement('button');b.type='button';b.textContent=texto;b.disabled=disabled;b.onclick=()=>{cerrar();fn();};acciones.append(b);};
    if(ctx.tipo==='registro') agregar('Intercambiar notas de módulo',()=>window.abrirTrasladoNotasModulo?.());
    const publicar=ctx.root.querySelector('[data-publicar-registro],[data-publicar-boletin]')||document.querySelector('#docente-stage-topbar [data-publicar-registro],#docente-stage-topbar [data-publicar-boletin],#admin-stage-topbar [data-publicar-registro],#admin-stage-topbar [data-publicar-boletin]');
    const botones=[...(publicar?[publicar]:[]),...ctx.root.querySelectorAll('button')];
    botones.forEach(b=>{
      if(b.closest('[data-notas-movil-ui]')||b.closest('.criterios-movil')||b.closest('.movil-planilla')||b.closest('.calif-mobile-grades')||b.matches('.calif-paralelo-pill,.calif-modulo-tab-btn')||f.modulos.includes(b))return;
      const esPub=b.matches('[data-publicar-registro],[data-publicar-boletin]');
      if(b.disabled && !esPub)return;
      const action=b.getAttribute('onclick')||'',a=b.dataset.accion||'',texto=(b.querySelector('strong')?.textContent||b.textContent).replace(/\s+/g,' ').trim();
      if(!texto||/toggleDropdown|imprimir|guardarRegistro|guardarNotasBoletin/i.test(action)||['nuevo','vista-movil','mover','restaurar'].includes(a)||(!action&&!['copiar','recargar'].includes(a)&&!esPub))return;
      const key=/publicar/i.test(action+texto)?'publicar':texto.toLowerCase();if(usados.has(key))return;usados.add(key);agregar(texto,()=>b.click(),b.disabled);
    });
    const afiliacion=[...document.querySelectorAll('.docente-sidebar-item,.admin-sidebar-item,.admin-sidebar-subitem')].find(b=>/afiliaci[oó]n/i.test(b.textContent));
    if(afiliacion)agregar('Afiliación de estudiantes',()=>afiliacion.click());
    document.body.append(d);window.mostrarDialogoAcademico?window.mostrarDialogoAcademico(d):d.showModal();
  }
  function nombreDivididoBoletin(idx, nomTxt) {
    const d = window.datosEstudianteBoletinMovil?.(idx);
    if (d?.nombres && (d.paterno || d.materno)) {
      return { pri: String(d.nombres).trim(), ape: [d.paterno, d.materno].filter(Boolean).join(' ').trim() };
    }
    const partes = String(nomTxt || '').trim().split(/\s+/).filter(Boolean);
    if (partes.length >= 3) return { pri: partes.slice(2).join(' '), ape: partes.slice(0, 2).join(' ') };
    if (partes.length === 2) return { pri: partes[1], ape: partes[0] };
    return { pri: nomTxt, ape: '' };
  }
  function abrirSelectorEstadoBoletin(ctrl, select) {
    if (!select || select.disabled || !select.options.length) return;
    document.querySelector('dialog.boletin-estado-dialog')?.remove();
    const dlg = document.createElement('dialog');
    dlg.className = 'as-select-dialog boletin-estado-dialog';
    dlg.innerHTML = '<div class="as-select-head"><h3>Seleccionar estado</h3><button type="button" class="as-select-close" aria-label="Cerrar"><svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div><div class="as-select-list"></div>';
    dlg.querySelector('.as-select-close').onclick = () => dlg.close();
    dlg.onclick = ev => { if (ev.target === dlg) dlg.close(); };
    dlg.addEventListener('close', () => dlg.remove());
    const lista = dlg.querySelector('.as-select-list');
    for (const opt of select.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'as-select-opt' + (opt.selected ? ' is-active' : '');
      btn.disabled = opt.disabled;
      btn.innerHTML = '<span>' + esc(opt.textContent) + '</span>' + (opt.selected ? '<i>✓</i>' : '');
      btn.onclick = () => {
        dlg.close();
        select.value = opt.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        programar();
      };
      lista.append(btn);
    }
    document.body.append(dlg);
    window.mostrarDialogoAcademico ? window.mostrarDialogoAcademico(dlg) : dlg.showModal();
  }
  function abrirFichaBoletinMovil(idx, heads, prom, card, row, origen) {
    const d = window.datosEstudianteBoletinMovil?.(idx);
    const nomTxt = row.cells[1].textContent.replace(/\s+/g, ' ').trim();
    const { pri, ape } = nombreDivididoBoletin(idx, nomTxt);
    const inis = ((pri[0] || '') + (ape[0] || '')).toUpperCase() || '?';
    const promVal = card.querySelector('[data-valor-promedio], .movil-nota-final')?.textContent?.trim() || '–';
    const promNum = Number(promVal);
    const promEst = Number.isFinite(promNum) ? (promNum >= 51 ? 'aprobado' : 'postergado') : 'pendiente';
    const obsTxt = (card.querySelector('.movil-observacion .calif-badge-obs')?.textContent || 'PENDIENTE').trim();
    const estadoCls = /PROMOVIDO|APROBADO/i.test(obsTxt) ? 'is-ok' : /POSTERGADO|REPROBADO/i.test(obsTxt) ? 'is-bad' : 'is-pend';
    const cuantos = Math.max(0, prom - 2);
    const inputsOrigen = [...row.querySelectorAll('.cen-digital-nota-input:not([data-promedio-boletin])')];
    const modsHtml = Array.from({ length: cuantos }, (_, i) => {
      const modNom = d?.moduloNombres?.[i] || heads[2 + i]?.textContent.replace(/\s+/g, ' ').trim() || ('Módulo ' + (i + 1));
      const inp = card.querySelector('.movil-centralizador-nota[data-columna="' + i + '"]');
      const rawVal = inp ? inp.value : (card.querySelectorAll('.boletin-mob-val')[i]?.textContent?.trim() || row.cells[2 + i]?.textContent?.trim() || '');
      const valMostrar = rawVal !== '' ? rawVal : '–';
      return '<div class="calif-sheet-crit-row" data-sheet-mod="' + i + '"><span>' + esc(modNom) + '</span><div class="boletin-sheet-val-wrap"><span class="boletin-sheet-nota-box">' + esc(valMostrar) + '</span><input type="number" min="0" max="100" step="1" inputmode="numeric" class="boletin-sheet-nota-input" data-sheet-col="' + i + '" value="' + esc(rawVal === '–' || rawVal === '-' ? '' : rawVal) + '" placeholder="–" aria-label="' + esc(modNom) + '"><span class="boletin-sheet-sobre">/ 100</span></div></div>';
    }).join('');
    document.querySelector('dialog.calif-student-sheet')?.remove();
    const dlg = document.createElement('dialog');
    dlg.className = 'as-student-sheet calif-student-sheet boletin-student-sheet';
    dlg.setAttribute('aria-label', 'Detalle de boletín del estudiante');
    const icoLapiz = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    dlg.innerHTML = '<header class="as-sheet-head"><div class="as-sheet-user"><span class="as-sheet-avatar" aria-hidden="true">' + esc(inis) + '</span><div><h3 class="as-sheet-name"><span class="as-sheet-nom-pri">' + esc(pri) + '</span>' + (ape ? '<span class="as-sheet-nom-ape">' + esc(ape) + '</span>' : '') + '</h3><p class="as-sheet-sub">' + esc([d?.nivel, d?.paralelo ? 'Paralelo ' + d.paralelo : ''].filter(Boolean).join(' · ') || 'Boletín centralizador') + '</p></div></div><div class="as-sheet-head-actions"><button type="button" class="boletin-sheet-edit-btn" data-boletin-sheet-edit aria-pressed="false" aria-label="Editar notas y promedio" title="Editar notas y promedio">' + icoLapiz + '</button><button type="button" class="as-sheet-close" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div></header><div class="as-sheet-body"><div class="calif-sheet-final-bar ' + estadoCls + '"><div class="boletin-sheet-prom-left"><span>Promedio Final</span><span class="calif-sheet-obs-pill">' + esc(obsTxt) + '</span></div><div class="boletin-sheet-prom-right"><span class="movil-nota-final" data-estado="' + promEst + '">' + esc(promVal) + '</span><input type="number" min="0" max="100" step="1" inputmode="numeric" class="boletin-sheet-prom-input" value="' + esc(promVal === '–' || promVal === '-' ? '' : promVal) + '" placeholder="–" aria-label="Promedio final"></div></div><div class="calif-sheet-dim-box"><div class="calif-sheet-dim-head"><strong>Módulos</strong><span>' + cuantos + '</span></div><div class="calif-sheet-crit-list">' + (modsHtml || '<p class="calif-sheet-sin-crit">Sin módulos registrados</p>') + '</div></div></div>';
    document.body.append(dlg);
    dlg.querySelector('.as-sheet-close').onclick = () => dlg.close();
    dlg.onclose = () => dlg.remove();
    dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
    const syncPromVisual = valTxt => {
      const n = Number(valTxt), est = Number.isFinite(n) && valTxt !== '' && valTxt !== '–' && valTxt !== '-' ? (n >= 51 ? 'aprobado' : 'postergado') : 'pendiente';
      const circ = dlg.querySelector('.boletin-sheet-prom-right .movil-nota-final');
      if (circ) { circ.textContent = valTxt || '–'; circ.dataset.estado = est; }
    };
    const editBtn = dlg.querySelector('[data-boletin-sheet-edit]');
    editBtn.onclick = () => {
      const activo = dlg.classList.toggle('is-editing');
      editBtn.setAttribute('aria-pressed', String(activo));
      if (activo) {
        const activador = origen?.querySelector('thead [data-activar-promedios]');
        if (activador && !origen.classList.contains('boletin-promedios-editables')) activador.click();
        dlg.querySelector('.boletin-sheet-nota-input, .boletin-sheet-prom-input')?.focus();
      }
    };
    dlg.querySelectorAll('.boletin-sheet-nota-input').forEach(inp => {
      const colIdx = Number(inp.dataset.sheetCol);
      inp.onfocus = () => inp.select();
      inp.oninput = () => {
        if (inp.value !== '' && Number.isFinite(Number(inp.value)) && Number(inp.value) >= 0 && Number(inp.value) <= 100) inp.value = Math.round(Number(inp.value));
        const box = inp.closest('.boletin-sheet-val-wrap')?.querySelector('.boletin-sheet-nota-box');
        if (box) box.textContent = inp.value !== '' ? inp.value : '–';
        const mobInp = card.querySelector('.movil-centralizador-nota[data-columna="' + colIdx + '"]');
        const origInp = inputsOrigen[colIdx];
        if (mobInp) {
          mobInp.value = inp.value;
          mobInp.dispatchEvent(new Event('input', { bubbles: true }));
        } else if (origInp) {
          origInp.value = inp.value;
          if (origInp.id.startsWith('cen-input-') && window.editarNotaBoletinMovil) Promise.resolve(window.editarNotaBoletinMovil(origInp, inp.value)).then(() => programar()).catch(e => aviso(e.message));
          else origInp.dispatchEvent(new Event(origInp.hasAttribute('oninput') ? 'input' : 'change', { bubbles: true }));
        }
        requestAnimationFrame(() => {
          const nuevoProm = card.querySelector('[data-valor-promedio], .movil-nota-final')?.textContent?.trim() || '–';
          syncPromVisual(nuevoProm);
          const promInp = dlg.querySelector('.boletin-sheet-prom-input');
          if (promInp && document.activeElement !== promInp) promInp.value = nuevoProm === '–' || nuevoProm === '-' ? '' : nuevoProm;
        });
      };
    });
    const promInp = dlg.querySelector('.boletin-sheet-prom-input');
    if (promInp) {
      promInp.onfocus = () => promInp.select();
      promInp.onchange = promInp.oninput = () => {
        if (promInp.value !== '' && Number.isFinite(Number(promInp.value)) && Number(promInp.value) >= 0 && Number(promInp.value) <= 100) promInp.value = Math.round(Number(promInp.value));
        const origProm = row.querySelector('[data-promedio-boletin]');
        const mobProm = card.querySelector('[data-promedio-boletin]');
        if (origProm) {
          origProm.value = promInp.value;
          origProm.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (mobProm) {
          mobProm.value = promInp.value;
          mobProm.dispatchEvent(new Event('change', { bubbles: true }));
        }
        syncPromVisual(promInp.value !== '' ? promInp.value : '–');
        programar();
      };
    }
    window.mostrarDialogoAcademico ? window.mostrarDialogoAcademico(dlg) : dlg.showModal();
  }
  function boletinMovil(ctx){
    const origen=ctx.root.querySelector('table.cen-digital-table,table.calif-revisar-table-clean');if(!origen)return;
    if(actual.tabla!==origen){
      ctx.root.querySelector('.boletin-tabla-movil')?.remove();
      const heads=[...origen.querySelectorAll('thead th')],prom=heads.findIndex(th=>/^PROMEDIO/i.test(th.textContent.trim())),cuantos=Math.max(0,prom-2);
      const cont=document.createElement('section');cont.className='calif-mobile-grades boletin-tabla-movil';cont.dataset.notasMovilUi='true';
      cont.innerHTML='<div class="as-notas-lista" role="list" aria-label="Boletín centralizador móvil"></div>';
      cont.classList.toggle('boletin-promedios-editables', origen.classList.contains('boletin-promedios-editables'));
      const lista=cont.querySelector('.as-notas-lista'),espejos=[];
      const filasOrigen=[...origen.querySelectorAll('tbody tr')].filter(row=>row.cells.length>prom+1);
      filasOrigen.forEach((row,idx)=>{
        const nomTxt=row.cells[1].textContent.replace(/\s+/g,' ').trim();
        const { pri, ape } = nombreDivididoBoletin(idx, nomTxt);
        const card=document.createElement('article');
        card.className='as-notas-card';
        card.setAttribute('role','listitem');
        card.dataset.filaBoletinMovil=idx;
        const dEst = window.datosEstudianteBoletinMovil?.(idx);
        const dimsHtml=Array.from({length:cuantos},(_,i)=>{
          const full=dEst?.moduloNombres?.[i] || heads[i+2].textContent.replace(/\s+/g,' ').trim();
          const corto='M'+(i+1);
          return '<label class="as-notas-dim" data-mod-col="'+i+'"><span class="as-notas-dim-lbl" data-short="'+corto+'" data-full="'+esc(full)+'"><span class="lbl-txt">'+corto+'</span></span><span class="boletin-mob-slot"></span></label>';
        }).join('');
        card.innerHTML='<div class="as-notas-card-head"><button type="button" class="as-card-num" aria-label="Ver módulos de '+esc(nomTxt)+'">'+esc(row.cells[0].textContent.trim())+'</button><div class="as-notas-identidad" title="'+esc(nomTxt)+'"><strong>'+esc(pri)+'</strong>'+(ape?'<small>'+esc(ape)+'</small>':'')+'</div><div class="movil-observacion"></div><div class="boletin-mob-final"></div></div><div class="as-notas-dims" style="--dims-count:'+Math.max(1,cuantos)+'">'+dimsHtml+'</div>'+(heads.length>prom+2?'<div class="boletin-mob-subido"></div>':'');
        const slots=[...card.querySelectorAll('.boletin-mob-slot')];
        const inputsOrigen=[...row.querySelectorAll('.cen-digital-nota-input:not([data-promedio-boletin])')];
        if(inputsOrigen.length){
          inputsOrigen.forEach((input,i)=>{
            const copia=input.cloneNode();copia.removeAttribute('id');copia.removeAttribute('style');copia.removeAttribute('oninput');
            copia.className='movil-nota movil-centralizador-nota';copia.dataset.columna=i;
            copia.oninput=()=>{
              if(copia.value!==''&&Number.isFinite(Number(copia.value))&&Number(copia.value)>=0&&Number(copia.value)<=100)copia.value=Math.round(Number(copia.value));
              input.value=copia.value;
              if(input.id.startsWith('cen-input-')&&window.editarNotaBoletinMovil)Promise.resolve(window.editarNotaBoletinMovil(input,copia.value)).then(()=>{if(input.isConnected)copia.value=input.value;programar();}).catch(e=>aviso(e.message));
              else input.dispatchEvent(new Event(input.hasAttribute('oninput')?'input':'change',{bubbles:true}));
              copia.value=input.value;programar();
            };
            copia.onfocus=()=>copia.select();
            slots[i]?.replaceWith(copia);
            espejos.push({input,copia});
          });
        }else{
          for(let i=0;i<cuantos;i++){
            const span=document.createElement('span');span.className='boletin-mob-val';span.textContent=row.cells[i+2].textContent.trim();
            slots[i]?.replaceWith(span);
          }
        }
        const celdaPromedio=card.querySelector('.boletin-mob-final');
        celdaPromedio.innerHTML=window.controlPromedioBoletinMovil(idx);
        celdaPromedio.querySelectorAll('.movil-nota-final,.promedio-boletin-num,.cen-promedio-val').forEach(el=>el.classList.add('movil-nota-final'));
        if(!celdaPromedio.querySelector('.movil-nota-final')){const sp=document.createElement('span');sp.className='movil-nota-final';sp.dataset.valorPromedio='';celdaPromedio.prepend(sp);}
        const celdaEstado=card.querySelector('.movil-observacion');
        celdaEstado.dataset.estadoBoletinFila=idx;
        celdaEstado.dataset.estadoBoletinVista=row.cells[prom+1].querySelector('.boletin-estado-control select')?'movil':'';
        celdaEstado.innerHTML=window.estadoCentralizadorMovil(idx,celdaEstado.dataset.estadoBoletinVista==='movil');
        const check=row.cells[prom+2]?.querySelector('input[type=checkbox]');
        if(check){
          const label=document.createElement('label'),copia=check.cloneNode();
          copia.removeAttribute('onchange');copia.removeAttribute('data-subida-course');copia.removeAttribute('data-subida-est');
          copia.onchange=()=>{check.checked=copia.checked;check.dispatchEvent(new Event('change',{bubbles:true}));};
          label.append(copia,' Notas subidas');
          card.querySelector('.boletin-mob-subido').append(label);
        }
        lista.append(card);
      });
      if(!lista.children.length)lista.innerHTML='<div class="criterios-mob-empty"><p>No hay estudiantes en este paralelo.</p></div>';
      const interceptarEstado = e => {
        const ctrl = e.target.closest('.boletin-estado-control');
        if (!ctrl) return;
        const sel = ctrl.querySelector('select');
        if (!sel || sel.disabled) return;
        e.preventDefault();
        abrirSelectorEstadoBoletin(ctrl, sel);
      };
      cont.addEventListener('mousedown', interceptarEstado);
      cont.addEventListener('touchstart', interceptarEstado, { passive: false });
      cont.addEventListener('click',e=>{
        const card=e.target.closest('.as-notas-card');if(!card)return;
        const idx=Number(card.dataset.filaBoletinMovil);
        if(e.target.closest('.as-card-num')){
          abrirFichaBoletinMovil(idx, heads, prom, card, filasOrigen[idx], origen);
          return;
        }
        if(e.target.closest('.as-notas-identidad')){
          const exp=card.classList.toggle('is-expanded');
          card.querySelectorAll('.as-notas-dim-lbl').forEach(lbl=>{const txt=lbl.querySelector('.lbl-txt');if(txt)txt.textContent=exp?lbl.dataset.full:lbl.dataset.short;});
        }
        lista.querySelectorAll('.row-eval-active').forEach(r=>r.classList.remove('row-eval-active'));
        card.classList.add('row-eval-active');
      });
      cont.addEventListener('focusin',e=>{const card=e.target.closest('.as-notas-card');if(card){lista.querySelectorAll('.row-eval-active').forEach(r=>r.classList.remove('row-eval-active'));card.classList.add('row-eval-active');window.asegurarNotaMovil?.(e.target);requestAnimationFrame(()=>window.asegurarNotaMovil?.(e.target));}});
      cont.addEventListener('keydown',e=>{if(!e.target.matches('.movil-centralizador-nota')||!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Enter'].includes(e.key))return;const inputs=[...cont.querySelectorAll('.as-notas-card:not([hidden]) .movil-centralizador-nota')],vertical=['ArrowDown','ArrowUp','Enter'].includes(e.key),grupo=vertical?inputs.filter(i=>i.dataset.columna===e.target.dataset.columna):inputs;const destino=grupo[grupo.indexOf(e.target)+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)];e.preventDefault();if(destino){destino.focus({preventScroll:true});destino.select();window.asegurarNotaMovil?.(destino);}});
      origen.after(cont);actual.tabla=origen;actual.espejos=espejos;actual.prom=prom;actual.cuantos=cuantos;actual.cuerpo=lista;
      marcar(origen,'boletin-tabla-origen-movil');
    }
    actual.espejos.forEach(({input,copia})=>{if(document.activeElement!==copia)copia.value=input.value;copia.readOnly=input.readOnly;copia.disabled=input.disabled;});
    [...origen.querySelectorAll('tbody tr')].filter(row=>row.cells.length>actual.prom+1).forEach((row,i)=>{
      const card=actual.cuerpo.children[i];if(!card||!card.classList.contains('as-notas-card'))return;
      if(card.hidden!==row.hidden)card.hidden=row.hidden;
      const celda=row.cells[actual.prom],circulo=card.querySelector('[data-valor-promedio], .movil-nota-final');
      const valor=celda.querySelector('[data-valor-promedio]')?.textContent??celda.textContent.trim();
      if(circulo){
        if(circulo.textContent!==valor)circulo.textContent=valor;
        const est=Number.isFinite(Number(valor))?(Number(valor)>=51?'aprobado':'postergado'):'pendiente';
        circulo.dataset.estado=est;
        card.dataset.estado=est;
      }
      const obsTxt=(card.querySelector('.movil-observacion .calif-badge-obs')?.textContent||'').trim();
      card.dataset.obs=/RETIRADO|ABANDONO|NO INCORPORADO/i.test(obsTxt)?'retirado':'';
      const campo=card.querySelector('[data-promedio-boletin]');
      if(campo&&document.activeElement!==campo)campo.value=valor==='-'?'':valor;
      if(!row.querySelector('.cen-digital-nota-input:not([data-promedio-boletin])')){
        const vals=card.querySelectorAll('.boletin-mob-val');
        for(let c=0;c<actual.cuantos;c++){const texto=row.cells[c+2].textContent.trim();if(vals[c]&&vals[c].textContent!==texto)vals[c].textContent=texto;}
      }
      const check=row.querySelector('input[type=checkbox]'),copia=card.querySelector('.boletin-mob-subido input[type=checkbox]');if(check&&copia){copia.checked=check.checked;copia.disabled=check.disabled;}
    });
  }
  function posicionarSliderNav(nav, animarDesdePrevio = false) {
    if (!nav || !nav.isConnected) return;
    let bg = nav.querySelector('.cea-nav-bg');
    if (!bg) {
      bg = document.createElement('div');
      bg.className = 'cea-nav-bg';
      bg.setAttribute('aria-hidden', 'true');
      bg.innerHTML = '<div class="cea-nav-notch-track"><span class="cea-nav-wing"></span><svg class="cea-nav-notch" viewBox="0 0 112 58" preserveAspectRatio="none"><path d="M0,0 C22,0 26,30 56,30 C86,30 90,0 112,0 L112,58 L0,58 Z"/></svg><span class="cea-nav-wing"></span></div>';
      nav.prepend(bg);
    }
    let slider = nav.querySelector('.cea-nav-slider');
    if (!slider) {
      slider = document.createElement('span');
      slider.className = 'cea-nav-slider';
      slider.setAttribute('aria-hidden', 'true');
      nav.prepend(slider);
    }
    const activo = nav.querySelector('button[aria-current="page"]');
    if (!activo) { slider.style.opacity = '0'; return; }
    const cx = activo.offsetLeft + activo.offsetWidth / 2;
    const track = bg.querySelector('.cea-nav-notch-track');
    const aplicarPos = pos => {
      slider.style.opacity = '1';
      slider.style.transform = 'translateX(' + (pos - 24).toFixed(1) + 'px)';
      if (track) track.style.transform = 'translateX(' + (pos - 56).toFixed(1) + 'px)';
    };
    const prev = window.__ceaNavPrevX;
    window.__ceaNavPrevX = cx;
    if (animarDesdePrevio && Number.isFinite(prev) && Math.abs(prev - cx) > 1) {
      slider.style.transition = 'none';
      if (track) track.style.transition = 'none';
      aplicarPos(prev);
      void nav.offsetWidth;
      slider.style.transition = '';
      if (track) track.style.transition = '';
    }
    aplicarPos(cx);
  }
  function actualizarNavegacion(ctx) {
    const docente = document.body.classList.contains('docente-panel-active');
    const director = document.body.classList.contains('admin-panel-active');
    let nav = document.getElementById('cea-nav-movil');
    if (!movil() || (!docente && !director)) { nav?.remove(); return; }
    const rutasDocente = {inicio:'inicio', asistencia:'asistencia', subir_notas:'registro', centralizador:'boletin', centralizador_digital:'boletin'};
    const rutasDirector = {inicio_movil:'inicio', asistencia:'asistencia_docente', asistencia_docente:'asistencia_docente', valoracion:'registro', tecnica:'registro', humanistica:'registro', revisar_notas:'boletin', centralizador:'boletin'};
    const claveDir = window._adminTopbarCtx?.subseccion || window._adminTopbarCtx?.seccion || window._subtabAdminCalif;
    const seccion = ctx?.tipo || (docente ? rutasDocente[window._docenteSidebarTab] : rutasDirector[claveDir]) || 'menu';
    const clave = (docente?'docente':'director') + seccion;
    const host = document.getElementById(docente ? 'docente-main-stage' : 'admin-main-stage');
    if (!host) { nav?.remove(); return; }
    const rol = docente ? 'docente' : 'director';
    if (nav?.dataset.rol === rol && nav.parentElement === host) {
      if (nav.dataset.clave !== clave) {
        nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
        nav.querySelector(`[data-destino="${seccion}"]`)?.setAttribute('aria-current','page');
        nav.dataset.clave = clave;
      }
      posicionarSliderNav(nav, false);
      return;
    }
    nav?.remove();
    host.insertAdjacentHTML('beforeend',window.navegacionAcademicaMovil(seccion));
    nav = host.lastElementChild;
    nav.id='cea-nav-movil';
    nav.dataset.clave=clave;
    nav.dataset.rol=rol;
    nav.dataset.notasMovilUi='true';
    requestAnimationFrame(() => posicionarSliderNav(nav, true));
  }

  function actualizar(){
    const ctx=contexto();
    actualizarNavegacion(ctx);
    if(!ctx){document.body.classList.remove('notas-movil-teclado');actual?.ribbon.remove();actual=null;document.querySelector('.notas-movil-pie')?.remove();document.querySelector('.notas-movil-menu')?.close();if(document.body.classList.contains('movil-grados-activos'))document.body.classList.remove('movil-grados-activos');return;}
    if(!document.body.classList.contains('movil-grados-activos'))document.body.classList.add('movil-grados-activos');
    barra(ctx);if(!actual)return;
    document.querySelectorAll('[data-notas-movil-ui] select').forEach(s=>{const fuente=s._fuenteNotasMovil;if(fuente?.isConnected){s.disabled=fuente.disabled;if(s.value!==fuente.value)s.value=fuente.value;}});
    if(ctx.tipo==='boletin'){
      boletinMovil(ctx);
      [...ctx.root.children].filter(el=>el!==actual.ribbon&&el.tagName!=='TEMPLATE'&&!el.matches('[data-resumen-nomina], [data-filtro-vacio]')&&!el.querySelector('table.cen-digital-table,table.calif-revisar-table-clean')).forEach(el=>marcar(el,'notas-movil-origen'));
      const tabla=ctx.root.querySelector('table.cen-digital-table,table.calif-revisar-table-clean');marcar(tabla?.parentElement,'notas-movil-tabla-contenedor');tabla?.parentElement.querySelectorAll(':scope > div:not(.boletin-tabla-movil)').forEach(el=>marcar(el,'notas-movil-origen'));
    }
    window.prepararSelectoresNotasMovil?.();actualizarPie();
    const nota = document.activeElement;
    if (nota?.matches(selectorNotaMovil)) window.asegurarNotaMovil?.(nota);
  }
  function programar(){if(pendiente)return;pendiente=true;requestAnimationFrame(()=>{pendiente=false;actualizar();});}
  function iniciar(){
    new MutationObserver(cambios => {
      if (!movil() || !cambios.some(c => {
        const nodo = c.target.nodeType === 1 ? c.target : c.target.parentElement;
        return nodo && !nodo.closest('[data-notas-movil-ui], .asis');
      })) return;
      programar();
    }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style','hidden','disabled','aria-busy']});
    document.addEventListener('focusin', programar);
    document.addEventListener('focusout', evento => {
      if (evento.target.matches(selectorNotaMovil)) {
        focoNotaReciente = Date.now() + 450;
        setTimeout(programar, 460);
      }
      programar();
    });
    document.addEventListener('input',programar);document.addEventListener('change',programar);window.addEventListener('cea-edicion-academica',programar);window.addEventListener('resize',programar);window.visualViewport?.addEventListener('resize',programar);window.visualViewport?.addEventListener('scroll',programar);programar();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();
