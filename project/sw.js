// Página e instalar.js: sempre a versão mais nova quando há internet (cópia salva só offline). Bibliotecas e ícones: cópia salva.
const CACHE = "rbc-project-v8";
const ARQUIVOS = ["./","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png","instalar.js","nucleo.js","app.js","app.css","archivo.woff2","emojis.json"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, {cache:"reload"}))))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("rbc-project-") && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  if(e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  const u = new URL(e.request.url);
  const fresco = e.request.mode === "navigate" || /\.(js|css)$/.test(u.pathname);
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
