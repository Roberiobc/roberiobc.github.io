import Dexie, { type Table } from "dexie";
import type { Imagem, Mapa, Pasta, Versao } from "./tipos";
import { imagemSegura, novoId, validarMapa } from "./modelo";

class Banco extends Dexie {
  mapas!: Table<Mapa, string>;
  pastas!: Table<Pasta, string>;
  versoes!: Table<Versao, string>;
  imagens!: Table<Imagem, string>;
  constructor() {
    super("rbc-mind-flow-pro");
    this.version(1).stores({ mapas: "id, atualizado", pastas: "id", versoes: "id, mapaId, quando", imagens: "id" });
  }
}
export const banco = new Banco();

const MAX_VERSOES = 20;
export async function guardarVersao(mapa: Mapa, motivo: string) {
  await banco.versoes.put({ id: novoId(), mapaId: mapa.id, quando: Date.now(), motivo, mapa });
  const todas = await banco.versoes.where("mapaId").equals(mapa.id).sortBy("quando");
  if (todas.length > MAX_VERSOES) await banco.versoes.bulkDelete(todas.slice(0, todas.length - MAX_VERSOES).map(v => v.id));
}

export async function apagarMapa(id: string) {
  await banco.transaction("rw", banco.mapas, banco.versoes, banco.imagens, async () => {
    await banco.mapas.delete(id);
    await banco.versoes.where("mapaId").equals(id).delete();
    await limparImagens();
  });
}
/** Apaga imagens que nenhum mapa nem versão usa mais. */
export async function limparImagens() {
  const usadas = new Set<string>();
  const olhar = (m: Mapa) => m.nos.forEach(n => n.imagem && usadas.add(n.imagem));
  await banco.mapas.each(olhar);
  await banco.versoes.each(v => olhar(v.mapa));
  const sobra = (await banco.imagens.toCollection().primaryKeys()).filter(k => !usadas.has(k));
  if (sobra.length) await banco.imagens.bulkDelete(sobra);
}

const memoria = new Map<string, string>();
export async function lerImagem(id: string): Promise<string | undefined> {
  if (!memoria.has(id)) { const i = await banco.imagens.get(id); if (i) memoria.set(id, i.dados); }
  return memoria.get(id);
}
export const imagemNaMemoria = (id: string) => memoria.get(id);

/** Reduz a foto antes de guardar, para não encher o armazenamento. */
export async function guardarImagem(arquivo: File): Promise<string> {
  const img = await createImageBitmap(arquivo).catch(() => { throw new Error("Este arquivo não é uma imagem que o navegador consiga abrir."); });
  const e = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * e)); c.height = Math.max(1, Math.round(img.height * e));
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  const id = novoId(), dados = c.toDataURL("image/jpeg", 0.82);
  await banco.imagens.put({ id, dados });
  memoria.set(id, dados);
  return id;
}

// ---------- arquivos ----------
export interface Arquivo { app: "rbc-mind-flow-pro"; formato: 1; tipo: "mapa" | "backup"; gerado: string; mapas: Mapa[]; pastas: Pasta[]; imagens: Imagem[] }
export async function gerarArquivo(mapas: Mapa[], tipo: Arquivo["tipo"]): Promise<Arquivo> {
  const ids = [...new Set(mapas.flatMap(m => m.nos.flatMap(n => n.imagem ? [n.imagem] : [])))];
  return {
    app: "rbc-mind-flow-pro", formato: 1, tipo, gerado: new Date().toISOString(), mapas,
    pastas: tipo === "backup" ? await banco.pastas.toArray() : [], imagens: (await banco.imagens.bulkGet(ids)).filter((i): i is Imagem => !!i),
  };
}

/** Importa mapa ou backup. Sempre cria cópias novas: nada que já existe é substituído. */
export async function importarArquivo(texto: string): Promise<Mapa[]> {
  let a: any;
  try { a = JSON.parse(texto); } catch { throw new Error("O arquivo não é um JSON válido."); }
  if (a?.app !== "rbc-mind-flow-pro" || !Array.isArray(a.mapas)) throw new Error("Este arquivo não foi gerado pelo Mind Flow Pro.");
  if (a.formato !== 1) throw new Error("O arquivo é de uma versão mais nova do aplicativo. Atualize e tente de novo.");
  const trocaImg = new Map<string, string>(), imagens: Imagem[] = [];
  for (const i of Array.isArray(a.imagens) ? a.imagens : []) if (typeof i?.id === "string" && imagemSegura(i.dados)) { const id = novoId(); trocaImg.set(i.id, id); imagens.push({ id, dados: i.dados }); }
  const existentes = await banco.pastas.toArray(), trocaPasta = new Map<string, string>(), pastas: Pasta[] = [];
  for (const p of Array.isArray(a.pastas) ? a.pastas : []) {
    if (typeof p?.id !== "string" || typeof p.nome !== "string") continue;
    const igual = existentes.find(e => e.nome === p.nome);
    const id = igual?.id ?? novoId();
    if (!igual) pastas.push({ id, nome: p.nome.slice(0, 60) });
    trocaPasta.set(p.id, id);
  }
  const mapas = a.mapas.map((b: any) => {
    const m = validarMapa(b);
    m.pasta = trocaPasta.get(b.pasta) ?? null;
    m.nos = m.nos.map(n => { if (!n.imagem) return n; const { imagem, ...resto } = n, id = trocaImg.get(imagem); return id ? { ...resto, imagem: id } : resto; });
    return m;
  }) as Mapa[];
  if (!mapas.length) throw new Error("O arquivo não tem nenhum mapa.");
  await banco.transaction("rw", banco.mapas, banco.pastas, banco.imagens, async () => {
    await banco.imagens.bulkPut(imagens); await banco.pastas.bulkPut(pastas); await banco.mapas.bulkPut(mapas);
  });
  return mapas;
}

export function explicarErro(e: unknown): string {
  const n = (e as any)?.name + " " + (e as any)?.inner?.name;
  if (/Quota/.test(n)) return "O armazenamento deste navegador está cheio. Faça um backup e apague mapas ou imagens antigas.";
  if (/InvalidState|OpenFailed|MissingAPI|Security/.test(n)) return "Este navegador não deixou salvar dados. Isso acontece em janelas anônimas; abra o app em uma janela normal.";
  return (e as any)?.message || "Algo deu errado.";
}
