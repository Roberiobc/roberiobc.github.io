// Pacotes de conteúdo: tamanho, situação sem internet e conferência de integridade (SHA-256 de data/integridade.json).
import { getJSON, partes, VERS } from "./biblia.js";
import { sha256 } from "./arquivoBackup";
export interface Pacote { id: string; nome: string; arquivos: string[]; essencial?: boolean }
interface Integ { arquivos: Record<string, { sha: string; bytes: number }> }
let I: Integ | null = null;
export async function integridade(): Promise<Integ> { return I || (I = await getJSON("data/integridade.json") as Integ); }
export const EXTRAS: Pacote[] = [
  { id: "estudo", nome: "Estudos: léxico, notas e enciclopédia", arquivos: ["data/study/strong.json", "data/study/notes.json", "data/study/tradicao.json", "data/study/mestres.json", "data/study/capitulos.json", "data/study/enciclopedia.json"], essencial: true },
  { id: "harpa", nome: "Harpa Cristã", arquivos: ["data/harpa/harpa.json"], essencial: true },
  { id: "refs", nome: "Referências cruzadas e mapas", arquivos: ["data/ref/refs.json", "data/ref/mapa.json"] }
];
export const daVersao = (id: string): Pacote => ({ id, nome: id, arquivos: partes(id) });
export const todos = (): Pacote[] => [...(VERS as { id: string }[]).map(v => daVersao(v.id)), ...EXTRAS];
const achar = (a: string) => ("caches" in window ? caches.match(a) : Promise.resolve(undefined));
export async function pronto(p: Pacote): Promise<boolean> { try { for (const a of p.arquivos) if (!await achar(a)) return false; return true; } catch { return false; } }
export async function baixar(p: Pacote): Promise<void> { for (const a of p.arquivos) { const r = await fetch(a); if (!r.ok) throw new Error(a); await r.arrayBuffer(); } }
export const tamanho = (p: Pacote, i: Integ) => p.arquivos.reduce((s, a) => s + (i.arquivos[a]?.bytes || 0), 0);
export const mb = (n: number) => n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + " KB" : (n / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " MB";
// Confere os arquivos guardados. Se algum estiver diferente do publicado, baixa de novo só esse (a cópia velha fica até a nova chegar).
export async function conferir(ps: Pacote[]): Promise<{ ok: number; refeitos: number; falhas: string[] }> {
  const i = await integridade(); let ok = 0, refeitos = 0; const falhas: string[] = [];
  for (const p of ps) for (const a of p.arquivos) {
    const x = i.arquivos[a], c = await achar(a); if (!x || !c) continue;
    if (await sha256(await c.arrayBuffer()) === x.sha) { ok++; continue; }
    try { const r = await fetch(a + "?rev=conferir", { cache: "reload" }); if (r.ok && await sha256(await r.arrayBuffer()) === x.sha) refeitos++; else falhas.push(a); } catch { falhas.push(a); }
  }
  return { ok, refeitos, falhas };
}
