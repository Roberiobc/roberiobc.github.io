// Conteúdo de estudo (enciclopédia, referências cruzadas e mapa), carregado só quando a tela precisa.
import { getJSON } from "./biblia.js";
import { semAcento } from "./texto.js";
import type { Enciclopedia, Ref } from "./tipos";
export type Caixa = [number, number, number, number];
export interface Mapa { cx: Caixa; terra: number[][]; lagos: number[][]; rios?: number[][] }
export interface Mapas { mundo: Mapa; israel: Mapa; zonas?: Record<string, Caixa> }
const memo: Record<string, Promise<unknown> | undefined> = {};
function uma<T>(u: string): Promise<T> { return (memo[u] ||= (getJSON(u) as Promise<unknown>).catch(e => { delete memo[u]; throw e; })) as Promise<T>; }
export const getEnciclopedia = () => uma<Enciclopedia>("data/study/enciclopedia.json");
export const getMapa = () => uma<Mapas>("data/ref/mapa.json");
export async function referenciasDe(b: number, c: number, v: number): Promise<Ref[]> {
  const R = await uma<Record<string, string>>("data/ref/refs.json"); return lerRefs(R[`${b}.${c}.${v}`] || "");
}
export const lerRefs = (s: string): Ref[] => s.split(" ").filter(Boolean).map(x => { const [a, f] = x.split("-"), p = a.split(".").map(Number); return (f ? [...p, +f] : p) as Ref; });
export function filtrar<T extends { n: string; t?: string }>(l: T[], q: string): T[] {
  const s = semAcento(q).trim(); if (!s) return l;
  const nome = l.filter(x => semAcento(x.n).includes(s)); return nome.concat(l.filter(x => !nome.includes(x) && semAcento(x.t || "").includes(s)));
}
export const dentro = (rs: Ref[], b: number, c: number, v: number) => rs.some(([x, y, i, f = i]) => x === b && y === c && v >= i && v <= f);
// Verbetes do dicionário cujo nome aparece no texto do versículo (palavra inteira ou plural)
export function verbetesNoTexto<T extends { n: string }>(l: T[], texto: string): T[] {
  const ps = semAcento(texto).match(/[a-z]+/g) || [], tx = " " + ps.join(" ") + " ";
  return l.filter(x => x.n.replace(/[()]/g, "/").split("/").some(p => { const s = semAcento(p).trim(); return s.length > 1 && (tx.includes(" " + s + " ") || tx.includes(" " + s + "s ")); }));
}
