const CACHE="cea-panel-shell-338";
const assets=[
  "index.html",
  "academico-telefono.css?v=50",
  "llenar-notas-compacto.css?v=63",
  "panel-design-system.css?v=7",
  "cea-save-fx.js?v=10",
  "cea-print-fx.js?v=9",
  "cea-print-fx.css?v=8",
  "logo.png",
  "panel-192.png",
  "panel-512.png",
  "panel.html",
  "panel.webmanifest",
  "panel-docente.webmanifest",
  "panel-director.webmanifest",
  "vendor/jspdf-3.0.4.umd.min.js",
  "vendor/html2canvas-1.4.1.min.js",
  "styles.css?v=2026.425",
  "calificaciones.css?v=74.33",
  "print-horario.css?v=2026.190",
  "print-kardex.css?v=2026.424",
  "kardex-diseno1.css?v=2026.418",
  "kardex-diseno2.css?v=2026.421",
  "print-comprobante.css?v=2026.180",
  "print-reporte.css?v=2026.246",
  "print-preinscripciones.css?v=2026.246",
  "panel-local.css?v=12",
  "panel-local.js?v=19",
  "cea-cache.js?v=73.67",
  "cea-persistencia.js?v=74.37",
  "firma-docente.css?v=74.61",
  "vendor/perfect-freehand-1.2.2.js",
  "firma-foto-motor.js?v=3",
  "firma-foto.js?v=9",
  "firma-docente.js?v=74.59",
  "asistencia.css?v=63",
  "asistencia-pdf.js?v=18",
  "asistencia.js?v=72",
  "asistencia-docente.css?v=77",
  "asistencia-docente.js?v=68",
  "asistencia-docente-extras.js?v=8",
  "subcentros.js?v=5",
  "inventario.css?v=1",
  "inventario.js?v=1",
  "vendor/jsqr-1.4.0.min.js",
  "calificaciones.js?v=75.97",
  "calificaciones-impresion.css?v=74.05",
  "criterios-evaluacion.js?v=74.30",
  "boletin-pdf.js?v=73.67",
  "mosaic-fotos.css?v=7",
  "mosaic-fotos.js?v=17",
  "lista-registrados.css?v=14",
  "lista-registrados.js?v=27",
  "membretado.css?v=14",
  "membretado.js?v=17",
  "panel-herramientas.css?v=22",
  "panel-herramientas.js?v=40",
  "consulta-calificaciones.js?v=74.66",
  "app.js?v=74.52",
  "panel-academico.css?v=73.99",
  "notas-movil.css?v=74.3",
  "panel-academico.js?v=74.17",
  "acciones-notas-movil.css?v=74.35",
  "acciones-notas-movil.js?v=75.46",
  "modulos-notas.css?v=74.10",
  "docente-ui-redesign.css?v=21",
  "director-panel.css?v=70",
  "panel-diseno.css?v=11",
  "modulos-notas.js?v=74.14",
  "motion-system.js?v=2",
  "html2pdf.bundle.min.js?v=2026.410",
  "kardex-logo-base64.js?v=2026.405",
  "print-horario.js?v=2026.267",
  "kardex-diseno1.js?v=2026.419",
  "kardex-diseno2.js?v=2026.420",
  "print-kardex.js?v=2026.425",
  "qrcode.min.js",
  "print-comprobante.js?v=73.67",
  "print-estadisticas.js?v=33.1",
  "print-reporte.js?v=2026.245",
  "print-preinscripciones.js?v=2026.245"
];

const nucleo=["index.html","asistencia.css?v=34","asistencia.js?v=53","panel.html","panel-192.png","panel-512.png","panel.webmanifest","panel-docente.webmanifest?v=2","panel-director.webmanifest?v=2","panel-local.css?v=12","panel-local.js?v=16"];
self.addEventListener('install',e=>e.waitUntil(
  caches.open(CACHE)
    .then(c=>Promise.allSettled(nucleo.map(url=>c.add(new Request(new URL(url,self.location.href),{cache:'reload'})))))
    .then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('cea-panel-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
  const c=await caches.open(CACHE);
  const faltantes=assets.filter(a=>!nucleo.includes(a));
  void Promise.allSettled(faltantes.map(url=>c.add(new Request(new URL(url,self.location.href)))));
})()));
const raizPath=new URL('./',self.location.href).pathname;
const permitidas=new Set([raizPath,...assets.map(a=>new URL(a,self.location.href).pathname)]);
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==self.location.origin||!permitidas.has(u.pathname))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok)await c.put(e.request,r.clone());return r;}
    catch(err){
      const copia=await c.match(e.request,{ignoreSearch:true}) ||
        (u.pathname===raizPath ? await c.match(new URL('index.html',self.location.href),{ignoreSearch:true}) : null);
      if(copia)return copia;
      throw err;
    }
  })());
});
