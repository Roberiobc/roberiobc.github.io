// Dados bíblicos: catálogo, textos (salvos offline pelo service worker) e referências.
import { semAcento } from "./texto.js";
import { doOnline } from "./catalogo";
export let META = [], VERS = [];
const BIBLIAS = {}; let ESTUDO = null, KW = null;
export async function getJSON(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + " " + r.status); return r.json(); }
export async function carregarBase() { [META, VERS] = await Promise.all([getJSON("data/canonical/meta.json"), getJSON("data/canonical/versions.json")]); }
export const versaoInfo = id => VERS.find(v => v.id === id) || doOnline(id) || VERS[0];
export const sigla = id => versaoInfo(id).sigla;
export const partes = id => { const b = versaoInfo(id).arquivo.replace(/\.json$/, ""); return [b + "-1.json", b + "-2.json"]; };
export function getBiblia(id) {   // [livro][capítulo][versículo]; AT e NT ficam em arquivos separados
  id = (VERS.find(v => v.id === id) || VERS[0]).id;   // versão online não tem arquivo: quem precisa dela usa getCap (online.ts)
  if (!BIBLIAS[id]) {
    BIBLIAS[id] = Promise.all(partes(id).map(getJSON)).then(([a, b]) => a.concat(b));
    BIBLIAS[id].catch(() => { delete BIBLIAS[id]; });
  }
  return BIBLIAS[id];
}
export async function instalada(id) { try { return !!(window.caches && await caches.match(partes(id)[1])) && !!(await caches.match(partes(id)[0])); } catch (_) { return false; } }
export async function removerVersao(id) {
  delete BIBLIAS[id];
  for (const nome of await caches.keys()) { const c = await caches.open(nome); for (const u of partes(id)) await c.delete(u); }
}
export async function getEstudo() {
  if (ESTUDO) return ESTUDO;
  const [S, N, T, M, C] = await Promise.all([getJSON("data/study/strong.json"), getJSON("data/study/notes.json"), getJSON("data/study/tradicao.json").catch(() => ({ v: {} })), getJSON("data/study/mestres.json").catch(() => ({ autores: {}, v: {} })), getJSON("data/study/capitulos.json").catch(() => ({}))]);
  return (ESTUDO = { S, D: N.dispensacoes, N: N.versiculos, T: T.v, M, C });
}
export const nomeLivro = b => META[b][0];
export const abrevLivro = b => META[b][1];
export const nCaps = b => META[b][2].length;
export const ehAT = b => b < 39;
export const refTxt = (b, c, v) => `${nomeLivro(b)} ${c}${v ? ":" + v : ""}`;
export const chaveRef = k => { const [b, c, v] = k.split(".").map(Number); return refTxt(b, c, v); };
export const versoDe = (bib, b, c, v) => ((bib[b] && bib[b][c - 1]) || [])[v - 1] || "";
export function vizinho(b, c, d) {
  c += d;
  if (c < 1) { if (b === 0) return null; b--; c = nCaps(b); }
  else if (c > nCaps(b)) { if (b === 65) return null; b++; c = 1; }
  return [b, c];
}
// Palavras com exegese/Strong: sublinhadas no texto, levam ao estudo daquela palavra
function indiceKW(E) {
  if (KW) return KW;
  KW = { H: [], G: [] };
  for (const [code, w] of Object.entries(E.S)) for (const k of (w.k || [])) KW[code[0]].push([semAcento(k), code]);
  return KW;
}
export function marcarPalavras(t, b, c, v, E) {
  const nota = E && (E.N[`${b}.${c}.${v}`] || E.T[`${b}.${c}.${v}`] || (E.M && E.M.v[`${b}.${c}.${v}`]));
  if (!E) return { partes: [t], estudo: false };
  const lista = indiceKW(E)[ehAT(b) ? "H" : "G"], out = []; let ult = 0, n = 0, m; const re = /[\p{L}]+/gu;
  while ((m = re.exec(t))) {
    const s = semAcento(m[0]), hit = lista.find(([k]) => s === k || (k.length >= 5 && s.startsWith(k)));
    if (!hit) continue;
    n++; if (m.index > ult) out.push(t.slice(ult, m.index));
    out.push({ w: m[0], code: hit[1] }); ult = m.index + m[0].length;
  }
  out.push(t.slice(ult));
  return { partes: out, estudo: n > 0 || !!nota, soNota: n === 0 && !!nota };
}
// Referência digitada ("Salmos 23:1", "sl 23", "1 jo 4:8") → [livro, capítulo, versículo|0]
export function refDigitada(txt) {
  const m = txt.trim().match(/^(.+?)\s+(\d{1,3})(?:\s*[:.,]\s*(\d{1,3}))?$/); if (!m) return null;
  const nome = semAcento(m[1]).replace(/[\s.]/g, ""); if (nome.length < 2) return null;
  const ns = META.map(x => semAcento(x[0]).replace(/\s/g, "")), ab = META.map(x => semAcento(x[1]).replace(/\s/g, ""));
  let b = ns.indexOf(nome); if (b < 0) b = ab.indexOf(nome);
  if (b < 0 && nome.length >= 3) b = ns.findIndex(x => x.startsWith(nome));
  if (b < 0 || +m[2] < 1 || +m[2] > nCaps(b)) return null;
  if (m[3] && (+m[3] < 1 || +m[3] > META[b][2][+m[2] - 1])) return null;
  return [b, +m[2], m[3] ? +m[3] : 0];
}
// Versículo do dia: só a referência é fixa; o texto vem sempre da versão que a pessoa usa
const DO_DIA = "18.23.1 42.3.16 44.8.28 49.4.13 19.3.5 22.41.10 5.1.9 18.119.105 39.11.28 46.12.9 48.2.8 57.11.1 23.29.11 18.46.1 22.40.31 44.12.2 39.6.33 42.14.6 18.37.5 59.5.7 58.1.5 49.4.6 18.27.1 24.3.22 42.8.12 18.91.1 44.5.8 47.5.22 60.1.21 61.4.19 65.3.20 18.121.1 22.53.5 39.5.16 18.34.8 46.5.17 47.2.20 57.4.12 53.2.5 54.3.16 18.51.10 32.6.8 34.3.17 57.13.8 42.15.5 42.11.25 43.1.8 44.1.16 44.10.9 40.10.45 41.19.10 51.4.16 65.21.4 18.103.2 18.133.1 19.18.10 19.16.3 22.26.3 22.55.6 35.3.17 28.2.28 44.15.13 45.13.13 45.15.57 48.6.10 49.1.6 50.3.16 52.2.13 58.4.8 61.1.9 63.1.4 0.1.1 4.6.4 18.19.1 18.100.4 18.139.14 22.9.6 39.28.20 42.1.14 42.13.34 42.17.17 48.3.20 55.3.5".split(" ");
export function versiculoDoDia(d = new Date()) {
  const dia = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return DO_DIA[dia % DO_DIA.length].split(".").map(Number);
}
