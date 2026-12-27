// Pesquisa inteligente em segundo plano (Web Worker): não trava a tela mesmo varrendo as 6 versões.
// Três tipos de resultado: literal (l), equivalência (e: Senhor/Jeová, Christo/Cristo...) e aproximado (a).
import Fuse from "fuse.js";
import { palavras, conceito, ARTIGOS, LIGACAO } from "./texto.js";

const IDX = {}, ORDEM = { l: 0, e: 1, a: 2 };
let atual = 0, memo = null;
async function json(u) { const r = await fetch(u); if (!r.ok) throw new Error("" + r.status); return r.json(); }
function indice(v) {
  return IDX[v.id] || (IDX[v.id] = (async () => {
    const [a, b] = await Promise.all(v.urls.map(json)), bib = a.concat(b), nor = [], con = [], loc = [], voc = new Set();
    bib.forEach((l, bi) => l.forEach((c, ci) => c.forEach((t, vi) => {
      const ps = palavras(t);
      nor.push(" " + ps.map(p => p.w).join(" ") + " ");
      con.push(" " + ps.filter(p => !ARTIGOS.has(p.w)).map(p => conceito(p.w)).join(" ") + " ");
      ps.forEach(p => { if (p.w.length > 3) voc.add(p.w); });
      loc.push(bi * 1e6 + (ci + 1) * 1e3 + vi + 1);
    })));
    return { bib, nor, con, loc, voc };
  })().catch(e => { delete IDX[v.id]; throw e; }));
}
const conta = (s, q) => { let n = 0, p = -1; while ((p = s.indexOf(q, p + 1)) !== -1) n++; return n; };
function preparar(q, inteira) {
  const ws = palavras(q).map(p => p.w), semArt = ws.filter(w => !ARTIGOS.has(w)), nor = ws.join(" ");
  const ligIni = inteira || (ws.length > 1 && LIGACAO.has(ws[0])), ligFim = inteira || (ws.length > 1 && LIGACAO.has(ws[ws.length - 1]));
  return {
    ws, lit: (ligIni ? " " : "") + nor + (ligFim ? " " : ""),
    equ: semArt.length ? " " + semArt.map(conceito).join(" ") + " " : "",
    chaves: ws.filter(w => !LIGACAO.has(w)).map(conceito)
  };
}
const raiz = k => k.length >= 8 ? k.slice(0, k.length - 2) : k;
// Todas as palavras principais juntas (perto umas das outras), mesmo em outra ordem ou com palavras no meio
function perto(con, chaves) {
  const ts = con.trim().split(" "), pos = chaves.map(k => ts.reduce((r, t, i) => ((t === k || (k.length > 4 && t.startsWith(raiz(k)))) && r.push(i), r), []));
  if (pos.some(p => !p.length)) return null;
  let melhor = null, menor = 1e9;
  for (const a of pos[0]) {
    const m = pos.map(p => p.reduce((x, y) => Math.abs(y - a) < Math.abs(x - a) ? y : x)), sp = Math.max(...m) - Math.min(...m);
    if (new Set(m).size === m.length && sp < menor) { menor = sp; melhor = m; }
  }
  return menor <= 3 + chaves.length * 3 ? melhor : null;
}
function varrer(ix, P, escopo) {
  const r = [], n = ix.nor.length;
  for (let i = 0; i < n; i++) {
    const at = ix.loc[i] < 39e6; if ((escopo === "at" && !at) || (escopo === "nt" && at)) continue;
    let tipo = "", q = 1;
    if (P.lit && ix.nor[i].includes(P.lit)) { tipo = "l"; q = conta(ix.nor[i], P.lit); }
    else if (P.equ && ix.con[i].includes(P.equ)) tipo = "e";
    else if (P.chaves.length > 1 && P.chaves.every(k => ix.con[i].includes(" " + (k.length > 4 ? raiz(k) : k + " "))) && perto(ix.con[i], P.chaves)) tipo = "a";
    if (tipo) r.push([i, tipo, q]);
  }
  return r;
}
function marcas(txt, tipo, P) {        // trechos a destacar no texto ORIGINAL
  const ps = palavras(txt), out = [];
  if (tipo === "l") {
    const s = " " + ps.map(p => p.w).join(" ") + " "; let p = -1;
    const q = P.lit.trim(), d = P.lit.startsWith(" ") ? 1 : 0;
    while ((p = s.indexOf(P.lit, p + 1)) !== -1) {
      const ini = p + d, fim = ini + q.length; let pos = 1, a = null, b = null;
      for (const t of ps) {
        if (a === null && ini < pos + t.w.length) a = t.i + Math.max(0, ini - pos);
        if (fim <= pos + t.w.length) { b = Math.min(t.f, t.i + (fim - pos)); break; }
        pos += t.w.length + 1;
      }
      if (a !== null && b !== null) out.push([a, b]);
    }
  } else {
    const cs = ps.filter(p => !ARTIGOS.has(p.w)).map(p => ({ ...p, c: conceito(p.w) }));
    if (tipo === "e") {
      const alvo = P.equ.trim().split(" ");
      for (let i = 0; i + alvo.length <= cs.length; i++) if (alvo.every((a, k) => cs[i + k].c === a)) out.push([cs[i].i, cs[i + alvo.length - 1].f]);
    } else (perto(" " + cs.map(c => c.c).join(" ") + " ", P.chaves) || []).forEach(k => out.push([cs[k].i, cs[k].f]));
  }
  return out.sort((x, y) => x[0] - y[0]);
}
// quando o literal vem de uma versão e a equivalência de outra, mostra também o texto da outra (ex.: Jeová é o meu pastor)
function outra(e, x, b, c, v) {
  const y = x.tipo === "l" && e.vs.find(z => z.tipo === "e"); if (!y) return null;
  const txt = y.f.ix.bib[b][c - 1][v - 1]; return { id: y.f.id, txt, m: marcas(txt, "e", y.f.P) };
}
function responder(m, feitos, falhas, pendente, extra = {}) {
  const mapa = new Map();
  for (const f of feitos) for (const [i, tipo, q] of f.hits) {
    const k = f.ix.loc[i]; let e = mapa.get(k);
    if (!e) mapa.set(k, (e = { k, tipo, vs: [] }));
    e.vs.push({ f, i, tipo, q }); if (ORDEM[tipo] < ORDEM[e.tipo]) e.tipo = tipo;
  }
  const todos = [...mapa.values()].sort((x, y) => ORDEM[x.tipo] - ORDEM[y.tipo] || x.k - y.k);
  const tipos = { l: 0, e: 0, a: 0 }; todos.forEach(e => tipos[e.tipo]++);
  const doTipo = m.tipoF ? todos.filter(e => e.tipo === m.tipoF) : todos, porLivro = new Array(66).fill(0);
  doTipo.forEach(e => porLivro[Math.floor(e.k / 1e6)]++);
  const lista = m.livro == null ? doTipo : doTipo.filter(e => Math.floor(e.k / 1e6) === m.livro);
  const itens = lista.slice(0, m.limite).map(e => {
    const x = e.vs.find(y => y.tipo === e.tipo), b = Math.floor(e.k / 1e6), c = Math.floor(e.k / 1e3) % 1e3, v = e.k % 1e3, txt = x.f.ix.bib[b][c - 1][v - 1];
    return { b, c, v, tipo: e.tipo, id: x.f.id, q: x.q, txt, m: marcas(txt, e.tipo, x.f.P), tambem: e.vs.filter(y => y !== x).map(y => y.f.id), alt: outra(e, x, b, c, v) };
  });
  postMessage({ n: m.n, total: todos.length, filtrados: lista.length, tipos, porLivro, itens, feitas: feitos.length, falhas, pendente, ...extra });
}
onmessage = async ({ data: m }) => {
  atual = m.n;
  const chave = [m.q, m.escopo, m.inteira, m.vers.map(v => v.id).join()].join("|");
  if (memo && memo.chave === chave) return responder(m, memo.feitos, memo.falhas, false, memo.extra);
  const P = preparar(m.q, m.inteira), feitos = [], falhas = [];
  if (!P.ws.length) return responder(m, [], [], false);
  for (let k = 0; k < m.vers.length; k++) {
    const v = m.vers[k];
    try { const ix = await indice(v); if (atual !== m.n) return; feitos.push({ id: v.id, ix, P, hits: varrer(ix, P, m.escopo) }); }
    catch (_) { falhas.push(v.id); }
    if (atual !== m.n) return;
    if (k < m.vers.length - 1 && feitos.length) { responder(m, feitos, falhas, true); await new Promise(r => setTimeout(r)); }
    if (atual !== m.n) return;
  }
  // Nada encontrado: corrige a digitação com o Fuse.js, usando só palavras que existem nas versões
  const extra = {};
  if (feitos.length && !feitos.some(f => f.hits.length)) {
    const voc = [...new Set(feitos.flatMap(f => [...f.ix.voc]))], conhecidas = new Set(voc); let fuse = null, mudou = false;
    const novas = P.ws.map(w => {
      if (w.length < 4 || conhecidas.has(w)) return w;
      fuse = fuse || new Fuse(voc, { threshold: 0.4, ignoreLocation: false, distance: 20 });
      const r = fuse.search(w, { limit: 1 })[0]; if (r) mudou = true; return r ? r.item : w;
    });
    if (mudou) {
      const P2 = preparar(novas.join(" "), false); extra.corrigido = novas.join(" ");
      feitos.forEach(f => { f.P = P2; f.hits = varrer(f.ix, P2, m.escopo).map(h => [h[0], "a", h[2]]); });
      // o resultado veio de uma correção: marca como "aproximado", mas destaca o trecho achado
      feitos.forEach(f => { f.P = { ...P2, corrigida: true }; });
    }
  }
  memo = { chave, feitos, falhas, extra };
  responder(m, feitos, falhas, false, extra);
};
