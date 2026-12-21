/* Service worker — Bíblia e Concordância
   Estratégia:
   - Casca do app (HTML/CSS/JS/ícones): rede primeiro, com cópia salva como reserva (sempre a versão nova quando há internet).
   - Dados (/data/): cópia salva primeiro (a Bíblia não muda); versões ainda não baixadas são salvas na primeira abertura.
   Para publicar uma atualização, troque o número em VERSAO. */
const VERSAO = "bc-v20";
const CACHE_CASCA = VERSAO + "-casca";
const CACHE_DADOS = "bc-dados-v1";           // dados bíblicos: só troque se mudar o conteúdo dos JSONs
const CASCA = [
  "./", "index.html", "styles.css", "app.js", "instalar.js", "conta.js", "manifest.json",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable.png", "icons/apple-touch-icon.png", "icons/favicon.png"
];
const DADOS = [
  "data/canonical/versions.json", "data/canonical/meta.json", "data/canonical/TB-1.json", "data/canonical/TB-2.json",
  "data/study/strong.json", "data/study/notes.json"
];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c1 = await caches.open(CACHE_CASCA);
    await c1.addAll(CASCA.map(u => new Request(u, { cache: "reload" })));
    const c2 = await caches.open(CACHE_DADOS);
    await Promise.all(DADOS.map(async u => { if (!(await c2.match(u))) await c2.add(new Request(u, { cache: "reload" })); }));
    self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(nomes.filter(n => n.startsWith("bc-v") && n !== CACHE_CASCA).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", e => { if (e.data === "pular-espera") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope)) return;
  const url = new URL(req.url);
  const ehDado = url.pathname.includes("/data/");

  if (ehDado) {            // dados: cópia salva primeiro; se não houver, baixa e guarda
    e.respondWith((async () => {
      const c = await caches.open(CACHE_DADOS);
      const salvo = await c.match(req, { ignoreSearch: true });
      if (url.pathname.includes("/data/study/")) {   // estudo (arquivos pequenos): rede primeiro, para receber correções; sem internet usa a cópia salva
        try { const r = await fetch(req, { cache: "no-cache" }); if (r.ok) { c.put(req, r.clone()); return r; } } catch (_) {}
        if (salvo) return salvo;
      }
      if (salvo) return salvo;
      const r = await fetch(req);
      if (r.ok) c.put(req, r.clone());
      return r;
    })());
    return;
  }

  e.respondWith((async () => {   // casca: rede primeiro, cópia salva como reserva
    const c = await caches.open(CACHE_CASCA);
    try {
      const r = await fetch(req, { cache: "no-cache" });
      if (r.ok) c.put(req, r.clone());
      return r;
    } catch (_) {
      return (await c.match(req, { ignoreSearch: true })) || (await c.match("index.html")) || Response.error();
    }
  })());
});
