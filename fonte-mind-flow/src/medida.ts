// Tamanho de cada tópico, calculado antes de desenhar. A tela, o ELK e a exportação usam as mesmas medidas.
import type { No } from "./tipos";

export const FONTE = 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
export interface Chip { texto: string; tipo: "alta" | "media" | "baixa" | "etiqueta" | "info" | "feito"; x: number; w: number }
export interface Medida { w: number; h: number; linhas: string[]; fonte: number; peso: number; entre: number; chips: Chip[]; imagem: boolean; topo: number }

export const ALTURA_IMG = 120;
let ctx: CanvasRenderingContext2D | null | undefined;
const larguras = new Map<string, number>();
export function larguraTexto(t: string, fonte: number, peso: number): number {
  const k = fonte + "|" + peso + "|" + t;
  let w = larguras.get(k);
  if (w === undefined) {
    if (ctx === undefined) ctx = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
    if (ctx) { ctx.font = `${peso} ${fonte}px ${FONTE}`; w = ctx.measureText(t).width; } else w = t.length * fonte * 0.56;
    if (larguras.size > 20000) larguras.clear();
    larguras.set(k, w);
  }
  return w;
}

export function quebrar(texto: string, max: number, fonte: number, peso: number): string[] {
  const linhas: string[] = [];
  for (const par of texto.split("\n")) {
    let atual = "";
    for (let palavra of par.split(/\s+/)) {
      while (larguraTexto(palavra, fonte, peso) > max) { // palavra maior que a linha
        let n = palavra.length;
        while (n > 1 && larguraTexto(palavra.slice(0, n), fonte, peso) > max) n--;
        if (atual) { linhas.push(atual); atual = ""; }
        linhas.push(palavra.slice(0, n));
        palavra = palavra.slice(n);
      }
      const teste = atual ? atual + " " + palavra : palavra;
      if (larguraTexto(teste, fonte, peso) > max && atual) { linhas.push(atual); atual = palavra; } else atual = teste;
    }
    linhas.push(atual);
  }
  return linhas;
}

export const dataCurta = (d: string) => d.slice(8, 10) + "/" + d.slice(5, 7);

function chipsDe(n: No): Omit<Chip, "x" | "w">[] {
  const c: Omit<Chip, "x" | "w">[] = [];
  if (n.situacao === "feito") c.push({ texto: "✓ Feito", tipo: "feito" });
  if (n.situacao === "fazendo") c.push({ texto: "Fazendo", tipo: "info" });
  if (n.prioridade) c.push({ texto: ["Alta", "Média", "Baixa"][n.prioridade - 1], tipo: (["alta", "media", "baixa"] as const)[n.prioridade - 1] });
  if (n.data) c.push({ texto: dataCurta(n.data), tipo: "info" });
  if (n.checklist?.length) c.push({ texto: `✓ ${n.checklist.filter(i => i.feito).length}/${n.checklist.length}`, tipo: "info" });
  if (n.nota) c.push({ texto: "Nota", tipo: "info" });
  if (n.links?.length) c.push({ texto: n.links.length > 1 ? `${n.links.length} links` : "Link", tipo: "info" });
  for (const e of n.etiquetas ?? []) c.push({ texto: "#" + e, tipo: "etiqueta" });
  return c;
}

const cache = new WeakMap<No, [number, Medida]>();
export function medir(n: No, nivel: number): Medida {
  const nv = Math.min(nivel, 2), pronto = cache.get(n);
  if (pronto && pronto[0] === nv) return pronto[1];
  const fonte = [19, 15, 14][nv], peso = [700, 600, 500][nv], entre = Math.round(fonte * 1.35);
  const px = [22, 16, 13][nv], py = [15, 10, 8][nv], max = [260, 220, 220][nv];
  const titulo = (n.icone ? n.icone + " " : "") + (n.titulo || "Sem título");
  const linhas = quebrar(titulo, max, fonte, peso);
  let miolo = Math.max(...linhas.map(l => larguraTexto(l, fonte, peso)));
  const chips: Chip[] = [];
  const brutos = chipsDe(n);
  let x = 0;
  for (let i = 0; i < brutos.length; i++) {
    const w = Math.ceil(larguraTexto(brutos[i].texto, 11, 600)) + 13;
    if (x + w > max && chips.length) { const t = "+" + (brutos.length - i); chips.push({ texto: t, tipo: "info", x, w: Math.ceil(larguraTexto(t, 11, 600)) + 13 }); x += chips[chips.length - 1].w + 4; break; }
    chips.push({ ...brutos[i], x, w });
    x += w + 4;
  }
  if (chips.length) miolo = Math.max(miolo, x - 4);
  const imagem = !!n.imagem;
  if (imagem) miolo = Math.max(miolo, 170);
  const topo = py + (imagem ? ALTURA_IMG + 6 : 0);
  const m: Medida = {
    w: Math.max(Math.ceil(miolo) + px * 2 + 2, 56), h: topo + linhas.length * entre + (chips.length ? 24 : 0) + py,
    linhas, fonte, peso, entre, chips, imagem, topo,
  };
  cache.set(n, [nv, m]);
  return m;
}

/** Texto branco ou escuro, o que tiver mais contraste com o fundo. */
export function textoSobre(hex: string): string {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.053 ? "#FFFFFF" : "#0B1120";
}
