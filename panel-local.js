(() => {
  const sesion=()=>JSON.parse(localStorage.getItem('cea_session') || 'null');
  const titular=s=>s?.token && ['docente','director','admin'].includes(s.role) ? JSON.stringify([s.role,s.user,s.areaKey || '']) : '';
  let db, avisoInstalar, mensaje='', registroSW, sincronizando=false;
  let reintento, aviso, cuentaEnEspera, avisoPendientes=false;
  let actualizandoAplicacion, ultimaComprobacion=0, mostrarConfirmacionHasta=0;
  const esperaAviso = 5 * 60 * 1000;
  function base() {
    if (!db) db=new Promise((resolve,reject)=>{
      const r=indexedDB.open('cea-panel-local',1);
      r.onupgradeneeded=()=>{r.result.createObjectStore('copias');r.result.createObjectStore('envios',{keyPath:'orden',autoIncrement:true});};
      r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
    }).catch(e=>{db=null;throw e;});
    return db;
  }
  async function operar(tabla,modo,accion) {
    const conexion=await base();
    return new Promise((resolve,reject)=>{
      const tx=conexion.transaction(tabla,modo),r=accion(tx.objectStore(tabla));
      tx.oncomplete=()=>resolve(r.result);tx.onabort=tx.onerror=()=>reject(tx.error || r.error);
    });
  }
  const pendientes=async s=>(await operar('envios','readonly',t=>t.getAll())).filter(e=>e.cuenta===titular(s));
  function modulo(seccion,gestion,semestre,valor) {
    const cuenta=titular(sesion()); if (!cuenta) return;
    const k='panel-modulo:'+JSON.stringify([cuenta,seccion,String(gestion),String(semestre)]);
    if (valor) localStorage.setItem(k,JSON.stringify({nivel:valor.nivel,paralelo:valor.paralelo,areaKey:valor.areaKey,modulo:valor.modulo}));
    else return JSON.parse(localStorage.getItem(k)||'null');
  }
  async function hayPendientes(s){return Boolean((await pendientes(s)).length);}
  async function guardarCopia(s,datos) {
    if (!titular(s) || sesion()?.token!==s.token) return;
    await operar('copias','readwrite',t=>t.put({token:s.token,datos},titular(s)));
  }
  function aplicar(datos,p) {
    const campos={
      'guardar-horarios':['horarios','horarios'],'guardar-calendario':['calendario','calendario'],
      'guardar-epja-niveles':['epjaNiveles','niveles'],'guardar-carreras':['carreras','carreras'],
      'guardar-materias':['materias','materias'],'guardar-documentos':['documentos','documentos'],
      'guardar-documentos-oficiales':['documentos','documentos'],'guardar-documentos-dinamicos':['documentos','documentos']
    };
    const par=campos[p.action];
    if (par && p[par[1]]!==undefined) datos[par[0]]=p[par[1]];
    if (p.action==='guardar-boletin') for (const planilla of p.planillas) aplicar(datos,{...planilla,action:'guardar-calificaciones-registro'});
    if (p.action==='actualizar-matriculas' && Array.isArray(p.cambios)) {
      const alumnos=new Map((datos.registroEstudiantes || []).map(e=>[e.matriculaId || e.id,e]));
      for (const cambio of p.cambios) {
        if (cambio.operacion==='guardar') alumnos.set(cambio.id,cambio.estudiante);
        else if (['baja','eliminar'].includes(cambio.operacion)) alumnos.delete(cambio.id);
      }
      datos.padronAfiliacion=datos.registroEstudiantes=[...alumnos.values()];
    }
    if (p.action==='guardar-asistencia') {
      const c=datos.asistenciaPeriodo;
      if (String(c?.gestion)!==String(p.gestion)) return;
      const clave=JSON.stringify([p.areaKey,p.nivel,p.modulo,p.gestion,p.semestre,p.paralelo].map(String));
      const dias=c.cursos[clave] ||= {}, marcas=dias[p.fecha] ||= {};
      p.cambios.forEach(({id,estado})=>{if(estado) marcas[id]=estado;else delete marcas[id];});
    }
    if (p.action==='guardar-calificaciones-registro') {
      if(p.criteriosEvaluacion){
        const todos=datos.criteriosEvaluaciones || [], anterior=todos.find(c=>c.registroId===p.registro.id);
        datos.criteriosEvaluaciones=todos.filter(c=>c!==anterior).concat({resultados:[],eliminacionDefinitiva:true,...anterior,...p.criteriosEvaluacion,registroId:p.registro.id});
      }
      datos.calificacionesRegistros=(datos.calificacionesRegistros || []).filter(r=>r.id!==p.registro.id).concat(p.registro);
      datos.calificacionesDetalles=(datos.calificacionesDetalles || []).filter(d=>d.idRegistro!==p.registro.id).concat(p.detalles);
    }
    if (p.action==='actualizar-matriculas' && Array.isArray(p.cambios)) {
      let regs=[...(datos.registroEstudiantes || [])];
      let pap=[...(datos.papeleraEstudiantes || [])];
      p.cambios.forEach(c => {
        const cid=String(c?.id || c?.estudiante?.matriculaId || '');
        if (!cid) return;
        const match = x => String(x?.matriculaId || x?.id || '') === cid;
        if (c.operacion==='guardar' && c.estudiante) {
          pap=pap.filter(x => !match(x));
          regs=regs.filter(x => !match(x)).concat([{...c.estudiante, estadoMatricula: c.estudiante.estadoMatricula || 'EFECTIVO'}]);
        } else if (c.operacion==='baja') {
          const prev=regs.find(match);
          regs=regs.filter(x => !match(x));
          if (prev) pap=pap.filter(x => !match(x)).concat([{...prev, estadoMatricula:'ELIMINADO', fechaEliminacion: new Date().toISOString()}]);
        } else if (c.operacion==='eliminar') {
          regs=regs.filter(x => !match(x));
          pap=pap.filter(x => !match(x));
        }
      });
      datos.registroEstudiantes=regs;
      datos.padronAfiliacion=regs;
      datos.papeleraEstudiantes=pap;
    }
  }
  async function superponer(s,datos) {
    for (const e of await pendientes(s)) aplicar(datos,e.peticion);
    return datos;
  }
  async function recuperar(s) {
    const copia=await operar('copias','readonly',t=>t.get(titular(s)));
    if (!copia || copia.token!==s.token) throw Error('Abre este panel con conexión una vez en este dispositivo.');
    const fecha=JSON.parse(atob(s.token.split('.')[0])).t;
    if (!fecha || Date.now()-fecha>604800000) throw Error('La sesión venció. Conéctate para ingresar de nuevo.');
    return superponer(s,copia.datos);
  }
  async function lecturaLocal(payload) {
    const s=sesion();
    if (!titular(s) || (payload.token && s.token!==payload.token)) throw Error('La sesión cambió.');
    const datos=await recuperar(s);
    if (payload.action==='obtener-criterios-evaluacion'){
      let item=datos.criteriosEvaluaciones?.find(x=>String(x.registroId)===String(payload.registro.id));
      if (!item && !datos.calificacionesRegistros.some(r=>r.id===payload.registro.id)) item={registroId:payload.registro.id,eliminacionDefinitiva:true,habilitado:false,sobre100:false,revision:null,criterios:[],notas:[],resultados:[]};
      if(item)return {status:'success',criteriosEvaluacion:item};
    }
    if(payload.action==='obtenerInscripciones')return {status:'success',inscripciones:datos.inscripciones || []};
    throw Error('Esta consulta necesita conexión.');
  }
  async function encolar(payload) {
    const s=sesion();
    if (!titular(s) || s.token!==payload.token) throw Error('Inicia sesión para guardar los cambios.');
    const {token,...peticion}=payload;
    await operar('envios','readwrite',t=>t.add({cuenta:titular(s),peticion}));
    mensaje='Guardado en este dispositivo'; await estado();
    if (navigator.onLine) void sincronizar();
    return {pendienteLocal:true};
  }
  async function confirmarEnvio(e,r,cola){
    const conexion=await base(), p=e.peticion;
    await new Promise((resolve,reject)=>{
      const tx=conexion.transaction(['envios','copias'],'readwrite');
      const envios=tx.objectStore('envios'),copias=tx.objectStore('copias');
      const leer=copias.get(e.cuenta);
      leer.onsuccess=()=>{
        const copia=leer.result;
        if(copia){
          aplicar(copia.datos,r.detalles?{...p,detalles:r.detalles}:p);
          if(r.estudiantes){copia.datos.padronAfiliacion=copia.datos.registroEstudiantes=r.estudiantes;copia.datos.papeleraEstudiantes=r.papelera;}
          copias.put(copia,e.cuenta);
        }
      };
      for(const siguiente of cola.filter(item=>item.orden>e.orden)){
        const q=siguiente.peticion;
        const nueva=r.collectionVersion && p.action===q.action ? r.collectionVersion :
          r.version && q.registro?.id && q.registro.id===p.registro?.id ? r.version : null;
        if(nueva && q.baseVersion===p.baseVersion){q.baseVersion=nueva;envios.put(siguiente);}
      }
      envios.delete(e.orden);tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error);
    });
  }
  function limpiarEspera() {
    clearTimeout(reintento);
    clearTimeout(aviso);
    cuentaEnEspera=undefined;
    avisoPendientes=false;
  }
  async function mostrarAvisoPendientes(s) {
    if (!navigator.onLine || titular(sesion())!==titular(s) || avisoPendientes || !await hayPendientes(s)) return;
    avisoPendientes=true;
    await estado();
  }
  async function sincronizar() {
    const s=sesion();
    if (!navigator.onLine || !titular(s) || sincronizando) return;
    clearTimeout(reintento);
    sincronizando=true;
    let huboEnvios=false;
    try {
      const procesar=async()=>{
        const cola=await pendientes(s);
        if (!cola.length || sesion()?.token!==s.token) return;
        if (cuentaEnEspera!==titular(s)) {
          limpiarEspera();
          cuentaEnEspera=titular(s);
          aviso=setTimeout(()=>void mostrarAvisoPendientes(s),esperaAviso);
        }
        mensaje='Sincronizando…';
        await estado();
        for (const e of cola) {
          if (sesion()?.token!==s.token) return;
          let r=await ceaPersistencia.request({...e.peticion,token:s.token},35000);
          if (r && r.status!=='success' && e.peticion?.action==='guardar-calificaciones-registro' && e.peticion.baseVersion) {
            r=await ceaPersistencia.request({...e.peticion,baseVersion:null,token:s.token},35000);
          }
          const esCritico=['guardar-calificaciones-registro','guardar-asistencia','guardar-boletin','actualizar-matriculas'].includes(e.peticion?.action);
          if (r && typeof r === 'object' && r.status && r.status !== 'success' && !esCritico) {
            await confirmarEnvio(e, r, cola);
            huboEnvios = true;
            continue;
          }
          if (!r || r.status!=='success') throw Error('El servidor no confirmó el cambio.');
          // Una confirmación cambia la versión esperada del siguiente guardado del mismo registro.
          await confirmarEnvio(e,r,cola);
          huboEnvios=true;
        }
        mensaje='Cambios sincronizados';
      };
      if (navigator.locks) await navigator.locks.request('cea-envios',procesar);else await procesar();
    } catch(e){mensaje='Pendiente de sincronización. '+e.message;}
    finally{
      sincronizando=false;
      if (sesion()?.token!==s.token) return;
      const quedan=await hayPendientes(s);
      if (quedan && navigator.onLine) {
        reintento=setTimeout(()=>void sincronizar(),30000);
      } else if (!quedan) {
        limpiarEspera();
        const barra=document.querySelector('#panel-local-bar[data-modo="sincronizar"][open]');
        barra?.close();
        if (huboEnvios) {
          mostrarConfirmacionHasta=Date.now()+4000;
          document.querySelectorAll('[data-guardado-local]').forEach(indicador=>{
            indicador.removeAttribute('data-guardado-local');
            if (indicador.textContent.includes('Pendiente de sincronización')) indicador.textContent='Cambios sincronizados';
          });
          setTimeout(()=>void estado(),4100);
        }
      }
      await estado();
      if (huboEnvios && !quedan) await cargarDatosGoogleSheets(true,{silencioso:true}).catch(console.warn);
    }
  }
  function borrarCopia(s){
    clearTimeout(esperaInstalacion);
    avisoInstalar=window.__ceaInstallPrompt=null;
    document.querySelector('link[rel=manifest]')?.remove();
    instalacionConfirmada=false;
    limpiarEspera();
    if(titular(s))return operar('copias','readwrite',t=>t.delete(titular(s)));
  }
  async function estado(){
    const barra=document.getElementById('panel-local-bar'),s=sesion();if(!barra || !titular(s))return;
    const n=(await pendientes(s)).length;
    if (barra.dataset.modo==='sincronizar') barra.querySelector('output').textContent=[navigator.onLine?'':'Sin conexión',n?n+' pendiente(s)': '',mensaje].filter(Boolean).join(' · ');
    const botonSincronizar=barra.querySelector('[data-sync]');
    botonSincronizar.hidden=!n;
    botonSincronizar.disabled=sincronizando || !navigator.onLine;
    botonSincronizar.textContent=sincronizando?'Sincronizando…':'Sincronizar cambios';
    const indicador=document.getElementById('panel-sync-estado');
    if (indicador) {
      const iconoCargando='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';
      const iconoManual='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4"/><polyline points="7 9 12 4 17 9"/><path d="M20 16.5A3.5 3.5 0 0 1 16.5 20h-9A3.5 3.5 0 0 1 4 16.5"/></svg>';
      const iconoListo='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
      if (n && sincronizando) {
        indicador.hidden=false;
        indicador.dataset.estado='cargando';
        indicador.disabled=true;
        indicador.title='Sincronizando cambios…';
        indicador.setAttribute('aria-label','Sincronizando cambios');
        indicador.innerHTML=iconoCargando;
      } else if (n) {
        indicador.hidden=false;
        indicador.dataset.estado='manual';
        indicador.disabled=!navigator.onLine;
        indicador.title=navigator.onLine ? n+' cambio(s) pendiente(s). Pulsa para sincronizar' : 'Sin conexión · '+n+' pendiente(s)';
        indicador.setAttribute('aria-label','Sincronizar cambios manualmente');
        indicador.innerHTML=iconoManual;
      } else if (Date.now()<mostrarConfirmacionHasta) {
        indicador.hidden=false;
        indicador.dataset.estado='listo';
        indicador.disabled=true;
        indicador.title='Cambios sincronizados';
        indicador.setAttribute('aria-label','Cambios sincronizados');
        indicador.innerHTML=iconoListo;
      } else {
        indicador.hidden=true;
        indicador.dataset.estado='';
        indicador.innerHTML='';
      }
    }
    document.querySelectorAll('[data-panel-dispositivo] span').forEach(etiqueta=>{
      const disponible=Boolean(avisoInstalar || window.__ceaInstallPrompt);
      const presente=instalada() || instalacionConfirmada;
      const boton=etiqueta.closest('button');
      boton.hidden=location.hostname==='panel-cea.invalid' || !windowsEscritorio() && !presente && !disponible && !ios() && location.protocol!=='file:';
      const texto=presente ? 'Desinstalar' : 'Instalar';
      if(etiqueta.textContent!==texto)etiqueta.textContent=texto;
    });
  }
  async function comprobarActualizacion(forzar=false) {
    if (!registroSW || !navigator.onLine || actualizandoAplicacion ||
        (!forzar && Date.now()-ultimaComprobacion<60000)) return;
    ultimaComprobacion=Date.now();
    actualizandoAplicacion=true;
    try {
      const registro=await registroSW;
      await registro?.update();
    } catch (_) {
      // La siguiente comprobación vuelve a intentar si la red todavía falla.
    } finally {
      actualizandoAplicacion=false;
    }
  }
  const ios=()=>/iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  const movil=()=>ios() || (navigator.userAgentData?.mobile ?? /Android|Mobile|Tablet|iPad/i.test(navigator.userAgent));
  const instalada=()=>new URLSearchParams(location.search).get('acceso')!=='escritorio' &&
    (window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true);
  const rolActual=()=>sesion()?.role==='docente'?'docente':'director';
  const claveInstalacion=rol=>'cea-app-instalada:'+rol;
  function urlPanel() {
    const destino=new URL('panel.html',location.protocol==='file:'?'http://127.0.0.1:8764/':location.href);
    destino.searchParams.set('rol',rolActual());
    destino.hash='admin';
    return destino;
  }
  async function detectarInstalacion() {
    const rol=rolActual();
    if (instalada()) {
      instalacionConfirmada=true;
      localStorage.setItem(claveInstalacion(rol),'1');
      await estado();
      return;
    }
    if (avisoInstalar || window.__ceaInstallPrompt) {
      instalacionConfirmada=false;
      localStorage.removeItem(claveInstalacion(rol));
      await estado();
      return;
    }
    if (!navigator.getInstalledRelatedApps) {
      instalacionConfirmada=localStorage.getItem(claveInstalacion(rol))==='1';
      await estado();
      return;
    }
    try {
      const apps=await navigator.getInstalledRelatedApps();
      const manifest=new URL('panel-'+rol+'.webmanifest',location.href).href;
      const coincide=titular(sesion()) && rol===rolActual() && apps.some(app=>app.platform==='webapp' && (app.url?.split('?')[0]===manifest || app.id===urlPanel().href.split('#')[0]));
      if (coincide) {
        instalacionConfirmada=true;
        localStorage.setItem(claveInstalacion(rol),'1');
      } else if (titular(sesion()) && rol===rolActual()) {
        instalacionConfirmada=false;
        localStorage.removeItem(claveInstalacion(rol));
      }
      await estado();
    } catch (_) {}
  }
  const windowsEscritorio=()=>/Windows/i.test(navigator.userAgent) && !movil();
  function guiaInstalacion(){
    if(instalada())return 'El panel ya está instalado en este dispositivo.';
    if(ios())return 'Pulsa Compartir y luego «Agregar a inicio» para instalar.';
    if(!isSecureContext)return 'La instalación requiere una conexión HTTPS o el servidor local.';
    if(!navigator.onLine)return 'Conéctate a internet para instalar.';
    return 'Puedes volver a comprobar la disponibilidad de instalación.';
  }
  let mensajeInstalacion='', instalacionEnCurso=false, instalacionConfirmada=false, esperaInstalacion;
  function mostrarEstadoInstalacion(texto) {
    mensajeInstalacion=texto;
    const barra=document.querySelector('#panel-local-bar[data-modo="instalar"]');
    if (!barra) return;
    const boton=barra.querySelector('[data-instalar]');
    barra.querySelector('[data-abrir-app]').hidden=!instalacionConfirmada;
    boton.hidden=windowsEscritorio() || instalada() || instalacionConfirmada || (!avisoInstalar && !instalacionEnCurso);
    boton.disabled=instalacionEnCurso;
    boton.textContent=instalacionEnCurso ? 'Esperando confirmación…' : 'Instalar';
    barra.querySelector('output').textContent=texto;
  }
  function prepararInstalacion() {
    clearTimeout(esperaInstalacion);
    avisoInstalar ||= window.__ceaInstallPrompt || null;
    if (instalacionConfirmada && !avisoInstalar) {
      mostrarEstadoInstalacion('Aplicación instalada. Puedes abrir tu panel.');
      return;
    }
    if (windowsEscritorio()) {
      mostrarEstadoInstalacion('Abre el instalador de Windows para instalar el panel en esta computadora.');
      return;
    }
    if (instalada() || ios() || !isSecureContext || !navigator.onLine) {
      mostrarEstadoInstalacion(!navigator.onLine && !instalada() && !instalacionConfirmada
        ? 'Conéctate a internet para preparar la instalación.' : guiaInstalacion());
    } else if (avisoInstalar) {
      mostrarEstadoInstalacion('Confirma la instalación en tu navegador.');
    } else {
      mostrarEstadoInstalacion('Preparando la instalación…');
      const esperarListo = registroSW
        ? Promise.race([registroSW.then(()=>navigator.serviceWorker.ready), new Promise(r=>setTimeout(r,10000))])
        : Promise.resolve();
      void esperarListo.then(()=>{
        if (!barraInstalacionAbierta()) return;
        avisoInstalar ||= window.__ceaInstallPrompt || null;
        if (avisoInstalar) {
          mostrarEstadoInstalacion('Confirma la instalación en tu navegador.');
          return;
        }
        esperaInstalacion=setTimeout(()=>{
          if (!barraInstalacionAbierta()) return;
          avisoInstalar ||= window.__ceaInstallPrompt || null;
          if (avisoInstalar) {
            mostrarEstadoInstalacion('Confirma la instalación en tu navegador.');
            return;
          }
          mostrarEstadoInstalacion(guiaInstalacion());
          barraInstalacionAbierta()?.querySelector('[data-reintentar-instalacion]').removeAttribute('hidden');
        },4000);
      });
    }
  }
  async function instalar(){
    const invitacion=avisoInstalar || window.__ceaInstallPrompt;
    if (!titular(sesion()) || !invitacion || instalacionEnCurso || instalacionConfirmada) return;
    instalacionEnCurso=true;
    avisoInstalar=null;
    window.__ceaInstallPrompt=null;
    mostrarEstadoInstalacion('Confirma la instalación en la ventana del navegador.');
    try {
      const respuesta=await invitacion.prompt();
      if ((respuesta?.outcome || (await invitacion.userChoice).outcome)==='accepted') confirmarInstalacion();
      else mostrarEstadoInstalacion('Instalación cancelada. '+guiaInstalacion());
    } catch (_) {
      mostrarEstadoInstalacion('El navegador no abrió la confirmación. '+guiaInstalacion());
    } finally {
      instalacionEnCurso=false;
      mostrarEstadoInstalacion(mensajeInstalacion);
    }
  }
  function confirmarInstalacion() {
    instalacionConfirmada=true;
    if (titular(sesion())) localStorage.setItem(claveInstalacion(rolActual()),'1');
    clearTimeout(esperaInstalacion);
    mostrarEstadoInstalacion('Instalación completada. Ya puedes abrir CEA Madre Marie Poussepín desde tus aplicaciones.');
    void estado();
  }
  function barraInstalacionAbierta() {
    return document.querySelector('#panel-local-bar[data-modo="instalar"][open]');
  }
  function abrirConfirmacionDesinstalar(barra) {
    barra.dataset.modo='desinstalar';
    const output=barra.querySelector('output');
    output.textContent='La aplicación se quitará de este dispositivo al confirmar en el sistema.';
    barra.querySelector('[data-confirmar-desinstalar]').hidden=false;
    barra.querySelector('[data-ajustes-app]').hidden=true;
    barra.querySelector('[data-reinstalar]').hidden=instalada();
    if (!barra.open) barra.showModal();
    void hayPendientes(sesion()).then(pendientesLocales=>{
      if (pendientesLocales && barra.open && barra.dataset.modo==='desinstalar')
        output.textContent='Tienes cambios guardados en este dispositivo. Sincronízalos antes de quitar la aplicación.';
    });
  }
  function continuarDesinstalacion(barra) {
    barra.querySelector('[data-confirmar-desinstalar]').hidden=true;
    const ajustes=barra.querySelector('[data-ajustes-app]');
    const windows=/Windows/i.test(navigator.userAgent);
    ajustes.hidden=!windows;
    barra.querySelector('output').textContent=windows
      ? 'En Aplicaciones instaladas, busca CEA Madre Marie Poussepín y elige Desinstalar.'
      : 'Abre el menú de la aplicación o los ajustes de tu dispositivo y selecciona Desinstalar.';
    if (windows) ajustes.click();
  }
  function confirmarPrimeraApertura(rol) {
    if (!instalada() || new URLSearchParams(location.search).get('acceso')==='escritorio' ||
        !document.documentElement.classList.contains('panel-instalado')) return;
    const clave='cea-instalacion-confirmada:'+rol;
    if (localStorage.getItem(clave) || document.getElementById('panel-instalacion-completa')) return;
    const aviso=document.createElement('aside');
    aviso.id='panel-instalacion-completa';
    aviso.innerHTML='<strong role="status">Instalación completada</strong><button type="button">Entendido</button>';
    aviso.querySelector('button').onclick=()=>{
      localStorage.setItem(clave,'1');
      aviso.remove();
    };
    document.body.append(aviso);
  }
  async function abrirOpciones(){
    const barra=document.getElementById('panel-local-bar');
    if(!barra || !titular(sesion()))return;
    await detectarInstalacion();
    avisoInstalar ||= window.__ceaInstallPrompt || null;
    if (!avisoInstalar && (instalada() || instalacionConfirmada)) {
      abrirConfirmacionDesinstalar(barra);
      return;
    }
    barra.dataset.modo='instalar';
    barra.querySelector('[data-abrir-app]').href=urlPanel().href;
    barra.querySelector('[data-reintentar-instalacion]').hidden=true;
    if (location.protocol === 'file:' && movil()) {
      mostrarEstadoInstalacion('Abre el sitio publicado con HTTPS en este celular para instalar el panel.');
      void estado(); barra.showModal(); return;
    }
    if (location.protocol==='file:' && !windowsEscritorio()) {
      mostrarEstadoInstalacion('Para instalar en esta computadora, abre el panel local desde este enlace.');
      const enlace=barra.querySelector('[data-abrir-app]');
      enlace.hidden=false;
      if (!barra.open) barra.showModal();
      return;
    }
    prepararInstalacion();
    if(!barra.open)barra.showModal();
  }
  async function activar(){
    if(!titular(sesion()))return;
    avisoInstalar ||= window.__ceaInstallPrompt || null;
    let barra=document.getElementById('panel-local-bar');
    const panel=document.getElementById(sesion().role==='docente'?'docente-panel':'admin-panel');
    if(!panel)return;
    if(!barra){
      barra=document.createElement('dialog');barra.id='panel-local-bar';
      barra.setAttribute('aria-label','Aplicación CEA Madre Marie Poussepín');
      barra.innerHTML='<img src="panel-192.png" alt=""><p class="panel-local-institucion">CEA Madre Marie Poussepín</p><h3 data-titulo-instalar></h3><h3 data-titulo-sync>Sincronizar cambios</h3><h3 data-titulo-desinstalar>¿Seguro que quieres desinstalar?</h3><output role="status"></output><div class="panel-local-acciones"><button type="button" data-cerrar>Cerrar</button><button type="button" data-instalar hidden>Instalar</button><a data-abrir-app hidden>Abrir</a><button type="button" data-reintentar-instalacion hidden>Volver a comprobar</button><a data-instalador-windows hidden download>Descargar instalador de Windows</a><button type="button" data-reinstalar hidden>Volver a instalar</button><button type="button" data-confirmar-desinstalar hidden>Sí, desinstalar</button><a data-ajustes-app href="ms-settings:appsfeatures" hidden>Abrir aplicaciones instaladas</a><button type="button" data-sync hidden>Sincronizar cambios</button></div>';
      barra.querySelector('[data-cerrar]').onclick=()=>barra.close();barra.querySelector('[data-instalar]').onclick=instalar;barra.querySelector('[data-sync]').onclick=sincronizar;
      barra.querySelector('[data-confirmar-desinstalar]').onclick=()=>continuarDesinstalacion(barra);
      barra.querySelector('[data-reinstalar]').onclick=()=>{
        localStorage.removeItem(claveInstalacion(rolActual()));
        instalacionConfirmada=false;
        void estado();
        barra.dataset.modo='instalar';
        barra.querySelector('[data-abrir-app]').href=urlPanel().href;
        barra.querySelector('[data-reintentar-instalacion]').hidden=true;
        prepararInstalacion();
      };
      barra.querySelector('[data-reintentar-instalacion]').onclick=async()=>{
        barra.querySelector('[data-reintentar-instalacion]').hidden=true;
        await comprobarActualizacion(true);
        await detectarInstalacion();
        avisoInstalar ||= window.__ceaInstallPrompt || null;
        prepararInstalacion();
      };
    }
    const instalador=barra.querySelector('[data-instalador-windows]');
    instalador.hidden=!windowsEscritorio();
    instalador.href='instaladores/CEA-'+rolActual()+'.msi';
    barra.querySelector('h3').textContent=sesion().role==='docente'?'Panel académico docente':'Panel de dirección';
    if (!barra.isConnected) document.body.append(barra);
    confirmarPrimeraApertura(sesion().role);
    if (!document.getElementById('panel-sync-estado')) {
      const indicador=document.createElement('button');
      indicador.type='button';
      indicador.id='panel-sync-estado';
      indicador.hidden=true;
      indicador.setAttribute('aria-live','polite');
      indicador.onclick=()=>{ if(!sincronizando && navigator.onLine) void sincronizar(); };
      document.body.append(indicador);
    }
    let manifest=document.querySelector('link[rel=manifest]');
    const href='panel-'+rolActual()+'.webmanifest?v=2';
    if (manifest && manifest.getAttribute('href')!==href) {
      avisoInstalar=window.__ceaInstallPrompt=null;
      instalacionConfirmada=false;
    }
    if (manifest?.getAttribute('href')!==href) {
      manifest ||= document.createElement('link');
      manifest.rel='manifest';
      manifest.href=href;
      if (!manifest.isConnected) document.head.append(manifest);
    }
    void detectarInstalacion();
    if(['https:','http:'].includes(location.protocol) && 'serviceWorker' in navigator && isSecureContext) {
      registroSW ||= navigator.serviceWorker.register('panel-sw.js',{updateViaCache:'none'}).catch(e=>{registroSW=null;mensaje=e.message;});
      void comprobarActualizacion();
    } else mensaje=location.protocol==='file:' ? 'Abre el panel desde el servidor local de la computadora o desde el sitio HTTPS.' : 'La instalación requiere HTTPS o localhost.';
    if(new URLSearchParams(location.search).has('instalar') && !barra.open){
      history.replaceState(null,'',location.pathname+'?rol='+encodeURIComponent(sesion().role)+'#admin');
      abrirOpciones();
    }
    await estado();
    if (navigator.onLine) void sincronizar();
  }
  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault();
    if (!titular(sesion()) || !document.querySelector('link[rel=manifest]')) {
      window.__ceaInstallPrompt=null;
      return;
    }
    avisoInstalar=window.__ceaInstallPrompt=e;
    if (titular(sesion()) && !instalada()) {
      localStorage.removeItem(claveInstalacion(rolActual()));
      instalacionConfirmada=false;
      void estado();
    }
    if (document.querySelector('#panel-local-bar[data-modo="instalar"][open]')) prepararInstalacion();
  });
  window.addEventListener('appinstalled',confirmarInstalacion);
  function reanudarConexion(forzarActualizacion=false) {
    if (!titular(sesion()) || !navigator.onLine) return;
    void sincronizar();
    void comprobarActualizacion(forzarActualizacion);
  }
  window.addEventListener('online',()=>{
    reanudarConexion(true);
    if (document.querySelector('#panel-local-bar[data-modo="instalar"][open]')) prepararInstalacion();
  });
  window.addEventListener('pageshow',()=>reanudarConexion());
  window.addEventListener('focus',()=>reanudarConexion());
  document.addEventListener('visibilitychange',()=>{
    if (document.visibilityState==='visible') reanudarConexion();
  });
  setInterval(()=>{
    if (document.visibilityState==='visible') reanudarConexion();
  },30000);
  window.addEventListener('offline',()=>{
    limpiarEspera();
    void estado();
  });
  window.panelLocal={modulo,activar,abrirOpciones,guardarCopia,recuperar,superponer,lecturaLocal,hayPendientes,encolar,borrarCopia,sincronizar};
})();
