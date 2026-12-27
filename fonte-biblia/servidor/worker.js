// Servidor das versões autorizadas (Cloudflare Workers). Guarda a chave da API.Bible fora do app e do repositório.
// Segredo: API_BIBLE_KEY. Banco KV opcional: COPIA (cópia dos capítulos por até 20 dias; o contrato pede renovação em 30).
const API = "https://rest.api.bible/v1", SITE = "https://roberiobc.github.io", DIAS = 20;
const VERSOES = { ARC: "3129f41d6c0103b0-01", ARA: "afc24de218ef6e38-01", NAA: "1368c5774fbd64c0-01", NTLH: "acef2bc597c450a1-01", NVT: "41a6caa722a21d88-01" };
const LIVROS = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split(" ");
const CAB = { "access-control-allow-origin": SITE, "vary": "Origin", "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
const resp = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: CAB });

// Junta o texto de cada versículo. Bloco unido ("GEN.1.1-GEN.1.2") entra no primeiro número.
export function versos(conteudo) {
  const v = [];
  const anda = (x, id, linha) => {
    if (Array.isArray(x)) return x.forEach(y => anda(y, id, linha));
    if (!x || typeof x !== "object") return;
    const eu = (x.attrs && x.attrs.verseId) || id;
    if (x.type === "text" && eu) { const n = +String(eu).split("-")[0].split(".")[2]; if (n) { if (linha.nova && v[n - 1]) v[n - 1] += " "; linha.nova = false; v[n - 1] = (v[n - 1] || "") + x.text; } }
    anda(x.items, eu, linha);
  };
  for (const p of conteudo || []) anda(p, "", { nova: true });
  return Array.from(v, t => (t || "").replace(/[¶\s]+/g, " ").trim());
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url), origem = req.headers.get("origin");
    if (req.method !== "GET") return resp({ erro: "metodo" }, 405);
    if (origem !== SITE) return resp({ erro: "origem" }, 403);
    const m = u.pathname.match(/^\/([A-Z]{3,5})\/(\d{1,2})\/(\d{1,3})$/), id = m && VERSOES[m[1]], livro = m && LIVROS[+m[2]];
    if (!id || !livro || +m[3] < 1 || +m[3] > 150) return resp({ erro: "nao-existe" }, 404);
    const chave = m[1] + "." + livro + "." + +m[3];
    const salvo = env.COPIA && await env.COPIA.get(chave, "json").catch(() => null);
    if (salvo) return resp(salvo);
    if (!env.API_BIBLE_KEY) return resp({ erro: "sem-chave" }, 503);
    const r = await fetch(`${API}/bibles/${id}/chapters/${livro}.${+m[3]}?content-type=json&include-notes=false&include-titles=false&include-chapter-numbers=false&include-verse-numbers=false`, { headers: { "api-key": env.API_BIBLE_KEY } });
    if (!r.ok) return resp({ erro: r.status === 429 ? "limite" : r.status === 404 ? "nao-existe" : "api" }, r.status === 429 ? 429 : r.status === 404 ? 404 : 502);
    const j = await r.json(), o = { v: versos(j.data.content), c: j.data.copyright || "", t: (j.meta && j.meta.fumsToken) || "" };
    if (env.COPIA && o.v.length) await env.COPIA.put(chave, JSON.stringify(o), { expirationTtl: DIAS * 86400 }).catch(() => {});
    return resp(o);
  }
};
