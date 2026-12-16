// Abre rápido e funciona sem internet: usa a cópia salva e atualiza em segundo plano.
const CACHE = "rbc-gastos-v2";
const ARQUIVOS = ["./","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png","instalar.js","lib/echarts.min.js","lib/echarts-gl.min.js","lib/xlsx.full.min.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, {cache:"reload"}))))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("rbc-gastos-") && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  if(e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const salvo = await c.match(e.request, {ignoreSearch:true});
    const rede = fetch(e.request).then(r => { if(r.ok) c.put(e.request, r.clone()); return r; });
    if(salvo){ e.waitUntil(rede.catch(() => {})); return salvo; }
    return rede;
  }));
});
