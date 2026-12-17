// Página e instalar.js: sempre a versão mais nova quando há internet (cópia salva só offline). Bibliotecas e ícones: cópia salva.
const CACHE = "rbc-gastos-v5";
const ARQUIVOS = ["./","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png","instalar.js","lib/echarts.min.js","lib/echarts-gl.min.js","lib/xlsx.full.min.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, {cache:"reload"}))))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("rbc-gastos-") && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  if(e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  const u = new URL(e.request.url);
  const fresco = e.request.mode === "navigate" || /\/(instalar\.js)?$/.test(u.pathname) || u.pathname.endsWith("/instalar.js");
  if(fresco){
    e.respondWith(caches.open(CACHE).then(async c => {
      try { const r = await fetch(e.request, {cache:"no-cache"}); if(r.ok) c.put(e.request, r.clone()); return r; }
      catch(_) { return (await c.match(e.request, {ignoreSearch:true})) || (await c.match("./")); }
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const salvo = await c.match(e.request, {ignoreSearch:true});
    const rede = fetch(e.request).then(r => { if(r.ok) c.put(e.request, r.clone()); return r; });
    if(salvo){ e.waitUntil(rede.catch(() => {})); return salvo; }
    return rede;
  }));
});
