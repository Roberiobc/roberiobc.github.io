// Exportação feita no próprio aparelho. O SVG é desenhado a partir dos dados, então sai o mapa inteiro, não só a parte visível.
import { Position, getBezierPath, getSmoothStepPath } from "@xyflow/react";
import { CHIP, TEMAS, coresNo, type Tema } from "./estilo";
import { emOrdem, indice } from "./modelo";
import { ALTURA_IMG, FONTE, medir } from "./medida";
import { ponto, tracado, type Lado } from "./layout";
import { layoutAtual, vistaAtual } from "./loja";
import { gerarArquivo, lerImagem } from "./banco";
import type { Mapa, XY } from "./tipos";

const esc = (t: string) => t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const POSICAO: Record<Lado, Position> = { d: Position.Right, e: Position.Left, t: Position.Top, b: Position.Bottom, c: Position.Bottom };
export { POSICAO };

export function limitesDoMapa(m: Mapa, pos: Record<string, XY>, ids?: Set<string>) {
  const { nivel } = indice(m.nos);
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const n of emOrdem(m.nos)) {
    const p = pos[n.id];
    if (!p || (ids && !ids.has(n.id))) continue;
    const t = medir(n, nivel.get(n.id)!);
    x1 = Math.min(x1, p[0]); y1 = Math.min(y1, p[1]); x2 = Math.max(x2, p[0] + t.w); y2 = Math.max(y2, p[1] + t.h);
  }
  return x1 === Infinity ? null : { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}

export async function gerarSVG(m: Mapa, tema: Tema): Promise<{ svg: string; w: number; h: number }> {
  const pos = m.vistas[vistaAtual(m)]?.pos;
  const l = pos && limitesDoMapa(m, pos);
  if (!pos || !l) throw new Error("Abra o mapa em uma visualização de mapa antes de exportar a imagem.");
  const layout = layoutAtual(m), { nivel, cor, total } = indice(m.nos), T = TEMAS[tema], margem = 48;
  const nos = emOrdem(m.nos).filter(n => pos[n.id]);
  const caixa = new Map(nos.map(n => { const t = medir(n, nivel.get(n.id)!); return [n.id, { x: pos[n.id][0], y: pos[n.id][1], w: t.w, h: t.h }]; }));
  const caminho = (a: string, b: string, lay: typeof layout) => {
    const A = caixa.get(a)!, B = caixa.get(b)!, t = tracado(lay, A, B, nivel.get(a)!), [sx, sy] = ponto(t.de, A), [tx, ty] = ponto(t.para, B);
    const o = { sourceX: sx, sourceY: sy, sourcePosition: POSICAO[t.de], targetX: tx, targetY: ty, targetPosition: POSICAO[t.para] };
    return t.reta ? getSmoothStepPath({ ...o, borderRadius: 8 }) : getBezierPath(o);
  };
  const s: string[] = [];
  for (const g of m.grupos) {
    const b = limitesDoMapa(m, pos, new Set(g.nos));
    if (b) s.push(`<rect x="${b.x - 18}" y="${b.y - 38}" width="${b.width + 36}" height="${b.height + 56}" rx="18" fill="${g.cor}" fill-opacity=".09" stroke="${g.cor}" stroke-opacity=".6" stroke-dasharray="6 5"/><text x="${b.x - 4}" y="${b.y - 17}" font-size="13" font-weight="700" fill="${T.tinta}">${esc(g.titulo)}</text>`);
  }
  for (const n of nos) if (n.pai && caixa.has(n.pai)) s.push(`<path d="${caminho(n.pai, n.id, layout)[0]}" fill="none" stroke="${cor.get(n.id)}" stroke-width="${nivel.get(n.id) === 1 ? 3 : 1.8}"${layout === "fluxograma" ? ' marker-end="url(#seta)"' : ""}/>`);
  for (const k of m.ligacoes) if (caixa.has(k.de) && caixa.has(k.para)) {
    const [d, x, y] = caminho(k.de, k.para, "organico");
    s.push(`<path d="${d}" fill="none" stroke="${T.suave}" stroke-width="1.8" stroke-dasharray="6 5" marker-end="url(#seta)"/>`);
    if (k.rotulo) s.push(`<text x="${x}" y="${y - 5}" text-anchor="middle" font-size="12" fill="${T.tinta}" stroke="${T.fundo}" stroke-width="4" paint-order="stroke">${esc(k.rotulo)}</text>`);
  }
  for (const n of nos) {
    const nv = nivel.get(n.id)!, t = medir(n, nv), [x, y] = pos[n.id], c = coresNo(nv, cor.get(n.id)!, tema, !!n.cor), meio = x + t.w / 2;
    s.push(`<rect x="${x + 1}" y="${y + 1}" width="${t.w - 2}" height="${t.h - 2}" rx="${nv === 0 ? 18 : 12}" fill="${c.fundo}" stroke="${c.borda}" stroke-width="2"/>`);
    if (n.imagem) { const d = await lerImagem(n.imagem); if (d) s.push(`<image x="${x + 12}" y="${y + 8}" width="${t.w - 24}" height="${ALTURA_IMG}" preserveAspectRatio="xMidYMid meet" href="${d}"/>`); }
    t.linhas.forEach((li, i) => s.push(`<text x="${meio}" y="${y + t.topo + i * t.entre + t.entre * 0.74}" text-anchor="middle" font-size="${t.fonte}" font-weight="${t.peso}" fill="${c.texto}"${n.situacao === "feito" ? ' text-decoration="line-through"' : ""}>${esc(li)}</text>`));
    const larg = t.chips.length ? t.chips[t.chips.length - 1].x + t.chips[t.chips.length - 1].w : 0, cy = y + t.topo + t.linhas.length * t.entre + 5;
    for (const k of t.chips) { const [f, tx] = CHIP[k.tipo][tema], kx = meio - larg / 2 + k.x; s.push(`<rect x="${kx}" y="${cy}" width="${k.w}" height="18" rx="9" fill="${f}"/><text x="${kx + k.w / 2}" y="${cy + 13}" text-anchor="middle" font-size="11" font-weight="600" fill="${tx}">${esc(k.texto)}</text>`); }
    if (n.recolhido && total.get(n.id)) s.push(`<circle cx="${meio}" cy="${y + t.h}" r="11" fill="${T.painel}" stroke="${cor.get(n.id)}" stroke-width="2"/><text x="${meio}" y="${y + t.h + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="${T.tinta}">${total.get(n.id)}</text>`);
  }
  const extra = m.grupos.length ? 30 : 0, w = Math.ceil(l.width + 2 * (margem + extra)), h = Math.ceil(l.height + 2 * (margem + extra));
  const vx = l.x - margem - extra, vy = l.y - margem - extra;
  return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vx} ${vy} ${w} ${h}" font-family="${esc(FONTE)}"><defs><linearGradient id="raiz" x1="0" y1="0" x2="1" y2=".6"><stop stop-color="#2563EB"/><stop offset="1" stop-color="#7C3AED"/></linearGradient><marker id="seta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs><rect x="${vx}" y="${vy}" width="${w}" height="${h}" fill="${T.fundo}"/>${s.join("")}</svg>` };
}

/** Desenha o SVG em um canvas, respeitando o limite de tamanho dos celulares. */
async function emCanvas(m: Mapa, tema: Tema) {
  const { svg, w, h } = await gerarSVG(m, tema);
  const escala = Math.min(2, Math.sqrt(16_000_000 / (w * h)), 8000 / w, 8000 / h);
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    await new Promise((ok, erro) => { img.onload = ok; img.onerror = () => erro(new Error("O navegador não conseguiu desenhar a imagem.")); img.src = url; });
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.floor(w * escala)); c.height = Math.max(1, Math.floor(h * escala));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return { c, w, h, reduzida: escala < 0.75 };
  } finally { URL.revokeObjectURL(url); }
}
const blobDe = (c: HTMLCanvasElement, tipo: string, q?: number) => new Promise<Blob>((ok, erro) => c.toBlob(b => b ? ok(b) : erro(new Error("O mapa é grande demais para virar imagem neste aparelho. Use SVG.")), tipo, q));

/** PDF de uma página, do tamanho do mapa, com a imagem do mapa dentro. */
export function montarPDF(jpeg: Uint8Array, px: number, py: number, w: number, h: number): Blob {
  const e = Math.min(0.75, 14000 / w, 14000 / h), W = (w * e).toFixed(2), H = (h * e).toFixed(2), enc = new TextEncoder();
  const partes: Uint8Array[] = [], inicio: number[] = [];
  let n = 0;
  const por = (d: string | Uint8Array) => { const b = typeof d === "string" ? enc.encode(d) : d; partes.push(b); n += b.length; };
  const obj = (i: number, corpo: () => void) => { inicio[i] = n; por(`${i} 0 obj\n`); corpo(); por("\nendobj\n"); };
  por("%PDF-1.4\n");
  obj(1, () => por("<</Type/Catalog/Pages 2 0 R>>"));
  obj(2, () => por("<</Type/Pages/Kids[3 0 R]/Count 1>>"));
  obj(3, () => por(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>`));
  obj(4, () => { por(`<</Type/XObject/Subtype/Image/Width ${px}/Height ${py}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>stream\n`); por(jpeg); por("\nendstream"); });
  const c = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
  obj(5, () => por(`<</Length ${c.length}>>stream\n${c}\nendstream`));
  const xref = n;
  por(`xref\n0 6\n0000000000 65535 f \n${inicio.slice(1).map(i => String(i).padStart(10, "0") + " 00000 n \n").join("")}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(partes as BlobPart[], { type: "application/pdf" });
}

export function gerarMarkdown(m: Mapa): string {
  const { nivel } = indice(m.nos), s: string[] = [];
  for (const n of emOrdem(m.nos, true)) {
    const nv = nivel.get(n.id)!, t = (n.icone ? n.icone + " " : "") + (n.titulo.replace(/\n/g, " ") || "Sem título"), rec = "  ".repeat(Math.max(0, nv - 2));
    const extra = [n.data ? n.data.split("-").reverse().join("/") : "", n.prioridade ? "prioridade " + ["alta", "média", "baixa"][n.prioridade - 1] : "", ...(n.etiquetas ?? []).map(e => "#" + e)].filter(Boolean).join(" · ");
    const linha = t + (extra && !t.includes(extra) ? ` (${extra})` : "");
    if (nv < 2) s.push("", "#".repeat(nv + 1) + " " + linha, ""); else s.push(`${rec}- ${n.situacao ? `[${n.situacao === "feito" ? "x" : " "}] ` : ""}${linha}`);
    const r = nv < 2 ? "" : rec + "  ";
    n.checklist?.forEach(c => s.push(`${r}- [${c.feito ? "x" : " "}] ${c.texto}`));
    n.links?.forEach(l => s.push(`${r}- [${l.titulo || l.url}](${l.url})`));
    if (n.nota) s.push(...n.nota.split("\n").map(x => `${r}> ${x}`), ...(nv < 2 ? [""] : []));
  }
  return s.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

/** Texto pronto para colar no WhatsApp: negrito com asterisco e um marcador por nível. */
export function gerarTextoZap(m: Mapa): string {
  const { nivel } = indice(m.nos), s: string[] = [];
  for (const n of emOrdem(m.nos, true)) {
    const nv = nivel.get(n.id)!, t = (n.titulo.replace(/\s+/g, " ").replace(/\*/g, "").trim()) || "Sem título", ic = n.icone ? n.icone + " " : "";
    const extra = (n.data ? ` (${n.data.split("-").reverse().join("/")})` : "") + (n.prioridade === 1 ? " ❗" : ""), sit = n.situacao === "feito" ? "✅ " : n.situacao ? "⬜ " : "";
    if (nv < 2) s.push("", `${ic || (nv ? "🔹 " : "🧠 ")}*${t}*${extra}${n.situacao === "feito" ? " ✅" : ""}`); else s.push(`${"   ".repeat(nv - 2)}${sit || (nv > 2 ? "◦ " : "• ")}${ic}${t}${extra}`);
    n.checklist?.forEach(c => s.push(`${"   ".repeat(Math.max(0, nv - 1))}${c.feito ? "✅" : "⬜"} ${c.texto}`));
  }
  return s.join("\n").trim();
}
export const podeCompartilharImagem = () => { try { return !!navigator.canShare?.({ files: [new File(["x"], "x.png", { type: "image/png" })] }); } catch { return false; } };
/** Abre a folha de compartilhar do aparelho com a imagem do mapa. */
export async function compartilharImagem(m: Mapa, tema: Tema) {
  const { c } = await emCanvas(m, tema), f = new File([await blobDe(c, "image/png")], nomeArquivo(m.nome) + ".png", { type: "image/png" });
  try { await navigator.share({ files: [f], title: m.nome }); } catch (e) {
    if ((e as Error).name === "AbortError") return;
    await entregar(f, f.name); // o aparelho recusou: ao menos salva a imagem
  }
}

export const nomeArquivo = (n: string) => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w -]+/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "mapa";

export async function entregar(blob: Blob, nome: string) {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const f = new File([blob], nome, { type: blob.type });
  if (ios && navigator.canShare?.({ files: [f] })) { // no iPhone, a folha de compartilhar é o jeito de salvar em Arquivos ou Fotos
    try { await navigator.share({ files: [f] }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

export type Formato = "png" | "svg" | "pdf" | "json" | "md";
/** Devolve um aviso quando algo precisa ser dito ao usuário. */
export async function exportar(m: Mapa, formato: Formato, tema: Tema): Promise<string | void> {
  const nome = nomeArquivo(m.nome);
  if (formato === "json") return entregar(new Blob([JSON.stringify(await gerarArquivo([m], "mapa"))], { type: "application/json" }), nome + ".json");
  if (formato === "md") return entregar(new Blob([gerarMarkdown(m)], { type: "text/markdown" }), nome + ".md");
  if (formato === "svg") return entregar(new Blob([(await gerarSVG(m, tema)).svg], { type: "image/svg+xml" }), nome + ".svg");
  const { c, w, h, reduzida } = await emCanvas(m, tema);
  if (formato === "png") await entregar(await blobDe(c, "image/png"), nome + ".png");
  else await entregar(montarPDF(new Uint8Array(await (await blobDe(c, "image/jpeg", 0.92)).arrayBuffer()), c.width, c.height, w, h), nome + ".pdf");
  if (reduzida) return "O mapa é muito grande e a imagem saiu com menos definição. Para ampliar sem perder qualidade, use SVG.";
}
