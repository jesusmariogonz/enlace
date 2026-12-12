/* COMUNIA · service worker: deja el sitio disponible sin internet (una vez visitado). */
const V='comunia-v27';
const PRE=["./", "index.html", "img/desconexion.jpg", "img/distancia.jpg", "img/escuchar.jpg", "img/jornada.jpg", "img/orientacion.jpg", "img/portada.jpg", "img/seguimiento.jpg", "img/shot-accion.webp", "img/shot-ficha.webp", "img/shot-mapa.webp", "img/shot-sim.webp", "img/shot-wa.webp", "img/traslado.jpg", "img/visita.jpg"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.allSettled(PRE.map(u=>c.add(u)))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
  e.respondWith(fetch(r).then(res=>{if(res&&res.status===200){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?(caches.match('index.html').then(x=>x||caches.match('./'))):Response.error()))));
});
