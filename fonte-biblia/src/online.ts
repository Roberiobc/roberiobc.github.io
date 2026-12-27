// Versões protegidas, lidas pela internet com autorização (API.Bible). O texto não é gravado no aparelho nem no repositório:
// vem do servidor em servidor/worker.js, um capítulo por vez, e fica só na memória enquanto o app está aberto.
import { getBiblia } from "./biblia.js";
import { doOnline } from "./catalogo";
export const SERVIDOR = "https://biblia.roberiobc.workers.dev";
export interface Cap { v: string[]; c: string; t: string }
export type Bib = string[][][] & { cred?: string };
export class ErroOnline extends Error { constructor(public tipo: "rede" | "limite" | "falta" | "servidor") { super(tipo); } }
export const motivo = (e: unknown) => { const t = e instanceof ErroOnline ? e.tipo : ""; return t === "limite" ? "O limite de leituras deste mês foi atingido nas versões online." : t === "falta" ? "Esta versão não traz este capítulo." : t === "servidor" ? "O serviço das versões online não respondeu. Tente de novo daqui a pouco." : "Esta versão precisa de internet."; };
const caps = new Map<string, Promise<Cap>>();
function capitulo(id: string, b: number, c: number): Promise<Cap> {
  const k = `${id}/${b}/${c}`; let p = caps.get(k);
  if (!p) {
    p = (async () => {
      let r: Response; try { r = await fetch(`${SERVIDOR}/${k}`, { signal: AbortSignal.timeout(20000) }); } catch { throw new ErroOnline(navigator.onLine === false ? "rede" : "servidor"); }
      if (!r.ok) throw new ErroOnline(r.status === 429 ? "limite" : r.status === 404 ? "falta" : "servidor");
      const j = await r.json() as Cap; if (!Array.isArray(j.v) || !j.v.length) throw new ErroOnline("falta"); return j;
    })();
    caps.set(k, p); p.catch(() => caps.delete(k)); if (caps.size > 60) caps.delete(caps.keys().next().value!);
  }
  return p;
}
// Relatório de uso exigido pela API.Bible (FUMS): um código anônimo por capítulo exibido. Só carrega para quem abre uma versão online.
type W = Window & { fumsData?: unknown[]; fums?: (...a: unknown[]) => void };
function relatar(t: string) {
  if (!t) return; const w = window as W;
  if (!w.fums) { w.fumsData = w.fumsData || []; w.fums = (...a) => { w.fumsData!.push(a); }; const s = document.createElement("script"); s.src = "https://pkg.api.bible/fumsV3.min.js"; s.async = true; document.head.append(s); }
  w.fums("trackView", t);
}
export const limpo = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
// Mesmo formato da Bíblia inteira [livro][capítulo][versículo]; nas versões online, só o capítulo pedido vem preenchido
export async function getCap(id: string, b: number, c: number): Promise<Bib> {
  if (!doOnline(id)) return getBiblia(id) as Promise<Bib>;
  const x = await capitulo(id, b, c), bib = [] as unknown as Bib; bib[b] = []; bib[b][c - 1] = x.v; bib.cred = limpo(x.c); relatar(x.t); return bib;
}
