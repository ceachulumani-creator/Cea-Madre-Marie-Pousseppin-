/* Evaluacion opcional por criterios, privada de la cuenta docente. */
(function () {
  'use strict';
  const estados = new Map();
  const precargados = new Map(), consultas = new Map(), cargas = new Map();
  let epocaCache = 0;
  const claveCache = (token,id) => JSON.stringify([token,String(id)]);
  async function consultarCriterios(registro,token){
    const clave=claveCache(token,registro.id);
    if(precargados.has(clave))return structuredClone(precargados.get(clave));
    if(!consultas.has(clave)){
      const epoca=epocaCache;
      const promesa=(async()=>{
        const payload={action:'obtener-criterios-evaluacion',registro,token};
        const respuesta=window.ceaPersistencia?.request?await window.ceaPersistencia.request(payload):await enviarGoogleSheet(payload);
        if(respuesta.status!=='success'||!respuesta.criteriosEvaluacion)throw Error('No se pudieron cargar los criterios. Actualiza la implementación del servidor.');
        if(sesion().token===token&&epoca===epocaCache)precargados.set(clave,structuredClone(respuesta.criteriosEvaluacion));
        return respuesta.criteriosEvaluacion;
      })();
      consultas.set(clave,promesa);promesa.finally(()=>{if(consultas.get(clave)===promesa)consultas.delete(clave);}).catch(()=>{});
    }
    const pendiente=consultas.get(clave),epoca=epocaCache;
    const datos=await pendiente;
    if(epoca!==epocaCache&&sesion().token===token){if(consultas.get(clave)===pendiente)consultas.delete(clave);return consultarCriterios(registro,token);}
    return structuredClone(datos);
  }
  const key = (detalle, criterio) => JSON.stringify([String(detalle), String(criterio)]);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sesion = () => lsGet('cea_session', {}) || {};
  const limites = tipo => tipo === 'tecnica' ? {ser:10,saber:30,decidir:10,proceso:20,producto:20,autoevaluacion:10} : {ser:10,saber:30,hacer:40,decidir:10,autoevaluacion:10};
  const titulo = d => ({ser:'Ser',saber:'Saber',decidir:'Decidir',hacer:'Hacer',proceso:'Hacer · Proceso',producto:'Hacer · Producto',autoevaluacion:'Autoevaluación'}[d]);
  const nombre = d => [d.paterno,d.materno,d.nombres].filter(Boolean).join(' ') || d.nombreCompleto || d.ci || 'Estudiante';
  const valor = v => v == null || v === '' ? '' : Number(v);
  const dimensionesConversion=s=>Object.keys(limites(s.registro.tipo));
  function grupo(s, dimension) { return s.data.criterios.filter(c => c.activo && c.dimension === dimension); }
  function media(s, detalleId, dimension) {
    const criterios=grupo(s,dimension), ns=criterios.map(c=>s.notas.get(key(detalleId,c.id))).filter(v=>v!==''&&v!=null);
    if(!ns.length)return {valor:null,completo:false,cuenta:0,total:criterios.length};
    const promedio=ns.reduce((a,b)=>a+Number(b),0)/ns.length;
    return {valor:Math.round(s.data.sobre100 ? promedio*limites(s.registro.tipo)[dimension]/100 : promedio),completo:ns.length===criterios.length,cuenta:ns.length,total:criterios.length};
  }
  function ajuste(s, detalle, dimension) {
    const anterior=s.data.resultados.find(r=>r.detalleId===String(detalle.id)&&r.dimension===dimension);
    return anterior && String(valor(detalle[dimension]))!==String(valor(anterior.valor));
  }
  function marcar(s, dimension) {
    s.version++; if(dimension)s.tocadas.add(dimension);
    window.registrarCambioCriteriosCalif?.();
    const aviso = s.host.querySelector('[data-estado-criterios]');
    if (aviso) aviso.textContent='Cambios pendientes. Pulsa Guardar en la cabecera para confirmarlos.';
  }
function distribuirCriteriosCEA(nota, maximo, escala, cantidad, semilla) {
  if(!cantidad)return [];
  const unidad=1, tope=Math.round(escala);
  const suma=Math.round(Math.max(0,Math.min(maximo,Math.round(Number(nota))))*escala/maximo*unidad*cantidad);
  const base=Math.floor(suma/cantidad), resto=suma-base*cantidad;
  const valores=Array.from({length:cantidad},(_,i)=>base+(i<resto?1:0));
  let hash=0;for(const c of String(semilla || ''))hash=(hash*31+c.charCodeAt(0))>>>0;
  for(let i=0;i<Math.floor(cantidad/2);i++){
    const j=cantidad-1-i, margen=Math.min(valores[j],tope-valores[i]);
    const amplitud=Math.min(margen,Math.round(tope*0.15));
    const cambio=Math.round(amplitud*(i+1)/(Math.floor(cantidad/2)+1)*(0.5+(hash%6)/10));
    valores[i]+=cambio;valores[j]-=cambio;
  }
  return valores.map(v=>v/unidad);
}

  function bloquearPromedios(s){
    const container=s.host.closest('#docente-planilla-container, #admin-planilla-container');
    container?.querySelectorAll('.calif-input-nota').forEach(input=>{
      if(input.disabled)return;
      const dim=input.dataset.col;
      input.readOnly=!!(s.data.habilitado&&Object.prototype.hasOwnProperty.call(limites(s.registro.tipo),dim)&&!s.editables.has(dim));
    });
    container?.querySelectorAll('.calif-mobile-grades input[data-campo]').forEach(input=>{
      const dim=input.dataset.campo;input.readOnly=!!(s.data.habilitado&&Object.prototype.hasOwnProperty.call(limites(s.registro.tipo),dim)&&!s.editables.has(dim));
    });
  }
  function oficial(s,d,dim,v){
    if(window._registroActivo?.id!==s.registro.id)return;
    const idx=window._detallesActivos?.findIndex(f=>String(f.id)===String(d.id));
    if(idx==null||idx<0)return;
    const input=s.host.closest('#docente-planilla-container, #admin-planilla-container')?.querySelector('.calif-input-nota[data-idx="'+idx+'"][data-col="'+dim+'"]');
    if(input){input.value=v==null?'':v;s.aplicando=true;try{window.alCambiarNota(input,idx,dim);Object.assign(d,window._detallesActivos[idx]);}finally{s.aplicando=false;}}
  }
  function numeral(s,d){
    return Object.keys(limites(s.registro.tipo)).some(dim=>d[dim]!==''&&d[dim]!=null)?d.notaFinal??'-':'-';
  }
  function observacion(s,d,movil=false){
    const idx=s.detalles.findIndex(f=>String(f.id)===String(d.id));
    const html=window.controlObservacionCriteriosCalif?.(d,idx) || esc(d.observacion||'-');
    return movil?html.replaceAll('criterios-opciones-obs-','criterios-movil-opciones-obs-'):html;
  }
  function refrescarFinales(s){
    s.host.querySelectorAll('[data-numeral-detalle]').forEach(el=>{const d=s.detalles.find(f=>String(f.id)===el.dataset.numeralDetalle);if(d){el.textContent=numeral(s,d);if(el.classList.contains('movil-nota-final'))el.dataset.estado=numeral(s,d)==='-'?'pendiente':Number(numeral(s,d))>=51?'aprobado':'postergado';}});
    s.host.querySelectorAll('[data-observacion-detalle]').forEach(el=>{const d=s.detalles.find(f=>String(f.id)===el.dataset.observacionDetalle);if(!d)return;const html=observacion(s,d,!!el.closest('.criterios-final-movil'));if(el.dataset.resultado!==html){el.innerHTML=html;el.dataset.resultado=html;}});
  }
  function registrarAsistenciaDesdeNota(reg, detalle, dimension, pct) {
    if (!reg || !detalle || pct == null || !Number.isFinite(Number(pct))) return;
    const allSync = (typeof window.lsGet === 'function' ? window.lsGet('cea_asistencia_criterio_sync', {}) : null) || {};
    const clave = [reg.areaKey, reg.nivel, reg.moduloCodigo, reg.gestion, reg.semestre, reg.paralelo || 'A'].join('|');
    const sync = allSync[clave];
    if (!sync || sync.dimension !== dimension) return;
    const pend = (typeof window.lsGet === 'function' ? window.lsGet('cea_asistencia_desde_notas', {}) : null) || {};
    pend[clave] = pend[clave] || {};
    const idEst = detalle.matriculaId || detalle.id;
    pend[clave][idEst] = Math.min(100, Math.max(0, Math.round(Number(pct))));
    if (typeof window.lsSet === 'function') window.lsSet('cea_asistencia_desde_notas', pend);
    else localStorage.setItem('cea_asistencia_desde_notas', JSON.stringify(pend));
  }
  function ajustar(s,d,dim,v){
    const cs=grupo(s,dim);if(!s.data.habilitado||!cs.length)return;
    const ns=v===''||v==null?cs.map(()=> ''):distribuirCriteriosCEA(v,limites(s.registro.tipo)[dim],s.data.sobre100?100:limites(s.registro.tipo)[dim],cs.length,String(d.id)+dim);
    cs.forEach((c,i)=>{const k=key(d.id,c.id);s.notas.set(k,ns[i]);s.origenes.set(k,'automatico');});
    if(v!==''&&v!=null)registrarAsistenciaDesdeNota(s.registro,d,dim,Number(v)*100/limites(s.registro.tipo)[dim]);
    s.forzadas.delete(key(d.id,dim));marcar(s,dim);
  }
  function menuPromedio(s,dim,x,y){
    if(!Object.prototype.hasOwnProperty.call(limites(s.registro.tipo),dim))return;
    document.querySelector('.criterios-menu')?.remove();
    const menu=document.createElement('div');menu.className='criterios-menu';menu.setAttribute('role','menu');
    const btn=document.createElement('button');btn.type='button';btn.textContent=s.editables.has(dim)?'Bloquear promedio':'Editar promedio';btn.setAttribute('role','menuitem');
    btn.onclick=()=>{if(s.editables.has(dim))s.editables.delete(dim);else s.editables.add(dim);menu.remove();refrescar(s);bloquearPromedios(s);s.host.querySelector('[data-estado-criterios]').textContent='Edición de promedios de '+titulo(dim)+(s.editables.has(dim)?' habilitada hasta guardar o salir del registro.':' bloqueada.');};
    menu.append(btn);document.body.append(menu);menu.style.left=Math.max(8,Math.min(x,innerWidth-160))+'px';menu.style.top=Math.max(8,Math.min(y,innerHeight-60))+'px';btn.focus();
    const cerrar=e=>{if(!menu.contains(e.target)){menu.remove();document.removeEventListener('pointerdown',cerrar,true);}};
    document.addEventListener('pointerdown',cerrar,true);menu.addEventListener('keydown',e=>{if(e.key==='Escape')menu.remove();});
  }
  function resultado(s, detalle, dimension) {
    const m=media(s,detalle.id,dimension),max=limites(s.registro.tipo)[dimension],editable=s.editables.has(dimension);
    return `<input class="criterio-promedio-input" type="number" inputmode="numeric" min="0" max="${max}" step="1" value="${esc(m.valor??detalle[dimension]??'')}" ${editable?'':'readonly'} data-detalle="${esc(detalle.id)}" data-dimension="${dimension}" title="${esc('Doble clic o doble toque para editar. '+(m.completo?'Promedio completo':'Promedio provisional: faltan criterios')+' · '+m.cuenta+'/'+m.total+' criterios')}" aria-label="Promedio de ${titulo(dimension)}: ${esc(nombre(detalle))}"><small>${grupo(s,dimension).some(c=>s.origenes.get(key(detalle.id,c.id))==='automatico')?'Ajustado automáticamente · ':''}${m.cuenta} de ${m.total} criterios${m.completo?'':' · Provisional'}</small>`;
  }

  function inputNota(s,d,c) {
    const v=s.notas.get(key(d.id,c.id)) ?? '';
    const max=s.data.sobre100?100:limites(s.registro.tipo)[c.dimension];
    const esSello=esCriterioDeSello(s,c);
    const tip=esSello?'Criterio de sellos: edítalo desde la vista de sellos':(s.origenes.get(key(d.id,c.id))==='automatico'?'Ajustado automáticamente desde la nota oficial':'Evaluación manual');
    return `<input type="number" class="criterio-nota" min="0" max="${max}" step="1" inputmode="numeric" enterkeyhint="next" ${esSello?'readonly data-es-sello="true"':''} aria-label="${esc(nombre(d))}: ${esc(c.titulo)}, sobre ${max}" placeholder="—" value="${esc(v)}" title="${tip}" data-origen="${s.origenes.get(key(d.id,c.id)) || 'manual'}" data-detalle="${esc(d.id)}" data-criterio="${esc(c.id)}">`;
  }
  function ajustarTituloCriterio(texto,medidor,ancho,maxLineas){
    let resto=String(texto||'').replace(/\s+/g,' ').trim();const lineas=[];
    while(resto&&lineas.length<maxLineas){
      if(medidor.measureText(resto).width<=ancho){lineas.push(resto);resto='';break;}
      const letras=Array.from(resto);let bajo=1,alto=letras.length;
      while(bajo<alto){const medio=Math.ceil((bajo+alto)/2);if(medidor.measureText(letras.slice(0,medio).join('')).width<=ancho)bajo=medio;else alto=medio-1;}
      let corte=bajo;const espacio=letras.slice(0,corte).lastIndexOf(' ');if(espacio>0&&letras[corte]!==' ')corte=espacio;
      lineas.push(letras.slice(0,corte).join('').trim());resto=letras.slice(corte).join('').trim();
    }
    if(resto){let ultima=lineas.pop()||'';while(ultima&&medidor.measureText(ultima+'...').width>ancho)ultima=Array.from(ultima).slice(0,-1).join('');lineas.push(ultima.trimEnd()+'...');}
    return lineas.length?lineas:[''];
  }
  function anchoNotasCriterio(s,c,ctx){
    const activos=s.data.criterios.filter(x=>x.activo).length;
    const minDigitos=activos<=8?46:activos<=14?40:32;
    const valores=new Set(['100']);
    for(const d of s.detalles){const v=s.notas.get(key(d.id,c.id));if(v!==''&&v!=null)valores.add(String(v));}
    return Math.max(minDigitos,Math.ceil(Math.max(...[...valores].map(v=>ctx.measureText(v).width)))+14);
  }
  function anchoPromedioCriterio(s,dim,ctx){
    const cantidad=grupo(s,dim).length;
    const minimo=cantidad===0?112:cantidad===1?76:cantidad===2?48:28;
    return Math.max(minimo,Math.ceil(Math.max(0,...s.detalles.map(d=>ctx.measureText(String(media(s,d.id,dim).valor??d[dim]??'0')).width)))+12);
  }
  function actualizarAnchosCriterios(s){
    const tabla=s.host.querySelector('.criterios-registro');if(!tabla||!s.medidasColumnas)return;
    const ctx=s.medidorColumnas||(s.medidorColumnas=document.createElement('canvas').getContext('2d'));
    ctx.font='700 '+(parseFloat(getComputedStyle(document.documentElement).fontSize)*.9)+'px '+getComputedStyle(tabla).fontFamily;
    let diferencia=0;
    for(const c of s.data.criterios.filter(c=>c.activo)){
      const info=s.medidasColumnas.get(c.id),col=tabla.querySelector('col[data-criterio-col="'+CSS.escape(c.id)+'"]');if(!info||!col)continue;
      const ancho=Math.max(anchoNotasCriterio(s,c,ctx),info.lineas.length*14+8);
      diferencia+=ancho-info.ancho;info.ancho=ancho;col.style.width=ancho+'px';
    }
    ctx.font='800 '+(parseFloat(getComputedStyle(document.documentElement).fontSize)*.9)+'px '+getComputedStyle(tabla).fontFamily;
    for(const dim of Object.keys(limites(s.registro.tipo))){
      const col=tabla.querySelector('col[data-promedio-col="'+dim+'"]');if(!col)continue;
      const ancho=anchoPromedioCriterio(s,dim,ctx);diferencia+=ancho-parseFloat(col.style.width);col.style.width=ancho+'px';
    }
    if(diferencia)tabla.style.width=(parseFloat(tabla.style.width)+diferencia)+'px';
  }
  function tablaCriterios(s,dimensiones){
    const campos=['paterno','materno','nombres'],etiquetas=['APELLIDO PATERNO','APELLIDO MATERNO','NOMBRES'];
    const base=s.host.closest('#docente-planilla-container, #admin-planilla-container')?.querySelector('.calif-eval-table');
    const fuente=getComputedStyle(base||s.host),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    ctx.font='600 '+fuente.fontSize+' '+fuente.fontFamily;
    const anchos=campos.map((campo,i)=>Math.ceil(Math.max(i===2?78:86,...s.detalles.map(d=>ctx.measureText(String(d[campo]||'')).width+20))));
    ctx.font='700 12px '+fuente.fontFamily;
    const titulos=new Map(s.data.criterios.filter(c=>c.activo).map(c=>[c.id,{lineas:ajustarTituloCriterio(c.titulo,ctx,160,4)}]));
    ctx.font='700 '+(parseFloat(getComputedStyle(document.documentElement).fontSize)*.9)+'px '+fuente.fontFamily;
    for(const c of s.data.criterios.filter(c=>c.activo)){const info=titulos.get(c.id);info.ancho=Math.max(anchoNotasCriterio(s,c,ctx),info.lineas.length*14+8);}
    s.medidasColumnas=titulos;
    ctx.font='800 '+(parseFloat(getComputedStyle(document.documentElement).fontSize)*.9)+'px '+fuente.fontFamily;
    const promedios=new Map(dimensiones.map(dim=>[dim,anchoPromedioCriterio(s,dim,ctx)]));
    const columnasNotas=dimensiones.map(dim=>grupo(s,dim).map(c=>'<col data-criterio-col="'+esc(c.id)+'" style="width:'+titulos.get(c.id).ancho+'px">').join('')+'<col data-promedio-col="'+dim+'" style="width:'+promedios.get(dim)+'px">').join('');
    const anchoNotas=dimensiones.reduce((n,dim)=>n+promedios.get(dim)+grupo(s,dim).reduce((n,c)=>n+titulos.get(c.id).ancho,0),0);
    const hetero=dimensiones.filter(dim=>dim!=='autoevaluacion'),columnasHetero=hetero.reduce((total,dim)=>total+grupo(s,dim).length+1,0),columnasAuto=grupo(s,'autoevaluacion').length+1,columnas=columnasHetero+columnasAuto,ancho=44+anchos.reduce((a,b)=>a+b,0)+anchoNotas+240;
    const estilo='font-size:'+fuente.fontSize+';font-family:'+fuente.fontFamily+';width:'+ancho+'px;--criterios-paterno:'+anchos[0]+'px;--criterios-materno:'+anchos[1]+'px;--criterios-nombres:'+anchos[2]+'px';
    const cabecera=dim=>grupo(s,dim).map(c=>`<th class="criterio-cabecera-vertical" data-criterio-cabecera="${esc(c.id)}" tabindex="0" scope="col" title="Doble clic para editar. Mantén pulsado para mover: ${esc(c.titulo)}"><span class="criterio-titulo-ajustado" aria-label="${esc(c.titulo)}">${titulos.get(c.id).lineas.map(linea=>'<span>'+esc(linea)+'</span>').join(' ')}</span></th>`).join('')+`<th class="criterio-cabecera-vertical criterio-cabecera-promedio" scope="col" data-promedio-dimension="${dim}" tabindex="0" title="Doble clic para editar el promedio"><span class="criterio-titulo-vertical">PROMEDIO (${limites(s.registro.tipo)[dim]})</span></th>`;
    return `<div class="criterios-tabla-wrap calif-table-responsive"><table class="criterios-tabla criterios-registro" style="${esc(estilo)}" aria-label="Registro de evaluación con criterios"><colgroup><col style="width:44px">${anchos.map(a=>'<col style="width:'+a+'px">').join('')}${columnasNotas}<col style="width:80px"><col style="width:160px"></colgroup><thead><tr><th rowspan="3" class="criterios-identidad criterios-numero th-main-cat" scope="col">N°</th><th colspan="3" class="th-main-cat">NÓMINA DE PARTICIPANTES</th><th colspan="${columnasHetero}" class="th-main-cat">HETEROEVALUACIÓN (90 PUNTOS)</th><th colspan="${columnasAuto}" rowspan="2" class="th-main-cat criterios-autoevaluacion">AUTOEVALUACIÓN (10 PUNTOS)<button type="button" data-accion="nuevo" data-dimension="autoevaluacion" aria-label="Añadir criterio de Autoevaluación">+</button></th><th colspan="2" class="th-main-cat">CALIFICACIÓN FINAL</th></tr><tr>${campos.map((campo,i)=>`<th rowspan="2" class="criterios-identidad criterios-${campo} th-sub-cat" scope="col">${etiquetas[i]}</th>`).join('')}${hetero.map(dim=>`<th class="th-dimension" scope="colgroup" colspan="${grupo(s,dim).length+1}">${titulo(dim).toUpperCase()}<span class="calif-th-max">(${limites(s.registro.tipo)[dim]})</span><button type="button" data-accion="nuevo" data-dimension="${dim}" aria-label="Añadir criterio de ${titulo(dim)}">+</button></th>`).join('')}<th rowspan="2" class="th-sub-cat" scope="col">NUMERAL<br>(100)</th><th rowspan="2" class="th-sub-cat" scope="col">OBSERVACIÓN</th></tr><tr>${dimensiones.map(cabecera).join('')}</tr></thead><tbody>${s.detalles.map((d,i)=>`<tr data-fila-criterios="${esc(d.id)}" class="${s.filaActiva===String(d.id)?'criterio-fila-activa':''}"><td class="criterios-identidad criterios-numero">${i+1}</td>${campos.map(campo=>`<td class="criterios-identidad criterios-${campo}" title="${esc(d[campo]||'')}">${esc(d[campo]||'')}</td>`).join('')}${dimensiones.map(dim=>grupo(s,dim).map(c=>`<td class="criterio-nota-celda">${inputNota(s,d,c)}</td>`).join('')+`<td class="criterio-promedio" data-preview="${esc(key(d.id,dim))}">${resultado(s,d,dim)}</td>`).join('')}<td class="criterios-numeral" data-numeral-detalle="${esc(d.id)}">${esc(numeral(s,d))}</td><td class="criterios-observacion" data-observacion-detalle="${esc(d.id)}">${observacion(s,d)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function formatearCriterioMovil(txt){
    const limpio=String(txt||'').trim();
    if(!limpio)return '';
    return limpio.split(/(\s+)/).map((tok,idx)=>{
      if(!tok||/^\s+$/.test(tok))return tok;
      if(idx===0)return tok.charAt(0).toUpperCase()+tok.slice(1).toLowerCase();
      if(tok===tok.toUpperCase()&&/[A-ZÁÉÍÓÚÑÜ]/.test(tok))return tok;
      return tok.toLowerCase();
    }).join('');
  }
  function actualizarResaltadoTablaMovil(s,tbl){
    if(!tbl)return;
    const col=s.movilTablaCol||'';
    const row=s.movilTablaRow||'';
    tbl.querySelectorAll('th[data-movil-col-key]').forEach(th=>{
      th.classList.toggle('is-col-active',Boolean(col)&&th.dataset.movilColKey===col);
    });
    tbl.querySelectorAll('td[data-movil-col-key]').forEach(td=>{
      td.classList.toggle('is-col-active',Boolean(col)&&td.dataset.movilColKey===col);
    });
    tbl.querySelectorAll('tbody tr[data-fila-criterios]').forEach(tr=>{
      tr.classList.toggle('is-row-active',Boolean(row)&&tr.dataset.filaCriterios===row);
    });
  }
  function abrirEditorSelloEnTabla(s,d,crit){
    if(!d||!crit)return;
    document.querySelector('dialog.criterios-mob-sello-tbl-dlg')?.remove();
    const store=sellosLeerStore();
    const seal=sellosParaCriterio(store,s,crit,true);
    const maxEscala=s.data.sobre100?100:limites(s.registro.tipo)[crit.dimension];
    const curRaw=sellosLeerConteo(store,seal.id,d,s.registro);
    const curMax=sellosMaximo(store,seal);
    const isAuto=Boolean(seal.autoMax);
    const dlg=document.createElement('dialog');
    dlg.className='criterios-mob-final-dlg criterios-mob-sello-tbl-dlg';
    dlg.innerHTML=`<form method="dialog" class="cmf-card">
      <div class="cmf-head">
        <h3>Editar sellos</h3>
        <button type="button" class="cmf-close" aria-label="Cerrar">×</button>
      </div>
      <p class="cmf-name">${esc(nombre(d))}</p>
      <p class="cmf-hint">${esc(formatearCriterioMovil(crit.titulo))} · ${esc(titulo(crit.dimension).toUpperCase())}</p>
      <div class="cmst-grid">
        <div class="cmst-box">
          <span class="cmst-lbl">SELLOS</span>
          <div class="cmst-stepper">
            <button type="button" class="cmst-step" data-cmst-dec aria-label="Restar sello">−</button>
            <input type="number" class="cmst-inp" data-cmst-count min="0" step="1" inputmode="numeric" value="${esc(curRaw)}" placeholder="0" />
            <button type="button" class="cmst-step" data-cmst-inc aria-label="Sumar sello">+</button>
          </div>
        </div>
        <div class="cmst-box">
          <span class="cmst-lbl">META / TOPE</span>
          <input type="number" class="cmst-inp" data-cmst-max min="1" step="1" inputmode="numeric" value="${curMax}" ${isAuto?'readonly':''} />
        </div>
        <div class="cmst-box cmst-box-score">
          <span class="cmst-lbl">PUNTAJE</span>
          <strong class="cmst-score" data-cmst-score>— / ${maxEscala}</strong>
        </div>
      </div>
      <label class="cmst-auto-row">
        <span>Tope automático (AUTO-MAX)</span>
        <input type="checkbox" data-cmst-auto ${isAuto?'checked':''} />
      </label>
      <div class="cmf-actions">
        <button type="button" class="cmf-btn cmf-cancel">Cancelar</button>
        <button type="submit" class="cmf-btn cmf-save">Guardar</button>
      </div>
    </form>`;
    document.body.append(dlg);
    const inpCount=dlg.querySelector('[data-cmst-count]');
    const inpMax=dlg.querySelector('[data-cmst-max]');
    const chkAuto=dlg.querySelector('[data-cmst-auto]');
    const elScore=dlg.querySelector('[data-cmst-score]');
    const actualizarPreview=()=>{
      const raw=String(inpCount.value??'').trim();
      if(raw===''){
        elScore.textContent=`— / ${maxEscala}`;
        return;
      }
      const cVal=Math.max(0,Math.round(Number(raw)||0));
      let mVal=Math.max(1,Math.round(Number(inpMax.value)||1));
      if(chkAuto.checked){
        const map=store.counts?.[seal.id]||{};
        const sk=sellosStudentKey(d);
        let maxOtro=0;
        for(const [k,v] of Object.entries(map)){
          if(k!==sk&&Number.isFinite(Number(v)))maxOtro=Math.max(maxOtro,Number(v));
        }
        mVal=Math.max(1,maxOtro,cVal);
        inpMax.value=String(mVal);
      }
      const pct=Math.min(100,Math.round((cVal/mVal)*100));
      const pts=Math.round((pct*maxEscala)/100);
      elScore.textContent=`${pts} / ${maxEscala}`;
    };
    actualizarPreview();
    inpCount.addEventListener('input',actualizarPreview);
    inpMax.addEventListener('input',actualizarPreview);
    chkAuto.addEventListener('change',()=>{
      inpMax.readOnly=chkAuto.checked;
      actualizarPreview();
    });
    dlg.querySelector('[data-cmst-dec]').onclick=()=>{
      const v=Math.max(0,(Number(inpCount.value)||0)-1);
      inpCount.value=String(v);
      actualizarPreview();
    };
    dlg.querySelector('[data-cmst-inc]').onclick=()=>{
      const v=Math.max(0,(Number(inpCount.value)||0)+1);
      inpCount.value=String(v);
      actualizarPreview();
    };
    const cerrar=()=>dlg.close();
    dlg.querySelector('.cmf-close').onclick=cerrar;
    dlg.querySelector('.cmf-cancel').onclick=cerrar;
    dlg.onclick=ev=>{if(ev.target===dlg)cerrar();};
    dlg.addEventListener('close',()=>dlg.remove());
    dlg.querySelector('form').onsubmit=ev=>{
      ev.preventDefault();
      const nextStore=sellosLeerStore();
      const nextSeal=sellosParaCriterio(nextStore,s,crit,true);
      const item=nextStore.evaluations.find(e=>e.id===nextSeal.id);
      if(item){
        item.autoMax=chkAuto.checked;
        if(!chkAuto.checked)item.maxSeals=Math.max(1,Math.round(Number(inpMax.value)||10));
      }
      if(!nextStore.counts[nextSeal.id])nextStore.counts[nextSeal.id]={};
      const sk=sellosStudentKey(d);
      const raw=String(inpCount.value??'').trim();
      if(raw==='')delete nextStore.counts[nextSeal.id][sk];
      else nextStore.counts[nextSeal.id][sk]=Math.max(0,Math.round(Number(raw)||0));
      sellosGuardarStore(nextStore);
      sellosSincronizarACriterio(s,crit,item||nextSeal,nextStore);
      s.host.querySelectorAll('.criterio-nota').forEach(i=>{
        const k=key(i.dataset.detalle,i.dataset.criterio);
        i.value=s.notas.get(k)??'';
        i.dataset.origen=s.origenes.get(k)||'manual';
      });
      s.host.querySelectorAll('[data-preview]').forEach(el=>{
        const [id,dimension]=JSON.parse(el.dataset.preview);
        const det=s.detalles.find(x=>String(x.id)===id);
        if(det)el.innerHTML=resultado(s,det,dimension);
      });
      refrescarFinales(s);
      actualizarAnchosCriterios(s);
      if(typeof sellosToast==='function')sellosToast('Sellos actualizados.');
      cerrar();
    };
    if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');
    setTimeout(()=>{inpCount.focus();try{inpCount.select();}catch(_){}},30);
  }
  function abrirEditorNotaFinalMovil(s,d){
    if(!d)return;
    document.querySelector('dialog.criterios-mob-final-dlg')?.remove();
    const actualRaw=numeral(s,d);
    const actualVal=actualRaw==='-'?'':actualRaw;
    const dlg=document.createElement('dialog');
    dlg.className='criterios-mob-final-dlg';
    dlg.innerHTML=`<form method="dialog" class="cmf-card">
      <div class="cmf-head">
        <h3>Editar nota final</h3>
        <button type="button" class="cmf-close" aria-label="Cerrar">×</button>
      </div>
      <p class="cmf-name">${esc(nombre(d))}</p>
      <p class="cmf-hint">Al guardar, las dimensiones y criterios se rellenarán automáticamente para alcanzar esta nota final (0–100).</p>
      <input type="number" class="cmf-input" min="0" max="100" step="1" inputmode="numeric" value="${esc(actualVal)}" placeholder="0 - 100" />
      <div class="cmf-actions">
        <button type="button" class="cmf-btn cmf-cancel">Cancelar</button>
        <button type="submit" class="cmf-btn cmf-save">Aplicar</button>
      </div>
    </form>`;
    document.body.append(dlg);
    const inp=dlg.querySelector('.cmf-input');
    const cerrar=()=>dlg.close();
    dlg.querySelector('.cmf-close').onclick=cerrar;
    dlg.querySelector('.cmf-cancel').onclick=cerrar;
    dlg.onclick=ev=>{if(ev.target===dlg)cerrar();};
    dlg.addEventListener('close',()=>dlg.remove());
    dlg.querySelector('form').onsubmit=ev=>{
      ev.preventDefault();
      const raw=String(inp.value??'').trim();
      if(raw===''){
        const dims=Object.keys(limites(s.registro.tipo));
        dims.forEach(dim=>{oficial(s,d,dim,'');ajustar(s,d,dim,'');});
      }else{
        const target=Math.max(0,Math.min(100,Math.round(Number(raw))));
        if(!Number.isFinite(target))return;
        const lims=limites(s.registro.tipo);
        const dims=Object.keys(lims);
        const totalMax=dims.reduce((acc,k)=>acc+lims[k],0)||100;
        const vals=dims.map(dim=>({dim,max:lims[dim],val:Math.max(0,Math.min(lims[dim],Math.round(target*lims[dim]/totalMax)))}));
        let diff=target-vals.reduce((acc,x)=>acc+x.val,0);
        const orden=[...vals].sort((a,b)=>b.max-a.max);
        let guard=0;
        while(diff!==0&&guard++<200){
          let moved=false;
          for(const item of orden){
            if(diff>0&&item.val<item.max){item.val++;diff--;moved=true;if(!diff)break;}
            if(diff<0&&item.val>0){item.val--;diff++;moved=true;if(!diff)break;}
          }
          if(!moved)break;
        }
        vals.forEach(({dim,val})=>{oficial(s,d,dim,val);ajustar(s,d,dim,val);});
      }
      s.host.querySelectorAll('[data-preview]').forEach(el=>{
        const [id,dimension]=JSON.parse(el.dataset.preview);
        const det=s.detalles.find(x=>String(x.id)===id);
        if(det)el.innerHTML=resultado(s,det,dimension);
      });
      s.host.querySelectorAll('.criterio-nota').forEach(i=>{
        const k=key(i.dataset.detalle,i.dataset.criterio);
        i.value=s.notas.get(k)??'';
        i.dataset.origen=s.origenes.get(k)||'manual';
      });
      refrescarFinales(s);
      actualizarAnchosCriterios(s);
      if(typeof sellosToast==='function')sellosToast('Nota final aplicada y criterios rellenados.');
      cerrar();
    };
    if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');
    setTimeout(()=>{inp.focus();try{inp.select();}catch(_){}},30);
  }
  function activarEdicionTablaMovil(s,inp){
    if(!inp||inp.hasAttribute('data-es-sello'))return;
    const tbl=inp.closest('.movil-planilla');
    const tr=inp.closest('tr[data-fila-criterios]');
    const td=inp.closest('td[data-movil-col-key]');
    if(tr)s.movilTablaRow=tr.dataset.filaCriterios;
    if(td)s.movilTablaCol=td.dataset.movilColKey;
    actualizarResaltadoTablaMovil(s,tbl);
    const estabaRo=inp.hasAttribute('readonly')||inp.readOnly;
    s.desbloqueandoCeldaMovil=true;
    inp.readOnly=false;
    inp.removeAttribute('readonly');
    if(estabaRo&&document.activeElement===inp){
      inp.blur();
    }
    inp.focus();
    s.desbloqueandoCeldaMovil=false;
    try{inp.select();}catch(_){}
  }
  function renderSelloCeldaInline(s,d,c){
    const store=sellosLeerStore();
    const seal=sellosParaCriterio(store,s,c,true);
    const cur=sellosLeerConteo(store,seal.id,d,s.registro);
    const mx=sellosMaximo(store,seal);
    const pct=sellosPorcentaje(store,seal,d,s.registro);
    const pctTxt=pct==null?'—%':pct+'%';
    return `<div class="cmst-inline" data-cmst-inline data-detalle="${esc(d.id)}" data-criterio="${esc(c.id)}"><input type="number" min="0" step="1" inputmode="numeric" enterkeyhint="next" class="cmst-inline-inp" data-cmst-inline-inp data-detalle="${esc(d.id)}" data-criterio="${esc(c.id)}" value="${esc(cur)}" placeholder="0" aria-label="Sellos de ${esc(nombre(d))}" /><span class="cmst-inline-meta">/${mx}</span><span class="cmst-inline-bot" data-cmst-inline-info>${pctTxt}</span></div>`;
  }
  function inputNotaTablaMovil(s,d,c){
    if(esCriterioDeSello(s,c)&&s.movilTablaSelloEditCol===String(c.id)){
      return renderSelloCeldaInline(s,d,c);
    }
    const raw=inputNota(s,d,c);
    if(esCriterioDeSello(s,c))return raw;
    return raw.replace('<input type="number" class="criterio-nota"','<input type="number" class="criterio-nota" data-movil-tbl-inp="1"');
  }
  function tablaCriteriosMovil(s,dimensiones){
    const cs=dim=>grupo(s,dim);
    const tone=idx=>idx%2===0?'a':'b';
    const tieneSoloCol=dimensiones.some(dim=>cs(dim).length===0);
    const colAct=s.movilTablaCol||'';
    const rowAct=s.movilTablaRow||'';
    const selloEditCol=s.movilTablaSelloEditCol||'';
    const colWidth=c=>(esCriterioDeSello(s,c)&&selloEditCol===String(c.id))?150:38;
    const colsHtml=dimensiones.map(dim=>cs(dim).map(c=>'<col style="width:'+colWidth(c)+'px">').join('')+'<col style="width:38px">').join('');
    const notasAncho=dimensiones.reduce((n,dim)=>n+cs(dim).reduce((a,c)=>a+colWidth(c),0)+38,0);
    const ancho=174+notasAncho+144+44;
    return '<div class="criterios-tabla-wrap movil-planilla-scroll" tabindex="0" aria-label="Notas de estudiantes; desliza horizontalmente"><table class="criterios-tabla criterios-registro movil-planilla'+(tieneSoloCol?' has-solo-dim':'')+'" style="width:'+ancho+'px" aria-label="Registro móvil con criterios"><colgroup><col style="width:46px"><col style="width:128px">'+colsHtml+'<col style="width:144px"><col style="width:44px"></colgroup><thead><tr><th rowspan="2" class="criterios-identidad movil-numero">N°</th><th rowspan="2" class="criterios-identidad movil-nombre">Estudiantes</th>'+dimensiones.map((dim,di)=>{const solo=cs(dim).length===0;const label=solo?titulo(dim).toUpperCase():titulo(dim).toUpperCase()+' ('+limites(s.registro.tipo)[dim]+')';return '<th class="movil-grupo" data-dim-tone="'+tone(di)+'"'+(solo?' data-solo-col="true"':'')+' data-accion="nuevo" data-dimension="'+dim+'" role="button" tabindex="0" aria-label="Añadir criterio de '+titulo(dim)+'" colspan="'+(cs(dim).length+1)+'"><span class="movil-grupo-inner"><span>'+label+'</span><span class="movil-grupo-plus" aria-hidden="true">+</span></span></th>';}).join('')+'<th rowspan="2" class="movil-observacion">OBSERVACIÓN</th><th rowspan="2" class="movil-final"><span>Nota final</span></th></tr><tr>'+dimensiones.map((dim,di)=>cs(dim).map(c=>{const exp=esCriterioDeSello(s,c)&&selloEditCol===String(c.id);return '<th class="movil-criterio'+(colAct===String(c.id)?' is-col-active':'')+(exp?' is-sello-expanded':'')+'" data-dim-tone="'+tone(di)+'" data-movil-col-key="'+esc(c.id)+'" data-criterio-cabecera="'+esc(c.id)+'" tabindex="0" title="'+esc(c.titulo)+'"><span>'+esc(formatearCriterioMovil(c.titulo))+'</span></th>';}).join('')+'<th class="movil-promedio'+(colAct==='prom:'+dim?' is-col-active':'')+'" data-dim-tone="'+tone(di)+'" data-movil-col-key="prom:'+dim+'" data-promedio-dimension="'+dim+'" tabindex="0"><span>Total '+titulo(dim)+' ('+limites(s.registro.tipo)[dim]+')</span></th>').join('')+'</tr></thead><tbody>'+s.detalles.map((d,i)=>{const ap=[d.paterno,d.materno].filter(Boolean).join(' '),nom=esc(nombre(d)),estadoNum=numeral(s,d)==='-'?'pendiente':Number(numeral(s,d))>=51?'aprobado':'postergado';const esFila=rowAct===String(d.id);return '<tr data-fila-criterios="'+esc(d.id)+'" class="'+(s.filaActiva===String(d.id)?'criterio-fila-activa':'')+(esFila?' is-row-active':'')+'"><td class="criterios-identidad movil-numero"><button type="button" class="as-card-num" aria-label="Ver calificaciones de '+nom+'">'+(i+1)+'</button></td><td class="criterios-identidad movil-nombre" title="'+nom+'"><strong>'+esc(d.nombres||ap||nombre(d))+'</strong>'+(d.nombres&&ap?'<small>'+esc(ap)+'</small>':'')+'</td>'+dimensiones.map((dim,di)=>cs(dim).map(c=>{const isS=esCriterioDeSello(s,c);const exp=isS&&selloEditCol===String(c.id);return '<td class="criterio-nota-celda'+(colAct===String(c.id)?' is-col-active':'')+(exp?' is-sello-expanded':'')+'" data-dim-tone="'+tone(di)+'" data-movil-col-key="'+esc(c.id)+'"'+(isS?' data-es-sello-celda="true"':'')+'>'+inputNotaTablaMovil(s,d,c)+'</td>';}).join('')+'<td class="criterio-promedio movil-promedio'+(colAct==='prom:'+dim?' is-col-active':'')+'" data-dim-tone="'+tone(di)+'" data-movil-col-key="prom:'+dim+'" data-preview="'+esc(key(d.id,dim))+'">'+resultado(s,d,dim)+'</td>').join('')+'<td class="criterios-observacion movil-observacion" data-observacion-detalle="'+esc(d.id)+'">'+observacion(s,d)+'</td><td class="movil-final"><span class="movil-nota-final" data-numeral-detalle="'+esc(d.id)+'" data-estado="'+estadoNum+'">'+esc(numeral(s,d))+'</span></td></tr>';}).join('')+'</tbody></table></div>';
  }
  function asegurarClipCriterios() {
    if (document.getElementById('svg-clip-criterios')) return;
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.id = 'svg-clip-criterios';
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.cssText = 'position:absolute;pointer-events:none;';
    svg.innerHTML = `<defs>
      <clipPath id="critClipBack_dim" clipPathUnits="objectBoundingBox"><path id="critRutaBack_dim" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      <clipPath id="critClipMid_dim" clipPathUnits="objectBoundingBox"><path id="critRutaMid_dim" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      <clipPath id="critClipFront_dim" clipPathUnits="objectBoundingBox"><path id="critRutaFront_dim" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      <clipPath id="critClipBack_crit" clipPathUnits="objectBoundingBox"><path id="critRutaBack_crit" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      <clipPath id="critClipMid_crit" clipPathUnits="objectBoundingBox"><path id="critRutaMid_crit" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
      <clipPath id="critClipFront_crit" clipPathUnits="objectBoundingBox"><path id="critRutaFront_crit" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>
    </defs>`;
    document.body.append(svg);
  }
  const fluidoCrit = { dimActual: 0, dimObj: 0, critActual: 0, critObj: 0, fase: 3.2, raf: 0, lastTs: 0 };
  function lanzarBurbujasCrit(selector, pct, cantidad) {
    if (pct <= 2) return;
    const btn = document.querySelector(selector);
    if (!btn || !btn.offsetWidth) return;
    const maxFill = Math.max(8, Math.min(96, pct * 0.96));
    const maxRise = Math.max(18, (btn.offsetHeight || 40) - 8);
    for (let i = 0; i < cantidad; i++) {
      const b = document.createElement('span');
      b.className = 'soda-bubble-5';
      const size = 3 + Math.random() * 3.2;
      const dur = 1.05 + Math.random() * 0.6;
      b.style.width = size.toFixed(1) + 'px';
      b.style.height = size.toFixed(1) + 'px';
      b.style.left = (2 + Math.random() * (maxFill - 3)).toFixed(1) + '%';
      b.style.setProperty('--drift', ((Math.random() - 0.5) * 12).toFixed(1) + 'px');
      b.style.setProperty('--rise', maxRise + 'px');
      b.style.setProperty('--dur', dur.toFixed(2) + 's');
      b.style.animationDelay = (Math.random() * 0.3).toFixed(2) + 's';
      btn.appendChild(b);
      setTimeout(() => b.remove(), (dur + 0.4) * 1000);
    }
  }
  function frenteXCrit(p, y, env, kAncho, kAlto, layerType, fase) {
    const isBack = layerType === 'Back', isMid = layerType === 'Mid';
    const layerLead = (isBack ? 0.075 : isMid ? 0.038 : 0) * env * kAncho;
    const f = fase + (isBack ? 2.1 : isMid ? 1.05 : 0);
    const uprightSlope = (y - 0.5) * 0.09 * env * kAncho;
    const balancedGravity = (Math.pow(y, 1.45) - 0.42) * 0.09 * env * kAncho;
    const topTrickle = 0.018 * Math.pow(1 - y, 1.65) * kAncho;
    const deepWave = (Math.sin(y * Math.PI * 2.2 * kAlto + f * 0.90) * 0.022 + Math.cos(y * Math.PI * 3.8 * kAlto - f * 0.58) * 0.009) * env * kAncho;
    return p + layerLead + uprightSlope + balancedGravity + (isBack ? 0 : topTrickle) + deepWave;
  }
  function pintarRutaFluido(sufijo, p, pillSelector) {
    const rF = document.getElementById('critRutaFront_' + sufijo);
    const rM = document.getElementById('critRutaMid_' + sufijo);
    const rB = document.getElementById('critRutaBack_' + sufijo);
    if (!rF || !rM || !rB) return;
    if (p <= 0.001) {
      const empty = 'M 0,0 L 0,0 L 0,1 L 0,1 Z';
      rF.setAttribute('d', empty); rM.setAttribute('d', empty); rB.setAttribute('d', empty);
      return;
    }
    if (p >= 0.999) {
      const full = 'M 0,0 L 1,0 L 1,1 L 0,1 Z';
      rF.setAttribute('d', full); rM.setAttribute('d', full); rB.setAttribute('d', full);
      return;
    }
    const pill = document.querySelector(pillSelector);
    const wReal = pill?.offsetWidth || 240, hReal = pill?.offsetHeight || 40;
    const kAncho = Math.max(0.30, Math.min(1.25, 320 / wReal));
    const kAlto = Math.max(0.65, Math.min(1.45, hReal / 68));
    const env = Math.sin(p * Math.PI);
    let dF = 'M 0,0 ', dM = 'M 0,0 ', dB = 'M 0,0 ';
    for (let i = 0; i <= 24; i++) {
      const y = i / 24;
      dF += 'L ' + Math.max(0, Math.min(1, frenteXCrit(p, y, env, kAncho, kAlto, 'Front', fluidoCrit.fase))).toFixed(4) + ',' + y.toFixed(4) + ' ';
      dM += 'L ' + Math.max(0, Math.min(1, frenteXCrit(p, y, env, kAncho, kAlto, 'Mid', fluidoCrit.fase))).toFixed(4) + ',' + y.toFixed(4) + ' ';
      dB += 'L ' + Math.max(0, Math.min(1, frenteXCrit(p, y, env, kAncho, kAlto, 'Back', fluidoCrit.fase))).toFixed(4) + ',' + y.toFixed(4) + ' ';
    }
    rF.setAttribute('d', dF + 'L 0,1 Z');
    rM.setAttribute('d', dM + 'L 0,1 Z');
    rB.setAttribute('d', dB + 'L 0,1 Z');
  }
  function animarFluidoCriterios(ts = performance.now()) {
    const shell = document.querySelector('.criterios-mob-shell');
    if (!shell || !shell.isConnected) {
      fluidoCrit.raf = 0; fluidoCrit.lastTs = 0;
      return;
    }
    const dt = fluidoCrit.lastTs ? Math.min(0.05, Math.max(0.001, (ts - fluidoCrit.lastTs) / 1000)) : 0.016;
    fluidoCrit.lastTs = ts;
    fluidoCrit.dimActual += (fluidoCrit.dimObj - fluidoCrit.dimActual) * (1 - Math.exp(-3.6 * dt));
    fluidoCrit.critActual += (fluidoCrit.critObj - fluidoCrit.critActual) * (1 - Math.exp(-3.6 * dt));
    fluidoCrit.fase += dt * 1.15;
    pintarRutaFluido('dim', fluidoCrit.dimActual, '.criterios-mob-pill[data-mob-abrir="dimension"]');
    pintarRutaFluido('crit', fluidoCrit.critActual, '.criterios-mob-pill[data-mob-abrir="criterio"]');
    fluidoCrit.raf = requestAnimationFrame(animarFluidoCriterios);
  }
  function actualizarFluidoCriterios(dimPct, critPct) {
    asegurarClipCriterios();
    const nDim = Math.max(0, Math.min(1, (dimPct || 0) / 100));
    const nCrit = Math.max(0, Math.min(1, (critPct || 0) / 100));
    if (nDim > fluidoCrit.dimObj + 0.005) lanzarBurbujasCrit('.criterios-mob-pill[data-mob-abrir="dimension"]', dimPct, 8);
    if (nCrit > fluidoCrit.critObj + 0.005) lanzarBurbujasCrit('.criterios-mob-pill[data-mob-abrir="criterio"]', critPct, 8);
    fluidoCrit.dimObj = nDim;
    fluidoCrit.critObj = nCrit;
    if (!fluidoCrit.raf) fluidoCrit.raf = requestAnimationFrame(animarFluidoCriterios);
  }
  function capaLiquidaHTML(sufijo, contenidoHtml) {
    return `<span class="capa-texto">${contenidoHtml}</span>
      <span class="capa-liquida-back-5" style="clip-path:url(#critClipBack_${sufijo});-webkit-clip-path:url(#critClipBack_${sufijo});" aria-hidden="true"></span>
      <span class="capa-liquida-mid-5" style="clip-path:url(#critClipMid_${sufijo});-webkit-clip-path:url(#critClipMid_${sufijo});" aria-hidden="true"><span class="capa-texto texto-blanco">${contenidoHtml}</span></span>
      <span class="capa-liquida-front-5" style="clip-path:url(#critClipFront_${sufijo});-webkit-clip-path:url(#critClipFront_${sufijo});" aria-hidden="true"><span class="capa-texto texto-blanco">${contenidoHtml}</span></span>`;
  }
  function valorBaseMovil(s, d, crit, dimMax) {
    if (crit) {
      const v = s.notas.get(key(d.id, crit.id));
      if (v === '' || v == null) return null;
      return s.data.sobre100 ? Number(v) : (Number(v) * 100 / dimMax);
    }
    const m = media(s, d.id, s.dimension);
    const val = m.valor ?? (d[s.dimension] !== '' && d[s.dimension] != null ? Number(d[s.dimension]) : null);
    return val == null ? null : (val * 100 / dimMax);
  }
  function categoriaCriterioMovil(s, d, crit, dimMax) {
    const pct = valorBaseMovil(s, d, crit, dimMax);
    if (pct == null) return 'pendiente';
    if (pct < 51) return 'bajo';
    if (pct >= 90) return 'destacado';
    return 'aprobado';
  }
  function notaColorMovil(s, d, crit, dimMax) {
    const pct = valorBaseMovil(s, d, crit, dimMax);
    if (pct == null) return '';
    if (pct < 51) return 'rojo';
    if (pct <= 61) return 'celeste';
    return 'verde';
  }
  function porcentajeDimensionMovil(s, dim) {
    const cs = grupo(s, dim), total = s.detalles.length || 0;
    if (!cs.length || !total) return 0;
    let llenas = 0;
    for (const c of cs) {
      for (const d of s.detalles) {
        const v = s.notas.get(key(d.id, c.id));
        if (v !== '' && v != null) llenas++;
      }
    }
    return Math.round((llenas / (cs.length * total)) * 100);
  }
  function metricasMovilCriterios(s) {
    const dimMax = limites(s.registro.tipo)[s.dimension];
    const critList = grupo(s, s.dimension);
    const crit = critList.find(c => c.id === s.criterioId) || critList[0] || null;
    if (crit) s.criterioId = crit.id; else s.criterioId = null;
    const total = s.detalles.length || 0;
    const critEval = (crit && total) ? s.detalles.filter(d => { const v = s.notas.get(key(d.id, crit.id)); return v !== '' && v != null; }).length : 0;
    const conteos = { bajo: 0, aprobado: 0, destacado: 0, pendiente: 0 };
    for (const d of s.detalles) conteos[categoriaCriterioMovil(s, d, crit, dimMax)]++;
    return {
      dimMax, critList, crit,
      dimFill: porcentajeDimensionMovil(s, s.dimension),
      critFill: total ? Math.round((critEval / total) * 100) : 0,
      conteos
    };
  }
  function estudiantesVisiblesMovil(s, crit, dimMax) {
    const q = String(s.movilBusqueda || '').trim().toLowerCase();
    const filtro = s.movilFiltro || 'todos';
    return s.detalles.filter(d => {
      if (q) {
        const txt = (nombre(d) + ' ' + (d.ci || '')).toLowerCase();
        if (!txt.includes(q)) return false;
      }
      if (filtro !== 'todos' && categoriaCriterioMovil(s, d, crit, dimMax) !== filtro) return false;
      return true;
    });
  }
  function claveNotasRapidas(s, dimMax) {
    return 'cea_notas_rapidas_v2_' + (s.data.sobre100 ? '100' : String(dimMax));
  }
  function notasRapidasMovil(s, dimMax) {
    const maxNota = s.data.sobre100 ? 100 : dimMax;
    const defaults = s.data.sobre100
      ? [40, 51, 65, 77]
      : [Math.round(maxNota * 0.4), Math.round(maxNota * 0.51), Math.round(maxNota * 0.65), Math.round(maxNota * 0.77)];
    try {
      const saved = JSON.parse(localStorage.getItem(claveNotasRapidas(s, dimMax)) || 'null');
      if (Array.isArray(saved) && saved.length === 4 && saved.every(n => Number.isFinite(Number(n)) && n >= 0 && n <= maxNota)) {
        return saved.map(n => Math.round(Number(n)));
      }
    } catch (_) {}
    return defaults;
  }
  function editarNotaRapidaMovil(s, idx, dimMax) {
    const maxNota = s.data.sobre100 ? 100 : dimMax;
    const actuales = notasRapidasMovil(s, dimMax);
    document.querySelector('dialog.criterios-mob-rapida-dlg')?.remove();
    const dlg = document.createElement('dialog');
    dlg.className = 'criterios-dialog criterios-mob-rapida-dlg';
    dlg.innerHTML = `<form><h3>Editar nota rápida</h3><label>Valor (0 a ${maxNota})<input type="number" name="val" min="0" max="${maxNota}" step="1" inputmode="numeric" required value="${actuales[idx]}"></label><div><button type="button" data-cancelar>Cancelar</button><button type="submit">Guardar</button></div></form>`;
    document.body.append(dlg);
    dlg.querySelector('[data-cancelar]').onclick = () => dlg.close();
    dlg.addEventListener('close', () => dlg.remove());
    dlg.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const v = Math.max(0, Math.min(maxNota, Math.round(Number(dlg.querySelector('input').value))));
      actuales[idx] = v;
      try { localStorage.setItem(claveNotasRapidas(s, dimMax), JSON.stringify(actuales)); } catch (_) {}
      dlg.close();
      dibujar(s);
    };
    abrirDialogoCriterios(dlg);
    dlg.querySelector('input')?.select();
  }
  function sellosToast(msg) {
    const prev = document.querySelector('.sl-toast');
    if (prev) prev.remove();
    const el = document.createElement('div');
    el.className = 'sl-toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }
  function sellosCourseKey(reg) {
    return `${reg?.areaKey || 'curso'}|${reg?.nivel || ''}|${reg?.paralelo || 'A'}|${reg?.moduloCodigo || reg?.moduloNombre || 0}`;
  }
  function sellosStudentKey(d) {
    return String(d?.matriculaId || d?.id || d?.ci || '');
  }
  let _estadoSellosActivo = null;
  function sellosLeerRawLS() {
    if (window.ceaSellos?.getFisicosStore) return window.ceaSellos.getFisicosStore();
    try {
      const raw = (typeof window.lsGet === 'function' ? window.lsGet('cea_sellos_fisicos_v1', null) : null) || JSON.parse(localStorage.getItem('cea_sellos_fisicos_v1') || 'null');
      if (raw && typeof raw === 'object') return { evaluations: Array.isArray(raw.evaluations) ? raw.evaluations : [], counts: raw.counts && typeof raw.counts === 'object' ? raw.counts : {} };
    } catch (_) {}
    return { evaluations: [], counts: {} };
  }
  function sellosEscribirRawLS(store) {
    if (window.ceaSellos?.saveFisicosStore) { window.ceaSellos.saveFisicosStore(store); return; }
    try {
      if (typeof window.lsSet === 'function') window.lsSet('cea_sellos_fisicos_v1', store);
      else localStorage.setItem('cea_sellos_fisicos_v1', JSON.stringify(store));
    } catch (_) {}
  }
  function sellosLeerStore(stateRef = _estadoSellosActivo) {
    if (stateRef) {
      if (!stateRef.sellosDraft) stateRef.sellosDraft = structuredClone(sellosLeerRawLS());
      return stateRef.sellosDraft;
    }
    return sellosLeerRawLS();
  }
  function sellosGuardarStore(store, stateRef = _estadoSellosActivo) {
    if (stateRef) {
      stateRef.sellosDraft = store;
      stateRef.sellosDirty = true;
      return;
    }
    sellosEscribirRawLS(store);
  }
  function sellosFlushDraft(stateRef) {
    if (!stateRef?.sellosDraft || !stateRef.sellosDirty) return;
    sellosEscribirRawLS(stateRef.sellosDraft);
    stateRef.sellosDirty = false;
  }
  function sellosLeerConteo(store, sealId, d, reg) {
    if (!sealId) return '';
    const map = store.counts?.[sealId];
    if (!map || typeof map !== 'object') return '';
    const prefijo = reg ? 'DET-' + reg.id + '-' : '';
    const candidatos = [
      d.matriculaId,
      prefijo && String(d.id).startsWith(prefijo) ? String(d.id).slice(prefijo.length) : '',
      d.id,
      d.ci
    ].filter(Boolean).map(String);
    for (const k of candidatos) {
      if (Object.hasOwn(map, k) && map[k] !== undefined && map[k] !== null && map[k] !== '') return Number(map[k]);
    }
    return '';
  }
  function sellosDeCurso(store, reg, stateRef = _estadoSellosActivo) {
    const ck = sellosCourseKey(reg);
    const activosIds = stateRef?.data?.criterios
      ? new Set(stateRef.data.criterios.filter(c => c.activo).map(c => String(c.id)))
      : null;
    return (store.evaluations || []).filter(e => {
      if (e.courseKey !== ck) return false;
      // Ocultar sellos huérfanos creados desde criterios eliminados o no guardados
      if (e.criterioId && activosIds && !activosIds.has(String(e.criterioId))) return false;
      return true;
    });
  }
  function esCriterioDeSello(s, crit) {
    if (!crit) return false;
    const store = sellosLeerStore();
    const seal = sellosParaCriterio(store, s, crit, false);
    return Boolean(seal && seal.id);
  }
  function sellosParaCriterio(store, s, crit, crear = false) {
    if (!crit) return null;
    const ck = sellosCourseKey(s.registro);
    const titleNorm = String(crit.titulo || '').trim().toLowerCase();
    let seal = (store.evaluations || []).find(e =>
      e.criterioId === crit.id ||
      (e.courseKey === ck && e.dimension === crit.dimension && String(e.criterioTitulo || e.nombre || '').trim().toLowerCase() === titleNorm)
    );
    if (!seal && crear) {
      seal = {
        id: 'sello_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        courseKey: ck,
        criterioId: crit.id,
        criterioTitulo: crit.titulo,
        nombre: crit.titulo,
        dimension: crit.dimension,
        maxSeals: 10,
        autoMax: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      store.evaluations.push(seal);
      sellosGuardarStore(store);
    }
    return seal || { id: null, courseKey: ck, criterioId: crit.id, criterioTitulo: crit.titulo, nombre: crit.titulo, dimension: crit.dimension, maxSeals: 10, autoMax: true };
  }
  function sellosMaximo(store, seal) {
    if (!seal) return 10;
    if (!seal.autoMax) return Math.max(1, Number(seal.maxSeals) || 10);
    if (!seal.id) return 1;
    const m = store.counts?.[seal.id] || {};
    const maxF = Object.values(m).reduce((acc, v) => Math.max(acc, Number(v) || 0), 0);
    return Math.max(1, maxF);
  }
  function sellosPorcentaje(store, seal, d, reg) {
    if (!seal || !seal.id) return null;
    const c = sellosLeerConteo(store, seal.id, d, reg);
    if (c === '') return null;
    const max = sellosMaximo(store, seal);
    return Math.min(100, Math.max(0, Math.round((Number(c) / max) * 100)));
  }
  function sellosScoreClass(score) {
    if (window.ceaSellos?.scoreClass) return window.ceaSellos.scoreClass(score);
    if (!score || score <= 0) return 'sl-score-zero';
    if (score < 51) return 'sl-score-low';
    if (score >= 100) return 'sl-score-gold';
    return 'sl-score-ok';
  }
  function sellosDimLabel(id) {
    return (titulo(id) || id || 'SER').toUpperCase();
  }
  function sellosPromedioGeneral(store, sealsAll, d, reg) {
    if (!sealsAll.length) return 0;
    const sum = sealsAll.reduce((acc, sl) => acc + (sellosPorcentaje(store, sl, d, reg) ?? 0), 0);
    return Math.round(sum / sealsAll.length);
  }
  function sellosSincronizarACriterio(s, crit, seal, store) {
    if (!crit || !seal || !seal.id) return;
    const max = sellosMaximo(store, seal);
    const dimMax = limites(s.registro.tipo)[crit.dimension];
    const notasSync = {};
    for (const d of s.detalles) {
      const raw = sellosLeerConteo(store, seal.id, d, s.registro);
      const k = key(d.id, crit.id);
      if (raw === '') {
        if (s.notas.has(k) && s.notas.get(k) !== '') {
          s.notas.set(k, '');
          s.origenes.set(k, 'manual');
        }
        continue;
      }
      const pct = Math.min(100, Math.max(0, Math.round((Number(raw) / max) * 100)));
      const notaVal = s.data.sobre100 ? pct : Math.round((pct * dimMax) / 100);
      s.notas.set(k, notaVal);
      s.origenes.set(k, 'manual');
      const m = media(s, d.id, crit.dimension);
      if (m.completo) { s.forzadas.add(key(d.id, crit.dimension)); oficial(s, d, crit.dimension, m.valor); }
      const sk = sellosStudentKey(d);
      if (sk) notasSync[sk] = pct;
      if (d.ci) notasSync[String(d.ci)] = pct;
      if (d.matriculaId) notasSync[String(d.matriculaId)] = pct;
    }
    marcar(s, crit.dimension);
    if (window.ceaSyncValoracion?.publicar) {
      try {
        window.ceaSyncValoracion.publicar(s.registro, s.registro.gestion, s.registro.semestre, seal.id, {
          origen: 'sellos',
          dimension: seal.dimension,
          titulo: seal.criterioTitulo || seal.nombre,
          notas: notasSync
        });
      } catch (_) {}
    }
  }
  function sellosActualizarConteo(s, crit, d, rawVal) {
    const store = sellosLeerStore();
    const seal = sellosParaCriterio(store, s, crit, true);
    if (!store.counts[seal.id]) store.counts[seal.id] = {};
    const sk = sellosStudentKey(d);
    if (rawVal === '' || rawVal === null || Number.isNaN(Number(rawVal))) {
      delete store.counts[seal.id][sk];
    } else {
      store.counts[seal.id][sk] = Math.max(0, Math.round(Number(rawVal)));
    }
    sellosGuardarStore(store);
    sellosSincronizarACriterio(s, crit, seal, store);
  }
  function sellosActualizarConfig(s, crit, patch) {
    const store = sellosLeerStore();
    const seal = sellosParaCriterio(store, s, crit, true);
    const item = store.evaluations.find(e => e.id === seal.id);
    if (item) {
      Object.assign(item, patch, { updatedAt: new Date().toISOString() });
      sellosGuardarStore(store);
      sellosSincronizarACriterio(s, crit, item, store);
    }
  }
  async function exportarSellosEstudiantePDF(s, d, sealsAll, store) {
    const reg = s.registro || {};
    const avg = sellosPromedioGeneral(store, sealsAll, d, reg);
    const nomEst = nombre(d);
    const esTec = reg.tipo === 'tecnica';
    const directorNom = document.getElementById('display-director-nombre')?.textContent || 'José Luis Alanoca Mamani';
    const docenteNom = reg.docente || window._docenteNombre || 'Docente Titular';
    const areaNom = String(reg.carrera || reg.areaKey || '').toUpperCase();
    const modNom = String(reg.moduloNombre || reg.modulo || reg.moduloCodigo || '').toUpperCase();
    const fechaTxt = new Date().toLocaleDateString('es-BO');
    const dimsList = window.ceaSellos?.DIMENSIONES || [
      { id: 'ser', nombre: 'SER' }, { id: 'saber', nombre: 'SABER' }, { id: 'hacer', nombre: 'HACER' }, { id: 'decidir', nombre: 'DECIDIR' }
    ];
    let totalCnt = 0, totalMax = 0;
    const filas = sealsAll.map(sl => {
      const cntRaw = sellosLeerConteo(store, sl.id, d, reg);
      const cnt = cntRaw === '' ? 0 : Number(cntRaw) || 0;
      const max = sellosMaximo(store, sl);
      const pct = sellosPorcentaje(store, sl, d, reg) ?? 0;
      const maxEsc = s.data.sobre100 ? 100 : (limites(reg.tipo)[sl.dimension] || 100);
      const pts = Math.round((pct * maxEsc) / 100);
      totalCnt += cnt;
      totalMax += max;
      const dimNom = (dimsList.find(dm => dm.id === sl.dimension)?.nombre || sl.dimension || '').toUpperCase();
      return `<tr><td class="c-izq">${esc(dimNom)}</td><td class="c-izq">${esc(formatearCriterioMovil(sl.nombre))}</td><td>${cnt}/${max}</td><td>${pct}%</td><td>${pts} / ${maxEsc}</td></tr>`;
    });
    const imgFirma = window.ceaFirmaDocente?.imagen?.(reg.areaKey || reg.carreraAreaKey || window._docenteAreaKey, 'docente', { ampliada: true }) || '';
    const bloqueFirma = typeof window.bloqueFirmaOficialCEA === 'function'
      ? window.bloqueFirmaOficialCEA(docenteNom, 'DOCENTE', areaNom || 'CEA MADRE MARIE POUSSEPIN', imgFirma)
      : `<div class="calif-print-signature-box" style="width:42%;text-align:center"><div class="calif-print-sello" style="height:20mm;display:flex;align-items:flex-end;justify-content:center">${imgFirma}</div><div style="border-top:1pt solid #111;padding-top:2pt;font-size:8pt;font-weight:700">${esc(docenteNom)}</div><div style="font-size:7.2pt;font-weight:700;color:#475569">DOCENTE</div></div>`;
    const estilosInd = `@page{size:letter portrait;margin:10mm 12mm}*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}body{font:9pt Arial;color:#0f172a;margin:0}section{width:191.9mm;background:#fff}h2.est-titulo{margin:6px 0 6px;font-size:10pt;color:#063b17}table{width:100%;border-collapse:separate;border-spacing:1.5pt;font-size:8.5pt}th,td{border:0.7pt solid #94a3b8;border-radius:4pt;padding:4pt 6pt;text-align:center}td.c-izq{text-align:left}th{background:#063b17;color:#fff;font-weight:700}tbody tr:nth-child(odd) td{background:#ffffff;font-weight:400}tbody tr:nth-child(even) td{background:#eef6f0;font-weight:700}.rep-total{margin-top:8px;padding:7px 10px;border:0.8pt solid #063b17;border-radius:6pt;display:flex;justify-content:space-between;font-weight:700;font-size:9.5pt;background:#eef6f0}.calif-print-signature-box,.calif-print-sello,.calif-print-sello img{border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important}.calif-print-sello{height:18mm!important;display:flex!important;align-items:flex-end!important;justify-content:center!important}.calif-print-sello:empty{height:12mm!important}.calif-print-sello img{display:block!important;max-height:18mm!important;max-width:48mm!important;width:auto!important;height:auto!important;object-fit:contain!important;margin:0 auto!important}`;
    const cab = `<div class="calif-print-header" style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5pt solid #063b17;padding-bottom:3pt;margin-bottom:6pt">
      <div style="width:55px;text-align:left"><img src="logo.png" alt="Logo CEA" style="width:46px;height:auto;display:block" onerror="this.style.display='none'" /></div>
      <div style="flex:1;text-align:center;padding:0 8px">
        <h1 style="margin:0;font-size:13pt;font-weight:900;color:#063b17;letter-spacing:0.5px;text-transform:uppercase">REPORTE INDIVIDUAL DE SELLOS</h1>
        <div style="margin:1.5pt 0 0 0;font-size:8.2pt;font-weight:700;color:#0c5825;text-transform:uppercase;letter-spacing:0.4px">PARTICIPANTE — ${esTec ? 'TÉCNICA TECNOLÓGICA PRODUCTIVA' : 'EDUCACIÓN HUMANÍSTICA'}</div>
        <div style="margin:1pt 0 0 0;font-size:7pt;color:#475569">CENTRO DE EDUCACIÓN ALTERNATIVA «MADRE MARIE POUSSEPIN»</div>
      </div>
      <div style="width:105px;text-align:right;font-size:6.8pt;line-height:1.2;color:#334155">
        <strong>SIE:</strong> 80630044<br><strong>Edificio:</strong> 80630046<br><strong>Chulumani</strong> - Sud Yungas<br>La Paz - Bolivia
      </div>
    </div>
    <div class="calif-print-meta-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:4pt 14pt;border:0.8pt solid #cbd5e1;border-radius:6px;padding:5pt 8pt;margin-bottom:6pt;font-size:7.5pt;background:#ffffff">
      <div style="display:flex;flex-direction:column;gap:2.5pt;border-left:2.5pt solid #063b17;padding-left:6pt">
        <div><strong style="color:#063b17">INSTITUCIÓN:</strong> Cea Madre Marie Poussepin</div>
        <div><strong style="color:#063b17">DIRECTOR/A:</strong> ${esc(directorNom)}</div>
        <div><strong style="color:#063b17">FACILITADOR/A:</strong> ${esc(docenteNom)}</div>
        <div><strong style="color:#063b17">ÁREA/ESPECIALIDAD:</strong> ${esc(areaNom)}</div>
        <div><strong style="color:#063b17">NIVEL/ETAPA:</strong> ${esc(reg.nivel || '')}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:2.5pt;border-left:2.5pt solid #063b17;padding-left:6pt">
        <div><strong style="color:#063b17">MÓDULO/ASIGNATURA:</strong> ${esc(modNom)}</div>
        <div><strong style="color:#063b17">PARALELO:</strong> ${esc(reg.paralelo || 'A')}</div>
        <div><strong style="color:#063b17">GESTIÓN:</strong> ${esc(reg.gestion || '')}</div>
        <div><strong style="color:#063b17">SEMESTRE:</strong> ${esc(reg.semestre || '')}</div>
        <div><strong style="color:#063b17">FECHA:</strong> ${esc(fechaTxt)}</div>
      </div>
    </div>`;
    const bodyHtml = `<!doctype html><meta charset="utf-8"><title>Sellos - ${esc(nomEst)}</title><style>${estilosInd}</style><body><section>${cab}<h2 class="est-titulo">Participante: ${esc(nomEst)}</h2><table><thead><tr><th>Dimensión</th><th>Sello / Criterio</th><th>Sellos</th><th>Porcentaje</th><th>Puntaje</th></tr></thead><tbody>${filas.length ? filas.join('') : '<tr><td colspan="5">No hay sellos registrados en este módulo.</td></tr>'}</tbody></table><div class="rep-total"><span>PROMEDIO GENERAL DE SELLOS: ${avg}%</span><span>TOTAL SELLOS: ${totalCnt} / ${totalMax}</span></div><div class="est-firma-docente" style="display:flex;justify-content:center;margin-top:16mm;text-align:center">${bloqueFirma}</div></section></body>`;
    window.activarCeaPrintFx?.('pdf', false);
    const frame = document.createElement('iframe');
    frame.title = 'Reporte individual de sellos';
    frame.style.cssText = 'position:fixed;left:-15000px;top:0;width:191.9mm;height:259.4mm;border:0;pointer-events:none';
    document.body.append(frame);
    const w = frame.contentWindow;
    w.document.open();
    w.document.write(bodyHtml);
    w.document.close();
    try {
      if (typeof window.prepararHojasAsistencia === 'function' && typeof window.crearPdfAsistencia === 'function') {
        const hojas = await window.prepararHojasAsistencia(w.document, 'portrait');
        const pdf = await window.crearPdfAsistencia(hojas, 'portrait');
        const blob = pdf.output('blob');
        const nomArchivo = ['Sellos', nomEst, reg.moduloNombre || reg.modulo || '', reg.gestion || ''].filter(Boolean).join(' - ').replace(/[^\p{L}\p{N} ._-]/gu, '') + '.pdf';
        frame.remove();
        window.limpiarCeaPrintFx?.();
        if (typeof window.presentarPdfListoCEA === 'function') window.presentarPdfListoCEA(blob, nomArchivo);
        else pdf.save(nomArchivo);
      } else {
        w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), { once: true });
        setTimeout(() => { if (frame.isConnected) frame.remove(); }, 120000);
        w.focus(); w.print();
      }
    } catch (_) {
      w.focus(); w.print();
      setTimeout(() => { if (frame.isConnected) frame.remove(); }, 120000);
    } finally {
      window.limpiarCeaPrintFx?.();
    }
  }
  function abrirDesgloseSellosModal(s, d) {
    let editando = false;
    document.querySelector('dialog.criterios-sellos-modal')?.remove();
    const dlg = document.createElement('dialog');
    dlg.className = 'criterios-dialog criterios-sellos-modal';
    const icoEdit = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    const icoPdf = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6m-3 3 3 3 3-3"/></svg>';
    const render = () => {
      const store = sellosLeerStore();
      const sealsAll = sellosDeCurso(store, s.registro);
      const dimsList = window.ceaSellos?.DIMENSIONES || [
        { id: 'ser', nombre: 'SER', puntos: 10 },
        { id: 'saber', nombre: 'SABER', puntos: 30 },
        { id: 'hacer', nombre: 'HACER', puntos: 40 },
        { id: 'decidir', nombre: 'DECIDIR', puntos: 10 }
      ];
      const byDim = dimsList.map(dimObj => ({
        dim: dimObj,
        seals: sealsAll.filter(sl => sl.dimension === dimObj.id)
      })).filter(g => g.seals.length);
      const avg = sellosPromedioGeneral(store, sealsAll, d, s.registro);
      const avgCls = sellosScoreClass(avg);
      dlg.innerHTML = `
        <div class="sl-modal-head">
          <div class="sl-modal-head-info">
            <h3>${esc(nombre(d))}</h3>
            <div class="sl-modal-sub">
              <span>Sellos por dimensión</span>
              <span class="sl-score-badge ${avgCls}">${avg}%</span>
            </div>
          </div>
          <div class="sl-modal-head-btns">
            ${byDim.length ? `<button type="button" class="sl-modal-ico-btn ${editando ? 'is-active' : ''}" data-toggle-edit title="${editando ? 'Dejar de editar' : 'Editar sellos'}" aria-label="Editar sellos" aria-pressed="${editando}">${icoEdit}</button>` : ''}
            <button type="button" class="sl-modal-ico-btn" data-export-pdf title="Descargar PDF de sellos" aria-label="Descargar PDF de sellos">${icoPdf}</button>
            <button type="button" class="sl-modal-close-x" data-close aria-label="Cerrar"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
          </div>
        </div>
        <div class="criterios-sellos-modal-body">
          ${byDim.length ? byDim.map(g => `
            <div class="criterios-sellos-dim-box">
              <div class="criterios-sellos-dim-head">
                <span class="sl-dim-badge sl-dim-${esc(g.dim.id)}">${esc(g.dim.nombre)}</span>
                <small>${g.seals.length} ${g.seals.length === 1 ? 'sello' : 'sellos'}</small>
              </div>
              <div class="criterios-sellos-dim-list">
                ${g.seals.map(sl => {
                  const maxVal = sellosMaximo(store, sl);
                  const gPct = sellosPorcentaje(store, sl, d, s.registro) ?? 0;
                  const val = sellosLeerConteo(store, sl.id, d, s.registro);
                  const showNum = val === '' ? 0 : val;
                  return `<div class="criterios-sellos-dim-item">
                    <div class="criterios-sellos-dim-info">
                      <strong>${esc(sl.nombre)}</strong>
                      <small>Meta: ${maxVal}${sl.autoMax ? ' (Auto)' : ''}</small>
                    </div>
                    <div class="criterios-sellos-dim-ctrl">
                      ${editando
                        ? `<input type="number" min="0" inputmode="numeric" class="sl-cell-input" data-modal-seal="${esc(sl.id)}" value="${val}" />`
                        : `<span class="sl-modal-frac">${showNum}/${maxVal}</span>`}
                      <span class="sl-score-badge ${sellosScoreClass(gPct)}">${gPct}%</span>
                    </div>
                  </div>`;
                }).join('')}
              </div>
            </div>
          `).join('') : '<p class="criterios-sellos-modal-empty">No hay sellos registrados en este módulo.</p>'}
        </div>
        <div class="sl-modal-actions">
          <button type="button" class="sl-btn sl-btn-cancel" data-close>Cerrar</button>
          ${(editando && byDim.length) ? '<button type="button" class="sl-btn sl-btn-save" data-save>Guardar</button>' : ''}
        </div>`;
      dlg.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => dlg.close(); });
      dlg.querySelector('[data-toggle-edit]')?.addEventListener('click', () => { editando = !editando; render(); });
      dlg.querySelector('[data-export-pdf]')?.addEventListener('click', () => exportarSellosEstudiantePDF(s, d, sealsAll, store));
      dlg.querySelector('[data-save]')?.addEventListener('click', () => {
        const nextStore = sellosLeerStore();
        const sk = sellosStudentKey(d);
        const tocadosIds = new Set();
        dlg.querySelectorAll('[data-modal-seal]').forEach(inp => {
          const sealId = inp.dataset.modalSeal;
          if (!nextStore.counts[sealId]) nextStore.counts[sealId] = {};
          if (inp.value === '' || inp.value === null || Number.isNaN(Number(inp.value))) {
            delete nextStore.counts[sealId][sk];
          } else {
            nextStore.counts[sealId][sk] = Math.max(0, Math.round(Number(inp.value)));
          }
          tocadosIds.add(sealId);
        });
        sellosGuardarStore(nextStore);
        tocadosIds.forEach(sealId => {
          const sl = nextStore.evaluations.find(e => e.id === sealId);
          if (!sl) return;
          const critLinked = s.data.criterios.find(c => c.activo && (c.id === sl.criterioId || (c.dimension === sl.dimension && String(c.titulo || '').trim().toLowerCase() === String(sl.criterioTitulo || sl.nombre || '').trim().toLowerCase())));
          if (critLinked) sellosSincronizarACriterio(s, critLinked, sl, nextStore);
        });
        dlg.close();
        sellosToast('Sellos actualizados.');
        dibujar(s);
      });
    };
    render();
    document.body.append(dlg);
    dlg.onclick = ev => { if (ev.target === dlg) dlg.close(); };
    dlg.addEventListener('close', () => dlg.remove());
    abrirDialogoCriterios(dlg);
  }
  function sellosRapidosMovil() {
    const defaults = [1, 2, 3, 5];
    try {
      const saved = JSON.parse(localStorage.getItem('cea_sellos_rapidos_v1') || 'null');
      if (Array.isArray(saved) && saved.length === 4 && saved.every(n => Number.isFinite(Number(n)) && n >= 0 && n <= 200)) {
        return saved.map(n => Math.round(Number(n)));
      }
    } catch (_) {}
    return defaults;
  }
  function editarSelloRapidoMovil(s, idx) {
    const actuales = sellosRapidosMovil();
    document.querySelector('dialog.criterios-mob-rapida-dlg')?.remove();
    const dlg = document.createElement('dialog');
    dlg.className = 'criterios-dialog criterios-mob-rapida-dlg';
    dlg.innerHTML = `<form><h3>Editar sello rápido</h3><label>Cantidad de sellos (0 a 200)<input type="number" name="val" min="0" max="200" step="1" inputmode="numeric" required value="${actuales[idx]}"></label><div><button type="button" data-cancelar>Cancelar</button><button type="submit">Guardar</button></div></form>`;
    document.body.append(dlg);
    dlg.querySelector('[data-cancelar]').onclick = () => dlg.close();
    dlg.addEventListener('close', () => dlg.remove());
    dlg.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const v = Math.max(0, Math.min(200, Math.round(Number(dlg.querySelector('input').value))));
      actuales[idx] = v;
      try { localStorage.setItem('cea_sellos_rapidos_v1', JSON.stringify(actuales)); } catch (_) {}
      dlg.close();
      dibujar(s);
    };
    abrirDialogoCriterios(dlg);
    dlg.querySelector('input')?.select();
  }
  function aplicarSelloRapidoMovil(s, valorRaw) {
    const crit = grupo(s, s.dimension).find(c => c.id === s.criterioId) || grupo(s, s.dimension)[0];
    if (!crit) return;
    const store = sellosLeerStore();
    const seal = sellosParaCriterio(store, s, crit, true);
    const q = String(s.movilBusqueda || '').trim().toLowerCase();
    const f = s.movilFiltro || 'todos';
    const visibles = s.detalles.filter(d => {
      if (q && !(nombre(d) + ' ' + (d.ci || '')).toLowerCase().includes(q)) return false;
      if (f === 'todos') return true;
      const sc = sellosPorcentaje(store, seal, d, s.registro) ?? 0;
      if (f === 'bajo') return sc > 0 && sc < 51;
      if (f === 'aprobado') return sc >= 51 && sc < 100;
      if (f === 'destacado') return sc >= 100;
      if (f === 'pendiente') return sc <= 0;
      return true;
    });
    const objetivos = (s.movilMultiSel && s.movilSeleccionados?.size)
      ? s.detalles.filter(d => s.movilSeleccionados.has(String(d.id)))
      : visibles;
    if (!objetivos.length) return;
    if (!store.counts[seal.id]) store.counts[seal.id] = {};
    const numVal = Math.max(0, Math.round(Number(valorRaw) || 0));
    for (const d of objetivos) {
      store.counts[seal.id][sellosStudentKey(d)] = numVal;
    }
    sellosGuardarStore(store);
    sellosSincronizarACriterio(s, crit, seal, store);
    dibujar(s);
  }
  function sincronizarTopbarTablaMovil(s,icoLupa,icoGrid){
    const slot=document.querySelector(':is(#docente-stage-topbar,#admin-stage-topbar) .notas-movil-criterios');
    if(!slot)return;
    let btnBuscar=slot.querySelector('[data-mob-top-buscar]');
    let btnTabla=slot.querySelector('[data-mob-top-tabla]');
    if(s.movilVista!=='tabla'){
      btnBuscar?.remove();
      btnTabla?.remove();
      return;
    }
    const pdfBtn=slot.querySelector('.cea-notas-pdf');
    if(!btnBuscar){
      btnBuscar=document.createElement('button');
      btnBuscar.type='button';
      btnBuscar.className='mob-top-ico-btn mob-top-lupa';
      btnBuscar.setAttribute('data-mob-top-buscar','');
      btnBuscar.setAttribute('aria-label','Buscar estudiante');
      btnBuscar.title='Buscar estudiante';
      btnBuscar.innerHTML=icoLupa;
      if(pdfBtn)pdfBtn.before(btnBuscar);else slot.append(btnBuscar);
    }
    btnBuscar.setAttribute('aria-expanded',String(Boolean(s.movilBuscarAbierto)));
    btnBuscar.onclick=()=>{
      s.movilBuscarAbierto=!s.movilBuscarAbierto;
      dibujar(s);
      if(s.movilBuscarAbierto)s.host.querySelector('.criterios-mob-search-input')?.focus();
    };
    if(!btnTabla){
      btnTabla=document.createElement('button');
      btnTabla.type='button';
      btnTabla.className='mob-top-ico-btn mob-top-tabla';
      btnTabla.setAttribute('data-mob-top-tabla','');
      btnTabla.setAttribute('aria-label','Salir de vista tabla');
      btnTabla.title='Vista tarjetas / tabla';
      btnTabla.innerHTML=icoGrid;
    }
    if(pdfBtn)slot.append(btnBuscar,pdfBtn,btnTabla);
    else slot.append(btnBuscar,btnTabla);
    btnTabla.setAttribute('aria-pressed','true');
    btnTabla.onclick=()=>{
      s.movilVista='tarjetas';
      s.movilBuscarAbierto=false;
      sincronizarTopbarTablaMovil(s,icoLupa,icoGrid);
      dibujar(s);
    };
  }
  function criteriosMovilUI(s, dimensiones) {
    if (!s.movilVista) s.movilVista = 'tarjetas';
    if (!s.movilFiltro) s.movilFiltro = 'todos';
    if (!s.movilRayoAlcance) s.movilRayoAlcance = 'visibles';
    if (!s.movilSellosVista) s.movilSellosVista = 'registro';
    const { dimMax, crit, dimFill, critFill, conteos } = metricasMovilCriterios(s);
    const sellosOn = Boolean(s.movilSellosActivo);
    const sellosVista = s.movilSellosVista;
    const icoChev = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
    const icoLupa = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
    const icoRayo = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/></svg>';
    const icoGrid = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>';
    const icoSello = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 20h14M6 16h12v2H6zM10 16v-4a2 2 0 1 1 4 0v4"/></svg>';
    const icoResumenSellos = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>';
    const icoConfigSellos = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>';
    const icoSave = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/></svg>';
    const icoCrit = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="4.5" r="1.8"/><circle cx="18.5" cy="8.5" r="1.8"/><circle cx="18.5" cy="15.5" r="1.8"/><circle cx="5.5" cy="8.5" r="1.8"/><circle cx="5.5" cy="15.5" r="1.8"/><path d="M12 9.5V6.3M14.2 10.7l2.7-1.4M14.2 13.3l2.7 1.4M9.8 10.7 7.1 9.3M9.8 13.3l-2.7 1.4"/></svg>';
    const critEsSello = Boolean(crit && esCriterioDeSello(s, crit));
    const dimContenido = `<strong class="criterios-mob-pill-num">${dimMax}</strong><span class="criterios-mob-pill-title">${esc(titulo(s.dimension).toUpperCase())}</span><span class="criterios-mob-pill-chev">${icoChev}</span>`;
    const critContenido = `<span class="criterios-mob-crit-ico">${critEsSello ? icoSello : icoCrit}</span><span class="criterios-mob-pill-title">${crit ? '<b>CRITERIO :</b> ' + esc(crit.titulo) : 'Sin criterios — Pulsa +'}</span><span class="criterios-mob-pill-chev">${icoChev}</span>`;
    const row1Html = `<div class="criterios-mob-row1">
        ${s.movilBuscarAbierto ? `<div class="criterios-mob-search-pill">
          ${icoLupa}
          <input type="search" class="criterios-mob-search-input" placeholder="Buscar estudiante…" value="${esc(s.movilBusqueda || '')}" aria-label="Buscar estudiante" autocomplete="off">
          <button type="button" class="criterios-mob-search-clear" data-mob-limpiar-busq aria-label="Cerrar búsqueda">×</button>
        </div>` : `<button type="button" class="criterios-mob-pill pastilla-asistencia" data-mob-abrir="dimension" style="--fill:${dimFill}%" aria-label="Cambiar dimensión, actual ${esc(titulo(s.dimension))} (${dimMax})">
          ${capaLiquidaHTML('dim', dimContenido)}
        </button>`}
        <div class="criterios-mob-actions">
          <button type="button" class="as-mob-circle criterios-mob-lupa" data-mob-toggle="buscar" aria-expanded="${!!s.movilBuscarAbierto}" aria-label="Buscar estudiante" title="Buscar">${icoLupa}</button>
          <button type="button" class="as-mob-circle criterios-mob-rayo" data-mob-toggle="rayo" aria-expanded="${!!s.movilRayoAbierto}" aria-label="${sellosOn ? 'Sellos rápidos' : 'Notas rápidas'}" title="${sellosOn ? 'Sellos rápidos' : 'Notas rápidas'}">${icoRayo}</button>
          <button type="button" class="as-mob-circle criterios-mob-sellos-btn" data-mob-toggle="sellos" aria-pressed="${sellosOn}" aria-label="${sellosOn ? 'Salir de modo sellos' : 'Modo sellos'}" title="Sellos">${icoSello}</button>
          ${sellosOn ? `
            <button type="button" class="as-mob-circle criterios-mob-sellos-resumen" data-mob-sellos-vista="resumen" aria-pressed="${sellosVista === 'resumen'}" aria-label="Resumen de sellos" title="Resumen de sellos">${icoResumenSellos}</button>
          ` : ''}
          <button type="button" class="as-mob-circle criterios-mob-grid" data-mob-toggle="vista" aria-pressed="${s.movilVista === 'tabla'}" aria-label="Cambiar entre tarjetas y tabla" title="Vista tabla / tarjetas">${icoGrid}</button>
        </div>
      </div>`;
    if (sellosOn) {
      const store = sellosLeerStore();
      const sealsAll = sellosDeCurso(store, s.registro);
      const activeSeal = crit ? sellosParaCriterio(store, s, crit, false) : null;
      const curMax = activeSeal ? sellosMaximo(store, activeSeal) : 10;
      const sellosCounts = { bajo: 0, aprobado: 0, destacado: 0, pendiente: 0 };
      const getScore = d => sellosVista === 'resumen'
        ? sellosPromedioGeneral(store, sealsAll, d, s.registro)
        : (activeSeal ? (sellosPorcentaje(store, activeSeal, d, s.registro) ?? 0) : sellosPromedioGeneral(store, sealsAll.filter(sl => sl.dimension === s.dimension), d, s.registro));
      for (const d of s.detalles) {
        const sc = getScore(d);
        if (sc <= 0) sellosCounts.pendiente++;
        else if (sc >= 100) sellosCounts.destacado++;
        else if (sc >= 51) sellosCounts.aprobado++;
        else sellosCounts.bajo++;
      }
      const q = String(s.movilBusqueda || '').trim().toLowerCase();
      const filtradosSellos = s.detalles.filter(d => {
        if (q && !(nombre(d) + ' ' + (d.ci || '')).toLowerCase().includes(q)) return false;
        const f = s.movilFiltro || 'todos';
        if (f === 'todos') return true;
        const sc = getScore(d);
        if (f === 'bajo') return sc > 0 && sc < 51;
        if (f === 'aprobado') return sc >= 51 && sc < 100;
        if (f === 'destacado') return sc >= 100;
        if (f === 'pendiente') return sc <= 0;
        return true;
      });
      const filtrosSellosDef = [
        ['bajo', 'Bajo', sellosCounts.bajo, '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>'],
        ['aprobado', 'Promovido', sellosCounts.aprobado, '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>'],
        ['destacado', 'Destacado', sellosCounts.destacado, '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.1 13.8-3.1-1.7-3.1 1.7.6-3.5-2.5-2.4 3.5-.5L12 6.2l1.5 3.2 3.5.5-2.5 2.4.6 3.5z"/></svg>'],
        ['pendiente', 'Sin sellos', sellosCounts.pendiente, '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6a2 2 0 0 1 2 2v14H7V6a2 2 0 0 1 2-2z"/><path d="M9 4V2h6v2"/><circle cx="15" cy="15" r="3"/><path d="M15 13.7V15l1 .8"/></svg>']
      ];
      let sellosBody = '';
      if (sellosVista === 'resumen') {
        sellosBody = `
          <div class="criterios-mob-filtros" role="group" aria-label="Filtros por estado de sellos">
            ${filtrosSellosDef.map(([id, label, count, svgIco]) => `<button type="button" class="criterios-mob-fchip" data-mob-filtro="${id}" data-zero="${count === 0}" aria-pressed="${s.movilFiltro === id}" aria-label="${label}: ${count}" title="${label}">${svgIco}<strong>${count}</strong></button>`).join('')}
          </div>
          <div class="sl-resumen-head criterios-mob-resumen-head">
            <span>${s.movilSellosResumenDetalle ? 'VISTA DETALLADA' : 'VER DETALLE DE SELLOS'}</span>
            <label class="sgd-switch" aria-label="Vista detallada">
              <input type="checkbox" data-mob-sl-resumen-detalle ${s.movilSellosResumenDetalle ? 'checked' : ''} />
              <span class="sgd-switch-track"></span>
            </label>
          </div>
          ${s.movilSellosResumenDetalle ? `
            <div class="sl-table-wrap criterios-mob-sellos-scroll criterios-mob-sellos-table is-rounded-detalle">
              <table class="sl-table criterios-mob-sl-det-table">
                <thead><tr><th class="sl-col-num-sticky">N°</th><th class="sl-col-name">Estudiante</th>${sealsAll.map(sl => {
                  const ws = String(sl.nombre || '').trim().split(/\s+/);
                  const corto = ws.length > 2 ? (ws[0] + ' ' + ws[1] + '...') : String(sl.nombre || '').trim();
                  const colAct = s.movilSellosDetCol === String(sl.id);
                  return `<th class="sl-col-seal-head ${colAct ? 'is-col-active' : ''}" data-mob-sl-col-id="${esc(sl.id)}" title="${esc(sl.nombre)}">${esc(colAct ? sl.nombre : corto)}</th>`;
                }).join('')}<th>Total %</th></tr></thead>
                <tbody>
                  ${filtradosSellos.length ? filtradosSellos.map(d => {
                    const origIdx = s.detalles.indexOf(d) + 1;
                    const ap = [d.paterno, d.materno].filter(Boolean).join(' ');
                    const tot = sellosPromedioGeneral(store, sealsAll, d, s.registro);
                    const rowAct = s.movilSellosDetRow === String(d.id);
                    return `<tr class="${rowAct ? 'is-row-active' : ''}" data-mob-sl-tr="${esc(d.id)}">
                      <td class="sl-col-num-sticky"><button type="button" class="as-card-num" data-mob-sl-detail="${esc(d.id)}" aria-label="Ver sellos de ${esc(nombre(d))}">${origIdx}</button></td>
                      <td class="sl-col-name" data-mob-sl-row-id="${esc(d.id)}"><div class="criterios-mob-identidad" title="${esc(nombre(d))}"><strong>${esc(d.nombres || ap || nombre(d))}</strong>${d.nombres && ap ? `<small>${esc(ap)}</small>` : ''}</div></td>
                      ${sealsAll.map(sl => {
                        const colAct = s.movilSellosDetCol === String(sl.id);
                        return `<td class="${colAct ? 'is-col-active' : ''}" data-mob-sl-col-id="${esc(sl.id)}"><input type="number" min="0" inputmode="numeric" enterkeyhint="next" class="sl-cell-input criterios-mob-sl-mini-inp" data-mob-sl-res-inp="${esc(sl.id)}" data-mob-sl-det="${esc(d.id)}" value="${sellosLeerConteo(store, sl.id, d, s.registro)}" /></td>`;
                      }).join('')}
                      <td><span class="sl-score-badge ${sellosScoreClass(tot)}">${tot}%</span></td>
                    </tr>`;
                  }).join('') : '<tr><td colspan="20" class="criterios-mob-sellos-empty-cell">Sin estudiantes para mostrar.</td></tr>'}
                </tbody>
              </table>
            </div>
          ` : `
            <div class="criterios-mob-lista" role="list" aria-label="Resumen de sellos">
              ${filtradosSellos.length ? filtradosSellos.map(d => {
                const origIdx = s.detalles.indexOf(d) + 1;
                const tot = sellosPromedioGeneral(store, sealsAll, d, s.registro);
                const ap = [d.paterno, d.materno].filter(Boolean).join(' ');
                const notaCol = tot <= 0 ? '' : (tot < 51 ? 'rojo' : (tot >= 90 ? 'verde' : 'celeste'));
                const fracsHtml = sealsAll.length
                  ? `<div class="criterios-mob-sl-fracs">${sealsAll.map(sl => {
                      const rawC = sellosLeerConteo(store, sl.id, d, s.registro);
                      const cNum = rawC === '' ? 0 : rawC;
                      const mx = sellosMaximo(store, sl);
                      const p = sellosPorcentaje(store, sl, d, s.registro) ?? 0;
                      const cls = rawC === '' || p <= 0 ? 'is-zero' : (p >= 51 ? 'is-pass' : 'is-fail');
                      return `<span class="criterios-mob-sl-frac ${cls}" data-mob-sl-frac-info="${esc(sl.nombre + ' · ' + cNum + '/' + mx + ' (' + p + '%)')}" role="button" tabindex="0" title="${esc(sl.nombre)}: ${cNum}/${mx} (${p}%)">${cNum}/${mx}</span>`;
                    }).join('')}</div>`
                  : `<span class="sl-score-badge ${sellosScoreClass(tot)}">${tot}%</span>`;
                return `<article class="criterios-mob-card criterios-mob-sl-res-card" role="listitem" data-nota-color="${notaCol}" data-mob-sl-detail="${esc(d.id)}">
                  <button type="button" class="as-card-num" data-mob-sl-detail="${esc(d.id)}" aria-label="Ver sellos de ${esc(nombre(d))}">${origIdx}</button>
                  <div class="criterios-mob-identidad" title="${esc(nombre(d))}"><strong>${esc(d.nombres || ap || nombre(d))}</strong>${d.nombres && ap ? `<small>${esc(ap)}</small>` : ''}</div>
                  ${fracsHtml}
                </article>`;
              }).join('') : '<div class="criterios-mob-empty"><p>Sin estudiantes en este filtro.</p><button type="button" data-mob-limpiar-filtros>Mostrar todos</button></div>'}
            </div>
          `}`;
      } else {
        sellosBody = `
          <div class="criterios-mob-row2">
            <button type="button" class="criterios-mob-pill pastilla-asistencia criterios-mob-pill-crit" data-mob-abrir="criterio" style="--fill:${critFill}%" aria-label="Cambiar criterio">
              ${capaLiquidaHTML('crit', critContenido)}
            </button>
            <button type="button" class="criterios-mob-add" data-accion="nuevo" data-dimension="${esc(s.dimension)}" aria-label="Añadir criterio de ${esc(titulo(s.dimension))}" title="Añadir criterio">+</button>
          </div>
          <div class="criterios-mob-filtros ${s.movilRayoAbierto ? 'is-dimmed' : ''}" role="group" aria-label="Filtros por estado de sellos">
            ${filtrosSellosDef.map(([id, label, count, svgIco]) => `<button type="button" class="criterios-mob-fchip" data-mob-filtro="${id}" data-zero="${count === 0}" aria-pressed="${s.movilFiltro === id}" aria-label="${label}: ${count}" title="${label}">${svgIco}<strong>${count}</strong></button>`).join('')}
          </div>
          ${s.movilRayoAbierto ? `<div class="criterios-mob-rayo-bar" role="region" aria-label="Sellos rápidos">
            ${crit ? `<div class="criterios-mob-rayo-pills">
              ${sellosRapidosMovil().map((v, idx) => `<button type="button" class="criterios-mob-rayo-pill" data-mob-rayo-val="${v}" data-mob-rayo-idx="${idx}">${v}</button>`).join('')}
            </div>` : '<p class="criterios-mob-rayo-empty">Añade un criterio con <b>+</b> para usar sellos rápidos.</p>'}
          </div>` : ''}
          ${crit && critEsSello && activeSeal ? `
            <div class="sl-config-bar criterios-mob-sl-config">
              <span class="sl-config-bar-label">TOPE:</span>
              ${activeSeal.autoMax
                ? `<span class="sl-tope-box">${curMax}</span>`
                : `<input type="number" min="1" inputmode="numeric" class="sl-tope-box criterios-mob-sl-tope-inp" data-mob-sl-tope value="${activeSeal.maxSeals || 10}" />`}
              <span class="criterios-mob-sl-spacer"></span>
              <label class="sl-switch">
                <span>AUTO-MAX</span>
                <input type="checkbox" data-mob-sl-automax ${activeSeal.autoMax ? 'checked' : ''} />
              </label>
            </div>
          ` : ''}
          <div class="criterios-mob-list-head"><span>Estudiante</span><span>${crit && critEsSello ? 'Sellos · %' : 'Promedio %'}</span></div>
          <div class="criterios-mob-lista" role="list" aria-label="Conteo de sellos por estudiante">
            ${crit && !critEsSello
              ? `<div class="criterios-mob-empty"><p><strong>${esc(crit.titulo)}</strong> es un criterio de valoración normal (no es de sellos). Elige un criterio con ícono de sello o pulsa <strong>+</strong> para crear un nuevo criterio de sellos.</p><button type="button" data-mob-toggle="sellos">Ir a valoración normal</button></div>`
              : !filtradosSellos.length
              ? `<div class="criterios-mob-empty"><p>Sin estudiantes en este filtro.</p><button type="button" data-mob-limpiar-filtros>Mostrar todos</button></div>`
              : filtradosSellos.map(d => {
                  const origIdx = s.detalles.indexOf(d) + 1;
                  const ap = [d.paterno, d.materno].filter(Boolean).join(' ');
                  const rawVal = (crit && activeSeal && activeSeal.id) ? sellosLeerConteo(store, activeSeal.id, d, s.registro) : '';
                  const pct = (crit && activeSeal)
                    ? (sellosPorcentaje(store, activeSeal, d, s.registro) ?? 0)
                    : sellosPromedioGeneral(store, sealsAll.filter(sl => sl.dimension === s.dimension), d, s.registro);
                  const notaCol = rawVal === '' || pct <= 0 ? '' : (pct < 51 ? 'rojo' : (pct >= 90 ? 'verde' : 'celeste'));
                  return `<article class="criterios-mob-card" role="listitem" data-fila-criterios="${esc(d.id)}" data-nota-color="${notaCol}">
                    <button type="button" class="as-card-num" data-mob-sl-detail="${esc(d.id)}" aria-label="Ver desglose de sellos de ${esc(nombre(d))}">${origIdx}</button>
                    <div class="criterios-mob-identidad" data-mob-sl-detail="${esc(d.id)}" title="${esc(nombre(d))}">
                      <strong>${esc(d.nombres || ap || nombre(d))}</strong>
                      ${d.nombres && ap ? `<small>${esc(ap)}</small>` : ''}
                    </div>
                    ${crit ? `
                      <div class="sl-cell-interactive">
                        <input type="number" min="0" inputmode="numeric" class="sl-cell-input" data-mob-sl-inp data-mob-sl-det="${esc(d.id)}" value="${rawVal}" aria-label="Sellos de ${esc(nombre(d))}" />
                        <span class="sl-cell-grade ${rawVal === '' || pct <= 0 ? '' : (pct >= 51 ? 'is-pass' : 'is-fail')}">${pct}%</span>
                      </div>
                    ` : `<span class="sl-score-badge ${sellosScoreClass(pct)}">${pct}%</span>`}
                  </article>`;
                }).join('')}
          </div>`;
      }
      requestAnimationFrame(() => actualizarFluidoCriterios(dimFill, critFill));
      return `<section class="criterios-mob-shell is-sellos-mode" aria-label="Modo sellos en evaluación por criterios">
        ${row1Html}
        ${sellosBody}
      </section>`;
    }
    const filtrados = estudiantesVisiblesMovil(s, crit, dimMax);
    const filtrosDef = [
      ['bajo', 'Bajo / Postergado', conteos.bajo, '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>'],
      ['aprobado', 'Promovido', conteos.aprobado, '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>'],
      ['destacado', 'Destacado', conteos.destacado, '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.1 13.8-3.1-1.7-3.1 1.7.6-3.5-2.5-2.4 3.5-.5L12 6.2l1.5 3.2 3.5.5-2.5 2.4.6 3.5z"/></svg>'],
      ['pendiente', 'Pendientes', conteos.pendiente, '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6a2 2 0 0 1 2 2v14H7V6a2 2 0 0 1 2-2z"/><path d="M9 4V2h6v2"/><circle cx="15" cy="15" r="3"/><path d="M15 13.7V15l1 .8"/></svg>']
    ];
    const selMulti = s.movilMultiSel && s.movilSeleccionados ? s.movilSeleccionados.size : 0;
    const rapidasHtml = s.movilRayoAbierto ? `<div class="criterios-mob-rayo-bar" role="region" aria-label="Notas rápidas">
      ${crit ? `<div class="criterios-mob-rayo-pills">
        ${notasRapidasMovil(s, dimMax).map((v, idx) => `<button type="button" class="criterios-mob-rayo-pill" data-mob-rayo-val="${v}" data-mob-rayo-idx="${idx}">${v}</button>`).join('')}
      </div>` : '<p class="criterios-mob-rayo-empty">Añade un criterio con <b>+</b> para usar notas rápidas.</p>'}
    </div>` : '';
    const multiBarHtml = s.movilMultiSel ? `<div class="criterios-mob-multibar">
      <span><strong>${selMulti}</strong> seleccionado${selMulti === 1 ? '' : 's'} · Toca para marcar</span>
      <button type="button" data-mob-multi-salir>Listo</button>
    </div>` : '';
    const cabListaHtml = `<div class="criterios-mob-list-head"><span>Estudiante</span><span>${crit ? (s.data.sobre100 ? 'Nota · Final' : 'Nota') : 'Promedio final'}</span></div>`;
    const listaHtml = s.movilVista === 'tabla'
      ? tablaCriteriosMovil(s, dimensiones)
      : `${cabListaHtml}<div class="criterios-mob-lista" role="list" aria-label="Estudiantes en criterio">
          ${!filtrados.length
              ? `<div class="criterios-mob-empty"><p>Sin estudiantes en este filtro.</p><button type="button" data-mob-limpiar-filtros>Mostrar todos</button></div>`
              : filtrados.map(d => {
                  const origIdx = s.detalles.indexOf(d) + 1;
                  const ap = [d.paterno, d.materno].filter(Boolean).join(' ');
                  const estadoNum = numeral(s, d) === '-' ? 'pendiente' : Number(numeral(s, d)) >= 51 ? 'aprobado' : 'postergado';
                  const notaColor = notaColorMovil(s, d, crit, dimMax);
                  const m = media(s, d.id, s.dimension);
                  const totalDim = m.valor ?? (d[s.dimension] !== '' && d[s.dimension] != null ? d[s.dimension] : '0');
                  const marcadoMulti = s.movilMultiSel && s.movilSeleccionados?.has(String(d.id));
                  return `<article class="criterios-mob-card ${s.filaActiva === String(d.id) ? 'criterio-fila-activa' : ''} ${marcadoMulti ? 'is-multi-selected' : ''}" role="listitem" data-fila-criterios="${esc(d.id)}" data-estado="${estadoNum}" data-nota-color="${notaColor}">
                    <button type="button" class="as-card-num" aria-label="Ver calificaciones de ${esc(nombre(d))}">${origIdx}</button>
                    <div class="criterios-mob-identidad" title="${esc(nombre(d))}"><strong>${esc(d.nombres || ap || nombre(d))}</strong>${d.nombres && ap ? `<small>${esc(ap)}</small>` : ''}</div>
                    ${crit
                      ? `<div class="criterios-mob-nota-box">${inputNota(s, d, crit)}</div>${s.data.sobre100 ? `<div class="criterios-mob-total" data-mob-total="${esc(d.id)}"><span>FINAL</span><strong>${esc(totalDim)}</strong></div>` : ''}`
                      : `<div class="criterios-mob-total is-direct-final" data-mob-total="${esc(d.id)}"><span>FINAL</span><strong>${esc(totalDim)}</strong></div>`}
                  </article>`;
                }).join('')}
        </div>`;
    requestAnimationFrame(() => {
      actualizarFluidoCriterios(dimFill, critFill);
      sincronizarTopbarTablaMovil(s, icoLupa, icoGrid);
    });
    const tablaSearchHtml = s.movilVista === 'tabla' && s.movilBuscarAbierto
      ? `<div class="criterios-mob-row1"><div class="criterios-mob-search-pill">
          ${icoLupa}
          <input type="search" class="criterios-mob-search-input" placeholder="Buscar estudiante…" value="${esc(s.movilBusqueda || '')}" aria-label="Buscar estudiante" autocomplete="off">
          <button type="button" class="criterios-mob-search-clear" data-mob-limpiar-busq aria-label="Cerrar búsqueda">×</button>
        </div></div>`
      : '';
    return `<section class="criterios-mob-shell${s.movilVista === 'tabla' ? ' is-tabla-mode' : ''}" aria-label="Evaluación móvil por criterios">
      ${s.movilVista === 'tabla' ? tablaSearchHtml : row1Html}
      ${s.movilVista === 'tabla' ? '' : `<div class="criterios-mob-row2">
        <button type="button" class="criterios-mob-pill pastilla-asistencia criterios-mob-pill-crit" data-mob-abrir="criterio" style="--fill:${critFill}%" aria-label="Cambiar criterio">
          ${capaLiquidaHTML('crit', critContenido)}
        </button>
        <button type="button" class="criterios-mob-add" data-accion="nuevo" data-dimension="${esc(s.dimension)}" aria-label="Añadir criterio de ${esc(titulo(s.dimension))}" title="Añadir criterio">+</button>
      </div>`}
      <div class="criterios-mob-filtros ${s.movilRayoAbierto ? 'is-dimmed' : ''}" role="group" aria-label="Filtros por estado">
        ${filtrosDef.map(([id, label, count, svgIco]) => `<button type="button" class="criterios-mob-fchip" data-mob-filtro="${id}" data-zero="${count === 0}" aria-pressed="${s.movilFiltro === id}" aria-label="${label}: ${count}" title="${label}">${svgIco}<strong>${count}</strong></button>`).join('')}
      </div>
      ${rapidasHtml}
      ${multiBarHtml}
      ${listaHtml}
    </section>`;
  }
  function abrirSelectorMovilCriterios(s, tipo) {
    document.querySelector('dialog.criterios-mob-select-dialog')?.remove();
    const dlg = document.createElement('dialog');
    dlg.className = 'as-select-dialog criterios-mob-select-dialog';
    const tituloDlg = tipo === 'dimension' ? 'Seleccionar dimensión' : `Criterios de ${titulo(s.dimension)}`;
    dlg.innerHTML = `<div class="as-select-head"><h3>${esc(tituloDlg)}</h3><button type="button" class="as-select-close" aria-label="Cerrar"><svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div><div class="as-select-list"></div>`;
    dlg.querySelector('.as-select-close').onclick = () => dlg.close();
    dlg.onclick = ev => { if (ev.target === dlg) dlg.close(); };
    dlg.addEventListener('close', () => dlg.remove());
    const lista = dlg.querySelector('.as-select-list');
    const totalEst = s.detalles.length || 0;
    const itemsFluido = [];
    const crearClipItem = (idx, pct) => {
      const id = 'dlg_' + idx;
      asegurarClipCriterios();
      const defs = document.querySelector('#svg-clip-criterios defs');
      if (defs && !document.getElementById('critRutaFront_' + id)) {
        defs.insertAdjacentHTML('beforeend',
          `<clipPath id="critClipBack_${id}" clipPathUnits="objectBoundingBox"><path id="critRutaBack_${id}" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>` +
          `<clipPath id="critClipMid_${id}" clipPathUnits="objectBoundingBox"><path id="critRutaMid_${id}" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>` +
          `<clipPath id="critClipFront_${id}" clipPathUnits="objectBoundingBox"><path id="critRutaFront_${id}" d="M 0,0 L 0,0 L 0,1 L 0,1 Z" /></clipPath>`
        );
      }
      itemsFluido.push({ id, obj: Math.max(0, Math.min(1, (pct || 0) / 100)), actual: 0 });
      return id;
    };
    if (tipo === 'dimension') {
      Object.keys(limites(s.registro.tipo)).forEach((dim, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'as-select-opt pastilla-asistencia' + (dim === s.dimension ? ' is-active' : '');
        const cant = grupo(s, dim).length;
        const pct = porcentajeDimensionMovil(s, dim);
        const clipId = crearClipItem(idx, pct);
        const contenido = `<span class="as-select-lbl"><strong class="as-mod-tag">${limites(s.registro.tipo)[dim]} pts</strong> <span class="as-mod-rest">${esc(titulo(dim))} (${cant})</span></span>${dim === s.dimension ? '<i>✓</i>' : ''}`;
        btn.innerHTML = capaLiquidaHTML(clipId, contenido);
        btn.onclick = () => {
          dlg.close();
          s.dimension = dim;
          s.criterioId = grupo(s, dim)[0]?.id || null;
          s.movilFiltro = 'todos';
          dibujar(s);
        };
        lista.append(btn);
      });
    } else {
      const cs = grupo(s, s.dimension);
      cs.forEach((c, idx) => {
        const row = document.createElement('div');
        row.className = 'criterios-mob-opt-row';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'as-select-opt pastilla-asistencia' + (c.id === s.criterioId ? ' is-active' : '');
        const evalCrit = totalEst ? s.detalles.filter(d => { const v = s.notas.get(key(d.id, c.id)); return v !== '' && v != null; }).length : 0;
        const pct = totalEst ? Math.round((evalCrit / totalEst) * 100) : 0;
        const clipId = crearClipItem(idx, pct);
        const esSello = esCriterioDeSello(s, c);
        const icoSelloOpt = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;margin-right:5px;vertical-align:middle"><path d="M5 20h14M6 16h12v2H6zM10 16v-4a2 2 0 1 1 4 0v4"/></svg>';
        const contenido = `<span class="as-select-lbl" style="display:inline-flex;align-items:center;gap:4px">${esSello ? icoSelloOpt : ''}<span>${esc(c.titulo)}</span></span>${c.id === s.criterioId ? '<i>✓</i>' : ''}`;
        btn.innerHTML = capaLiquidaHTML(clipId, contenido);
        btn.onclick = () => {
          dlg.close();
          s.criterioId = c.id;
          s.movilSellosActivo = esSello;
          s.movilSellosVista = 'registro';
          s.movilFiltro = 'todos';
          if (esSello) s.movilRayoAbierto = false;
          dibujar(s);
        };
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'criterios-mob-opt-edit';
        editBtn.setAttribute('aria-label', 'Editar ' + c.titulo);
        editBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
        editBtn.onclick = () => { dlg.close(); editar(s, c.dimension, c); };
        row.append(btn, editBtn);
        lista.append(row);
      });
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'criterios-mob-opt-add';
      addBtn.textContent = '+ Añadir criterio en ' + titulo(s.dimension);
      addBtn.onclick = () => { dlg.close(); editar(s, s.dimension); };
      lista.append(addBtn);
    }
    let dlgRaf = 0, dlgLast = 0;
    const animarDlg = (ts = performance.now()) => {
      if (!dlg.isConnected || !dlg.open) { dlgRaf = 0; return; }
      const dt = dlgLast ? Math.min(0.05, Math.max(0.001, (ts - dlgLast) / 1000)) : 0.016;
      dlgLast = ts;
      fluidoCrit.fase += dt * 1.15;
      for (const it of itemsFluido) {
        it.actual += (it.obj - it.actual) * (1 - Math.exp(-4.2 * dt));
        pintarRutaFluido(it.id, it.actual, 'dialog.criterios-mob-select-dialog .as-select-opt');
      }
      dlgRaf = requestAnimationFrame(animarDlg);
    };
    dlg.addEventListener('close', () => { if (dlgRaf) cancelAnimationFrame(dlgRaf); });
    document.body.append(dlg);
    abrirDialogoCriterios(dlg);
    dlgRaf = requestAnimationFrame(animarDlg);
  }
  function aplicarNotaRapidaMovil(s, valorRaw) {
    const crit = grupo(s, s.dimension).find(c => c.id === s.criterioId) || grupo(s, s.dimension)[0];
    if (!crit) return;
    const dimMax = limites(s.registro.tipo)[s.dimension];
    const visibles = estudiantesVisiblesMovil(s, crit, dimMax);
    const objetivos = (s.movilMultiSel && s.movilSeleccionados?.size)
      ? s.detalles.filter(d => s.movilSeleccionados.has(String(d.id)))
      : visibles;
    if (!objetivos.length) return;
    const val = valorRaw === '' ? '' : Number(valorRaw);
    for (const d of objetivos) {
      const k = key(d.id, crit.id);
      s.notas.set(k, val);
      s.origenes.set(k, 'manual');
      const m = media(s, d.id, crit.dimension);
      if (m.completo) { s.forzadas.add(key(d.id, crit.dimension)); oficial(s, d, crit.dimension, m.valor); }
    }
    marcar(s, crit.dimension);
    refrescar(s);
  }
  function actualizarDesplazamiento(s){
    const wrap=s.host.querySelector('.criterios-tabla-wrap'),barra=s.host.querySelector('.criterios-desplazamiento');if(!wrap||!barra)return;
    const tabla=wrap.querySelector('table'),css=getComputedStyle(tabla);
    const fijos=44+['paterno','materno','nombres'].reduce((n,c)=>n+(parseFloat(css.getPropertyValue('--criterios-'+c))||0),0);
    wrap.classList.toggle('criterios-identidad-libre',wrap.clientWidth-fijos<100);
    const max=Math.max(0,wrap.scrollWidth-wrap.clientWidth),rango=barra.querySelector('input');
    const prevHidden=barra.hidden,prevMax=rango.max,prevVal=rango.value;
    barra.hidden=max<2;rango.max=max;rango.value=wrap.scrollLeft;
    barra.querySelector('[data-desplazar="-1"]').disabled=wrap.scrollLeft<1;
    barra.querySelector('[data-desplazar="1"]').disabled=wrap.scrollLeft>=max-1;
    if(prevHidden!==barra.hidden||prevMax!==rango.max||prevVal!==rango.value)window.actualizarAccionesSuperioresCalif?.();
  }
  function asegurarCeldaVisible(s,input){
    if(input.closest('.movil-planilla')){window.asegurarNotaMovil?.(input);return;}
    const wrap=input.closest('.criterios-tabla-wrap');if(!wrap)return;
    actualizarDesplazamiento(s);
    const r=wrap.getBoundingClientRect(),celda=input.getBoundingClientRect();
    const fila=input.closest('tr'),fijos=wrap.classList.contains('criterios-identidad-libre')?[]:[...fila.querySelectorAll('.criterios-identidad')];
    const izquierda=Math.max(r.left,0,...fijos.map(el=>el.getBoundingClientRect().right))+5,derecha=Math.min(r.right,innerWidth)-6;
    if(celda.left<izquierda)wrap.scrollLeft-=izquierda-celda.left;
    else if(celda.right>derecha)wrap.scrollLeft+=celda.right-derecha;
    actualizarDesplazamiento(s);
  }
  function prepararDesplazamiento(s){
    s.observadorAncho?.disconnect();
    const wrap=s.host.querySelector('.criterios-tabla-wrap');if(!wrap)return;
    const barra=document.createElement('div');barra.className='criterios-desplazamiento';
    barra.innerHTML='<span>Mover criterios</span><button type="button" data-desplazar="-1" aria-label="Desplazar criterios a la izquierda"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="m14 6-6 6 6 6"/></svg></button><input type="range" min="0" step="1" value="0" aria-label="Desplazamiento horizontal de los criterios"><button type="button" data-desplazar="1" aria-label="Desplazar criterios a la derecha"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="m10 6 6 6-6 6"/></svg></button>';
    wrap.before(barra);
    barra.querySelector('input').oninput=e=>{wrap.scrollLeft=Number(e.target.value);};
    barra.querySelectorAll('button').forEach(b=>b.onclick=()=>{wrap.scrollLeft+=Number(b.dataset.desplazar)*Math.max(100,wrap.clientWidth*.4);actualizarDesplazamiento(s);});
    wrap.addEventListener('scroll',()=>actualizarDesplazamiento(s),{passive:true});
    wrap.addEventListener('wheel',e=>{if(e.shiftKey&&e.deltaY){e.preventDefault();wrap.scrollLeft+=e.deltaY;}},{passive:false});
    s.observadorAncho?.disconnect();s.observadorAncho=new ResizeObserver(()=>actualizarDesplazamiento(s));s.observadorAncho.observe(wrap);
    actualizarDesplazamiento(s);
  }
  function capturarVista(s){
    const tabla=s.host.querySelector('.criterios-tabla-wrap'),padres=[];
    for(let el=s.host.parentElement;el;el=el.parentElement)padres.push({el,x:el.scrollLeft,y:el.scrollTop});
    return {x:tabla?.scrollLeft||0,y:tabla?.scrollTop||0,padres};
  }
  function restaurarVista(s,vista){
    if(!s.host.isConnected)return;
    const tabla=s.host.querySelector('.criterios-tabla-wrap');
    if(tabla){tabla.scrollLeft=vista.x;tabla.scrollTop=vista.y;}
    for(const {el,x,y} of vista.padres)if(el.isConnected){el.scrollLeft=x;el.scrollTop=y;}
  }
  function aplicarAsistenciaEnCriterios(s) {
    if (!s?.data?.habilitado) return;
    const allSync = (typeof window.lsGet === 'function' ? window.lsGet('cea_asistencia_criterio_sync', {}) : null) || {};
    const reg = s.registro || {};
    const clave = [reg.areaKey, reg.nivel, reg.moduloCodigo, reg.gestion, reg.semestre, reg.paralelo || 'A'].join('|');
    const sync = allSync[clave];
    if (!sync || !sync.dimension || !Object.prototype.hasOwnProperty.call(limites(reg.tipo), sync.dimension)) return;
    if (s._asistenciaAplicada === sync.fechaSync || !Object.keys(sync.notas || {}).length) return;
    s._asistenciaAplicada = sync.fechaSync;
    const claveAplicada = 'cea_asistencia_criterio_aplicada_' + reg.id;
    const guardadas = lsGet(claveAplicada, {}) || {};
    s.asistenciaPendiente = {clave:claveAplicada, revisiones:{}};
    let crit = s.data.criterios.find(c => c.activo && c.dimension === sync.dimension && String(c.titulo || '').trim().toLowerCase() === String(sync.titulo || 'Asistencia').trim().toLowerCase());
    if (!crit) {
      crit = { id: 'crit-asis-' + Date.now(), dimension: sync.dimension, titulo: sync.titulo || 'Asistencia', orden: s.data.criterios.length + 1, activo: true };
      s.data.criterios.push(crit);
      marcar(s, sync.dimension);
    }
    const maxDim = limites(reg.tipo)[sync.dimension];
    let huboCambio = false;
    for (const d of s.detalles) {
      const prefijo = 'DET-' + reg.id + '-';
      const id = [d.matriculaId, String(d.id).startsWith(prefijo) ? String(d.id).slice(prefijo.length) : '', d.id, d.ci]
        .find(k => k && Object.hasOwn(sync.notas,k));
      if (!id) continue;
      const revision = sync.revisiones?.[id] || sync.fechaSync;
      if (guardadas[id] === revision) continue;
      const pct = sync.notas[id];
      if (pct == null || pct === '') continue;
      const val = s.data.sobre100 ? Math.round(Number(pct)) : Math.round(Number(pct) * maxDim / 100);
      const k = key(d.id, crit.id);
      if (String(s.notas.get(k) ?? '') !== String(val)) {
        s.notas.set(k, val);
        s.origenes.set(k,'automatico');
        s.forzadas.add(key(d.id,sync.dimension));
        huboCambio = true;
      }
      s.asistenciaPendiente.revisiones[id] = revision;
    }
    if (huboCambio || Object.keys(s.asistenciaPendiente.revisiones).length) marcar(s, sync.dimension);
  }
  function aplicarFuentesExternasEnCriterios(s) {
    if (!s?.data?.habilitado) return;
    const allExt = (typeof window.lsGet === 'function' ? window.lsGet('cea_criterios_externos_sync', {}) : null) || {};
    const reg = s.registro || {};
    const clave = [reg.areaKey, reg.nivel, reg.moduloCodigo, reg.gestion, reg.semestre, reg.paralelo || 'A'].join('|');
    const fuentes = allExt[clave];
    if (!fuentes || typeof fuentes !== 'object') return;
    s._extAplicadas = s._extAplicadas || {};
    const prefijo = 'DET-' + reg.id + '-';
    const lims = limites(reg.tipo);
    for (const [sourceId, sync] of Object.entries(fuentes)) {
      if (!sync || !sync.dimension || !sync.titulo) continue;
      let targetDim = sync.dimension;
      if (!Object.prototype.hasOwnProperty.call(lims, targetDim)) {
        if (targetDim === 'hacer' && Object.prototype.hasOwnProperty.call(lims, 'proceso')) targetDim = 'proceso';
        else if ((targetDim === 'proceso' || targetDim === 'producto') && Object.prototype.hasOwnProperty.call(lims, 'hacer')) targetDim = 'hacer';
        else continue;
      }
      if (!sync.notas || !Object.keys(sync.notas).length) continue;
      if (s._extAplicadas[sourceId] === sync.fechaSync) continue;
      s._extAplicadas[sourceId] = sync.fechaSync;
      const tituloNorm = String(sync.titulo).trim().toLowerCase();
      let crit = s.data.criterios.find(c => c.activo && c.dimension === targetDim && String(c.titulo || '').trim().toLowerCase() === tituloNorm);
      if (!crit) {
        crit = {
          id: 'crit-ext-' + sourceId.replace(/[^a-zA-Z0-9_-]/g, ''),
          dimension: targetDim,
          titulo: String(sync.titulo).trim(),
          orden: s.data.criterios.length + 1,
          activo: true
        };
        s.data.criterios.push(crit);
        marcar(s, targetDim);
      }
      const maxDim = lims[targetDim];
      let huboCambio = false;
      for (const d of s.detalles) {
        const matchKey = [
          d.matriculaId,
          String(d.id).startsWith(prefijo) ? String(d.id).slice(prefijo.length) : '',
          d.id,
          d.ci
        ].find(k => k && Object.hasOwn(sync.notas, String(k)));
        if (!matchKey) continue;
        const pct = sync.notas[String(matchKey)];
        if (pct == null || pct === '') continue;
        const val = s.data.sobre100 ? Math.round(Number(pct)) : Math.round(Number(pct) * maxDim / 100);
        const k = key(d.id, crit.id);
        if (String(s.notas.get(k) ?? '') !== String(val)) {
          s.notas.set(k, val);
          s.origenes.set(k, 'automatico');
          s.forzadas.add(key(d.id, targetDim));
          huboCambio = true;
        }
      }
      if (huboCambio) marcar(s, targetDim);
    }
  }
  function dibujar(s) {
    if(!s.host.isConnected)return;
    _estadoSellosActivo = s;
    aplicarAsistenciaEnCriterios(s);
    aplicarFuentesExternasEnCriterios(s);
    const vista=capturarVista(s),redibujo=s.redibujo=(s.redibujo||0)+1;
    s.host.closest('#docente-planilla-container, #admin-planilla-container')?.classList.toggle('calif-con-criterios',!!s.data.habilitado);
    const movil=window.matchMedia('(max-width:900px)').matches;
    const dimensiones=Object.keys(limites(s.registro.tipo));
    if(!dimensiones.includes(s.dimension))s.dimension=dimensiones[0];
    const d=s.detalles.find(d=>String(d.id)===s.alumno) || s.detalles[0];
    if(d)s.alumno=String(d.id);
    if(!s.filaActiva){
      const filaBase=s.host.closest('#docente-planilla-container, #admin-planilla-container')?.querySelector('.calif-eval-table tbody tr.row-eval-active');
      const idxBase=filaBase?.dataset.filaRegistro!=null?Number(filaBase.dataset.filaRegistro):-1;
      if(idxBase>=0&&s.detalles[idxBase])s.filaActiva=String(s.detalles[idxBase].id);
    }
    bloquearPromedios(s);
    s.host.innerHTML=`<input type="checkbox" role="switch" data-control="habilitado" style="position:absolute;opacity:0;pointer-events:none;width:0;height:0" ${s.data.habilitado?'checked':''}>${s.data.habilitado?`<div class="criterios-interruptores"><label title="Evalúa cada criterio sobre 100 y convierte el promedio a la escala de su dimensión"><input type="checkbox" role="switch" data-control="sobre100" aria-label="Evaluar criterios sobre 100" ${s.data.sobre100?'checked':''}> Sobre 100</label></div>`:''}<p data-estado-criterios role="status" aria-live="polite" ${!s.data.habilitado?'hidden':''}>${s.version!==s.confirmada?'Cambios pendientes de guardar.':'Preferencias cargadas. Activar esta opción no cambia las notas existentes.'}</p>
    ${s.data.habilitado?`<p class="criterios-ayuda">Añade criterios con +. Las notas oficiales se mantienen hasta completar los criterios y pulsar Guardar. La autoevaluación admite sus propios criterios y suma hasta 10 puntos a la calificación final.</p><button type="button" data-accion="copiar">Copiar criterios de otro módulo</button>
    ${movil ? criteriosMovilUI(s,dimensiones) : tablaCriterios(s,dimensiones)}<div class="criterios-movil"><label>Estudiante<select data-control="alumno">${s.detalles.map(d=>`<option value="${esc(d.id)}" ${String(d.id)===s.alumno?'selected':''}>${esc(nombre(d))}</option>`).join('')}</select></label><label>Dimensión<select data-control="dimension">${dimensiones.map(dim=>`<option value="${dim}" ${dim===s.dimension?'selected':''}>${titulo(dim)} (${limites(s.registro.tipo)[dim]})</option>`).join('')}</select></label><button type="button" data-accion="nuevo" data-dimension="${s.dimension}">+ Añadir criterio</button>${d?grupo(s,s.dimension).map(c=>`<div class="criterio-movil-fila"><label><span data-criterio-cabecera="${esc(c.id)}" tabindex="0" title="Doble toque para editar; mantén pulsado para mover">${esc(c.titulo)}</span> ${inputNota(s,d,c)}</label></div>`).join('')+`<div class="criterio-promedio" data-preview="${esc(key(d.id,s.dimension))}">${resultado(s,d,s.dimension)}</div><div class="criterios-final-movil"><strong>Calificación final · Numeral (100): <span data-numeral-detalle="${esc(d.id)}">${esc(numeral(s,d))}</span></strong><div class="criterios-observacion" data-observacion-detalle="${esc(d.id)}">${observacion(s,d,true)}</div></div>`:''}</div>
    ${s.data.criterios.some(c=>!c.activo)?`<details><summary>Criterios archivados</summary>${s.data.criterios.filter(c=>!c.activo).map(c=>`<p>${esc(c.titulo)} · ${titulo(c.dimension)} <button type="button" data-accion="restaurar" data-id="${esc(c.id)}">Recuperar</button></p>`).join('')}</details>`:''}
    <p class="criterios-ayuda">Las dimensiones sin criterios se pueden completar en su casilla de promedio. Los promedios incompletos no reemplazan las notas oficiales. Heteroevaluación: 90 puntos; autoevaluación: 10 puntos; calificación final: 100 puntos.</p>`:''}`;
    prepararDesplazamiento(s);restaurarVista(s,vista);
    const tablaCrit = s.host.querySelector('.criterios-registro:not(.movil-planilla)');
    if (tablaCrit) {
      window.ceaVincularResaltadoColumna?.(tablaCrit, 4);
      if (s.colActiva?.length) window.ceaResaltarColumnaTabla?.(tablaCrit, s.colActiva);
    }
    window.actualizarFiltroRegistroCalif?.();
    window.actualizarAccionesSuperioresCalif?.();
    requestAnimationFrame(()=>{if(s.redibujo===redibujo)restaurarVista(s,vista);});
  }
  function refrescar(s) {
    actualizarAnchosCriterios(s);
    refrescarFinales(s);
    s.host.querySelectorAll('[data-preview]').forEach(el=>{const [id,dim]=JSON.parse(el.dataset.preview);const d=s.detalles.find(d=>String(d.id)===id);if(d)el.innerHTML=resultado(s,d,dim);});
    s.host.querySelectorAll('.criterio-nota').forEach(input=>{const k=key(input.dataset.detalle,input.dataset.criterio);if(document.activeElement!==input)input.value=s.notas.get(k)??'';input.dataset.origen=s.origenes.get(k)||'manual';input.title=input.dataset.origen==='automatico'?'Ajustado automáticamente desde la nota oficial':'Evaluación manual';});
    if (s.host.querySelector('.criterios-mob-shell')) {
      const { dimMax, crit, dimFill, critFill, conteos } = metricasMovilCriterios(s);
      actualizarFluidoCriterios(dimFill, critFill);
      for (const [k, v] of Object.entries(conteos)) {
        const chip = s.host.querySelector('.criterios-mob-fchip[data-mob-filtro="' + k + '"]');
        if (chip) { chip.dataset.zero = String(v === 0); const st = chip.querySelector('strong'); if (st) st.textContent = v; }
      }
      s.host.querySelectorAll('.criterios-mob-card').forEach(card => {
        const d = s.detalles.find(x => String(x.id) === card.dataset.filaCriterios);
        if (!d) return;
        card.dataset.notaColor = notaColorMovil(s, d, crit, dimMax);
        card.dataset.estado = numeral(s, d) === '-' ? 'pendiente' : Number(numeral(s, d)) >= 51 ? 'aprobado' : 'postergado';
        const totalEl = card.querySelector('[data-mob-total] strong');
        if (totalEl) {
          const m = media(s, d.id, s.dimension);
          totalEl.textContent = m.valor ?? (d[s.dimension] !== '' && d[s.dimension] != null ? d[s.dimension] : '0');
        }
      });
    }
  }
  function abrirDialogoCriterios(dialog){if(window.mostrarDialogoAcademico)window.mostrarDialogoAcademico(dialog);else dialog.showModal();}
  function solicitarEliminarCriterio(s,criterio,editor){
    if(s.confirmacionEliminar?.open)return;
    const dialog=document.createElement('dialog');dialog.className='criterios-dialog criterios-confirmar-quitar';s.confirmacionEliminar=dialog;
    dialog.setAttribute('aria-labelledby','titulo-quitar-criterio');
    dialog.innerHTML='<h3 id="titulo-quitar-criterio">¿Quitar este criterio?</h3><p class="criterio-eliminacion-nombre">'+esc(criterio.titulo)+'</p><p>Sus calificaciones se eliminarán para todos los estudiantes de este módulo.</p><p>El cambio se confirma al pulsar <strong>Guardar</strong>. Las calificaciones de los demás criterios se mantienen.</p><div><button type="button" data-cancelar-quitar>Cancelar</button><button type="button" data-confirmar-quitar>Quitar criterio</button></div>';
    document.body.append(dialog);dialog.querySelector('[data-cancelar-quitar]').onclick=()=>dialog.close();
    if(s.data.eliminacionDefinitiva!==true){const aviso=document.createElement('p');aviso.setAttribute('role','alert');aviso.textContent='Actualiza Apps Script y publica una nueva versión para habilitar la eliminación definitiva.';dialog.querySelector('div').before(aviso);dialog.querySelector('[data-confirmar-quitar]').disabled=true;}
    dialog.addEventListener('close',()=>{dialog.remove();if(s.confirmacionEliminar===dialog)s.confirmacionEliminar=null;});
    dialog.querySelector('[data-confirmar-quitar]').onclick=()=>{
      if(s.original.criterios.some(c=>c.id===criterio.id))s.eliminados.add(criterio.id);
      s.data.criterios=s.data.criterios.filter(c=>c.id!==criterio.id);
      for(const k of [...s.notas.keys()])if(JSON.parse(k)[1]===criterio.id){s.notas.delete(k);s.origenes.delete(k);}
      marcar(s,criterio.dimension);
      for(const d of s.detalles){const m=media(s,d.id,criterio.dimension);if(m.completo){s.forzadas.add(key(d.id,criterio.dimension));oficial(s,d,criterio.dimension,m.valor);}else s.forzadas.delete(key(d.id,criterio.dimension));}
      dibujar(s);dialog.close();if(editor?.open)editor.close();
    };
    abrirDialogoCriterios(dialog);
  }
  function abrirEditarCriterioUnico(s, critId) {
    if (!critId) return;
    const now = Date.now();
    if (s.ultimoAbrirEditarCrit && now - s.ultimoAbrirEditarCrit < 450) return;
    const c = s.data.criterios.find(x => String(x.id) === String(critId));
    if (!c) return;
    s.ultimoAbrirEditarCrit = now;
    s.ignorarDobleCriterio = now + 500;
    editar(s, c.dimension, c);
  }
  function editar(s, dimension, criterio) {
    const vista=capturarVista(s),turno=s.dialogoVista=(s.dialogoVista||0)+1;s.dimension=dimension;
    const dialog=document.createElement('dialog');dialog.className='criterios-dialog';
    dialog.innerHTML=`<form><h3>${criterio?'Editar':'Añadir'} criterio de ${titulo(dimension)}</h3><label>Descripción del criterio<input name="titulo" required maxlength="180" value="${esc(criterio?.titulo || '')}" autocomplete="off"></label><p>Todos los criterios de la dimensión tienen el mismo valor en el promedio.</p><div>${criterio?'<button type="button" data-quitar-criterio>Quitar criterio</button>':''}<button type="button" data-cancelar>Cancelar</button><button type="submit">Aceptar</button></div></form>`;
    document.body.append(dialog);dialog.querySelector('[data-cancelar]').onclick=()=>dialog.close();
    const quitar=dialog.querySelector('[data-quitar-criterio]');if(quitar)quitar.onclick=()=>solicitarEliminarCriterio(s,criterio,dialog);
    dialog.addEventListener('close',()=>{dialog.remove();if(s.dialogoVista!==turno)return;restaurarVista(s,vista);requestAnimationFrame(()=>{if(s.dialogoVista===turno)restaurarVista(s,vista);});});
    dialog.querySelector('form').onsubmit=e=>{e.preventDefault();const titulo=dialog.querySelector('input').value.trim();if(!titulo)return;
      if(criterio)criterio.titulo=titulo;else{
        const nuevo={id:window.ceaPersistencia.generarUUID(),dimension,titulo,orden:s.data.criterios.length,activo:true};
        s.data.criterios.push(nuevo);s.dimension=dimension;s.criterioId=nuevo.id;
        if(s.movilSellosActivo){
          const storeSl=sellosLeerStore();
          sellosParaCriterio(storeSl,s,nuevo,true);
        }
      }
      marcar(s,dimension);dibujar(s);dialog.close();dialog.remove();};abrirDialogoCriterios(dialog);
  }
  let _plantillasServidorCache = null;
  let _criteriosOrigenCache = new Map();
  async function copiar(s) {
    const estado=s.host.querySelector('[data-estado-criterios]');
    const dialog=document.createElement('dialog');dialog.className='criterios-dialog criterios-copiar-dialogo';
    const opcionTexto=p=>[p.modulo,p.nivel,'Par. '+(p.paralelo||'A'),p.gestion,p.semestre].filter(Boolean).join(' · ');

    const catalogo=window.catalogoCopiarCriterios?.(s.registro);
    const construirMapaPlantillas=(servidor=[])=>{
      const mapa=new Map();
      for(const p of servidor){
        if(p&&p.id&&p.id!==s.registro.id)mapa.set(String(p.id),{...p,fuente:'servidor'});
      }
      for(const [clave,dato] of precargados.entries()){
        if(!clave.startsWith(s.token+':')||!dato?.registroId||dato.registroId===s.registro.id)continue;
        const activos=(dato.criterios||[]).filter(c=>c.activo);
        if(!activos.length)continue;
        const reg=window.getRegistros?.().find(r=>String(r.id)===String(dato.registroId));
        if(!reg)continue;
        mapa.set(String(reg.id),{
          id:reg.id,areaKey:reg.areaKey||reg.carreraAreaKey,
          modulo:reg.modulo||reg.moduloNombre||reg.moduloCodigo||'Módulo',
          nivel:reg.nivel||'',paralelo:reg.paralelo||'A',gestion:reg.gestion||'',semestre:reg.semestre||'',
          criteriosLocales:activos,fuente:'local'
        });
      }
      for(const est of estados.values()){
        const r=est?.registro;
        if(!r||r.id===s.registro.id)continue;
        const activos=(est.data?.criterios||[]).filter(c=>c.activo);
        if(!activos.length)continue;
        mapa.set(String(r.id),{
          id:r.id,areaKey:r.areaKey||r.carreraAreaKey,
          modulo:r.modulo||r.moduloNombre||r.moduloCodigo||'Módulo',
          nivel:r.nivel||'',paralelo:r.paralelo||'A',gestion:r.gestion||'',semestre:r.semestre||'',
          criteriosLocales:activos,fuente:'local'
        });
      }
      return mapa;
    };

    let mapaPlantillas=construirMapaPlantillas(_plantillasServidorCache||[]);
    let plantillas=[...mapaPlantillas.values()];
    let opcionesOrigen=[];

    const destinoTxt=[s.registro.gestion?'Gestión '+s.registro.gestion:'', s.registro.nivel, 'Paralelo '+(s.registro.paralelo||'A'), s.registro.modulo||s.registro.moduloNombre||s.registro.moduloCodigo].filter(Boolean).join(' · ');

    dialog.innerHTML=`<form>
      <div class="criterios-copiar-head">
        <h3>Copiar y pegar criterios</h3>
        <button type="button" class="criterios-copiar-x" data-cancelar aria-label="Cerrar">×</button>
      </div>
      <div class="criterios-copiar-destino"><strong>Destino:</strong> <span>${esc(destinoTxt)}</span></div>
      <div class="criterios-copiar-filtros">
        <label>Gestión
          <select name="gestion"></select>
        </label>
        <label>Nivel
          <select name="nivel"></select>
        </label>
        <label>Paralelo
          <select name="paralelo"></select>
        </label>
        <label>Módulo de origen
          <select name="origen"></select>
        </label>
      </div>
      <div class="criterios-copiar-toolbar">
        <span data-resumen-sel>Elige en las columnas los criterios a pegar</span>
        <div>
          <button type="button" data-sel-todos>Todos</button>
          <button type="button" data-sel-ninguno>Ninguno</button>
        </div>
      </div>
      <div class="criterios-copiar-preview" data-preview-copia></div>
      <p role="status"></p>
      <div class="criterios-copiar-acciones">
        <button type="button" data-cancelar>Cancelar</button>
        <button type="submit">Pegar aquí</button>
      </div>
    </form>`;

    document.body.append(dialog);
    const selGestion=dialog.querySelector('select[name="gestion"]');
    const selNivel=dialog.querySelector('select[name="nivel"]');
    const selParalelo=dialog.querySelector('select[name="paralelo"]');
    const selOrigen=dialog.querySelector('select[name="origen"]');
    const previewBox=dialog.querySelector('[data-preview-copia]');
    const btnSubmit=dialog.querySelector('[type="submit"]');
    const statusEl=dialog.querySelector('[role="status"]');
    const resumenEl=dialog.querySelector('[data-resumen-sel]');
    let listaActual=[];

    const actualizarContador=()=>{
      const marcados=previewBox.querySelectorAll('input[type="checkbox"]:checked').length;
      btnSubmit.disabled=marcados===0;
      btnSubmit.textContent=marcados?`Pegar ${marcados} criterio${marcados===1?'':'s'}`:'Pegar aquí';
    };

    const obtenerListaOrigen=async(origen)=>{
      if(!origen)return [];
      if(Array.isArray(origen.criteriosLocales))return origen.criteriosLocales;
      if(_criteriosOrigenCache.has(origen.id))return _criteriosOrigenCache.get(origen.id);
      const datos=await enviarGoogleSheet({action:'obtener-criterios-evaluacion',registro:{id:origen.id,areaKey:origen.areaKey}});
      const lista=(datos?.criteriosEvaluacion?.criterios||[]).filter(c=>c.activo);
      _criteriosOrigenCache.set(origen.id,lista);
      return lista;
    };

    const renderPreview=async()=>{
      const origen=opcionesOrigen.find(p=>String(p.key)===selOrigen.value)||plantillas.find(p=>String(p.id)===selOrigen.value);
      if(!origen || origen.sinCriterios){
        listaActual=[];
        previewBox.innerHTML='<span class="criterios-copiar-vacio">'+(origen?.sinCriterios?'✕ Este módulo aún no tiene criterios guardados.':'No hay módulos disponibles en este filtro.')+'</span>';
        actualizarContador();
        return;
      }
      const tieneLocal=Array.isArray(origen.criteriosLocales)||_criteriosOrigenCache.has(origen.id);
      if(!tieneLocal){
        btnSubmit.disabled=true;
        previewBox.innerHTML='<span class="criterios-copiar-vacio">Cargando criterios del módulo…</span>';
      }
      try {
        const lista=await obtenerListaOrigen(origen);
        if(!dialog.isConnected)return;
        const validos=lista.filter(c=>c.activo&&Object.prototype.hasOwnProperty.call(limites(s.registro.tipo),c.dimension));
        listaActual=validos;
        if(!validos.length){
          previewBox.innerHTML='<span class="criterios-copiar-vacio">✕ Este módulo no tiene criterios activos compatibles.</span>';
          actualizarContador();
          return;
        }
        const ordenBase=['ser','saber','hacer','decidir','autoevaluacion'];
        const porDim=new Map();
        for(const d of ['ser','saber','hacer','decidir'])if(Object.prototype.hasOwnProperty.call(limites(s.registro.tipo),d))porDim.set(d,[]);
        for(const c of validos){
          if(!porDim.has(c.dimension))porDim.set(c.dimension,[]);
          porDim.get(c.dimension).push(c);
        }
        const entradas=[...porDim.entries()].sort((a,b)=>ordenBase.indexOf(a[0])-ordenBase.indexOf(b[0]));
        previewBox.innerHTML=`<div class="criterios-copiar-columnas" data-cols="${entradas.length}">${entradas.map(([dim,items])=>`
          <div class="criterios-copiar-grupo">
            <div class="criterios-copiar-dim">${esc(titulo(dim)||dim)} (${items.length})</div>
            <div class="criterios-copiar-chips">
              ${items.length?items.map((it)=>{
                const existe=s.data.criterios.some(c=>c.activo&&c.dimension===it.dimension&&c.titulo===it.titulo);
                return `<label class="criterio-copiar-chip ${existe?'is-exists':''}"><input type="checkbox" data-criterio-pick="${esc(it.id)}" data-dim="${esc(it.dimension)}" ${existe?'':'checked'}><span>${esc(it.titulo)}${existe?' <em>(ya está)</em>':''}</span></label>`;
              }).join(''):'<span class="criterios-copiar-vacio">Sin criterios</span>'}
            </div>
          </div>
        `).join('')}</div>`;
        actualizarContador();
      } catch(err){
        previewBox.innerHTML=`<span class="criterios-copiar-vacio">${esc(err.message||'No se pudieron cargar los criterios.')}</span>`;
        actualizarContador();
      }
    };

    const poblarOrigen=(nivelCambio='gestion')=>{
      if(catalogo){
        const gestSet=new Set([...catalogo.gestiones, ...plantillas.map(p=>String(p.gestion||'')).filter(Boolean)]);
        const gestiones=[...gestSet].sort((a,b)=>b.localeCompare(a,'es',{numeric:true}));
        const prevG=selGestion.value;
        selGestion.innerHTML=gestiones.map(g=>`<option value="${esc(g)}">Gestión ${esc(g)}</option>`).join('');
        if(gestiones.includes(prevG))selGestion.value=prevG;
        else if(nivelCambio==='gestion'&&s.registro.gestion&&gestiones.includes(String(s.registro.gestion)))selGestion.value=String(s.registro.gestion);
        const gAct=selGestion.value;

        const nivs=catalogo.niveles;
        const prevN=selNivel.value;
        selNivel.innerHTML=nivs.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
        if(nivs.includes(prevN))selNivel.value=prevN;
        else if(s.registro.nivel&&nivs.includes(s.registro.nivel))selNivel.value=s.registro.nivel;
        const nAct=selNivel.value;

        const pars=catalogo.paralelosDe(nAct, gAct);
        const prevP=selParalelo.value;
        selParalelo.innerHTML=pars.map(p=>`<option value="${esc(p)}">Paralelo ${esc(p)}</option>`).join('');
        if(pars.includes(prevP))selParalelo.value=prevP;
        else if(pars.includes(String(s.registro.paralelo||'A').toUpperCase()))selParalelo.value=String(s.registro.paralelo||'A').toUpperCase();
        selParalelo.closest('label').hidden=pars.length<=1;
        const pAct=selParalelo.value||'A';

        const mods=catalogo.modulosDe(nAct, gAct);
        const norm=v=>String(v||'').trim().toLowerCase();
        opcionesOrigen=mods.map((m,i)=>{
          const reg=catalogo.registroDe(gAct, nAct, pAct, m.codigo, m.nombre);
          const pl=(reg && mapaPlantillas.get(String(reg.id))) || plantillas.find(p=>
            String(p.gestion||'')===gAct && p.nivel===nAct && String(p.paralelo||'A').toUpperCase()===pAct &&
            (norm(p.modulo).includes(norm(m.nombre))||norm(p.modulo).includes(norm(m.codigo)))
          );
          const esActual=reg && String(reg.id)===String(s.registro.id);
          const tiene=!esActual && Boolean(pl);
          const labelMod=`${m.codigo||'M'+(i+1)} · ${m.nombre||''}${esActual?' (actual)':tiene?' ✓':' ✕'}`;
          return pl && !esActual ? {...pl, key:String(pl.id), labelMod, sinCriterios:false} : {key:'empty-'+i, labelMod, sinCriterios:true};
        });
        const prevO=selOrigen.value;
        selOrigen.innerHTML=opcionesOrigen.map(o=>`<option value="${esc(o.key)}">${esc(o.labelMod)}</option>`).join('');
        if(opcionesOrigen.some(o=>o.key===prevO))selOrigen.value=prevO;
        else {
          const primeroCon=opcionesOrigen.find(o=>!o.sinCriterios);
          if(primeroCon)selOrigen.value=primeroCon.key;
        }
        void renderPreview();
        return;
      }
    };

    previewBox.addEventListener('change',actualizarContador);
    dialog.querySelector('[data-sel-todos]').onclick=()=>{previewBox.querySelectorAll('input[type="checkbox"]').forEach(c=>{c.checked=true;});actualizarContador();};
    dialog.querySelector('[data-sel-ninguno]').onclick=()=>{previewBox.querySelectorAll('input[type="checkbox"]').forEach(c=>{c.checked=false;});actualizarContador();};
    selGestion.onchange=()=>poblarOrigen('nivel');
    selNivel.onchange=()=>poblarOrigen('paralelo');
    selParalelo.onchange=()=>poblarOrigen('origen');
    selOrigen.onchange=()=>void renderPreview();
    poblarOrigen('gestion');

    dialog.querySelectorAll('[data-cancelar]').forEach(b=>{b.onclick=()=>dialog.close();});
    dialog.addEventListener('close',()=>dialog.remove());
    dialog.querySelector('form').onsubmit=async e=>{
      e.preventDefault();
      const elegidos=new Set([...previewBox.querySelectorAll('input[type="checkbox"]:checked')].map(c=>c.dataset.criterioPick));
      if(!elegidos.size)return;
      let cantidad=0;
      for(const criterio of listaActual){
        if(!elegidos.has(String(criterio.id)))continue;
        if(!criterio.activo||!Object.prototype.hasOwnProperty.call(limites(s.registro.tipo),criterio.dimension)||s.data.criterios.some(c=>c.activo&&c.dimension===criterio.dimension&&c.titulo===criterio.titulo))continue;
        s.data.criterios.push({...criterio,id:window.ceaPersistencia.generarUUID(),orden:s.data.criterios.length});
        s.tocadas.add(criterio.dimension);
        cantidad++;
      }
      marcar(s);dibujar(s);
      if(estado)estado.textContent=`${cantidad} criterios pegados sin notas. Pulsa Guardar para confirmarlos.`;
      dialog.close();
    };
    abrirDialogoCriterios(dialog);

    // Actualizar en segundo plano desde Google Sheets sin congelar la apertura
    void (async()=>{
      try {
        const respuesta=await enviarGoogleSheet({action:'obtener-plantillas-criterios'});
        const servidor=Array.isArray(respuesta?.plantillas)?respuesta.plantillas:[];
        _plantillasServidorCache=servidor;
        if(!dialog.isConnected||sesion().token!==s.token||!s.host.isConnected)return;
        mapaPlantillas=construirMapaPlantillas(servidor);
        plantillas=[...mapaPlantillas.values()];
        poblarOrigen('origen');
      } catch(err){}
    })();
  }
  function moverCriterio(s,id,destino){
    const c=s.data.criterios.find(c=>c.id===id),otro=s.data.criterios.find(c=>c.id===destino);
    if(!c||!otro||c.id===otro.id||c.dimension!==otro.dimension||!c.activo||!otro.activo)return;
    const origen=s.data.criterios.indexOf(c),posicion=s.data.criterios.indexOf(otro);
    s.data.criterios.splice(origen,1);s.data.criterios.splice(posicion,0,c);marcar(s,c.dimension);dibujar(s);
  }
  function arrastreCriterios(s){
    let gesto=null;
    const limpiar=()=>{if(gesto)clearTimeout(gesto.timer);s.host.querySelectorAll('.criterio-arrastrando,.criterio-destino').forEach(el=>el.classList.remove('criterio-arrastrando','criterio-destino'));gesto=null;};
    s.host.addEventListener('pointerdown',e=>{
      const cab=e.target.closest('[data-criterio-cabecera]');if(!cab||e.button>0)return;
      limpiar();gesto={id:cab.dataset.criterioCabecera,x:e.clientX,y:e.clientY,activo:false,cab};
      gesto.timer=setTimeout(()=>{if(!gesto||!cab.isConnected)return;gesto.activo=true;cab.classList.add('criterio-arrastrando');try{cab.setPointerCapture(e.pointerId);}catch(error){}s.host.querySelector('[data-estado-criterios]').textContent='Mueve el criterio dentro de su dimensión y suelta para colocarlo.';},450);
    });
    s.host.addEventListener('pointermove',e=>{
      if(!gesto)return;if(!gesto.activo){if(Math.hypot(e.clientX-gesto.x,e.clientY-gesto.y)>10)limpiar();return;}
      e.preventDefault();const destino=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-criterio-cabecera]');
      const c=s.data.criterios.find(c=>c.id===gesto.id),otro=s.data.criterios.find(c=>c.id===destino?.dataset.criterioCabecera);
      s.host.querySelectorAll('.criterio-destino').forEach(el=>el.classList.remove('criterio-destino'));gesto.destino=null;
      if(otro&&otro.dimension===c.dimension&&otro.id!==c.id){gesto.destino=otro.id;destino.classList.add('criterio-destino');}
      const wrap=s.host.querySelector('.criterios-tabla-wrap');if(wrap){const r=wrap.getBoundingClientRect();if(e.clientX>r.right-30)wrap.scrollLeft+=14;else if(e.clientX<r.left+30)wrap.scrollLeft-=14;}
    });
    s.host.addEventListener('pointerup',e=>{
      if(!gesto)return;const g=gesto;limpiar();
      if(g.activo){s.ultimoCriterioToque=null;s.ignorarDobleCriterio=Date.now()+500;if(g.destino)moverCriterio(s,g.id,g.destino);return;}
      if(e.pointerType==='touch'){const ahora=Date.now();if(s.ultimoCriterioToque?.id===g.id&&ahora-s.ultimoCriterioToque.fecha<500){s.ultimoCriterioToque=null;abrirEditarCriterioUnico(s,g.id);}else s.ultimoCriterioToque={id:g.id,fecha:ahora};}
    });
    s.host.addEventListener('pointercancel',limpiar);
  }
  function vincular(s) {
    arrastreCriterios(s);
    const seleccionarFila=e=>{
      const tabla=e.target.closest('.criterios-registro:not(.movil-planilla)');
      if(tabla){s.colActiva=tabla.dataset.colActiva?tabla.dataset.colActiva.split(',').map(Number):null;}
      const fila=e.target.closest('.criterios-registro tbody tr');if(!fila)return;
      if(e.type==='click'&&!e.target.closest('input, button, select, a, textarea')&&s.filaActiva===String(fila.dataset.filaCriterios)&&fila.classList.contains('criterio-fila-activa')){
        s.filaActiva=null;
        fila.classList.remove('criterio-fila-activa');
        return;
      }
      s.filaActiva=fila.dataset.filaCriterios;
      s.host.querySelectorAll('.criterio-fila-activa').forEach(el=>el.classList.remove('criterio-fila-activa'));
      fila.classList.add('criterio-fila-activa');
    };
    s.host.addEventListener('click',seleccionarFila);s.host.addEventListener('focusin',seleccionarFila);
    s.host.addEventListener('focusin',e=>{if(e.target.matches('.criterio-nota,.criterio-promedio-input')){asegurarCeldaVisible(s,e.target);requestAnimationFrame(()=>{if(document.activeElement===e.target)asegurarCeldaVisible(s,e.target);});}});
    s.host.addEventListener('dblclick',e=>{
      const cab=e.target.closest?.('[data-criterio-cabecera]');
      if(cab){
        e.preventDefault();
        e.stopPropagation();
        abrirEditarCriterioUnico(s,cab.dataset.criterioCabecera);
        return;
      }
      const movCell=e.target.closest?.('.movil-planilla tbody td.criterio-nota-celda');
      if(movCell){
        const inp=movCell.querySelector('input.criterio-nota');
        if(inp?.hasAttribute('data-es-sello')||movCell.hasAttribute('data-es-sello-celda')){
          e.preventDefault();
          const ck=movCell.dataset.movilColKey;
          const tr=movCell.closest('tr[data-fila-criterios]');
          const rid=tr?.dataset.filaCriterios||'';
          const wrap=movCell.closest('.movil-planilla-scroll');
          const sx=wrap?.scrollLeft||0,sy=wrap?.scrollTop||0;
          s.movilTablaSelloEditCol=s.movilTablaSelloEditCol===ck?'':ck;
          s.movilTablaCol=ck;
          if(rid)s.movilTablaRow=rid;
          dibujar(s);
          const wrap2=s.host.querySelector('.movil-planilla-scroll');
          if(wrap2){wrap2.scrollLeft=sx;wrap2.scrollTop=sy;}
          if(s.movilTablaSelloEditCol){
            const focusInp=s.host.querySelector(`input[data-cmst-inline-inp][data-criterio="${CSS.escape(ck)}"][data-detalle="${CSS.escape(rid)}"]`);
            if(focusInp){focusInp.focus();try{focusInp.select();}catch(_){}}
          }
          return;
        }
        if(inp){
          e.preventDefault();
          activarEdicionTablaMovil(s,inp);
        }
        return;
      }
      const celda=e.target.closest?.('[data-preview],[data-promedio-dimension]');if(!celda)return;
      e.preventDefault();menuPromedio(s,celda.dataset.promedioDimension||JSON.parse(celda.dataset.preview)[1],e.clientX,e.clientY);
    },true);
    s.host.addEventListener('pointerup',e=>{
      if(e.pointerType!=='touch')return;const celda=e.target.closest('[data-preview],[data-promedio-dimension]');if(!celda)return;
      const dim=celda.dataset.promedioDimension||JSON.parse(celda.dataset.preview)[1],ahora=Date.now();
      if(s.ultimoToque?.dim===dim&&ahora-s.ultimoToque.fecha<450){menuPromedio(s,dim,e.clientX,e.clientY);s.ultimoToque=null;}else s.ultimoToque={dim,fecha:ahora};
    });
    s.host.addEventListener('input', e=>{
      const input=e.target;
      if(input.matches('.criterio-promedio-input')){
        const dim=input.dataset.dimension,d=s.detalles.find(d=>String(d.id)===input.dataset.detalle);
        if(!s.editables.has(dim))return;
        if(input.value!==''&&Number.isFinite(Number(input.value))&&Number(input.value)>=0&&Number(input.value)<=Number(input.max))input.value=Math.round(Number(input.value));
        if(!input.checkValidity())return;
        if(String(valor(d[dim]))===String(valor(input.value)))return;
        oficial(s,d,dim,input.value===''?'':Number(input.value));ajustar(s,d,dim,input.value); 
        const m=media(s,d.id,dim),celda=input.closest('[data-preview]');
        const estado=celda?.querySelector('small');if(estado)estado.textContent='Ajustado automáticamente · '+m.cuenta+' de '+m.total+' criterios'+(m.completo?'':' · Provisional');
        s.host.querySelectorAll('[data-preview]').forEach(el=>{if(el===celda)return;const [id,dimension]=JSON.parse(el.dataset.preview),detalle=s.detalles.find(d=>String(d.id)===id);if(detalle)el.innerHTML=resultado(s,detalle,dimension);});
        // Preserve focus and entered text while synchronizing all criteria.
        s.host.querySelectorAll('.criterio-nota').forEach(i=>{const k=key(i.dataset.detalle,i.dataset.criterio);i.value=s.notas.get(k)??'';i.dataset.origen=s.origenes.get(k)||'manual';});refrescarFinales(s);actualizarAnchosCriterios(s);return;
      }
      if(input.matches('[data-cmst-inline-inp]')){
        const cid=input.dataset.criterio;
        const did=input.dataset.detalle;
        const d=s.detalles.find(x=>String(x.id)===String(did));
        const crit=s.data.criterios.find(x=>String(x.id)===String(cid));
        if(!d||!crit)return;
        const store=sellosLeerStore();
        const seal=sellosParaCriterio(store,s,crit,true);
        if(!store.counts[seal.id])store.counts[seal.id]={};
        const sk=sellosStudentKey(d);
        const raw=String(input.value??'').trim();
        if(raw==='')delete store.counts[seal.id][sk];
        else store.counts[seal.id][sk]=Math.max(0,Math.round(Number(raw)||0));
        sellosGuardarStore(store);
        sellosSincronizarACriterio(s,crit,seal,store);
        const mx=sellosMaximo(store,seal);
        const maxEsc=s.data.sobre100?100:limites(s.registro.tipo)[crit.dimension];
        s.host.querySelectorAll('.cmst-inline[data-criterio="'+CSS.escape(cid)+'"]').forEach(box=>{
          const bd=s.detalles.find(x=>String(x.id)===String(box.dataset.detalle));
          if(!bd)return;
          const pct=sellosPorcentaje(store,seal,bd,s.registro);
          const pts=pct==null?'—':Math.round((pct*maxEsc)/100);
          const pctTxt=pct==null?'—%':pct+'%';
          const metaEl=box.querySelector('.cmst-inline-meta');
          if(metaEl)metaEl.textContent='/'+mx;
          const infoEl=box.querySelector('[data-cmst-inline-info]');
          if(infoEl)infoEl.textContent=pctTxt;
        });
        s.host.querySelectorAll('[data-preview]').forEach(el=>{
          const [id,dimension]=JSON.parse(el.dataset.preview);
          const det=s.detalles.find(x=>String(x.id)===id);
          if(det)el.innerHTML=resultado(s,det,dimension);
        });
        refrescarFinales(s);
        return;
      }
      if(input.matches('.criterios-mob-search-input')){s.movilBusqueda=input.value;dibujar(s);const reInput=s.host.querySelector('.criterios-mob-search-input');if(reInput){reInput.focus();reInput.setSelectionRange(reInput.value.length,reInput.value.length);}return;}
      if(!input.matches('.criterio-nota'))return;
      const c=s.data.criterios.find(c=>c.id===input.dataset.criterio), max=s.data.sobre100?100:limites(s.registro.tipo)[c.dimension];
      if(input.value!==''&&Number.isFinite(Number(input.value))&&Number(input.value)>=0&&Number(input.value)<=max)input.value=Math.round(Number(input.value));
      input.setCustomValidity(input.value!==''&&(!Number.isFinite(Number(input.value))||Number(input.value)<0||Number(input.value)>max)?`Escribe una nota entre 0 y ${max}.`:'');
      if(String(valor(s.notas.get(key(input.dataset.detalle,c.id))))===String(valor(input.value)))return;
      s.notas.set(key(input.dataset.detalle,c.id),input.value===''?'':Number(input.value));
      s.host.querySelectorAll('.criterio-nota').forEach(other=>{if(other!==input&&other.dataset.detalle===input.dataset.detalle&&other.dataset.criterio===c.id)other.value=input.value;});
      s.origenes.set(key(input.dataset.detalle,c.id),'manual');
      const d=s.detalles.find(d=>String(d.id)===input.dataset.detalle),m=media(s,d.id,c.dimension);
      if(input.value!==''&&Number.isFinite(Number(input.value))){
        const allSync=(typeof window.lsGet==='function'?window.lsGet('cea_asistencia_criterio_sync',{}):null)||{};
        const reg=s.registro||{}, clave=[reg.areaKey,reg.nivel,reg.moduloCodigo,reg.gestion,reg.semestre,reg.paralelo||'A'].join('|');
        const sync=allSync[clave];
        if(sync && sync.dimension===c.dimension && String(c.titulo||'').trim().toLowerCase()===String(sync.titulo||'Asistencia').trim().toLowerCase()){
          const pct=s.data.sobre100?Number(input.value):(Number(input.value)*100/limites(reg.tipo)[c.dimension]);
          registrarAsistenciaDesdeNota(reg,d,c.dimension,pct);
        }
      }
      if(m.completo){s.forzadas.add(key(d.id,c.dimension));oficial(s,d,c.dimension,m.valor);}
      marcar(s,c.dimension);refrescar(s);
    });
    s.host.addEventListener('change',e=>{
      if(e.target.matches('[data-mob-sl-automax]')){
        const crit=grupo(s,s.dimension).find(c=>c.id===s.criterioId)||grupo(s,s.dimension)[0];
        if(crit){sellosActualizarConfig(s,crit,{autoMax:e.target.checked});dibujar(s);}
        return;
      }
      if(e.target.matches('[data-mob-sl-tope]')){
        const crit=grupo(s,s.dimension).find(c=>c.id===s.criterioId)||grupo(s,s.dimension)[0];
        if(crit){sellosActualizarConfig(s,crit,{maxSeals:Math.max(1,Number(e.target.value)||1)});dibujar(s);}
        return;
      }
      if(e.target.matches('[data-mob-sl-inp]')){
        const crit=grupo(s,s.dimension).find(c=>c.id===s.criterioId)||grupo(s,s.dimension)[0];
        const d=s.detalles.find(x=>String(x.id)===e.target.dataset.mobSlDet);
        if(crit&&d){sellosActualizarConteo(s,crit,d,e.target.value);dibujar(s);}
        return;
      }
      if(e.target.matches('[data-mob-sl-res-inp]')){
        const store=sellosLeerStore();
        const sealId=e.target.dataset.mobSlResInp;
        const detId=e.target.dataset.mobSlDet;
        const d=s.detalles.find(x=>String(x.id)===detId);
        if(sealId&&d){
          if(!store.counts[sealId])store.counts[sealId]={};
          const sk=sellosStudentKey(d);
          if(e.target.value===''||Number.isNaN(Number(e.target.value)))delete store.counts[sealId][sk];
          else store.counts[sealId][sk]=Math.max(0,Math.round(Number(e.target.value)));
          sellosGuardarStore(store);
          const sl=store.evaluations.find(x=>x.id===sealId);
          if(sl){
            const critLinked=s.data.criterios.find(c=>c.activo&&(c.id===sl.criterioId||(c.dimension===sl.dimension&&String(c.titulo||'').trim().toLowerCase()===String(sl.criterioTitulo||sl.nombre||'').trim().toLowerCase())));
            if(critLinked)sellosSincronizarACriterio(s,critLinked,sl,store);
          }
          // Actualizar porcentajes SIN reinicializar la vista ni perder scroll/foco
          const tbl=e.target.closest('.criterios-mob-sl-det-table');
          if(tbl){
            const sealsAllNow=sellosDeCurso(store,s.registro);
            tbl.querySelectorAll('tbody tr[data-mob-sl-tr]').forEach(tr=>{
              const st=s.detalles.find(x=>String(x.id)===tr.dataset.mobSlTr);
              const badge=tr.querySelector('td:last-child .sl-score-badge');
              if(st&&badge){
                const tot=sellosPromedioGeneral(store,sealsAllNow,st,s.registro);
                badge.textContent=tot+'%';
                badge.className='sl-score-badge '+sellosScoreClass(tot);
              }
            });
          }
        }
        return;
      }
      if(e.target.matches('[data-mob-sl-resumen-detalle]')){
        s.movilSellosResumenDetalle=e.target.checked;
        dibujar(s);
        return;
      }
      if(e.target.matches('[data-mob-sl-asis]')){
        if(window.ceaSellos?.setDigitalesEnAsistencia){
          window.ceaSellos.setDigitalesEnAsistencia(e.target.checked);
          sellosToast(e.target.checked?'Sellos digitales activados en Asistencia.':'Sellos digitales desactivados en Asistencia.');
          dibujar(s);
        }
        return;
      }
      if(e.target.matches('[data-mob-sl-calc-mode]')){
        const g=s.host.querySelector('[data-mob-sl-calc-goal]');
        if(g)g.disabled=e.target.value!=='fixed';
        return;
      }
      if(e.target.matches('[data-mob-sl-slot-active]')){
        e.target.closest('.sl-slot-card')?.classList.toggle('inactive',!e.target.checked);
        return;
      }
      const control=e.target.dataset.control;if(!control)return;
      if(control==='alumno'){s.alumno=e.target.value;dibujar(s);return;}
      if(control==='dimension'){s.dimension=e.target.value;dibujar(s);return;}
      if(control==='habilitado'){
        s.data.habilitado=e.target.checked;
        if(s.data.habilitado&&!grupo(s,'autoevaluacion').length){
          s.data.criterios.push(
            {id:window.ceaPersistencia.generarUUID(),dimension:'autoevaluacion',titulo:'Ser',orden:s.data.criterios.length,activo:true},
            {id:window.ceaPersistencia.generarUUID(),dimension:'autoevaluacion',titulo:'Decidir',orden:s.data.criterios.length+1,activo:true}
          );
        }
        marcar(s);dibujar(s);return;
      }
      if(control==='sobre100'){
        const sobre=e.target.checked;
        const anteriores=s.detalles.flatMap(d=>dimensionesConversion(s).map(dim=>({d,dim,m:media(s,d.id,dim)})));
        for(const c of s.data.criterios)for(const d of s.detalles){const k=key(d.id,c.id),v=s.notas.get(k);if(v!==''&&v!=null)s.notas.set(k,Math.round(sobre?v*100/limites(s.registro.tipo)[c.dimension]:v*limites(s.registro.tipo)[c.dimension]/100));}
        s.data.sobre100=sobre;
        // La conversión de escala conserva el promedio entero de cada grupo completo.
        for(const {d,dim,m} of anteriores){if(!m.completo)continue;const cs=grupo(s,dim),max=sobre?100:limites(s.registro.tipo)[dim];for(let intento=0;intento<cs.length*max;intento++){const actual=media(s,d.id,dim).valor;if(actual===m.valor)break;const paso=actual<m.valor?1:-1;const c=cs.find(c=>{const v=s.notas.get(key(d.id,c.id));return paso>0?v<max:v>0;});if(!c)break;const k=key(d.id,c.id);s.notas.set(k,s.notas.get(k)+paso);}}
      }else s.data.habilitado=e.target.checked;
      marcar(s);dibujar(s);
    });
    s.host.addEventListener('click',e=>{
      const mobAbrir=e.target.closest('[data-mob-abrir]');if(mobAbrir){abrirSelectorMovilCriterios(s,mobAbrir.dataset.mobAbrir);return;}
      const mobToggle=e.target.closest('[data-mob-toggle]');if(mobToggle){
        const t=mobToggle.dataset.mobToggle;
        if(t==='buscar'){s.movilBuscarAbierto=!s.movilBuscarAbierto;if(!s.movilBuscarAbierto)s.movilBusqueda='';}
        else if(t==='rayo'){s.movilRayoAbierto=!s.movilRayoAbierto;}
        else if(t==='vista'){
          if(s.movilSellosActivo){
            s.movilSellosActivo=false;
            s.movilSellosVista='registro';
            s.movilFiltro='todos';
            s.movilVista='tabla';
          }else{
            s.movilVista=s.movilVista==='tabla'?'tarjetas':'tabla';
          }
        }
        else if(t==='sellos'){
          s.movilSellosActivo=!s.movilSellosActivo;
          s.movilSellosVista='registro';
          s.movilFiltro='todos';
          const csDim=grupo(s,s.dimension);
          if(s.movilSellosActivo){
            s.movilRayoAbierto=false;
            const curC=csDim.find(c=>c.id===s.criterioId);
            if(!curC||!esCriterioDeSello(s,curC)){
              const firstSello=csDim.find(c=>esCriterioDeSello(s,c));
              if(firstSello)s.criterioId=firstSello.id;
            }
          }else{
            const curC=csDim.find(c=>c.id===s.criterioId);
            if(curC&&esCriterioDeSello(s,curC)){
              const firstNorm=csDim.find(c=>!esCriterioDeSello(s,c));
              if(firstNorm)s.criterioId=firstNorm.id;
            }
          }
        }
        dibujar(s);
        if(t==='buscar'&&s.movilBuscarAbierto)s.host.querySelector('.criterios-mob-search-input')?.focus();
        return;
      }
      const mobSellosVista=e.target.closest('[data-mob-sellos-vista]');if(mobSellosVista){
        const v=mobSellosVista.dataset.mobSellosVista;
        s.movilSellosVista=s.movilSellosVista===v?'registro':v;
        s.movilFiltro='todos';
        dibujar(s);
        return;
      }
      const fracBtn=e.target.closest('[data-mob-sl-frac-info]');if(fracBtn){
        e.stopPropagation();
        e.preventDefault();
        const info=fracBtn.dataset.mobSlFracInfo;
        sellosToast(info);
        const listEl=s.host.querySelector('.criterios-mob-resumen-head');
        if(listEl){
          let pill=s.host.querySelector('[data-mob-sl-frac-banner]');
          if(!pill){
            pill=document.createElement('div');
            pill.className='criterios-mob-sl-frac-banner';
            pill.setAttribute('data-mob-sl-frac-banner','');
            pill.style.cssText='padding:8px 12px;border-radius:12px;background:#1d4ed8;border:1px solid #93c5fd;color:#fff;font-size:12px;font-weight:750;text-align:center;';
            listEl.after(pill);
          }
          pill.textContent=info;
        }
        return;
      }
      const mobSlDetail=e.target.closest('[data-mob-sl-detail]');if(mobSlDetail){
        e.stopPropagation();
        const d=s.detalles.find(x=>String(x.id)===mobSlDetail.dataset.mobSlDetail);
        if(d)abrirDesgloseSellosModal(s,d);
        return;
      }
      const mobSlColHead=e.target.closest('th[data-mob-sl-col-id]');if(mobSlColHead){
        e.stopPropagation();
        const cid=mobSlColHead.dataset.mobSlColId;
        s.movilSellosDetCol=s.movilSellosDetCol===cid?'':cid;
        const tbl=mobSlColHead.closest('.criterios-mob-sl-det-table');
        if(tbl){
          tbl.querySelectorAll('th[data-mob-sl-col-id]').forEach(th=>{
            const idTh=th.dataset.mobSlColId;
            const act=idTh===s.movilSellosDetCol;
            th.classList.toggle('is-col-active',act);
            const fullTitle=th.getAttribute('title')||'';
            const ws=fullTitle.trim().split(/\s+/);
            th.textContent=act?fullTitle:(ws.length>2?(ws[0]+' '+ws[1]+'...'):fullTitle.trim());
          });
          tbl.querySelectorAll('td[data-mob-sl-col-id]').forEach(td=>{
            td.classList.toggle('is-col-active',td.dataset.mobSlColId===s.movilSellosDetCol);
          });
        }
        return;
      }
      const mobSlRowCell=e.target.closest('[data-mob-sl-row-id]');if(mobSlRowCell){
        e.stopPropagation();
        const rid=mobSlRowCell.dataset.mobSlRowId;
        s.movilSellosDetRow=s.movilSellosDetRow===rid?'':rid;
        const tbl=mobSlRowCell.closest('.criterios-mob-sl-det-table');
        if(tbl){
          tbl.querySelectorAll('tbody tr[data-mob-sl-tr]').forEach(tr=>{
            tr.classList.toggle('is-row-active',tr.dataset.mobSlTr===s.movilSellosDetRow);
          });
        }
        return;
      }
      const movTbl=e.target.closest('.movil-planilla');
      if(movTbl){
        const movFinalCell=e.target.closest('tbody td.movil-final');
        if(movFinalCell){
          const tr=movFinalCell.closest('tr[data-fila-criterios]');
          const rid=tr?tr.dataset.filaCriterios:'';
          if(rid){
            s.movilTablaRow=rid;
            actualizarResaltadoTablaMovil(s,movTbl);
            const now=Date.now();
            const prev=s.tapNotaFinal;
            const count=(prev&&prev.id===rid&&now-prev.t<1200)?prev.count+1:1;
            if(count>=5){
              s.tapNotaFinal=null;
              const det=s.detalles.find(x=>String(x.id)===rid);
              abrirEditorNotaFinalMovil(s,det);
            }else{
              s.tapNotaFinal={id:rid,count,t:now};
            }
          }
          return;
        }
        const movColHead=e.target.closest('th[data-movil-col-key]');
        if(movColHead){
          const now=Date.now();
          const ck=movColHead.dataset.movilColKey;
          if(movColHead.dataset.criterioCabecera){
            const prev=s.ultimoTapCritHeader;
            if(prev&&prev.id===ck&&now-prev.t<500){
              s.ultimoTapCritHeader=null;
              abrirEditarCriterioUnico(s,movColHead.dataset.criterioCabecera);
              return;
            }
            s.ultimoTapCritHeader={id:ck,t:now};
          }
          s.movilTablaCol=s.movilTablaCol===ck?'':ck;
          actualizarResaltadoTablaMovil(s,movTbl);
          return;
        }
        const movNomCell=e.target.closest('tbody td.movil-nombre');
        if(movNomCell){
          const tr=movNomCell.closest('tr[data-fila-criterios]');
          const rid=tr?tr.dataset.filaCriterios:'';
          s.movilTablaRow=s.movilTablaRow===rid?'':rid;
          actualizarResaltadoTablaMovil(s,movTbl);
          return;
        }
        const movDataCell=e.target.closest('tbody td[data-movil-col-key]');
        if(movDataCell){
          const tr=movDataCell.closest('tr[data-fila-criterios]');
          const rid=tr?tr.dataset.filaCriterios:'';
          const ck=movDataCell.dataset.movilColKey;
          if(tr)s.movilTablaRow=rid;
          s.movilTablaCol=ck;
          actualizarResaltadoTablaMovil(s,movTbl);
          const inp=movDataCell.querySelector('input.criterio-nota');
          if(inp?.hasAttribute('data-es-sello')||movDataCell.hasAttribute('data-es-sello-celda')){
            const now=Date.now();
            const cellKey=rid+'::'+ck;
            const prev=s.ultimoTapSelloCelda;
            if(prev&&prev.k===cellKey&&now-prev.t<500){
              s.ultimoTapSelloCelda=null;
              const wrap=movTbl.closest('.movil-planilla-scroll');
              const sx=wrap?.scrollLeft||0,sy=wrap?.scrollTop||0;
              s.movilTablaSelloEditCol=s.movilTablaSelloEditCol===ck?'':ck;
              dibujar(s);
              const wrap2=s.host.querySelector('.movil-planilla-scroll');
              if(wrap2){wrap2.scrollLeft=sx;wrap2.scrollTop=sy;}
              if(s.movilTablaSelloEditCol){
                const focusInp=s.host.querySelector(`input[data-cmst-inline-inp][data-criterio="${CSS.escape(ck)}"][data-detalle="${CSS.escape(rid)}"]`);
                if(focusInp){focusInp.focus();try{focusInp.select();}catch(_){}}
              }
            }else{
              s.ultimoTapSelloCelda={k:cellKey,t:now};
            }
          }else if(inp){
            inp.readOnly=false;
            inp.removeAttribute('readonly');
          }
        }
      }
      if(e.target.closest('[data-mob-sl-save-calc]')){
        if(window.ceaSellos?.getConfig&&window.ceaSellos?.saveConfig){
          const next=window.ceaSellos.getConfig();
          const modeEl=s.host.querySelector('[data-mob-sl-calc-mode]');
          const goalEl=s.host.querySelector('[data-mob-sl-calc-goal]');
          next.sealCalculationMode=modeEl?.value==='fixed'?'fixed':'referent';
          next.sealFixedGoal=Math.max(1,Number(goalEl?.value)||10);
          window.ceaSellos.saveConfig(next);
          sellosToast('Cálculo automático guardado.');
          dibujar(s);
        }
        return;
      }
      if(e.target.closest('[data-mob-sl-save-slots]')){
        if(window.ceaSellos?.getConfig&&window.ceaSellos?.saveConfig){
          const next=window.ceaSellos.getConfig();
          const iconos=window.ceaSellos.ICONOS_SELLO||[];
          next.slots=next.slots.map((sl,i)=>{
            const iconKey=s.host.querySelector(`[data-mob-sl-slot-icon="${i}"]`)?.value||sl.icono;
            const found=iconos.find(ic=>ic.key===iconKey);
            return {
              ...sl,
              activo:Boolean(s.host.querySelector(`[data-mob-sl-slot-active="${i}"]`)?.checked),
              nombre:(s.host.querySelector(`[data-mob-sl-slot-name="${i}"]`)?.value||sl.nombre).trim()||sl.nombre,
              icono:iconKey,
              emoji:found?found.emoji:sl.emoji,
              dimension:s.host.querySelector(`[data-mob-sl-slot-dim="${i}"]`)?.value||sl.dimension
            };
          });
          window.ceaSellos.saveConfig(next);
          sellosToast('Sellos digitales guardados.');
          dibujar(s);
        }
        return;
      }
      const mobFiltro=e.target.closest('[data-mob-filtro]');if(mobFiltro){const f=mobFiltro.dataset.mobFiltro;s.movilFiltro=s.movilFiltro===f?'todos':f;dibujar(s);return;}
      const mobAlcance=e.target.closest('[data-mob-rayo-alcance]');if(mobAlcance){s.movilRayoAlcance=mobAlcance.dataset.mobRayoAlcance;dibujar(s);return;}
      const mobRayoVal=e.target.closest('[data-mob-rayo-val]');if(mobRayoVal){if(s.ignorarRayoClick){s.ignorarRayoClick=false;return;}if(s.movilSellosActivo)aplicarSelloRapidoMovil(s,mobRayoVal.dataset.mobRayoVal);else aplicarNotaRapidaMovil(s,mobRayoVal.dataset.mobRayoVal);return;}
      if(e.target.closest('[data-mob-multi-salir]')){s.movilMultiSel=false;s.movilSeleccionados?.clear();dibujar(s);return;}
      const cardMulti = e.target.closest('.criterios-mob-card');
      if (cardMulti && s.movilMultiSel && !e.target.closest('.as-card-num, input.criterio-nota')) {
        if (s.ignorarCardClick) { s.ignorarCardClick = false; return; }
        const id = cardMulti.dataset.filaCriterios;
        if (!s.movilSeleccionados) s.movilSeleccionados = new Set();
        if (s.movilSeleccionados.has(id)) s.movilSeleccionados.delete(id);
        else s.movilSeleccionados.add(id);
        if (!s.movilSeleccionados.size) s.movilMultiSel = false;
        dibujar(s);
        return;
      }
      if(e.target.closest('[data-mob-limpiar-busq]')){s.movilBusqueda='';s.movilBuscarAbierto=false;dibujar(s);return;}
      if(e.target.closest('[data-mob-limpiar-filtros]')){s.movilFiltro='todos';s.movilBusqueda='';dibujar(s);return;}
      const btn=e.target.closest('[data-accion]');if(!btn)return;
      const accion=btn.dataset.accion,c=s.data.criterios.find(c=>c.id===btn.dataset.id);
      if(accion==='vista-movil'){s.vistaMovil=btn.dataset.vista;dibujar(s);return;}
      if(accion==='recargar'){
        if(s.version!==s.confirmada&&!confirm('Se descartarán los cambios de criterios sin guardar para consultar la versión del servidor. ¿Continuar?'))return;
        api.invalidate([s.registro.id]);estados.delete(s.registro.id);const pc=s.host.closest('#docente-planilla-container, #admin-planilla-container');void api.mount(pc,s.registro,s.detalles,s.modo||(pc?.id==='admin-planilla-container'?'director':'docente'));return;
      }
      if(accion==='copiar')return void copiar(s);
      if(accion==='nuevo')return editar(s,btn.dataset.dimension);
      if(accion==='editar')return editar(s,c.dimension,c);
      if(accion==='aplicar'){s.forzadas.add(key(btn.dataset.detalle,btn.dataset.dimension));marcar(s,btn.dataset.dimension);refrescar(s);return;}
      if(accion==='archivar')return solicitarEliminarCriterio(s,c);
      if(accion==='restaurar')c.activo=true;
      if(accion==='mover'){const idx=s.data.criterios.indexOf(c),prev=s.data.criterios.slice(0,idx).findLastIndex(p=>p.activo&&p.dimension===c.dimension);if(prev>=0)[s.data.criterios[prev],s.data.criterios[idx]]=[s.data.criterios[idx],s.data.criterios[prev]];}
      marcar(s,c.dimension);dibujar(s);
    });
    s.host.addEventListener('pointerdown', e => {
      const card = e.target.closest('.criterios-mob-card');
      if (card && !e.target.closest('.as-card-num, input.criterio-nota')) {
        const sx = e.clientX, sy = e.clientY;
        clearTimeout(s._cardHoldTimer);
        s._cardHoldTimer = setTimeout(() => {
          s.ignorarCardClick = true;
          s.movilMultiSel = true;
          if (!s.movilSeleccionados) s.movilSeleccionados = new Set();
          s.movilSeleccionados.add(card.dataset.filaCriterios);
          dibujar(s);
        }, 3000);
        const cancelarCard = ev => {
          if (ev.type === 'pointermove' && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 12) return;
          clearTimeout(s._cardHoldTimer);
          window.removeEventListener('pointerup', cancelarCard, true);
          window.removeEventListener('pointercancel', cancelarCard, true);
          window.removeEventListener('pointermove', cancelarCard, true);
        };
        window.addEventListener('pointerup', cancelarCard, true);
        window.addEventListener('pointercancel', cancelarCard, true);
        window.addEventListener('pointermove', cancelarCard, true);
      }
      const pill = e.target.closest('[data-mob-rayo-idx]');
      if (!pill) return;
      const idx = Number(pill.dataset.mobRayoIdx), sx = e.clientX, sy = e.clientY;
      pill.classList.add('is-holding');
      clearTimeout(s._rayoHoldTimer);
      s._rayoHoldTimer = setTimeout(() => {
        pill.classList.remove('is-holding');
        s.ignorarRayoClick = true;
        if (s.movilSellosActivo) editarSelloRapidoMovil(s, idx);
        else editarNotaRapidaMovil(s, idx, limites(s.registro.tipo)[s.dimension]);
      }, 3000);
      const cancelar = ev => {
        if (ev.type === 'pointermove' && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 10) return;
        clearTimeout(s._rayoHoldTimer);
        pill.classList.remove('is-holding');
        window.removeEventListener('pointerup', cancelar, true);
        window.removeEventListener('pointercancel', cancelar, true);
        window.removeEventListener('pointermove', cancelar, true);
      };
      window.addEventListener('pointerup', cancelar, true);
      window.addEventListener('pointercancel', cancelar, true);
      window.addEventListener('pointermove', cancelar, true);
    });
    let scrub = null;
    s.host.addEventListener('touchstart', e => {
      const inp = e.target.closest('.criterios-mob-nota-box input.criterio-nota');
      if (!inp || e.touches.length !== 1) return;
      const t = e.touches[0];
      scrub = { inp, sx: t.clientX, sy: t.clientY, startVal: inp.value === '' ? 0 : Number(inp.value), max: Number(inp.max) || 100, active: false };
    }, { passive: true });
    s.host.addEventListener('touchmove', e => {
      if (!scrub || e.touches.length !== 1) return;
      const t = e.touches[0], dx = t.clientX - scrub.sx, dy = t.clientY - scrub.sy;
      if (!scrub.active) {
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          scrub.active = true;
          scrub.inp.classList.add('is-scrubbing');
        } else if (Math.abs(dy) > 12) { scrub = null; return; }
        else return;
      }
      e.preventDefault();
      const pxPerPt = Math.max(2.5, 160 / Math.max(1, scrub.max));
      const next = Math.max(0, Math.min(scrub.max, Math.round(scrub.startVal + dx / pxPerPt)));
      if (String(scrub.inp.value) !== String(next)) {
        scrub.inp.value = next;
        scrub.inp.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }, { passive: false });
    const finScrub = () => {
      if (!scrub) return;
      scrub.inp.classList.remove('is-scrubbing');
      if (scrub.active) scrub.inp.blur();
      scrub = null;
    };
    s.host.addEventListener('touchend', finScrub, { passive: true });
    s.host.addEventListener('touchcancel', finScrub, { passive: true });
    s.host.addEventListener('focusin',e=>{
      const movTbl=e.target.closest?.('.movil-planilla');
      if(movTbl){
        const td=e.target.closest?.('tbody td[data-movil-col-key]');
        const tr=e.target.closest?.('tbody tr[data-fila-criterios]');
        if(td&&tr){
          s.movilTablaRow=tr.dataset.filaCriterios;
          s.movilTablaCol=td.dataset.movilColKey;
          actualizarResaltadoTablaMovil(s,movTbl);
        }
      }
      const slInp=e.target.closest?.('[data-mob-sl-res-inp]');
      if(!slInp)return;
      const rid=slInp.dataset.mobSlDet;
      s.movilSellosDetRow=rid;
      const tbl=slInp.closest('.criterios-mob-sl-det-table');
      if(tbl){
        tbl.querySelectorAll('tbody tr[data-mob-sl-tr]').forEach(tr=>{
          tr.classList.toggle('is-row-active',tr.dataset.mobSlTr===rid);
        });
      }
    });
    s.host.addEventListener('focusout',e=>{
      return;
    });
    s.host.addEventListener('keydown',e=>{
      if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('th.movil-grupo[data-accion="nuevo"]')){
        e.preventDefault();
        editar(s,e.target.dataset.dimension);
        return;
      }
      if(e.target.matches('[data-mob-sl-res-inp]')&&['Enter','ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();
        e.target.dispatchEvent(new Event('change',{bubbles:true}));
        const sealId=e.target.dataset.mobSlResInp;
        const tbl=e.target.closest('.criterios-mob-sl-det-table');
        if(tbl){
          const colInputs=[...tbl.querySelectorAll('input[data-mob-sl-res-inp]')].filter(i=>i.dataset.mobSlResInp===sealId);
          const idx=colInputs.indexOf(e.target);
          const next=colInputs[idx+(e.key==='ArrowUp'?-1:1)];
          if(next){next.focus();next.select();}
        }
        return;
      }
      if(e.target.matches?.('[data-cmst-inline-inp]')&&['Enter','ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();
        const cid=e.target.dataset.criterio;
        const tbl=e.target.closest('.movil-planilla');
        if(tbl&&cid){
          const colInputs=[...tbl.querySelectorAll('input[data-cmst-inline-inp]')].filter(i=>i.dataset.criterio===cid);
          const idx=colInputs.indexOf(e.target);
          const next=colInputs[idx+(e.key==='ArrowUp'?-1:1)];
          if(next){
            const tr=next.closest('tr[data-fila-criterios]');
            if(tr)s.movilTablaRow=tr.dataset.filaCriterios;
            s.movilTablaCol=cid;
            actualizarResaltadoTablaMovil(s,tbl);
            next.focus();
            try{next.select();}catch(_){}
          }
        }
        return;
      }
      if(e.key==='Escape'&&s.movilTablaSelloEditCol){
        s.movilTablaSelloEditCol='';
        dibujar(s);
        return;
      }
      if(e.target.matches?.('.movil-planilla input[data-movil-tbl-inp]:not([data-es-sello])')&&['Enter','ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();
        e.target.dispatchEvent(new Event('change',{bubbles:true}));
        const cid=e.target.dataset.criterio;
        const tbl=e.target.closest('.movil-planilla');
        if(tbl&&cid){
          const colInputs=[...tbl.querySelectorAll('input[data-movil-tbl-inp]:not([data-es-sello])')].filter(i=>i.dataset.criterio===cid);
          const idx=colInputs.indexOf(e.target);
          const next=colInputs[idx+(e.key==='ArrowUp'?-1:1)];
          if(next){
            activarEdicionTablaMovil(s,next);
          }
        }
        return;
      }
      const cab=e.target.closest('[data-criterio-cabecera]');if(cab){const c=s.data.criterios.find(c=>c.id===cab.dataset.criterioCabecera);if(e.key==='Enter'||e.key==='Delete'){e.preventDefault();editar(s,c.dimension,c);return;}if(e.altKey&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const cs=grupo(s,c.dimension),destino=cs[cs.indexOf(c)+(e.key==='ArrowLeft'?-1:1)];if(destino)moverCriterio(s,c.id,destino.id);return;}}
      if(e.target.dataset.promedioDimension&&['Enter',' '].includes(e.key)){e.preventDefault();const r=e.target.getBoundingClientRect();menuPromedio(s,e.target.dataset.promedioDimension,r.left,r.bottom);return;}
      if(e.target.matches('.criterio-promedio-input')&&['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Enter'].includes(e.key)){
        const inputs=[...s.host.querySelectorAll('.criterio-promedio-input:not([readonly])')].filter(i=>i.getClientRects().length);
        const vertical=['ArrowUp','ArrowDown','Enter'].includes(e.key),grupo=vertical?inputs.filter(i=>i.dataset.dimension===e.target.dataset.dimension):inputs;
        const destino=grupo[grupo.indexOf(e.target)+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)];e.preventDefault();if(destino){destino.focus({preventScroll:true});asegurarCeldaVisible(s,destino);destino.select();}return;
      }
      if(!e.target.matches('.criterio-nota')||!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Enter'].includes(e.key))return;
      const inputs=[...s.host.querySelectorAll('.criterio-nota')].filter(i=>i.getClientRects().length);
      let destino;
      if(e.key==='ArrowUp'||e.key==='ArrowDown'||e.key==='Enter'){
        const mismos=inputs.filter(i=>i.dataset.criterio===e.target.dataset.criterio),idx=mismos.indexOf(e.target);
        destino=mismos[idx+(e.key==='ArrowUp'?-1:1)];
        if(!destino&&e.key==='Enter')destino=inputs[inputs.indexOf(e.target)+1];
      }else destino=inputs[inputs.indexOf(e.target)+(e.key==='ArrowLeft'?-1:1)];
      e.preventDefault();
      if(destino){destino.focus({preventScroll:true});asegurarCeldaVisible(s,destino);destino.select();}
    });
  }
  const api = window.ceaCriterios = {
    cambiarInterruptor(host, nombre, habilitado){
      const control=host?.querySelector('[data-control="'+nombre+'"]');
      if(!control?.isConnected||control.disabled)return;
      const nuevoEstado=habilitado ?? !control.checked;
      if(control.checked===nuevoEstado)return;
      control.checked=nuevoEstado;
      control.dispatchEvent(new Event('change',{bubbles:true}));
    },
    initialHTML(registro){
      if(!['docente','director','admin'].includes(sesion().role))return '';
      const estado=estados.get(registro.id),dato=precargados.get(claveCache(sesion().token,registro.id));
      const habilitado=estado && estado.token===sesion().token ? estado.data?.habilitado : dato?.habilitado;
      return '<section class="criterios-panel" data-criterios-inicial aria-label="Criterios"><input type="checkbox" role="switch" data-control="habilitado" style="position:absolute;opacity:0;pointer-events:none;width:0;height:0" '+(habilitado?'checked':'')+'><div data-estado-carga role="status" aria-live="polite"></div></section>';
    },
    async awaitReady(id){const carga=cargas.get(id);if(!carga||carga.token!==sesion().token)return;const resultado=await carga.lista;if(resultado.error)throw resultado.error;},
    epoch:()=>epocaCache,
    resumenEstudiante(registroId, detalleId){
      const s=estados.get(registroId);
      if(!s||!s.data?.habilitado)return null;
      const dims=Object.keys(limites(s.registro.tipo)).map(dim=>{
        const cs=grupo(s,dim).map(c=>({titulo:c.titulo,valor:s.notas.get(key(detalleId,c.id))??'',max:s.data.sobre100?100:limites(s.registro.tipo)[dim]}));
        const dObj=s.detalles.find(x=>String(x.id)===String(detalleId));
        const prom=cs.length?media(s,detalleId,dim).valor:(dObj?.[dim]??'');
        return {dimension:dim,titulo:titulo(dim),max:limites(s.registro.tipo)[dim],promedio:prom,criterios:cs};
      });
      return {sobre100:Boolean(s.data.sobre100),dimensiones:dims};
    },
    preload(datos,token,epoca=epocaCache){
      if(epoca!==epocaCache||token!==sesion().token||!['docente','director','admin'].includes(sesion().role)||!Array.isArray(datos))return;
      for(const dato of datos)if(dato?.registroId)precargados.set(claveCache(token,dato.registroId),structuredClone(dato));
    },
    invalidate(ids){
      epocaCache++;
      for(const id of ids){precargados.delete(claveCache(sesion().token,id));const s=estados.get(id);if(s)s.obsoleto=true;}
    },
    async mount(container,registro,detalles,modo,opciones={}) {
      if(!['docente','director'].includes(modo)||!['docente','director','admin'].includes(sesion().role))return;
      container.classList.remove('calif-con-criterios');
      container.querySelector('.calif-eval-table')?.closest('.calif-table-responsive')?.classList.add('calif-registro-base');
      const inicial=container.querySelector('.criterios-panel[data-criterios-inicial]');
      if(!inicial)container.querySelector('.criterios-panel')?.remove();
      const host=inicial||document.createElement('section');host.removeAttribute('data-criterios-inicial');host.className='criterios-panel';host.setAttribute('aria-label','Evaluación por criterios');
      const referencia=container.querySelector('.boletin-publicacion');
      const controles=container.querySelector('.calif-summary-inline-controls');
      if(controles)controles.prepend(host);else if(referencia)referencia.before(host);else container.prepend(host);
      const token=sesion().token;
      const existente=estados.get(registro.id);
      if(existente&&existente.token===token&&!cargas.has(registro.id)&&(existente.version!==existente.confirmada||(!existente.obsoleto&&precargados.get(claveCache(token,registro.id))?.revision===existente.data.revision&&precargados.get(claveCache(token,registro.id))?.eliminacionDefinitiva===existente.data.eliminacionDefinitiva))){existente.host=host;existente.registro=registro;existente.detalles=detalles;if(!opciones.preservarEdicion)existente.editables.clear();vincular(existente);dibujar(existente);return;}
      const anteriorCarga=cargas.get(registro.id);
      const carga={host,token,intencion:typeof opciones.habilitadoPendiente==='boolean'?opciones.habilitadoPendiente:anteriorCarga?.token===token?anteriorCarga.intencion:null};
      carga.lista=new Promise(resolve=>{carga.resolver=resolve;});cargas.set(registro.id,carga);
      host.innerHTML='<input type="checkbox" role="switch" data-control="habilitado" style="position:absolute;opacity:0;pointer-events:none;width:0;height:0" '+((carga.intencion??existente?.data.habilitado)?'checked':'')+'><div data-estado-carga role="status" aria-live="polite"></div>';
      const estadoCarga=host.querySelector('[data-estado-carga]');
      if(carga.intencion)estadoCarga.textContent='Cargando criterios…';
      const elegir=e=>{
        if(e.target.dataset.control!=='habilitado')return;
        carga.intencion=e.target.checked;
        if(carga.error && carga.intencion){
          void api.mount(container,registro,detalles,modo,{...opciones,habilitadoPendiente:true});
          return;
        }
        if(!carga.error)estadoCarga.textContent=carga.intencion?'Cargando criterios…':'';
      };
      host.addEventListener('change',elegir);
      try{
        const clave=claveCache(token,registro.id);
        if(!precargados.has(clave)&&existente?.token===token&&!existente.obsoleto)precargados.set(clave,structuredClone(existente.original));
        const enMemoria=precargados.get(clave);
        const data=enMemoria?structuredClone(enMemoria):await consultarCriterios(registro,token);
        if(sesion().token!==token||!host.isConnected){carga.error=Error('El registro cambió antes de recuperar los criterios.');return;}
        for(const n of [...data.notas,...data.resultados])if(n.valor!==''&&n.valor!=null&&Number.isFinite(Number(n.valor)))n.valor=Math.round(Number(n.valor));
        const s={token,registro,detalles,host,modo,data,original:structuredClone(data),notas:new Map(data.notas.map(n=>[key(n.detalleId,n.criterioId),n.valor])),origenes:new Map(data.notas.map(n=>[key(n.detalleId,n.criterioId),n.origen||'manual'])),editables:new Set(opciones.preservarEdicion&&existente?.token===token?existente.editables:[]),version:0,confirmada:0,tocadas:new Set(),forzadas:new Set(),eliminados:new Set()};

        host.removeEventListener('change',elegir);
        const cambio=carga.intencion!=null&&data.habilitado!==carga.intencion;
        if(carga.intencion!=null){
          data.habilitado=carga.intencion;
          if(data.habilitado&&!data.criterios.some(c=>c.activo&&c.dimension==='autoevaluacion')){
            data.criterios.push(
              {id:window.ceaPersistencia.generarUUID(),dimension:'autoevaluacion',titulo:'Ser',orden:data.criterios.length,activo:true},
              {id:window.ceaPersistencia.generarUUID(),dimension:'autoevaluacion',titulo:'Decidir',orden:data.criterios.length+1,activo:true}
            );
          }
        }
        estados.set(registro.id,s);vincular(s);dibujar(s);
        if(cambio)marcar(s);
      }catch(error){carga.error=error;if(host.isConnected){const interruptor=host.querySelector('[data-control="habilitado"]');if(interruptor)interruptor.checked=false;host.querySelector('.criterios-consulta-indicador')?.remove();const estado=host.querySelector('[data-estado-carga]');if(estado){estado.textContent='No se pudieron recuperar los criterios. '+error.message;const b=document.createElement('button');b.type='button';b.textContent='Reintentar';b.onclick=()=>api.mount(container,registro,detalles,modo,{...opciones,habilitadoPendiente:carga.intencion});estado.append(b);}}}
      finally{carga.resolver({error:carga.error});if(!carga.error&&cargas.get(registro.id)===carga)cargas.delete(registro.id);}

    },
    payload(registro,detalles,cambios) {
      const s=estados.get(registro.id);if(!s||(s.version===s.confirmada&&s.data.habilitado===s.original.habilitado)||!['docente','director','admin'].includes(sesion().role)||sesion().token!==s.token)return null;
      const ids=new Set(detalles.map(d=>String(d.id)));
      const notas=[...s.notas].map(([k,valor])=>{const [detalleId,criterioId]=JSON.parse(k);return {detalleId,criterioId,valor,origen:s.origenes.get(k)||'manual'};}).filter(n=>ids.has(n.detalleId));
      for(const n of notas){const c=s.data.criterios.find(c=>c.id===n.criterioId),max=s.data.sobre100?100:limites(registro.tipo)[c.dimension];if(n.valor!==''&&(!Number.isFinite(n.valor)||n.valor<0||n.valor>max))throw Error(`Hay notas de criterios fuera del rango 0–${max}.`);}
      const aplicar=[];let reemplazos=0;
      if(s.data.habilitado)for(const d of detalles)for(const dim of Object.keys(limites(registro.tipo))){
        const k=key(d.id,dim),m=media(s,d.id,dim),manual=ajuste(s,d,dim),directa=cambios?.some(c=>String(c.id)===String(d.id)&&c.campo===dim);
        if(!m.completo||(!s.tocadas.has(dim)&&!s.forzadas.has(k))||((manual||directa)&&!s.forzadas.has(k)))continue;
        if(String(valor(d[dim]))!==String(m.valor)&&valor(d[dim])!=='')reemplazos++;
        aplicar.push({detalleId:String(d.id),dimension:dim,baseValor:valor(d[dim])});
      }
      if(reemplazos&&!confirm(`Se reemplazarán ${reemplazos} notas de dimensiones por sus promedios completos de criterios. Las demás notas se conservarán. ¿Guardar?`))throw Error('No se aplicaron los promedios. Los cambios continúan pendientes.');
      return {asistenciaAplicada:s.asistenciaPendiente,eliminados:[...s.eliminados],localVersion:s.version,baseRevision:s.data.revision,habilitado:s.data.habilitado,sobre100:s.data.sobre100,criterios:s.data.criterios,notas,aplicar};
    },
    confirm(registroId,snapshot,respuesta) {
      const s=estados.get(registroId);if(!s||!snapshot)return;
      s.editables.clear();bloquearPromedios(s);
      const data=respuesta.criteriosEvaluacion;if(!data?.revision)throw Error('El servidor no confirmó el detalle de criterios. Actualiza Apps Script y vuelve a guardar.');
      if (snapshot.asistenciaAplicada) {
        const {clave,revisiones} = snapshot.asistenciaAplicada;
        lsSet(clave,{...lsGet(clave,{}), ...revisiones});
        if (s.asistenciaPendiente === snapshot.asistenciaAplicada) s.asistenciaPendiente = null;
      }
      if((snapshot.eliminados||[]).some(id=>data.criterios.some(c=>c.id===id)||data.notas.some(n=>n.criterioId===id)))throw Error('El servidor no confirmó la eliminación. Actualiza Apps Script y vuelve a guardar.');
      for(const id of snapshot.eliminados||[])s.eliminados.delete(id);
      if(s.version!==snapshot.localVersion)for(const c of snapshot.criterios)if(!s.data.criterios.some(actual=>actual.id===c.id)&&data.criterios.some(guardado=>guardado.id===c.id))s.eliminados.add(c.id);
      epocaCache++;s.obsoleto=false;precargados.set(claveCache(s.token,registroId),structuredClone(data));
      s.original=structuredClone(data);s.data.revision=data.revision;s.data.resultados=data.resultados;
      if(s.version===snapshot.localVersion){s.data=data;s.notas=new Map(data.notas.map(n=>[key(n.detalleId,n.criterioId),n.valor]));s.origenes=new Map(data.notas.map(n=>[key(n.detalleId,n.criterioId),n.origen||'manual']));s.confirmada=s.version;s.tocadas.clear();s.forzadas.clear();s.eliminados.clear();}
      sellosFlushDraft(s);
      setTimeout(()=>{dibujar(s);if(s.version===s.confirmada)s.host.querySelector('[data-estado-criterios]').textContent='Criterios y resultados guardados y confirmados.';},0);
    },
    discard(id){const carga=cargas.get(id);if(carga){carga.intencion=null;const control=carga.host.querySelector('[data-control="habilitado"]');if(control)control.checked=false;}const s=estados.get(id);if(!s)return;s.sellosDraft=null;s.sellosDirty=false;s.data=structuredClone(s.original);s.notas=new Map(s.data.notas.map(n=>[key(n.detalleId,n.criterioId),n.valor]));s.origenes=new Map(s.data.notas.map(n=>[key(n.detalleId,n.criterioId),n.origen||'manual']));s.editables.clear();s.version=s.confirmada=0;s.tocadas.clear();s.forzadas.clear();s.eliminados.clear();dibujar(s);},
    async printSnapshot(registro,detalles,habilitado='automatico',consultar=true){
      if(!['docente','director','admin'].includes(sesion().role)||!habilitado)return '';
      const estado=estados.get(registro.id),token=sesion().token;
      const existente=estado && (!estado.obsoleto || estado.version!==estado.confirmada) ? estado : null;
      const data=existente?.token===token?structuredClone(existente.data):consultar?await consultarCriterios(registro,token):{criterios:[],notas:[],resultados:[],sobre100:false};
      if(token!==sesion().token)throw Error('La sesión cambió.');
      if(habilitado==='automatico'&&!data.habilitado)return '';
      const s={token,registro,detalles,data:{...data,habilitado:true},notas:existente?.token===token?new Map(existente.notas):new Map(data.notas.map(n=>[key(n.detalleId,n.criterioId),n.valor]))};
      return api.print(registro,detalles,s);
    },
    enabled(id){const s=estados.get(id);return Boolean(s&&s.token===sesion().token&&s.data.habilitado);},
    print(registro,detalles,instantanea){
      const s=instantanea||estados.get(registro.id);if(!s||!s.data.habilitado||s.token!==sesion().token||!['docente','director','admin'].includes(sesion().role))return '';
      const plantilla=document.createElement('template');plantilla.innerHTML=window.generarHTMLImpresionCalif(registro,detalles);
      const extra=clase=>plantilla.content.querySelector('.'+clase)?.outerHTML||'';
      const cabecera=extra('calif-print-header')+extra('calif-print-meta-grid'),estadisticas=extra('calif-print-stats-box'),firmas=extra('calif-print-signatures');
      const dims=Object.keys(limites(registro.tipo)),hetero=dims.filter(d=>d!=='autoevaluacion'),criterios=dims.flatMap(dim=>s.data.criterios.filter(c=>c.activo&&c.dimension===dim)),paginas=[];
      const medidor=document.createElement('canvas').getContext('2d');medidor.font='400 7.1pt Arial';
      const medidorTitulo=document.createElement('canvas').getContext('2d');medidorTitulo.font='400 7.1pt Arial, sans-serif';
      const obsTexto=d=>{const div=document.createElement('div');div.innerHTML=observacion(s,d);return div.querySelector('.calif-badge-obs')?.textContent||d.observacion||'-';};
      const etiquetaDim=dim=>dim==='proceso'?'PROC.':dim==='producto'?'PROD.':titulo(dim);
      // Carta horizontal con márgenes de 8 mm. Las cifras mantienen 7.5 pt.
      const milimetros=t=>medidor.measureText(t).width*25.4/96;
      const anchoNumero=Math.max(5.5,milimetros(String(Math.max(1,detalles.length)))+1.5);
      const nombresImpresos=detalles.map((d,i)=>{
        const apellidos=[d.paterno,d.materno].filter(Boolean).join(' ').trim();
        const partes=[apellidos,String(d.nombres||d.nombre||'').trim()].filter(Boolean);
        if(!partes.length)partes.push(nombre(d));
        medidor.font=(i%2?'700':'400')+' 7.5pt Arial';
        return partes.map(texto=>({texto,ancho:milimetros(texto)}));
      });
      const margenNombre=3; // Espacio para bordes y relleno en milímetros.
      const anchoNombre=Math.min(56,Math.max(26,
        ...nombresImpresos.flat().map(linea=>linea.ancho+margenNombre)));
      const imprimirNombre=indice=>nombresImpresos[indice].map(({texto,ancho})=>{
        const escala=Math.min(1,(anchoNombre-margenNombre)/ancho);
        return '<span style="transform:scaleX('+escala+')">'+esc(texto)+'</span>';
      }).join('');
      const medidorObs=document.createElement('canvas').getContext('2d');medidorObs.font='800 6.6pt Arial';
      const anchoFinal=7;
      // Sumar el relleno (3 pt), ambos bordes (1.2 pt) y 3 px de holgura al imprimir.
      const anchoObs=Math.ceil(medidorObs.measureText('INCORPORADO').width+4.2*96/72+3)*25.4/96;
      const anchoUtil=259.4,espacio=25.4/96,minPromedio=5.8;
      const fijo=anchoNumero+anchoNombre+anchoFinal+anchoObs;
      const largo=94; // Longitud útil del encabezado vertical de 25 mm, en píxeles CSS.
      const disponible=anchoUtil-fijo-dims.length*minPromedio-espacio*(dims.length+5);
      const infoCrit=new Map(),bloques=[[]];
      medidor.font='700 7.5pt Arial';
      let ocupado=0;
      for(const c of criterios){
        const dividir=(ancho,maxLineas=Infinity)=>ajustarTituloCriterio(c.titulo,medidorTitulo,ancho,maxLineas);
        let anchoLinea=largo,lineas=dividir(largo);
        if(lineas.length>3){
          // Limitar la compresión al 15 % para conservar la legibilidad en papel.
          let bajo=largo,alto=Math.floor(largo/.85);
          while(bajo<alto){
            const medio=Math.floor((bajo+alto)/2);
            if(dividir(medio).length<=3)alto=medio;
            else bajo=medio+1;
          }
          anchoLinea=bajo;
          lineas=dividir(anchoLinea,3);
        }
        const anchoTitulo=(lineas.length*7.4*96/72+4)*espacio;
        let textoMaximo=medidor.measureText('-').width;
        for(const d of detalles){
          const nota=s.notas.get(key(d.id,c.id));
          textoMaximo=Math.max(textoMaximo,medidor.measureText(String(nota??'-')).width);
        }
        // Ambos lados de la celda suman 3.6 pt de relleno y 1.2 pt de borde.
        const anchoNota=Math.ceil(textoMaximo+4.8*96/72)*espacio;
        const ancho=Math.max(anchoNota,anchoTitulo);
        infoCrit.set(c.id,{lineas,escala:largo/anchoLinea,ancho});
        let bloque=bloques[bloques.length-1];
        if(bloque.length&&ocupado+ancho+espacio>disponible){
          bloque=[];
          bloques.push(bloque);
          ocupado=0;
        }
        bloque.push(c);
        ocupado+=ancho+espacio;
      }
      const filas=Math.max(1,detalles.length);
      const v=n=>n===''||n==null?'-':esc(n);
      for(const cs of bloques){
        const grupoDim=dim=>cs.filter(c=>c.dimension===dim),nHetero=hetero.reduce((n,dim)=>n+grupoDim(dim).length+1,0),nAuto=grupoDim('autoevaluacion').length+1;
        const usado=cs.reduce((total,c)=>total+infoCrit.get(c.id).ancho+espacio,0);
        const reparto=Math.max(0,disponible-usado)/(cs.length+dims.length*.9);
        const anchoPromedio=minPromedio+reparto*.9;
        const col=ancho=>'<col style="width:'+ancho.toFixed(4)+'mm">';
        const columnas=col(anchoNumero)+col(anchoNombre)+dims.map(dim=>grupoDim(dim).map(c=>col(infoCrit.get(c.id).ancho+reparto)).join('')+col(anchoPromedio)).join('')+col(anchoFinal)+col(anchoObs);
        const cabDimension=dim=>{const texto=esc(etiquetaDim(dim))+' ('+limites(registro.tipo)[dim]+')';return '<th colspan="'+(grupoDim(dim).length+1)+'">'+(grupoDim(dim).length?texto:'<span class="criterios-print-dimension-vertical">'+texto+'</span>')+'</th>';};
        const cabDim=dim=>grupoDim(dim).map(c=>{
          const {lineas,escala}=infoCrit.get(c.id);
          return '<th class="criterios-print-criterio" data-dimension="'+dim+'" style="height:25mm;--escala-titulo:'+escala+'" title="'+esc(c.titulo)+'"><span class="criterios-print-nombre" data-lineas="'+lineas.length+'">'+lineas.map(linea=>'<span>'+esc(linea)+'</span>').join(' ')+'</span></th>';
        }).join('')+'<th class="criterios-print-promedio"><span class="criterios-print-vertical">PROMEDIO ('+limites(registro.tipo)[dim]+')</span></th>';
        const colorObs=t=>{const u=String(t||'').toUpperCase();if(u.startsWith('PROMOVIDO')||u==='APROBADO')return '#166534';if(u==='POSTERGADO'||u==='REPROBADO')return '#991b1b';return '#64748b';};
        for(let inicio=0;inicio<Math.max(1,detalles.length);inicio+=filas){
          const cabTabla='<thead><tr><th rowspan="3">N°</th><th rowspan="3">APELLIDOS Y NOMBRES</th><th colspan="'+nHetero+'">HETEROEVALUACIÓN (90 PUNTOS)</th><th colspan="'+nAuto+'" rowspan="2">'+(nAuto===1?'<span class="criterios-print-auto-vertical">AUTOEVAL. (10)</span>':'AUTOEVAL.<br>(10 PUNTOS)')+'</th><th colspan="2">CALIFICACIÓN FINAL</th></tr><tr>'+hetero.map(cabDimension).join('')+'<th rowspan="2" class="criterios-print-total-th"><span class="criterios-print-vertical">NUMERAL (100)</span></th><th rowspan="2">OBSERVACIÓN</th></tr><tr>'+dims.map(cabDim).join('')+'</tr></thead>';
          const cuerpo=detalles.slice(inicio,inicio+filas).map((d,i)=>{const obs=obsTexto(d);return '<tr class="'+((inicio+i+1)%2===0?'criterios-print-par':'')+'"><td>'+(inicio+i+1)+'</td><td class="nombre">'+imprimirNombre(inicio+i)+'</td>'+dims.map(dim=>grupoDim(dim).map(c=>'<td>'+v(s.notas.get(key(d.id,c.id)))+'</td>').join('')+'<td class="criterios-print-promedio">'+v(d[dim])+'</td>').join('')+'<td class="criterios-print-total">'+v(numeral(s,d))+'</td><td class="criterios-print-obs" style="color:'+colorObs(obs)+';font-weight:800;white-space:normal;overflow-wrap:break-word;line-height:0.98">'+(/^NO\s+INCORPORADO$/i.test(obs.trim())?obs.trim().split(/\s+/).map(p=>'<span class="criterios-print-palabra-obs">'+esc(p)+'</span>').join(' '):esc(obs))+'</td></tr>';}).join('');
          paginas.push(cabecera+'<table class="criterios-print-registro" style="width:100%" data-capacidad-criterios="'+cs.length+'"><colgroup>'+columnas+'</colgroup>'+cabTabla+'<tbody>'+cuerpo+'</tbody></table>');
        }
      }
      paginas.push(cabecera+'<div class="criterios-print-cierre">'+estadisticas+firmas+'</div>');
      return '<div class="criterios-impresion">'+paginas.map((pagina,i)=>'<section class="criterios-print-pagina">'+pagina+'<footer>Página <strong>'+(i+1)+'</strong> de <strong>'+paginas.length+'</strong></footer></section>').join('')+'</div>';
    },
    dimensionEdit(id,detalle,dimension,v){const s=estados.get(id);if(!s||s.aplicando||s.token!==sesion().token)return;const actual=s.detalles.find(d=>String(d.id)===String(detalle.id));if(actual)Object.assign(actual,detalle);ajustar(s,detalle,dimension,v);refrescar(s);},
    lock(id){const s=estados.get(id);if(s){s.editables.clear();bloquearPromedios(s);refrescar(s);}},
    pending(){return [...estados.values()].some(s=>s.token===sesion().token&&['docente','director','admin'].includes(sesion().role)&&(s.version!==s.confirmada||(s.data.habilitado&&window.hayNotasRegistroPendientesCalif?.(s.registro.id)))&&s.host.isConnected&&s.host.getClientRects().length);},
    refresh(id,detalles){const s=estados.get(id);if(s){if(detalles)s.detalles=detalles;else if(window._registroActivo?.id===id&&window._detallesActivos)s.detalles=window._detallesActivos;refrescar(s);}},
    clear(){for(const s of estados.values())s.observadorAncho?.disconnect();for(const c of cargas.values())c.resolver({error:Error("La sesión cambió.")});cargas.clear();epocaCache++;precargados.clear();consultas.clear();document.querySelectorAll('.calif-con-criterios').forEach(el=>el.classList.remove('calif-con-criterios'));estados.clear();document.querySelectorAll('.criterios-dialog, .criterios-panel, .criterios-menu').forEach(d=>d.remove());}
  };
  document.addEventListener('dblclick',e=>{const input=e.target.closest('.calif-input-nota');if(!input)return;const s=estados.get(window._registroActivo?.id);if(!s?.data.habilitado||!Object.prototype.hasOwnProperty.call(limites(s.registro.tipo),input.dataset.col))return;e.preventDefault();menuPromedio(s,input.dataset.col,e.clientX,e.clientY);});
  document.addEventListener('input',e=>{if(e.target.matches('.calif-input-nota'))setTimeout(()=>api.refresh(window._registroActivo?.id),0);});
  window.matchMedia('(max-width:700px)').addEventListener('change',()=>estados.forEach(s=>{if(s.host.isConnected)dibujar(s);}));
  window.addEventListener('beforeunload',event=>{if(api.pending()){event.preventDefault();event.returnValue='';}});
  window.matchMedia?.('(max-width:900px)').addEventListener?.('change',()=>{for(const s of estados.values())if(s.host.isConnected)dibujar(s);});
})();
