// Autoajuste: calcula a posição de cada tópico. ELK.js resolve os layouts horizontal, vertical, hierárquico e fluxograma;
// radial, árvore recuada e orgânico são algoritmos próprios. Nada sai do aparelho.
import type { Layout, XY } from "./tipos";

export interface Caixa { id: string; pai: string | null; w: number; h: number }
export type Elk = (grafo: any) => Promise<any>;
type Pos = Record<string, XY>;

const f = "org.eclipse.elk.";
const CAMADAS = {
  [f + "algorithm"]: "layered",
  [f + "layered.considerModelOrder.strategy"]: "NODES_AND_EDGES",
  [f + "layered.crossingMinimization.forceNodeModelOrder"]: "true",
  [f + "layered.nodePlacement.strategy"]: "BRANDES_KOEPF",
  [f + "layered.nodePlacement.bk.fixedAlignment"]: "BALANCED",
  [f + "separateConnectedComponents"]: "false",
};

const arvoreElk = (direcao: string, folga: string) => ({
  [f + "algorithm"]: "mrtree", [f + "direction"]: direcao, [f + "mrtree.weighting"]: "MODEL_ORDER", [f + "spacing.nodeNode"]: folga,
});
/** O modo em camadas do ELK fica lento em mapas grandes; acima disto, usa-se o modo árvore. */
const LIMITE_CAMADAS = 150;

async function rodar(elk: Elk, nos: Caixa[], arestas: [string, string][], opcoes: Record<string, string>): Promise<Pos> {
  const r = await elk({
    id: "g", layoutOptions: opcoes,
    children: nos.map(n => ({ id: n.id, width: n.w, height: n.h, layoutOptions: { [f + "alignment"]: opcoes[f + "direction"] === "RIGHT" ? "LEFT" : "CENTER" } })),
    edges: arestas.map(([a, b], i) => ({ id: "e" + i, sources: [a], targets: [b] })),
  });
  return Object.fromEntries(r.children.map((c: any) => [c.id, [c.x, c.y]]));
}

const filhosDe = (nos: Caixa[]) => {
  const m = new Map<string, Caixa[]>();
  for (const n of nos) if (n.pai) (m.get(n.pai) ?? m.set(n.pai, []).get(n.pai)!).push(n);
  return m;
};
const arestasDe = (nos: Caixa[]): [string, string][] => nos.filter(n => n.pai).map(n => [n.pai!, n.id]);
const centro = (p: XY, n: Caixa): XY => [p[0] + n.w / 2, p[1] + n.h / 2];

/** Mapa clássico: metade dos ramos à direita, metade à esquerda. Em tela estreita, todos à direita. */
async function doisLados(elk: Elk, nos: Caixa[], estreito: boolean): Promise<Pos> {
  const raiz = nos[0], fs = filhosDe(nos), primeiros = fs.get(raiz.id) ?? [];
  const ramo = (n: Caixa): Caixa[] => [n, ...(fs.get(n.id) ?? []).flatMap(ramo)];
  const ramos = primeiros.map(ramo);
  const folhas = (r: Caixa[]) => r.reduce((s, n) => s + (fs.has(n.id) ? 0 : n.h + 12), 0);
  const metade = ramos.reduce((s, r) => s + folhas(r), 0) / 2;
  let soma = 0, corte = 0;
  while (corte < ramos.length && (estreito || corte === 0 || soma + folhas(ramos[corte]) / 2 <= metade)) soma += folhas(ramos[corte++]);
  const pos: Pos = { [raiz.id]: [-raiz.w / 2, -raiz.h / 2] };
  for (const [lado, parte] of [["RIGHT", ramos.slice(0, corte)], ["LEFT", ramos.slice(corte)]] as const) {
    if (!parte.length) continue;
    const grupo = [raiz, ...parte.flat()];
    const p = await rodar(elk, grupo, arestasDe(grupo), arvoreElk(lado, "14"));
    // cada nível começa na mesma vertical, encostado no nível anterior
    const nivel = new Map([[raiz.id, 0]]), largura: number[] = [];
    for (const n of parte.flat()) { const v = nivel.get(n.pai!)! + 1; nivel.set(n.id, v); largura[v] = Math.max(largura[v] ?? 0, n.w); }
    const inicio = [0, raiz.w / 2 + 64];
    for (let v = 2; v < largura.length; v++) inicio[v] = inicio[v - 1] + largura[v - 1] + 56;
    const cy = centro(p[raiz.id], raiz)[1];
    for (const n of parte.flat()) { const x = inicio[nivel.get(n.id)!]; pos[n.id] = [lado === "RIGHT" ? x : -x - n.w, p[n.id][1] - cy]; }
  }
  return pos;
}

/** Árvore recuada: cada ramo principal vira uma coluna, com os subtópicos em degraus. */
function recuada(nos: Caixa[], estreito: boolean): Pos {
  const raiz = nos[0], fs = filhosDe(nos), pos: Pos = {};
  if (estreito) { // uma coluna só, para caber no celular em pé
    let y = 0;
    const descer = (n: Caixa, nivel: number) => { pos[n.id] = [nivel * 34, y]; y += n.h + 12; for (const k of fs.get(n.id) ?? []) descer(k, nivel + 1); };
    descer(raiz, 0);
    return pos;
  }
  let x = 0;
  const cols = fs.get(raiz.id) ?? [];
  for (const c of cols) {
    let y = raiz.h + 56, direita = x;
    const descer = (n: Caixa, nivel: number) => {
      pos[n.id] = [x + nivel * 34, y];
      direita = Math.max(direita, x + nivel * 34 + n.w);
      y += n.h + 12;
      for (const k of fs.get(n.id) ?? []) descer(k, nivel + 1);
    };
    descer(c, 0);
    x = direita + 36;
  }
  pos[raiz.id] = [(Math.max(x - 36, 0) - raiz.w) / 2, 0];
  return pos;
}

/** Radial: cada ramo ganha uma fatia do círculo proporcional ao que contém; o raio cresce até caber. */
function radial(nos: Caixa[]): Pos {
  const raiz = nos[0], fs = filhosDe(nos), peso = new Map<string, number>();
  const pesar = (n: Caixa): number => {
    const k = fs.get(n.id) ?? [], v = Math.max(1, k.reduce((s, c) => s + pesar(c), 0));
    peso.set(n.id, v);
    return v;
  };
  pesar(raiz);
  const aneis: { n: Caixa; a: number }[][] = [];
  const abrir = (n: Caixa, ini: number, fim: number, nivel: number) => {
    let a = ini;
    const k = fs.get(n.id) ?? [], total = k.reduce((s, c) => s + peso.get(c.id)!, 0);
    for (const c of k) {
      const fatia = (fim - ini) * peso.get(c.id)! / total;
      (aneis[nivel] ??= []).push({ n: c, a: a + fatia / 2 });
      abrir(c, a, a + fatia, nivel + 1);
      a += fatia;
    }
  };
  abrir(raiz, -Math.PI / 2, Math.PI * 1.5, 0);
  const pos: Pos = { [raiz.id]: [-raiz.w / 2, -raiz.h / 2] };
  const fora = (n: Caixa, a: number) => (n.w * Math.abs(Math.cos(a)) + n.h * Math.abs(Math.sin(a))) / 2;
  const lado = (n: Caixa, a: number) => (n.w * Math.abs(Math.sin(a)) + n.h * Math.abs(Math.cos(a))) / 2;
  let r = 0, borda = Math.max(raiz.w, raiz.h) / 2;
  for (const anel of aneis) {
    const alcance = Math.max(...anel.map(i => fora(i.n, i.a)));
    r = Math.max(r + 60, borda + alcance + 34);
    for (let i = 0; i < anel.length && anel.length > 1; i++) {
      const u = anel[i], v = anel[(i + 1) % anel.length];
      let d = v.a - u.a; if (d <= 0) d += Math.PI * 2;
      r = Math.max(r, (lado(u.n, u.a) + lado(v.n, v.a) + 10) / Math.min(d, Math.PI) * 0.62); // aperta; `separar` resolve o que encostar
    }
    for (const { n, a } of anel) pos[n.id] = [r * Math.cos(a) - n.w / 2, r * Math.sin(a) - n.h / 2];
    borda = r + alcance;
  }
  return pos;
}

/** Orgânico: parte do radial e deixa molas (ligações) e repulsão entre vizinhos acomodarem o mapa. */
function organico(nos: Caixa[], arestas: [string, string][]): Pos {
  const nRaizes = nos.filter(n => !n.pai);
  // árvores ligadas entre si começam penduradas na primeira, só para o cálculo inicial
  const ini = radial(nRaizes.length > 1 ? nos.map(n => !n.pai && n !== nos[0] ? { ...n, pai: nos[0].id } : n) : nos);
  const i = new Map(nos.map((n, k) => [n.id, k])), N = nos.length;
  const x = new Float64Array(N), y = new Float64Array(N), fx = new Float64Array(N), fy = new Float64Array(N);
  const R = Math.max(...Object.values(ini).map(p => Math.hypot(p[0], p[1])), 1), alvo = Math.max(260, 95 * Math.sqrt(N)), e = Math.min(1, alvo / R);
  nos.forEach((n, k) => { x[k] = (ini[n.id][0] + n.w / 2) * e; y[k] = (ini[n.id][1] + n.h / 2) * e; });
  const lig = arestas.map(([a, b]) => [i.get(a)!, i.get(b)!]);
  const CEL = 240, VOLTAS = 220;
  for (let v = 0; v < VOLTAS; v++) {
    const calor = 1 - v / VOLTAS;
    fx.fill(0); fy.fill(0);
    const grade = new Map<number, number[]>();
    for (let k = 0; k < N; k++) { const c = Math.floor(x[k] / CEL) * 100003 + Math.floor(y[k] / CEL); (grade.get(c) ?? grade.set(c, []).get(c)!).push(k); }
    for (let k = 0; k < N; k++) {
      const gx = Math.floor(x[k] / CEL), gy = Math.floor(y[k] / CEL);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of grade.get((gx + a) * 100003 + gy + b) ?? []) {
        if (o <= k) continue;
        const dx = x[k] - x[o] || 0.5, dy = (y[k] - y[o] || 0.5) * 2.2, d = Math.hypot(dx, dy), q = (nos[k].w + nos[o].w) / 2 + 50;
        if (d >= q) continue;
        const u = (q - d) / d * 0.3;
        fx[k] += dx * u; fy[k] += dy * u / 2.2; fx[o] -= dx * u; fy[o] -= dy * u / 2.2;
      }
    }
    for (const [a, b] of lig) {
      const dx = x[b] - x[a], dy = y[b] - y[a], d = Math.hypot(dx, dy) || 1, u = (d - 170) / d * 0.09;
      fx[a] += dx * u; fy[a] += dy * u; fx[b] -= dx * u; fy[b] -= dy * u;
    }
    for (let k = 0; k < N; k++) { const m = Math.hypot(fx[k], fy[k]), l = Math.min(1, (60 * calor + 2) / (m || 1)); x[k] += fx[k] * l; y[k] += fy[k] * l; }
  }
  return separar(nos, Object.fromEntries(nos.map((n, k) => [n.id, [x[k] - n.w / 2, y[k] - n.h / 2] as XY])), 14);
}

/** Afasta caixas que se cobrem, empurrando pelo lado mais curto. */
export function separar(nos: Caixa[], pos: Pos, folga = 12, voltas = 800): Pos {
  const c = nos.map(n => ({ n, x: pos[n.id][0], y: pos[n.id][1] }));
  for (let v = 0; v < voltas; v++) {
    let mexeu = false;
    c.sort((a, b) => a.x - b.x);
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
      const a = c[i], b = c[j];
      const dx = a.x + a.n.w + folga - b.x;
      if (dx <= 0) { if (b.x > a.x + 900) break; continue; }
      if (b.x + b.n.w + folga <= a.x) continue;
      const cima = a.y + a.n.h / 2 <= b.y + b.n.h / 2;
      const dy = cima ? a.y + a.n.h + folga - b.y : b.y + b.n.h + folga - a.y;
      if (dy <= 0.01) continue;
      mexeu = true;
      if (dx < dy) { a.x -= dx / 2 + 0.1; b.x += dx / 2 + 0.1; }
      else { const e = (dy / 2 + 0.1) * (cima ? 1 : -1); a.y -= e; b.y += e; }
    }
    if (!mexeu) break;
  }
  return Object.fromEntries(c.map(i => [i.n.id, [i.x, i.y] as XY]));
}

async function umaArvore(layout: Layout, nos: Caixa[], elk: Elk, estreito: boolean): Promise<Pos> {
  if (nos.length === 1) return { [nos[0].id]: [0, 0] };
  switch (layout) {
    case "horizontal": return doisLados(elk, nos, estreito);
    case "arvore": return recuada(nos, estreito);
    case "radial": return separar(nos, radial(nos), 8);
    case "vertical": return rodar(elk, nos, arestasDe(nos), arvoreElk("DOWN", "26"));
    default: throw new Error("layout " + layout);
  }
}

/** Mapa grande com árvores ligadas: cada árvore é calculada à parte e elas ficam lado a lado (ou uma sob a outra). */
async function arvoresJuntas(elk: Elk, nos: Caixa[], deitado: boolean): Promise<Pos> {
  const dono = new Map<string, string>(), saida: Pos = {}, e = deitado ? 1 : 0;
  for (const n of nos) dono.set(n.id, n.pai ? dono.get(n.pai)! : n.id);
  let livre = 0;
  for (const r of nos.filter(n => !n.pai)) {
    const l = nos.filter(n => dono.get(n.id) === r.id), p = l.length > 1 ? await rodar(elk, l, arestasDe(l), arvoreElk(deitado ? "RIGHT" : "DOWN", "20")) : { [r.id]: [0, 0] as XY };
    const min = Math.min(...l.map(n => p[n.id][e]));
    for (const n of l) { saida[n.id] = [...p[n.id]]; saida[n.id][e] += livre - min; }
    livre = Math.max(...l.map(n => saida[n.id][e] + (deitado ? n.h : n.w))) + 60;
  }
  return saida;
}

/** `nos` em ordem de leitura; `ligacoes` são as conexões livres entre tópicos visíveis. */
export async function calcular(layout: Layout, nos: Caixa[], ligacoes: [string, string][], elk: Elk, estreito = false): Promise<Pos> {
  if (!nos.length) return {};
  // separa em árvores: a principal e as flutuantes
  const dono = new Map<string, string>(), arvores = new Map<string, Caixa[]>();
  for (const n of nos) {
    const r = n.pai ? dono.get(n.pai)! : n.id;
    dono.set(n.id, r);
    (arvores.get(r) ?? arvores.set(r, []).get(r)!).push(n);
  }
  let partes: { nos: Caixa[]; pos: Pos }[];
  if (layout === "hierarquico" || layout === "fluxograma" || layout === "organico") {
    // conexões livres participam do cálculo: árvores ligadas entre si são organizadas juntas
    const chefe = new Map([...arvores.keys()].map(k => [k, k]));
    const achar = (k: string): string => chefe.get(k) === k ? k : achar(chefe.get(k)!);
    const uteis = ligacoes.filter(([a, b]) => dono.has(a) && dono.has(b));
    for (const [a, b] of uteis) { const x = achar(dono.get(a)!), y = achar(dono.get(b)!); if (x !== y) chefe.set(y, x); }
    const juntos = new Map<string, Caixa[]>();
    for (const [r, l] of arvores) { const k = achar(r); juntos.set(k, [...(juntos.get(k) ?? []), ...l]); }
    partes = await Promise.all([...juntos.values()].map(async l => {
      const dentro = new Set(l.map(n => n.id));
      const arestas = [...arestasDe(l), ...uteis.filter(([a]) => dentro.has(a))];
      if (l.length === 1) return { nos: l, pos: { [l[0].id]: [0, 0] as XY } };
      if (layout === "organico") return { nos: l, pos: organico(l, arestas) };
      if (l.length > LIMITE_CAMADAS) return { nos: l, pos: await arvoresJuntas(elk, l, layout === "fluxograma") };
      return {
        nos: l, pos: await rodar(elk, l, arestas, {
          ...CAMADAS, [f + "direction"]: layout === "fluxograma" ? "RIGHT" : "DOWN",
          [f + "spacing.nodeNode"]: "20",
          [f + "layered.spacing.nodeNodeBetweenLayers"]: layout === "fluxograma" ? "64" : "76",
          ...(layout === "fluxograma" ? { [f + "layered.crossingMinimization.forceNodeModelOrder"]: "false", [f + "edgeRouting"]: "ORTHOGONAL" } : {}),
        }),
      };
    }));
  } else {
    partes = await Promise.all([...arvores.values()].map(async l => ({ nos: l, pos: await umaArvore(layout, l, elk, estreito) })));
  }
  // principal com o tópico central na origem; as demais em fileira logo abaixo
  const limites = (p: (typeof partes)[number]) => {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const n of p.nos) { const [x, y] = p.pos[n.id]; x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x + n.w); y2 = Math.max(y2, y + n.h); }
    return { x1, y1, x2, y2 };
  };
  const saida: Pos = {};
  const [cx, cy] = centro(partes[0].pos[nos[0].id], nos[0]);
  const l0 = limites(partes[0]);
  for (const n of partes[0].nos) saida[n.id] = [Math.round(partes[0].pos[n.id][0] - cx), Math.round(partes[0].pos[n.id][1] - cy)];
  const largura = Math.max(l0.x2 - l0.x1, 700);
  let x = l0.x1 - cx, y = l0.y2 - cy + 70, alturaFila = 0;
  for (const p of partes.slice(1)) {
    const l = limites(p), w = l.x2 - l.x1;
    if (x > l0.x1 - cx && x + w > l0.x1 - cx + largura) { x = l0.x1 - cx; y += alturaFila + 40; alturaFila = 0; }
    for (const n of p.nos) saida[n.id] = [Math.round(p.pos[n.id][0] - l.x1 + x), Math.round(p.pos[n.id][1] - l.y1 + y)];
    x += w + 40; alturaFila = Math.max(alturaFila, l.y2 - l.y1);
  }
  return saida;
}

// ---------- traçado das linhas (o mesmo na tela e na exportação) ----------
export type Lado = "d" | "e" | "t" | "b" | "c"; // direita, esquerda, topo, base, base-canto
export interface Traco { de: Lado; para: Lado; reta: boolean }
export function tracado(layout: Layout, a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }, nivelPai: number): Traco {
  const dx = b.x + b.w / 2 - a.x - a.w / 2, dy = b.y + b.h / 2 - a.y - a.h / 2;
  const deLado: Traco = dx >= 0 ? { de: "d", para: "e", reta: false } : { de: "e", para: "d", reta: false };
  const deCima: Traco = dy >= 0 ? { de: "b", para: "t", reta: false } : { de: "t", para: "b", reta: false };
  if (layout === "arvore" && b.x > a.x + 18 && b.y > a.y + a.h && (nivelPai > 0 || b.x < a.x + 40)) return { de: "c", para: "e", reta: true };
  if (layout === "vertical" || layout === "hierarquico") return deCima;
  if (layout === "arvore") return { ...deCima, reta: true };
  if (layout === "fluxograma") return { ...deLado, reta: true };
  if (layout === "horizontal") return deLado;
  return Math.abs(dx) / (a.w + b.w) >= Math.abs(dy) / (a.h + b.h) / 2.2 ? deLado : deCima;
}
export const ponto = (l: Lado, c: { x: number; y: number; w: number; h: number }): XY =>
  l === "d" ? [c.x + c.w, c.y + c.h / 2] : l === "e" ? [c.x, c.y + c.h / 2] : l === "t" ? [c.x + c.w / 2, c.y] : l === "b" ? [c.x + c.w / 2, c.y + c.h] : [c.x + 18, c.y + c.h];
