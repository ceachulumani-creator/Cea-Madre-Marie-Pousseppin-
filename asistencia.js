(() => {
const borradores = new Map();
let cuentaCache, gestionPrecargada;
const cursosEnMemoria = new Map();
function activarCuenta(token) {
  if (cuentaCache !== token) {
    cuentaCache = token; gestionPrecargada = null;
    cursosEnMemoria.clear(); borradores.clear();
  }
}
window.precargarAsistencia = (token,periodo) => {
  activarCuenta(token);
  if (!token || !periodo) return;
  gestionPrecargada = String(periodo.gestion);
  for (const clave of cursosEnMemoria.keys()) {
    if (JSON.parse(clave)[3] === gestionPrecargada) cursosEnMemoria.delete(clave);
  }
  for (const [clave,historial] of Object.entries(periodo.cursos)) cursosEnMemoria.set(clave,historial);
};
function claveCurso(c) {
  return JSON.stringify([c.areaKey,c.nivel,c.modulo,c.gestion,c.semestre,c.paralelo].map(String));
}
function historialLocal(c) {
  return cursosEnMemoria.get(claveCurso(c)) || (String(c.gestion)===gestionPrecargada ? {} : null);
}

const lecturas = new Map();
function leerCurso(c,token) {
  const clave=claveCurso(c), solicitud=JSON.stringify([token,clave]);
  if (!lecturas.has(solicitud)) {
    const datos={...c,action:'obtener-asistencia',historial:true,token};
    const lectura=window.ceaPersistencia?.request ? window.ceaPersistencia.request(datos) : enviarGoogleSheet(datos);
    lecturas.set(solicitud,lectura.then(r=>{
      if (!r.historial) throw Error('Registro incompleto.');
      if (cuentaCache===token) cursosEnMemoria.set(clave,r.historial);
      return historialLocal(c) || r.historial;
    }).finally(()=>lecturas.delete(solicitud)));
  }
  return lecturas.get(solicitud);
}
window.anticiparAsistencia = (cursos,gestion,semestre) => {
  const token=lsGet('cea_session',null)?.token;
  if (!token || !navigator.onLine || !cursos.length) return;
  activarCuenta(token);
  const anterior=window.panelLocal?.modulo('asistencia',gestion,semestre);
  const hoyIso=new Date().toISOString().slice(0,10);
  const cola = [];
  const primero=cursos.find(a=>a.nivel===anterior?.nivel && a.areaKey===anterior.areaKey && a.moduloCodigo===anterior.modulo) || cursos[0];
  if (primero) cola.push(primero);
  for (const a of cursos) { if (a !== primero) cola.push(a); }
  const pendientes = cola.map(a => ({
    areaKey:a.areaKey,nivel:a.nivel,modulo:a.moduloCodigo,gestion,semestre,
    paralelo:(a===primero && anterior?.paralelo) ? anterior.paralelo : 'A',fecha:hoyIso
  })).filter(c => !historialLocal(c));
  if (!pendientes.length) return;
  let idx = 0;
  const correr = async () => {
    while (idx < pendientes.length) {
      const c = pendientes[idx++];
      if (!historialLocal(c)) await leerCurso(c, token).catch(() => {});
    }
  };
  for (let i = 0; i < Math.min(3, pendientes.length); i++) void correr();
};
window.mostrarAsistencia = function(stage, cursos, gestion, semestre, cabeceraRegistro, firmasRegistro) {
  const estados = [['P','Presentes','✓'],['A','Atrasos','◷'],['F','Faltas','✕'],['L','Licencias','▤']];
  const trazos = {
    P:'<path d="m5 12 4 4L19 6"/>', A:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    F:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
    L:'<path d="M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6"/>',
    lista:'<path d="M3 6h14M3 11h10M3 16h6m4 0 3 3 5-6"/>',
    grupo:'<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2m0-14a3 3 0 0 1 0 6m3 2a6 6 0 0 1 3 5"/>',
    calendario:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/>'
  };
  const svg = k => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+trazos[k]+'</svg>';
  stage.innerHTML = `<section class="asis"><template class="calif-acciones-superiores"><div class="calif-topbar-selects"><select class="calif-filter-select calif-topbar-select asis-top-nivel" aria-label="Nivel"></select><select class="calif-filter-select calif-topbar-select calif-topbar-select-par asis-top-paralelo" aria-label="Paralelo" style="display:none"></select><select class="calif-filter-select calif-topbar-select asis-top-modulo" aria-label="Módulo"></select></div><div class="calif-estado-planilla"></div><button type="button" class="btn-calif btn-calif-primary btn-topbar-guardar" onclick="document.querySelector('#docente-panel .asis .guardar')?.click()">Guardar</button><button type="button" class="btn-calif btn-calif-secondary btn-topbar-imprimir" onclick="document.querySelector('#docente-panel .asis .herramientas .actual')?.click()">Imprimir</button><button type="button" class="btn-calif btn-calif-secondary btn-topbar-pdf" onclick="document.querySelector('#docente-panel .asis .dia .pdf')?.click()">Guardar PDF</button></template><header><h2>Registro de asistencia</h2><div class="herramientas"><button class="imprimir todas">Imprimir todos</button><button class="imprimir actual">Imprimir</button><button class="guardar escritorio" hidden>Guardar cambios</button></div></header>
    <div class="filtros"><label>Nivel<select class="nivel"></select></label><label>Paralelo<select class="paralelo"></select></label><label>Módulo<select class="modulo"></select></label></div>
    <div class="dia"><button class="fecha-larga">${svg('calendario')}<span></span><b>HOY</b></button><input type="hidden"><button class="imprimir pdf">PDF</button><button class="alternar" aria-label="Acciones para toda la lista" aria-expanded="false">${svg('lista')}</button></div>
    <div class="conteos"></div><div class="lote"></div><small role="status"></small><button class="reintentar" hidden>Volver a cargar</button>
    <div class="lista"></div><div class="matriz"></div><div class="pie"><button class="guardar" hidden>Guardar cambios</button></div><dialog class="confirmacion"><form method="dialog"><div class="emblema"></div><h3></h3><p></p><div><button value="cancelar" autofocus>Cancelar</button><button value="confirmar">Confirmar</button></div></form></dialog>
    <dialog class="opciones"><h3></h3><div></div></dialog>
    <dialog class="calendario"><header><h3>Calendario de asistencia</h3><button aria-label="Cerrar">×</button></header>
    <nav><button aria-label="Mes anterior">‹</button><strong></strong><button aria-label="Mes siguiente">›</button></nav>
    <div class="dias"></div><button class="aceptar">Confirmar selección</button></dialog></section>`;
  const root = stage.querySelector('.asis');
  const el = q => root.querySelector(q);
  const modulo = el('.modulo'), paralelo = el('.paralelo'), fecha = el('input');
  const hoy = new Date();
  fecha.value = new Date(hoy - hoy.getTimezoneOffset()*60000).toISOString().slice(0,10);
  const fechaHoy = fecha.value;
  const formatoFecha = new Intl.DateTimeFormat('es-BO',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const fechaLarga = () => fecha.value ? formatoFecha.format(new Date(fecha.value+'T12:00:00')) : 'Elegir fecha';
  const nivel = el('.nivel');
  [...new Set(cursos.map(a => a.nivel))].forEach(n => nivel.add(new Option(n,n)));
  let recordado = window.panelLocal?.modulo('asistencia',gestion,semestre);
  const inicial = recordado && cursos.find(a=>a.nivel===recordado.nivel && a.areaKey===recordado.areaKey && a.moduloCodigo===recordado.modulo);
  if (inicial) nivel.value=inicial.nivel;
  function elegirNivel() {
    modulo.replaceChildren();
    cursos.forEach((a,i) => {
      if (a.nivel === nivel.value) modulo.add(new Option(a.moduloNombre,i));
    });
    if (recordado && inicial) modulo.value=String(cursos.indexOf(inicial));
    opciones();
  }
  let alumnos = [], marcas = {}, originales = {}, historial = {}, contexto, ocupado = true, revision = 0;
  const cuenta = lsGet('cea_session', null)?.token;
  activarCuenta(cuenta);
  function claveBorrador() { return JSON.stringify([cuenta,contexto]); }
  function cambios() {
    return alumnos.filter(a => (marcas[a.id] || '') !== (originales[a.id] || ''))
      .map(a => ({id:a.id,estado:marcas[a.id] || ''}));
  }
  function marcar(lote) {
    if (ocupado) return;
    for (const {id,estado} of lote) {
      const anterior=marcas[id] || '';
      if (anterior===estado) continue;
      if (estado) marcas[id]=estado; else delete marcas[id];
      const par=filas.get(id);
      if (!par) continue;
      for (const fila of [par.movil,par.escritorio]) {
        fila.dataset.estado=estado;
        for (const boton of fila.querySelectorAll('[aria-pressed]')) {
          const activo=boton.dataset.letra===estado;
          boton.dataset.color=activo ? estado : ''; boton.setAttribute('aria-pressed',activo);
        }
      }
      const celdas=par.escritorio.cells, inicio=celdas.length-5;
      for (const [i,[letra]] of estados.entries()) {
        const celda=celdas[inicio+i]; celda.textContent=Number(celda.textContent)+(letra===estado)-(letra===anterior);
      }
      celdas[inicio+4].textContent=Number(celdas[inicio].textContent)+Number(celdas[inicio+1].textContent);
    }
    const lotePendiente = cambios();
    if (lotePendiente.length) borradores.set(claveBorrador(),lotePendiente);
    else borradores.delete(claveBorrador());
    el('small').textContent = '';
    actualizarControles();
  }
  const filas=new Map();
  function opciones() {
    const a = cursos[modulo.value];
    const anterior = recordado?.paralelo || paralelo.value; recordado=null;
    paralelo.replaceChildren();
    if (a) getParalelosHabilitadosCurso(a.areaKey,a.nivel,gestion).forEach(p => paralelo.add(new Option(p,p)));
    if ([...paralelo.options].some(o => o.value === anterior)) paralelo.value = anterior;
    cargar();
  }
  function pintar() {
    const lista=el('.lista'); lista.replaceChildren(); filas.clear();
    alumnos.forEach((a,i) => {
      const fila = document.createElement('div'); fila.className = 'alumno'; fila.dataset.estado = marcas[a.id] || '';
      const numero = document.createElement('span'); numero.textContent = i+1;
      const nombre = document.createElement('strong'); nombre.textContent = a.nombre;
      fila.append(numero,nombre);
      estados.forEach(([letra,titulo]) => {
        const b = document.createElement('button');
        b.innerHTML = '<span>'+letra+'</span><em>'+titulo+'</em>';
        b.title = titulo; b.setAttribute('aria-label',a.nombre+' · '+titulo);
        const activo = marcas[a.id] === letra;
        b.dataset.letra=letra; b.setAttribute('aria-pressed',activo); b.dataset.color = activo ? letra : '';
        b.disabled = ocupado;
        b.onclick = () => marcar([{id:a.id,estado:marcas[a.id]===letra ? '' : letra}]);
        fila.append(b);
      });
      lista.append(fila); filas.set(a.id,{movil:fila});
    });
    pintarMatriz(); actualizarControles();
  }
  let chipsConteos = null;
  function asegurarChipsConteos() {
    const conteos = el('.conteos');
    if (chipsConteos && conteos.children.length === 5) return chipsConteos;
    conteos.replaceChildren();
    chipsConteos = [...estados.map(([letra, nombre]) => [letra, nombre, letra]), ['total', 'Lista tomada', 'grupo']].map(([letra, nombre, icono]) => {
      const s = document.createElement('span');
      const txt = document.createTextNode('0');
      s.innerHTML = svg(icono);
      s.append(txt);
      s.title = nombre;
      s.setAttribute('aria-label', nombre);
      conteos.append(s);
      return {s, txt, letra, nombre};
    });
    return chipsConteos;
  }
  function actualizarControles(){
    const chips = asegurarChipsConteos();
    const cuentas = {P:0, A:0, F:0, L:0};
    for (let i = 0; i < alumnos.length; i++) {
      const e = marcas[alumnos[i].id];
      if (e && cuentas[e] !== undefined) cuentas[e]++;
    }
    let total = 0;
    for (const [letra, nombre] of estados) {
      const n = cuentas[letra];
      total += n;
      const contador = el('.resumen-acciones [data-letra="'+letra+'"]');
      if (contador) { contador.textContent = letra+' · '+n; contador.dataset.color = n ? letra : ''; }
    }
    for (const item of chips) {
      if (item.letra === 'total') {
        const val = total+'/'+alumnos.length;
        if (item.txt.nodeValue !== val) item.txt.nodeValue = val;
        item.s.title = 'Lista tomada '+total+' de '+alumnos.length;
        item.s.setAttribute('aria-label', item.s.title);
        item.s.dataset.color = total ? 'total' : '';
      } else {
        const n = cuentas[item.letra], val = String(n);
        if (item.txt.nodeValue !== val) item.txt.nodeValue = val;
        item.s.title = item.nombre+' '+n;
        item.s.setAttribute('aria-label', item.s.title);
        item.s.dataset.color = n ? item.letra : '';
      }
    }
    root.querySelectorAll('.lote button,.imprimir').forEach(b => b.disabled = ocupado || !alumnos.length);
    const pendiente = cambios().length > 0;
    root.querySelectorAll('.guardar').forEach(b => {b.hidden = !pendiente; b.disabled = ocupado;});
    const topGuardar = document.querySelector('#docente-stage-topbar .btn-topbar-guardar');
    if (topGuardar) topGuardar.disabled = !pendiente || ocupado;
    el('.fecha-larga span').textContent = fechaLarga();
    el('.fecha-larga b').hidden = fecha.value !== fechaHoy;
    [nivel,modulo,paralelo,fecha].forEach(c => c.disabled = pendiente && ocupado);
  }
  function semana(d) {
    const t = new Date(d+'T12:00:00');
    t.setDate(t.getDate()-(t.getDay()+4)%7);
    return t.toDateString();
  }
  function fechasRegistro(fechas,inicio,fin) {
    return fechas.slice(inicio,fin).map((d,i) => {
      const dia = new Date(d+'T12:00:00'), anterior = fechas[inicio+i-1];
      const mesLargo = dia.toLocaleDateString('es-BO',{month:'long'});
      return {d,diaNum:dia.getDay(),mes:d.slice(0,7),nombreMes:mesLargo.slice(0,3),nombreMesLargo:mesLargo,
        numero:dia.getDate(),nombreDia:dia.toLocaleDateString('es-BO',{weekday:'long'}),
        primera:!anterior || semana(d)!==semana(anterior)};
    });
  }
  let seleccionado;
  function pintarMatriz() {
    const dias = {...historial,[fecha.value]:marcas};
    const fechas = Object.keys(dias).sort();
    const tabla = document.createElement('table');
    const head = tabla.createTHead(), primera = head.insertRow(), segunda = head.insertRow();
    function titulo(fila,texto,columnas=1,filas=1) {
      const th = document.createElement('th'); th.textContent = texto;
      th.colSpan = columnas; th.rowSpan = filas; fila.append(th); return th;
    }
    titulo(primera,'N.º',1,4); titulo(primera,'Apellidos y nombres',1,4);
    const cab = titulo(primera,'Fechas de clase ',fechas.length);
    const agregar = document.createElement('button'); agregar.textContent = '+'; agregar.title = 'Elegir fecha de clase';
    agregar.disabled = fecha.disabled; agregar.onclick = abrirCalendario;
    cab.append(agregar);
    const resumen = titulo(primera,'Resumen de asistencia · '+fecha.value.split('-').reverse().join('/'),5);
    const acciones = document.createElement('div'); acciones.className = 'resumen-acciones';
    estados.forEach(([letra,nombre]) => {
      const b = document.createElement('span');
      const n = alumnos.filter(a => marcas[a.id] === letra).length;
      b.textContent = letra+' · '+n;
      b.dataset.letra=letra; b.dataset.color = n ? letra : '';
      b.title = nombre+' · '+n; acciones.append(b);
    });
    resumen.append(acciones);
    const numeros = head.insertRow(), diasSemana = head.insertRow();
    let mesAnterior, grupo;
    const metaFechas = fechasRegistro(fechas,0,fechas.length);
    metaFechas.forEach(({d,diaNum,mes,nombreMes,numero,nombreDia,primera}) => {
      if (mes !== mesAnterior) {grupo=titulo(segunda,nombreMes); grupo.className='mes'; mesAnterior=mes;}
      else grupo.colSpan++;
      const numeroCelda = titulo(numeros,numero);
      numeroCelda.dataset.dia = String(diaNum);
      if (primera) numeroCelda.classList.add('inicio-semana');
      const th = titulo(diasSemana,nombreDia);
      th.dataset.dia = String(diaNum);
      th.className = 'dia-semana'+(primera?' inicio-semana':'')+(diaNum===3?' dia-miercoles':'')+(diaNum>=4&&diaNum<=6?' dia-jue-sab':'');
      if (d === fecha.value) {th.classList.add('fecha-activa');
        const menu = document.createElement('button'); menu.className = 'menu-fecha'; menu.innerHTML = svg('lista');
        menu.setAttribute('aria-label','Acciones para toda la lista'); menu.disabled = ocupado || !alumnos.length;
        menu.onclick = () => opcionesDialogo('Marcar toda la lista', [...estados.map(([letra,nombre]) => ['Todos · '+nombre,()=>confirmarLote(letra),letra]),['Limpiar',()=>confirmarLote(''),'limpiar']]);
        th.append(menu); return;}
      th.tabIndex = 0; th.title = 'Doble clic o Intro para editar esta fecha';
      const editar = () => {if (!ocupado) {cambiarFecha(d);}};
      numeroCelda.ondblclick = editar; th.ondblclick = editar; th.onkeydown = e => {if (e.key === 'Enter') editar();};
    });
    [...estados.map(e=>e[1]),'Días trab.'].forEach(v => titulo(segunda,v,1,3));
    const body = tabla.createTBody();
    alumnos.forEach((a,i) => {
      const fila = body.insertRow(); filas.get(a.id).escritorio=fila; fila.dataset.estado = marcas[a.id] || '';
      fila.classList.toggle('elegida',seleccionado === a.id);
      fila.onclick = () => {seleccionado = a.id; body.querySelector('.elegida')?.classList.remove('elegida'); fila.classList.add('elegida');};
      fila.insertCell().textContent = i+1; fila.insertCell().textContent = a.nombre;
      metaFechas.forEach(({d,diaNum,primera}) => {
        const celda = fila.insertCell(), valor = dias[d][a.id] || '';
        celda.dataset.estado = valor;
        celda.dataset.dia = String(diaNum);
        if (primera) celda.classList.add('inicio-semana');
        if (diaNum === 3) celda.classList.add('dia-miercoles');
        else if (diaNum >= 4 && diaNum <= 6) celda.classList.add('dia-jue-sab');
        if (d !== fecha.value) {celda.textContent = valor; celda.className='marca-historica'; return;}
        const opciones = document.createElement('div'); opciones.className = 'marcas-dia';
        estados.forEach(([letra,nombre]) => {
          const b = document.createElement('button'); b.textContent = letra; b.disabled = ocupado;
          b.title = a.nombre+' · '+nombre; b.dataset.color = letra === valor ? letra : '';
          b.dataset.letra=letra; b.setAttribute('aria-pressed',String(letra === valor));
          b.onclick = () => {seleccionado = a.id; marcar([{id:a.id,estado:marcas[a.id]===letra ? '' : letra}]);};
          opciones.append(b);
        });
        celda.append(opciones);
      });
      const totales = estados.map(([letra]) => fechas.filter(d => dias[d][a.id] === letra).length);
      [...totales,totales[0]+totales[1]].forEach(n => fila.insertCell().textContent = n);
    });
    el('.matriz').replaceChildren(tabla);
  }
  async function cargar() {
    const turno = ++revision, a = cursos[modulo.value];
    ocupado = true; alumnos = []; marcas = {}; originales = {}; historial = {}; el('.reintentar').hidden = true;
    if (!a || !fecha.value) {pintar(); el('small').textContent = a ? 'Selecciona la fecha.' : 'Sin módulos asignados.'; return;}
    contexto = {areaKey:a.areaKey,nivel:a.nivel,modulo:a.moduloCodigo,gestion,semestre,paralelo:paralelo.value,fecha:fecha.value};
    window.panelLocal?.modulo('asistencia',gestion,semestre,contexto);
    el('small').textContent = '';
    try {
      alumnos = obtenerEstudiantesParaCurso(a.areaKey,a.nivel,paralelo.value,gestion,semestre).map(e => ({
        id:String(e.matriculaId || e.id || e.ci || ''),nombre:e.nombreCompleto || [e.paterno,e.materno,e.nombres].filter(Boolean).join(' ')
      })).sort((a,b) => a.nombre.localeCompare(b.nombre,'es'));
      if (alumnos.some(a => !a.id) || new Set(alumnos.map(a=>a.id)).size !== alumnos.length) throw Error('Revisa las matrículas sin identificador o duplicadas.');
      historial = historialLocal(contexto);
      if (!historial) {
        historial = {};
        // Permitir marcar de inmediato mientras se recupera el historial en segundo plano.
        ocupado = false;
        originales = {};
        marcas = {};
        for (const {id,estado} of borradores.get(claveBorrador()) || []) marcas[id] = estado;
        pintar();
        el('small').textContent = 'Sincronizando historial del curso…';
        const registros = await leerCurso(contexto,cuenta);
        if (turno !== revision || !root.isConnected || cuenta !== cuentaCache) return;
        historial = registros;
      }
      originales = historial[fecha.value] || {};
      const borradorActual = borradores.get(claveBorrador());
      marcas = {...originales};
      if (borradorActual) {
        for (const {id,estado} of borradorActual) {
          if (estado) marcas[id] = estado; else delete marcas[id];
        }
      }
      ocupado = false;
      el('small').textContent = alumnos.length ? '' : 'Sin estudiantes matriculados en este curso.';
    } catch(e) {if (turno !== revision) return; el('small').textContent = 'No se pudo cargar el registro.'; el('.reintentar').hidden = false;}
    pintar();
  }
  async function guardar(cambios) {
    if (ocupado || !cambios.length) return;
    ocupado = true;
    el('small').textContent = 'Guardando…';
    root.querySelectorAll('.guardar').forEach(b => b.disabled = true);
    try {
      const r = await enviarGoogleSheet({action:'guardar-asistencia',...contexto,cambios});
      if (r.pendienteLocal) {
        r.marcas={...marcas};
      }
      if (!r.marcas) throw Error('Guardado sin confirmar.');
      borradores.delete(claveBorrador());
      originales = r.marcas; marcas = {...originales}; historial = {...(historialLocal(contexto) || historial),[fecha.value]:originales};
      if (cuenta === cuentaCache) cursosEnMemoria.set(claveCurso(contexto),historial);
      ocupado = false; el('small').textContent = r.pendienteLocal ? 'Guardado en este dispositivo · Pendiente de sincronización' : 'Guardado';
      el('small').toggleAttribute('data-guardado-local', Boolean(r.pendienteLocal));
    } catch(e) {ocupado = false; el('small').textContent = 'No se pudo guardar. Vuelve a pulsar Guardar cambios.';}
    modulo.disabled = paralelo.disabled = fecha.disabled = false; pintar();
  }
  let temporizador, loteSolicitado;
  function mostrarLote(abierto) {
    clearTimeout(temporizador);
    root.classList.toggle('abierto',abierto);
    el('.alternar').setAttribute('aria-expanded',String(abierto));
    if (abierto) temporizador = setTimeout(() => mostrarLote(false),5000);
  }
  for (const evento of ['pointerdown','pointermove','keydown','focusin']) {
    el('.lote').addEventListener(evento,() => {if (root.classList.contains('abierto')) mostrarLote(true);});
  }
  const dialogo = el('dialog');
  function confirmarLote(letra) {
    if (ocupado || !alumnos.length) return;
    mostrarLote(false);
    loteSolicitado = letra;
    const singular = {P:'presente',A:'atraso',F:'falta',L:'licencia'};
    dialogo.querySelector('h3').textContent = letra ? '¿Marcar todos como '+singular[letra]+'?' : '¿Limpiar todas las marcas?';
    dialogo.querySelector('p').textContent = 'Esta acción cambiará la asistencia de los '+alumnos.length+' estudiantes de '+nivel.value+', paralelo '+paralelo.value+', módulo '+modulo.selectedOptions[0].text+', para el '+fechaLarga()+'. Se aplicará al pulsar Guardar cambios.';
    dialogo.dataset.estado = letra;
    dialogo.querySelector('.emblema').innerHTML = svg(letra || 'lista');
    dialogo.returnValue = ''; dialogo.showModal();
  }
  dialogo.querySelector('form').onsubmit = e => {
    e.preventDefault();
    dialogo.close();
    if (e.submitter?.value === 'confirmar') marcar(alumnos.map(a => ({id:a.id,estado:loteSolicitado})));
  };
  const loteTitle = document.createElement('span');
  loteTitle.className = 'lote-titulo';
  loteTitle.textContent = 'Marcar todos:';
  el('.lote').append(loteTitle);
  [...estados,['','Limpiar','Limpiar']].forEach(([letra,nombre,icono]) => {
    const b = document.createElement('button'); b.textContent = letra ? 'Todos '+letra : 'Limpiar';
    b.dataset.color = letra || 'total'; b.title = letra ? 'Marcar a todos como '+nombre : 'Limpiar todas las marcas'; b.setAttribute('aria-label',b.title);
    b.onclick = () => confirmarLote(letra);
    el('.lote').append(b);
  });
  el('.alternar').onclick = () => mostrarLote(!root.classList.contains('abierto'));
  el('.reintentar').onclick = cargar;
  function opcionesDialogo(titulo, opciones) {
    const modal = el('.opciones');
    modal.querySelector('h3').textContent = titulo;
    const botones = modal.querySelector('div'); botones.replaceChildren();
    [...opciones,['Cancelar',()=>{}]].forEach(([texto,accion,color]) => {
      const b = document.createElement('button'); b.textContent = texto;
      if (color) b.dataset.color = color;
      b.onclick = () => {modal.close(); accion();}; botones.append(b);
    });
    modal.showModal();
  }
  function interceptar(continuar) {
    if (!root.isConnected || !cambios().length) return false;
    if (!ocupado) opcionesDialogo('Hay cambios sin guardar',[
      ['Guardar cambios',async () => {await guardar(cambios()); if (!cambios().length) continuar();}],
      ['Continuar sin guardar',() => {borradores.delete(claveBorrador()); marcas = {...originales}; pintar(); continuar();}]
    ]);
    return true;
  }
  window.interceptarSalidaAsistencia = interceptar;
  const protegido = accion => {if (!interceptar(accion)) accion();};
  function cambiarFecha(valor) {
    if (valor !== fecha.value) protegido(() => {fecha.value = valor; cargar();});
  }
  const calendario = el('.calendario');
  let seleccionFecha, mes;
  function pintarCalendario() {
    const y = mes.getFullYear(), m = mes.getMonth();
    calendario.querySelector('strong').textContent = mes.toLocaleDateString('es-BO',{month:'long',year:'numeric'});
    const dias = calendario.querySelector('.dias'); dias.replaceChildren();
    for (const nombre of ['L','M','Mi','J','V','S','D']) {
      const s = document.createElement('strong'); s.textContent = nombre; dias.append(s);
    }
    for (let i=0;i<(mes.getDay()+6)%7;i++) dias.append(document.createElement('span'));
    for (let n=1;n<=new Date(y,m+1,0).getDate();n++) {
      const valor = [y,String(m+1).padStart(2,'0'),String(n).padStart(2,'0')].join('-');
      const b = document.createElement('button'); b.textContent = n;
      b.setAttribute('aria-pressed',valor===seleccionFecha);
      if (valor===fechaHoy) {const hoy = document.createElement('small'); hoy.textContent='HOY'; b.append(hoy);}
      b.onclick = () => {seleccionFecha=valor; pintarCalendario();}; dias.append(b);
    }
  }
  function abrirCalendario() {
    if (fecha.disabled) return;
    if (window.abrirCalendarioAcademico) {
      window.abrirCalendarioAcademico(fecha.value, 'Calendario de asistencia', valor => {
        if (root.isConnected && !fecha.disabled) cambiarFecha(valor);
      });
      return;
    }
    seleccionFecha = fecha.value; mes = new Date(seleccionFecha.slice(0,7)+'-01T12:00:00');
    pintarCalendario(); calendario.showModal();
  }
  el('.fecha-larga').onclick = abrirCalendario;
  calendario.querySelector('header button').onclick = () => calendario.close();
  calendario.querySelectorAll('nav button').forEach((b,i) => b.onclick = () => {mes.setMonth(mes.getMonth()+(i?1:-1)); pintarCalendario();});
  calendario.querySelector('.aceptar').onclick = () => {calendario.close(); cambiarFecha(seleccionFecha);};
  function vigilar(selector,accion) {
    selector.onchange = () => {
      const nuevo = selector.value;
      if (contexto && cambios().length) {
        selector.value = selector === nivel ? contexto.nivel : selector === paralelo ? contexto.paralelo :
          cursos.findIndex(a => a.areaKey===contexto.areaKey && a.nivel===contexto.nivel && a.moduloCodigo===contexto.modulo);
      }
      protegido(() => {selector.value=nuevo; accion();});
    };
  }
  let exportando = false;
  async function imprimir(todos, descargar = false) {
    if (exportando) return;
    exportando = true;
    el('small').textContent = descargar ? 'Preparando PDF…' : 'Preparando impresión…';
    const frame = document.createElement('iframe');
    frame.title = 'Documento de asistencia';
    frame.style.cssText = 'position:fixed;left:-15000px;top:0;width:261.4mm;height:199.9mm;border:0;pointer-events:none';
    document.body.append(frame);
    const w = frame.contentWindow;
    const actual = cursos[modulo.value], curso = {...contexto};
    const lista = todos ? cursos.filter(a => a.areaKey===actual.areaKey && a.nivel===actual.nivel) : [actual];
    const roster = alumnos.slice(), diasActuales = {...historial};
    if (Object.keys(marcas).length || historial[curso.fecha]) diasActuales[curso.fecha] = {...marcas};
    const medidor = document.createElement('canvas').getContext('2d');
    medidor.font = 'bold 8pt Arial';
    const anchoNombrePx = (() => {
      let max = medidor.measureText('Apellidos y nombres').width;
      for (const est of roster) max = Math.max(max, medidor.measureText(est.nombre || '').width);
      return Math.min(280, Math.max(115, Math.ceil(max) + 12));
    })();
    const ANCHO_HOJA_MM = 261.4, ANCHO_NUM_MM = 7;
    const anchoNombreMm = +(anchoNombrePx * 25.4 / 96).toFixed(2);
    const anchoRestanteMm = ANCHO_HOJA_MM - ANCHO_NUM_MM - anchoNombreMm;
    const capacidad = Math.max(10, Math.floor(anchoRestanteMm / 5.5) - 5);
    const estilosDoc = `@page{size:letter landscape;margin:8mm 9mm}*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}:host,body{font:9pt Arial;color:black;margin:0}section{display:flow-root;width:261.4mm;background:white}section+section{break-before:page;page-break-before:always}table{border-collapse:separate;border-spacing:0;width:100%;table-layout:fixed;margin-top:4pt;font-size:8pt}td,th{border:0.6pt solid #acc3b2;border-radius:3pt;padding:1.4pt 2pt;text-align:center;overflow:hidden}th:nth-child(2),td:nth-child(2){text-align:left;overflow-wrap:break-word;padding:1.4pt 3pt}thead{display:table-header-group}th{background:#f1f7f2}th.mes{text-transform:capitalize;color:black;white-space:nowrap}.firmas{display:flex;justify-content:space-around;break-inside:avoid;padding-top:15mm}.firmas span{width:32%;border-top:1px solid #335640;text-align:center;padding-top:3pt;font-weight:bold}th.semana,th.semana .rotar-wrap,th.semana span{background:#17603a;color:white!important}tr:nth-child(even) td{background:#e4f1e7;font-weight:bold}tr{break-inside:avoid}section .calif-print-header *{color:#334155!important}section .calif-print-header h1{color:#063b17!important}section .calif-print-header div:nth-child(2)>div:first-of-type{color:#0c5825!important}section .calif-print-meta-grid{color:#000000!important}section .calif-print-meta-grid strong{color:#063b17!important;font-weight:700!important}.dia-vertical{padding:2pt 0;vertical-align:middle}.resumen-vertical{padding:2pt 0;vertical-align:middle}.rotar-wrap{display:flex;align-items:center;justify-content:center;width:100%;height:50pt;margin:0 auto;overflow:visible}.resumen-vertical .rotar-wrap{height:72pt}.rotar-wrap span{display:inline-block;white-space:nowrap;transform:rotate(-90deg);transform-origin:center center;line-height:12pt;font-size:7.5pt}.calif-print-signatures{display:flex;justify-content:space-around;break-inside:avoid;text-align:center;margin-top:1mm}.calif-print-signature-box{width:38%}.calif-print-sello{height:16mm!important;max-height:20mm!important}.calif-print-nombre{width:fit-content;max-width:100%;margin:0 auto;border-top:1pt solid;padding-top:1pt;font-weight:bold;font-size:7pt;line-height:1}.calif-print-cargo,.calif-print-detalle{font-size:6.2pt;line-height:1;margin:0;padding:0;color:#475569}.calif-print-cargo{font-weight:bold}`;
    w.document.write('<!doctype html><meta charset="utf-8"><title>Registro de asistencia</title><style>'+estilosDoc+'</style><body>Preparando registro…</body>');
    w.document.close();
    try {
      const informes = w.document.createDocumentFragment();
      const resumenTitulos = [...estados.map(e=>e[1]),'Días trabajados'];
      for (const a of lista) {
        const dias = a===actual ? diasActuales : historialLocal({...curso,modulo:a.moduloCodigo}) || (await enviarGoogleSheet({action:'obtener-asistencia',...curso,modulo:a.moduloCodigo,historial:true})).historial;
        const fechas = Object.keys(dias).sort();
        for (let inicio=0;inicio<Math.max(1,fechas.length);inicio+=capacidad) {
          const bloque = fechas.slice(inicio,inicio+capacidad);
          const totalColsRestantes = Math.max(1, bloque.length) + 5;
          const anchoColMm = +(anchoRestanteMm / totalColsRestantes).toFixed(3);
          const anchoColPx = anchoColMm * 96 / 25.4;
          const mesesGrupos = [];
          const diasMeta = fechasRegistro(fechas,inicio,inicio+capacidad);
          for (const d of diasMeta) {
            const ult = mesesGrupos[mesesGrupos.length - 1];
            if (!ult || ult.mes !== d.mes) mesesGrupos.push({mes:d.mes, nombreCorto:d.nombreMes, nombreCompleto:d.nombreMesLargo, span:1});
            else ult.span++;
          }

          const filasPorPagina = Math.max(1,roster.length);
          for (let desde=0;desde<Math.max(1,roster.length);desde+=filasPorPagina) {
          const pagina = w.document.createElement('section');
          pagina.innerHTML = cabeceraRegistro({...a,modulo:a.moduloNombre,gestion,semestre,paralelo:curso.paralelo},'REGISTRO DE ASISTENCIA','ASISTENCIA POR MÓDULO —').replace(/FECHA DE EMISI[ÓO]N:/gi,'FECHA:');
          const tabla = w.document.createElement('table'), head = tabla.createTHead();
          const colgroup = w.document.createElement('colgroup');
          const c1 = w.document.createElement('col'); c1.style.width = ANCHO_NUM_MM+'mm';
          const c2 = w.document.createElement('col'); c2.style.width = anchoNombreMm+'mm';
          colgroup.append(c1, c2);
          for (let k=0; k<bloque.length+5; k++) {
            const ck = w.document.createElement('col'); ck.style.width = anchoColMm+'mm';
            colgroup.append(ck);
          }
          tabla.append(colgroup);
          const meses = head.insertRow(), numeros = head.insertRow(), diasSemana = head.insertRow();
          function titulo(fila,texto,clase='',alto=1) {
            const celda = w.document.createElement('th');
            celda.textContent = texto; celda.className = clase; celda.rowSpan = alto;
            fila.append(celda); return celda;
          }
          function crearRotado(celda, texto) {
            const wrap = w.document.createElement('div'); wrap.className = 'rotar-wrap';
            const span = w.document.createElement('span'); span.textContent = texto;
            wrap.append(span); celda.append(wrap);
          }
          titulo(meses,'N.º','',3); titulo(meses,'Apellidos y nombres','',3);
          for (const g of mesesGrupos) {
            const cabeCompleto = medidor.measureText(g.nombreCompleto).width <= (g.span * anchoColPx - 8);
            const encabezadoMes = titulo(meses, cabeCompleto ? g.nombreCompleto : g.nombreCorto, 'mes');
            encabezadoMes.colSpan = g.span;
          }
          diasMeta.forEach(({numero,nombreDia,primera}) => {
            titulo(numeros,numero);
            const diaCelda = titulo(diasSemana,'','dia-vertical'+(primera?' semana':''));
            crearRotado(diaCelda, nombreDia);
          });
          resumenTitulos.forEach(v=>{
            const celda=titulo(meses,'','dia-vertical resumen-vertical',3);
            crearRotado(celda, v);
          });
          const body=tabla.createTBody();
          roster.slice(desde,desde+filasPorPagina).forEach((est,i) => {
            const fila=body.insertRow(), totales=estados.map(([v])=>fechas.filter(d=>dias[d][est.id]===v).length);
            const celdasValores = [...bloque.map(d=>dias[d][est.id]||''),...totales,totales[0]+totales[1]];
            [desde+i+1,est.nombre,...celdasValores].forEach(v=>fila.insertCell().textContent=v);
          });
          pagina.append(tabla);
          if (inicio+bloque.length >= fechas.length && desde+filasPorPagina >= roster.length) {
            pagina.insertAdjacentHTML('beforeend',firmasRegistro(a));
          }
          informes.append(pagina);
          }
        }
      }
      w.document.body.replaceChildren(informes);
      if (descargar) {
        const hojas=await prepararHojasAsistencia(w.document);
        const pdf = await crearPdfAsistencia(hojas);
        const url = URL.createObjectURL(pdf.output('blob'));
        const enlace = document.createElement('a');
        enlace.href=url; enlace.download=['Asistencia',curso.nivel,todos?'Todos los módulos':actual.moduloNombre,curso.paralelo,gestion].join(' - ').replace(/[^\p{L}\p{N} ._-]/gu,'')+'.pdf';
        document.body.append(enlace); enlace.click(); enlace.remove();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
        frame.remove(); el('small').textContent='Descarga de PDF iniciada.';
      } else {
        await window.paginarHojasAsistencia(w.document);
        w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), { once: true });
        setTimeout(() => { if (frame.isConnected) frame.remove(); }, 120000);
        w.focus();
        w.print();
        el('small').textContent = '';
      }
    } catch (error) {frame.remove(); el('small').textContent='No se pudo preparar el registro. '+(error.message || 'Vuelve a intentar.');}
    finally {exportando=false;}
  }
  el('.pdf').onclick = () => opcionesDialogo('Guardar PDF',[
    ['Guardar PDF de este módulo',()=>imprimir(false,true)],['Guardar PDF de todos los módulos',()=>imprimir(true,true)]
  ]);
  el('.actual').onclick = () => opcionesDialogo('Imprimir Asistencia',[
    ['Imprimir este módulo',()=>imprimir(false)],['Imprimir todos los módulos',()=>imprimir(true)]
  ]);
  el('.todas').onclick = () => imprimir(true);
  root.querySelectorAll('.guardar').forEach(b => b.onclick = () => guardar(cambios()));
  function sincronizarSelectsTopbarAsis() {
    window.refrescarTopbarCalif?.();
    const topbar = document.getElementById('docente-stage-topbar');
    if (!topbar) return;
    const tNiv = topbar.querySelector('.asis-top-nivel');
    const tPar = topbar.querySelector('.asis-top-paralelo');
    const tMod = topbar.querySelector('.asis-top-modulo');
    if (tNiv) {
      tNiv.innerHTML = nivel.innerHTML;
      tNiv.value = nivel.value;
      tNiv.onchange = () => { nivel.value = tNiv.value; nivel.dispatchEvent(new Event('change')); };
    }
    if (tPar) {
      tPar.innerHTML = [...paralelo.options].map(o => `<option value="${o.value}" ${o.selected ? 'selected' : ''}>Paralelo "${o.textContent}"</option>`).join('');
      tPar.style.display = paralelo.options.length > 1 ? '' : 'none';
      tPar.value = paralelo.value;
      tPar.onchange = () => { paralelo.value = tPar.value; paralelo.dispatchEvent(new Event('change')); };
    }
    if (tMod) {
      tMod.innerHTML = modulo.innerHTML;
      tMod.value = modulo.value;
      tMod.onchange = () => { modulo.value = tMod.value; modulo.dispatchEvent(new Event('change')); };
    }
  }
  vigilar(nivel, () => { elegirNivel(); sincronizarSelectsTopbarAsis(); });
  vigilar(modulo, () => { opciones(); sincronizarSelectsTopbarAsis(); });
  vigilar(paralelo, () => { cargar(); sincronizarSelectsTopbarAsis(); });
  elegirNivel();
  setTimeout(sincronizarSelectsTopbarAsis, 0);
};
})();
