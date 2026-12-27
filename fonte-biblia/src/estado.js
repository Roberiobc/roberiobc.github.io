// Estado do app: preferências (prefs) e dados da pessoa (est).
// Gravação dupla: IndexedDB (principal) + localStorage com as MESMAS chaves do app antigo.
// É isso que faz quem já usava "Bíblia e Concordância" abrir a versão nova com tudo no lugar.
import { useSyncExternalStore } from "react";
import * as db from "./db.js";

const PREF_KEY = "bc.prefs.v1", EST_KEY = "bc.estado.v1";
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
};
export const estVazio = () => ({ lidos: {}, dias: {}, plano: { modo: "365", inicio: {} }, notas: {}, notasT: {}, medalhas: {}, favs: {}, cores: {}, favHinos: {}, pl: {}, hist: [] });
export const prefs = { fonte: 1, linha: 1, tema: "claro", fam: "serif", versao: "TB", padrao: "", b: 0, c: 1, comparar: [] };
export const est = estVazio();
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
  Object.assign(prefs, maisNovo(pl, pi) || {});
  Object.assign(est, maisNovo(el, ei) || {});
  completar();
  if (prefs.padrao) prefs.versao = prefs.padrao;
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
export function alternarFav(k) { const on = !ehFav(k); est.favs[k] = { on, t: Date.now() }; salvarEst(); return on; }
export function pintar(k, cor) { est.cores[k] = { cor: corDe(k) === cor ? "" : cor, t: Date.now() }; salvarEst(); }
export function alternarFavHino(n) { const on = !ehFavHino(n); est.favHinos[n] = { on, t: Date.now() }; salvarEst(); return on; }
export function anotar(k, texto) {
  const t = texto.trim();
  if (t) est.notas[k] = t; else delete est.notas[k];
  est.notasT[k] = Date.now(); salvarEst();
}
export function registrarHistorico(b, c) {
  const u = est.hist[0];
  if (u && u.b === b && u.c === c) { u.t = Date.now(); } else est.hist.unshift({ b, c, v: prefs.versao, t: Date.now() });
  est.hist.length = Math.min(est.hist.length, 200); salvarEst();
}
export function zerarTudo() { Object.assign(est, estVazio(), { plano: { modo: est.plano.modo, inicio: {} } }); salvarEst(true); if (window.RBCConta) window.RBCConta.agendar(true); }
