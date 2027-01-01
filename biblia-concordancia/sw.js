/* Service worker — RBC_Bíblia de Estudo e Harpa Cristã
   (mesmo arquivo e mesmo endereço do app antigo "Bíblia e Concordância": é assim que a atualização chega sozinha)
   Estratégia:
   - Casca do app (HTML/CSS/JS/ícones): rede primeiro, com cópia salva como reserva (sempre a versão nova quando há internet).
   - Dados (/data/): cópia salva primeiro (a Bíblia não muda); versões ainda não baixadas são salvas na primeira abertura.
   Para publicar uma atualização, troque o número em VERSAO. */
const VERSAO = "bc-v40";
const CACHE_CASCA = VERSAO + "-casca";
const CACHE_DADOS = "bc-dados-v1";           // dados bíblicos: só troque se mudar o conteúdo dos JSONs
const CASCA = [
  "./", "index.html", "assets/app.css", "assets/app.js", "assets/busca.js", "instalar.js", "conta.js", "manifest.json",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable.png", "icons/apple-touch-icon.png", "icons/favicon.png"
];
const DADOS = [
  "data/canonical/versions.json", "data/canonical/meta.json", "data/canonical/TB-1.json", "data/canonical/TB-2.json",
  "data/study/strong.json", "data/study/notes.json", "data/study/tradicao.json", "data/study/mestres.json", "data/study/capitulos.json", "data/study/enciclopedia.json", "data/harpa/harpa.json"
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

self.addEventListener("message", e => { if (e.data === "pular-espera") self.skipWaiting(); if (e.data === "versao" && e.source) e.source.postMessage({ versao: VERSAO }); });

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope)) return;
  const url = new URL(req.url);
  const ehDado = url.pathname.includes("/data/");

  if (ehDado) {            // dados: cópia salva primeiro; se não houver, baixa e guarda
    e.respondWith((async () => {
      const c = await caches.open(CACHE_DADOS);
      const limpa = url.origin + url.pathname;                 // guarda sempre sem ?rev=
      if (url.pathname.endsWith("/conteudo.json")) return fetch(req);
      if (url.pathname.endsWith("/integridade.json")) { try { const r = await fetch(req, { cache: "no-cache" }); if (r.ok) await c.put(limpa, r.clone()); return r; } catch (_) { return (await c.match(limpa)) || Response.error(); } }
      if (url.searchParams.has("rev")) { const r = await fetch(req, { cache: "reload" }); if (r.ok) await c.put(limpa, r.clone()); return r; }   // conteúdo atualizado
      const salvo = await c.match(limpa, { ignoreSearch: true });
      if (/\/data\/(study|harpa)\//.test(url.pathname)) {   // estudo e Harpa (arquivos pequenos): rede primeiro, para receber correções; sem internet usa a cópia salva
        const rede = fetch(req, { cache: "no-cache" }).then(r => { if (r.ok) { c.put(limpa, r.clone()); return r; } throw 0; });
        try { return await (salvo ? Promise.race([rede, new Promise(ok => setTimeout(() => ok(salvo), 3000))]) : rede); } catch (_) {}
        if (salvo) return salvo;
      }
      if (salvo) return salvo;
      const r = await fetch(req);
      if (r.ok) await c.put(limpa, r.clone());
      return r;
    })());
    return;
  }

  e.respondWith((async () => {   // casca: rede primeiro; sem internet, ou com sinal muito fraco (4 s), usa a cópia salva
    const c = await caches.open(CACHE_CASCA), salvo = await c.match(req, { ignoreSearch: true });
    const rede = fetch(req, { cache: "no-cache" }).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
    try {
      if (!salvo) return await rede;
      return await Promise.race([rede, new Promise(ok => setTimeout(() => ok(salvo), 4000))]);
    } catch (_) {
      return salvo || (req.mode === "navigate" && await c.match("index.html")) || Response.error();
    }
  })());
});
