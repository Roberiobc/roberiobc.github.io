// Harpa Cristã: índice dos 640 hinos, letras de domínio público e letras acrescentadas pela própria pessoa (ficam só no aparelho).
import Fuse from "fuse.js";
import { getJSON } from "./biblia.js";
import { semAcento, palavras } from "./texto.js";
import * as db from "./db.js";
let H = null, meus = {}, fuse = null;
const plano = h => (h.e || []).concat(h.r ? [h.r] : []).flat().join(" ");
export async function getHarpa() {
  if (H) return H;
  const [d, m] = await Promise.all([getJSON("data/harpa/harpa.json"), db.hinosDoUsuario().catch(() => [])]);
  (m || []).forEach(x => { meus[x.n] = x; });
  H = d; reindexar(); return H;
}
const chave = s => palavras(s).map(p => p.w).join(" ");
function reindexar() {
  H.hinos.forEach(h => { const x = hino(h.n); h.bt = " " + chave(h.t); h.bl = " " + chave(plano(x)); });
  fuse = new Fuse(H.hinos.map(h => ({ n: h.n, t: semAcento(h.t) })), { keys: ["t"], threshold: 0.38, ignoreLocation: true });
}
export function hino(n) {
  const h = H.hinos[n - 1]; if (!h) return null;
  return h.e ? h : meus[n] ? { ...h, e: meus[n].e, r: meus[n].r, a: meus[n].a, meu: true } : h;
}
export function buscarHinos(q, cat, soLetra, favs) {
  let l = H.hinos; const s = chave(q), aprox = {};
  if (/^\d+$/.test(s)) l = l.filter(h => String(h.n).startsWith(String(+s)));
  else if (s) {
    const ts = s.split(" ");
    l = l.map(h => [h, h.bt.includes(" " + s) ? 0 : ts.every(t => h.bt.includes(t)) ? 1 : h.bl.includes(" " + s) ? 2 : ts.every(t => h.bl.includes(" " + t)) ? 3 : 9]).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1] || a[0].n - b[0].n).map(x => x[0]);
    if (!l.length) { l = fuse.search(semAcento(q), { limit: 15 }).map(r => H.hinos[r.item.n - 1]); l.forEach(h => { aprox[h.n] = 1; }); }
  }
  if (cat) l = l.filter(h => h.c === cat);
  if (soLetra) l = l.filter(h => hino(h.n).e);
  if (favs) l = l.filter(h => favs(h.n));
  return { lista: l, aprox: Object.keys(aprox).length > 0 };
}
// Texto colado → estrofes (separadas por linha em branco). Bloco iniciado por "Coro" vira o coro.
export function lerLetra(txt) {
  const bl = txt.replace(/\r/g, "").split(/\n\s*\n/).map(b => b.split("\n").map(x => x.trim()).filter(Boolean)).filter(b => b.length), o = { e: [] };
  bl.forEach(b => { if (/^coro\b/i.test(b[0])) { const r = b.slice(1); const resto = b[0].replace(/^coro\s*:?\s*/i, ""); o.r = resto ? [resto, ...r] : r; } else { b[0] = b[0].replace(/^\d+\s*[.)-]?\s+/, ""); o.e.push(b.filter(x => !/^\d+$/.test(x))); } });
  return o;
}
export const letraTexto = h => (h.r ? "Coro:\n" + h.r.join("\n") + "\n\n" : "") + (h.e || []).map(x => x.join("\n")).join("\n\n");
export async function salvarLetra(n, txt) {
  const l = lerLetra(txt);
  if (!l.e.length && !l.r) { await db.apagarHino(n); delete meus[n]; }
  else { const x = { n, ...l }; await db.gravarHino(x); meus[n] = x; }
  reindexar();
}
// Pacote autorizado: {"hinos":[{"n":1,"e":[["verso","verso"],...],"r":["coro"],"a":"autor / autorização"}]}
export async function importarPacote(d) {
  const l = (d.hinos || []).filter(x => x.n >= 1 && x.n <= 640 && Array.isArray(x.e) && x.e.length && x.e.every(Array.isArray));
  if (!l.length) throw new Error("vazio");
  for (const x of l) { const h = { n: +x.n, e: x.e.map(z => z.map(String)), r: Array.isArray(x.r) ? x.r.map(String) : undefined, a: x.a ? String(x.a) : undefined }; await db.gravarHino(h); meus[h.n] = h; }
  reindexar(); return l.length;
}
export const meusHinos = () => Object.values(meus);
