// Estado do app: preferências (prefs) e dados da pessoa (est).
// Gravação dupla: IndexedDB (principal) + localStorage com as MESMAS chaves do app antigo.
// É isso que faz quem já usava "Bíblia e Concordância" abrir a versão nova com tudo no lugar.
import { useSyncExternalStore } from "react";
import * as db from "./db.js";
import { migrar } from "./migrar";
import { guardarCopia } from "./copias";

const PREF_KEY = "bc.prefs.v1", EST_KEY = "bc.estado.v1";
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
};
export const estVazio = () => ({ lidos: {}, dias: {}, plano: { modo: "365", inicio: {} }, notas: {}, notasT: {}, medalhas: {}, favs: {}, cores: {}, favHinos: {}, pl: {}, hist: [],
  notasV: {}, aplic: {}, plp: {}, meta: {}, concl: {}, histH: [] });   // 3.1: versão de origem das notas, aplicação pessoal, planos próprios, meta, conclusões, hinos vistos
export const prefs = { fonte: 1, linha: 1, tema: "claro", fam: "serif", versao: "TB", online: "", padrao: "", b: 0, c: 1, comparar: [], rodape: true };
export const est = estVazio();
export let antesDaMigracao = null;     // retrato dos dados como estavam, para a cópia de segurança da atualização
export let jaUsava = false;            // true = pessoa que veio do app antigo ou já abriu antes

const ouvintes = new Set(); let n = 0;
export function avisarMudanca() { n++; ouvintes.forEach(f => f()); }
export const useEstado = () => useSyncExternalStore(f => (ouvintes.add(f), () => ouvintes.delete(f)), () => n);

export const hojeISO = (d = new Date()) => { const z = x => String(x).padStart(2, "0"); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); };

function completar() {
  const base = estVazio();
  for (const k in base) if (est[k] == null || typeof est[k] !== "object") est[k] = base[k];
  est.plano = Object.assign({ modo: "365", inicio: {} }, est.plano);
  if (!Array.isArray(est.hist)) est.hist = [];
  if (!Array.isArray(est.histH)) est.histH = [];
  migrar(est);
}
export async function carregarEstado() {
  const pl = LS.get(PREF_KEY), el = LS.get(EST_KEY);
  let pi = null, ei = null;
  try {
    const prazo = new Promise((_, x) => setTimeout(() => x(new Error("tempo")), 2500));
    [pi, ei] = await Promise.race([Promise.all([db.ler("prefs"), db.ler("est")]), prazo]);
  } catch (_) {}
  jaUsava = !!(pl || el || pi || ei);
  const maisNovo = (a, b) => !a ? b : !b ? a : ((b.t || 0) > (a.t || 0) ? b : a);
  const p0 = maisNovo(pl, pi), e0 = maisNovo(el, ei);
  if (e0) antesDaMigracao = JSON.parse(JSON.stringify({ est: e0, prefs: p0 || {} }));
  Object.assign(prefs, p0 || {});
  Object.assign(est, e0 || {});
  completar();
  if (prefs.padrao) { prefs.versao = prefs.padrao; prefs.online = ""; }
  if (jaUsava && !(ei && ei.t && ei.t === est.t)) gravarDB("est", est);   // leva os dados do app antigo para o IndexedDB
}
const gravarDB = (k, v) => db.gravar(k, JSON.parse(JSON.stringify(v))).catch(() => {});
export function salvarPrefs() { prefs.t = Date.now(); LS.set(PREF_KEY, prefs); gravarDB("prefs", prefs); avisarMudanca(); }
export function salvarEst(semSync) {
  completar(); est.t = Date.now(); LS.set(EST_KEY, est); gravarDB("est", est); avisarMudanca();
  if (!semSync && window.RBCConta) window.RBCConta.agendar();
}

// ----- favoritos, cores e anotações: cada item leva a hora da mudança, para a sincronização saber qual vale -----
export const ehFav = k => !!(est.favs[k] && est.favs[k].on);
export const corDe = k => (est.cores[k] && est.cores[k].cor) || "";
export const ehFavHino = n => !!(est.favHinos[n] && est.favHinos[n].on);
export function alternarFav(k, ver) { const on = !ehFav(k); est.favs[k] = { on, t: Date.now(), ver: ver || prefs.versao }; salvarEst(); return on; }
export function pintar(k, cor, ver) { est.cores[k] = { cor: corDe(k) === cor ? "" : cor, t: Date.now(), ver: ver || prefs.versao }; salvarEst(); }
export function alternarFavHino(n) { const on = !ehFavHino(n); est.favHinos[n] = { on, t: Date.now() }; salvarEst(); return on; }
export function aplicar(k, texto) { est.aplic[k] = { x: texto.trim(), t: Date.now() }; salvarEst(); }
export function registrarHino(n) { est.histH = [{ n, t: Date.now() }, ...est.histH.filter(h => h.n !== n)].slice(0, 60); salvarEst(); }
export function anotar(k, texto, ver) {
  const t = texto.trim();
  if (t) { est.notas[k] = t; if (ver || !est.notasV[k]) est.notasV[k] = ver || prefs.versao; } else { delete est.notas[k]; delete est.notasV[k]; }
  est.notasT[k] = Date.now(); salvarEst();
}
export function registrarHistorico(b, c) {
  const u = est.hist[0];
  if (u && u.b === b && u.c === c) { u.t = Date.now(); } else est.hist.unshift({ b, c, v: prefs.versao, t: Date.now() });
  est.hist.length = Math.min(est.hist.length, 200); salvarEst();
}
export async function zerarTudo() {     // só apaga depois de guardar uma cópia; se a cópia falhar, nada é apagado
  await guardarCopia("Antes de apagar os dados", est, prefs, await db.hinosDoUsuario().catch(() => []));
  Object.assign(est, estVazio(), { plano: { modo: est.plano.modo, inicio: {} } }); salvarEst(true); if (window.RBCConta) window.RBCConta.agendar(true); }
