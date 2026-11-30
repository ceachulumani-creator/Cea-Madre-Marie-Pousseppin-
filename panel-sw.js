const CACHE="cea-panel-shell-46";
const assets=[
  "index.html",
  "llenar-notas-compacto.css?v=8",
  "panel-design-system.css?v=7",
  "cea-save-fx.js?v=7",
  "cea-print-fx.js?v=4",
  "cea-print-fx.css?v=4",
  "logo.png",
  "panel-192.png",
  "panel-512.png",
  "panel.html",
  "panel.webmanifest",
  "panel-docente.webmanifest",
  "panel-director.webmanifest",
  "vendor/jspdf-3.0.4.umd.min.js",
  "vendor/html2canvas-1.4.1.min.js",
  "styles.css?v=2026.423",
  "calificaciones.css?v=74.27",
  "print-horario.css?v=2026.190",
  "print-kardex.css?v=2026.421",
  "kardex-diseno1.css?v=2026.418",
  "kardex-diseno2.css?v=2026.418",
  "print-comprobante.css?v=2026.180",
  "print-reporte.css?v=2026.246",
  "print-preinscripciones.css?v=2026.246",
  "panel-local.css?v=10",
  "panel-local.js?v=16",
  "cea-cache.js?v=73.67",
  "cea-persistencia.js?v=74.32",
  "firma-docente.css?v=74.32",
  "vendor/perfect-freehand-1.2.2.js",
  "firma-docente.js?v=74.34",
  "asistencia.css?v=13",
  "asistencia-pdf.js?v=15",
  "asistencia.js?v=32",
  "calificaciones.js?v=74.62",
  "criterios-evaluacion.js?v=74.02",
  "boletin-pdf.js?v=73.67",
  "mosaic-fotos.css?v=7",
  "mosaic-fotos.js?v=9",
  "lista-registrados.css?v=9",
  "lista-registrados.js?v=11",
  "membretado.css?v=14",
  "membretado.js?v=15",
  "panel-herramientas.css?v=19",
  "panel-herramientas.js?v=21",
  "consulta-calificaciones.js?v=74.19.1",
  "app.js?v=74.40",
  "panel-academico.css?v=73.99",
  "notas-movil.css?v=74.0",
  "panel-academico.js?v=74.17",
  "acciones-notas-movil.css?v=74.28",
  "acciones-notas-movil.js?v=74.35",
  "modulos-notas.css?v=74.10",
  "docente-ui-redesign.css?v=7",
  "panel-diseno.css?v=2",
  "modulos-notas.js?v=74.12",
  "html2pdf.bundle.min.js?v=2026.410",
  "kardex-logo-base64.js?v=2026.405",
  "print-horario.js?v=2026.267",
  "kardex-diseno1.js?v=2026.419",
  "kardex-diseno2.js?v=2026.419",
  "print-kardex.js?v=2026.423",
  "qrcode.min.js",
  "print-comprobante.js?v=73.67",
  "print-estadisticas.js?v=33.1",
  "print-reporte.js?v=2026.245",
  "print-preinscripciones.js?v=2026.245"
];

const nucleo=["index.html","panel.html","panel-192.png","panel-512.png","panel.webmanifest","panel-docente.webmanifest?v=2","panel-director.webmanifest?v=2","panel-local.css?v=10","panel-local.js?v=16"];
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
    try{const r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone());return r;}
    catch(err){
      const copia=await c.match(e.request,{ignoreSearch:true}) ||
        (u.pathname===raizPath ? await c.match(new URL('index.html',self.location.href),{ignoreSearch:true}) : null);
      if(copia)return copia;
      throw err;
    }
  })());
});
