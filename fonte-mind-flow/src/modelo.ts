// Operações puras sobre o mapa: recebem um Mapa e devolvem outro, sem alterar o original.
import type { Grupo, Mapa, No, XY } from "./tipos";

export const novoId = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

export const PALETA = ["#2563EB", "#7C3AED", "#047857", "#C2410C", "#BE185D", "#0E7490", "#A16207", "#4F46E5"];
export const CORES = [...PALETA, "#10B981", "#DC2626", "#475569", "#F5B417"];

export function novoMapa(nome: string, nos?: No[]): Mapa {
  const agora = Date.now();
  return {
    id: novoId(), nome, pasta: null, favorito: false, criado: agora, atualizado: agora, aberto: agora,
    visao: "mental", auto: true, nos: nos?.length ? nos : [{ id: novoId(), pai: null, titulo: nome }],
    ligacoes: [], grupos: [], vistas: {},
  };
}

export interface Indice {
  porId: Map<string, No>;
  filhos: Map<string | null, No[]>;
  nivel: Map<string, number>;
  cor: Map<string, string>;
  total: Map<string, number>; // quantidade de descendentes
}
const cacheIndice = new WeakMap<No[], Indice>();

export function indice(nos: No[]): Indice {
  const pronto = cacheIndice.get(nos);
  if (pronto) return pronto;
  const porId = new Map(nos.map(n => [n.id, n]));
  const filhos = new Map<string | null, No[]>();
  for (const n of nos) {
    const lista = filhos.get(n.pai);
    if (lista) lista.push(n); else filhos.set(n.pai, [n]);
  }
  const nivel = new Map<string, number>(), cor = new Map<string, string>(), total = new Map<string, number>();
  const ordem: No[] = [];
  (filhos.get(null) ?? []).forEach((r, i) => {
    nivel.set(r.id, 0);
    cor.set(r.id, r.cor ?? PALETA[i % PALETA.length]);
    const pilha = [r];
    while (pilha.length) {
      const n = pilha.pop()!;
      ordem.push(n);
      const nv = nivel.get(n.id)!;
      (filhos.get(n.id) ?? []).forEach((f, j) => {
        nivel.set(f.id, nv + 1);
        cor.set(f.id, f.cor ?? (nv === 0 ? PALETA[j % PALETA.length] : cor.get(n.id)!));
        pilha.push(f);
      });
    }
  });
  for (let i = ordem.length - 1; i >= 0; i--) {
    const n = ordem[i];
    total.set(n.id, (filhos.get(n.id) ?? []).reduce((s, f) => s + 1 + (total.get(f.id) ?? 0), 0));
  }
  const r = { porId, filhos, nivel, cor, total };
  cacheIndice.set(nos, r);
  return r;
}

export function descendentes(nos: No[], id: string): string[] {
  const { filhos } = indice(nos), saida: string[] = [], pilha = [id];
  while (pilha.length) for (const f of filhos.get(pilha.pop()!) ?? []) { saida.push(f.id); pilha.push(f.id); }
  return saida;
}

/** Tópicos em ordem de leitura; `todos` ignora os ramos recolhidos. */
export function emOrdem(nos: No[], todos = false): No[] {
  const { filhos } = indice(nos), saida: No[] = [];
  const pilha = [...(filhos.get(null) ?? [])].reverse();
  while (pilha.length) {
    const n = pilha.pop()!;
    saida.push(n);
    if (todos || !n.recolhido) { const fs = filhos.get(n.id) ?? []; for (let i = fs.length - 1; i >= 0; i--) pilha.push(fs[i]); }
  }
  return saida;
}

export const alterarNo = (m: Mapa, id: string, mudanca: Partial<No>): Mapa =>
  ({ ...m, nos: m.nos.map(n => n.id === id ? { ...n, ...mudanca } : n) });

/** Insere um tópico. Com `depoisDe`, entra logo após esse irmão. */
export function inserir(m: Mapa, no: No, depoisDe?: string): Mapa {
  let nos = m.nos.map(n => n.id === no.pai && n.recolhido ? { ...n, recolhido: false } : n);
  const i = depoisDe ? nos.findIndex(n => n.id === depoisDe) : -1;
  nos = i < 0 ? [...nos, no] : [...nos.slice(0, i + 1), no, ...nos.slice(i + 1)];
  return { ...m, nos };
}

export function limparGrupos(grupos: Grupo[], existe: (id: string) => boolean): Grupo[] {
  return grupos.map(g => g.nos.every(existe) ? g : { ...g, nos: g.nos.filter(existe) }).filter(g => g.nos.length);
}

export function remover(m: Mapa, ids: string[]): Mapa {
  const principal = m.nos[0].id;
  const fora = new Set(ids.filter(i => i !== principal).flatMap(i => [i, ...descendentes(m.nos, i)]));
  if (!fora.size) return m;
  const existe = (id: string) => !fora.has(id);
  const vistas = { ...m.vistas };
  for (const k of Object.keys(vistas) as (keyof typeof vistas)[]) {
    const v = vistas[k]!;
    vistas[k] = { ...v, pos: Object.fromEntries(Object.entries(v.pos).filter(([id]) => existe(id))) };
  }
  return {
    ...m, vistas, nos: m.nos.filter(n => existe(n.id)),
    ligacoes: m.ligacoes.filter(l => existe(l.de) && existe(l.para)), grupos: limparGrupos(m.grupos, existe),
  };
}

export function duplicar(m: Mapa, id: string): { mapa: Mapa; novo: string } {
  const { porId } = indice(m.nos), alvo = porId.get(id)!;
  const ids = new Map([id, ...descendentes(m.nos, id)].map(i => [i, novoId()]));
  const copias = m.nos.filter(n => ids.has(n.id)).map(n => ({
    ...n, id: ids.get(n.id)!, pai: n.id === id ? (alvo.pai ?? m.nos[0].id) : ids.get(n.pai!)!,
    checklist: n.checklist?.map(c => ({ ...c, id: novoId() })),
  }));
  const i = m.nos.findIndex(n => n.id === id);
  const nos = i === 0 ? [...m.nos, ...copias] : [...m.nos.slice(0, i + 1), ...copias, ...m.nos.slice(i + 1)];
  return { mapa: { ...m, nos }, novo: ids.get(id)! };
}

/** Muda um ramo de lugar. Não deixa um tópico virar filho dele mesmo nem mexe no tópico central. */
export function mover(m: Mapa, id: string, pai: string | null, depoisDe?: string): Mapa {
  if (id === m.nos[0].id || id === pai || (pai && descendentes(m.nos, id).includes(pai))) return m;
  const no = { ...m.nos.find(n => n.id === id)!, pai };
  return inserir({ ...m, nos: m.nos.filter(n => n.id !== id) }, no, depoisDe);
}

export function trocarOrdem(m: Mapa, id: string, passo: -1 | 1): Mapa {
  const { porId, filhos } = indice(m.nos), no = porId.get(id)!;
  if (no.pai === null) return m;
  const irmaos = filhos.get(no.pai)!, outro = irmaos[irmaos.indexOf(no) + passo];
  if (!outro) return m;
  return { ...m, nos: m.nos.map(n => n === no ? outro : n === outro ? no : n) };
}

/** Une tópicos repetidos no primeiro: filhos, notas, etiquetas, links e tarefas são somados. */
export function unir(m: Mapa, ids: string[]): Mapa {
  const { porId } = indice(m.nos);
  const nosAlvo = ids.map(i => porId.get(i)).filter((n): n is No => !!n);
  const fica = nosAlvo[0];
  if (!fica) return m;
  let r = m;
  for (const n of nosAlvo.slice(1)) {
    if (n.id === m.nos[0].id || descendentes(r.nos, n.id).includes(fica.id)) continue;
    const atual = r.nos.find(x => x.id === fica.id)!;
    r = { ...r, nos: r.nos.map(x => x.pai === n.id ? { ...x, pai: fica.id } : x) };
    r = alterarNo(r, fica.id, {
      nota: [atual.nota, n.nota].filter(Boolean).join("\n") || undefined,
      etiquetas: [...new Set([...(atual.etiquetas ?? []), ...(n.etiquetas ?? [])])],
      links: [...(atual.links ?? []), ...(n.links ?? [])],
      checklist: [...(atual.checklist ?? []), ...(n.checklist ?? [])],
      prioridade: atual.prioridade ?? n.prioridade, situacao: atual.situacao ?? n.situacao,
      data: atual.data ?? n.data, imagem: atual.imagem ?? n.imagem, icone: atual.icone ?? n.icone,
    });
    r = { ...r, ligacoes: r.ligacoes.map(l => ({ ...l, de: l.de === n.id ? fica.id : l.de, para: l.para === n.id ? fica.id : l.para })).filter(l => l.de !== l.para) };
    r = remover(r, [n.id]);
  }
  return r;
}

/** Lugar provisório para um tópico novo, sem cobrir os vizinhos. */
export function lugarLivre(pos: Record<string, XY>, pai: XY | undefined, larguraPai: number, irmaos: XY[], ladoEsquerdo: boolean): XY {
  const base = pai ?? [0, 0];
  const x = irmaos.length ? irmaos[irmaos.length - 1][0] : ladoEsquerdo ? base[0] - 230 : base[0] + larguraPai + 70;
  let y = irmaos.length ? Math.max(...irmaos.map(i => i[1])) + 62 : base[1];
  const todos = Object.values(pos);
  while (todos.some(p => Math.abs(p[0] - x) < 180 && Math.abs(p[1] - y) < 54)) y += 58;
  return [x, y];
}

// ---------- validação de arquivos importados ----------
const VISOES = ["mental", "radial", "organograma", "fluxograma", "tempo", "lista", "kanban"];
const LAYOUTS = ["radial", "hierarquico", "horizontal", "vertical", "arvore", "organico", "fluxograma"];
const txt = (v: unknown, max = 5000) => typeof v === "string" ? v.slice(0, max) : "";
const cor = (v: unknown) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
const lista = (v: unknown): any[] => Array.isArray(v) ? v : [];
const num = (v: unknown, p: number) => typeof v === "number" && Number.isFinite(v) ? v : p;
const semVazios = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length))) as T;

export const urlSegura = (u: string): string | null => {
  const s = u.trim();
  if (!s) return null;
  if (/^(mailto:|tel:)/i.test(s)) return s;
  try { const x = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : "https://" + s); return /^https?:$/.test(x.protocol) ? x.href : null; } catch { return null; }
};
export const imagemSegura = (d: unknown): d is string => typeof d === "string" && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(d);

/** Confere um mapa vindo de arquivo. Lança erro com texto claro quando o arquivo não serve. */
export function validarMapa(bruto: any): Mapa {
  if (!bruto || typeof bruto !== "object" || !Array.isArray(bruto.nos) || !bruto.nos.length) throw new Error("O arquivo não contém um mapa do Mind Flow Pro.");
  if (bruto.nos.length > 20000) throw new Error("O mapa do arquivo tem mais de 20.000 tópicos.");
  const vistos = new Set<string>();
  const nos: No[] = [];
  for (const n of bruto.nos) {
    const id = txt(n?.id, 60);
    if (!id || vistos.has(id)) continue;
    vistos.add(id);
    nos.push(semVazios<No>({
      id, pai: typeof n.pai === "string" ? n.pai : null, titulo: txt(n.titulo, 1000), cor: cor(n.cor), icone: txt(n.icone, 8) || undefined,
      etiquetas: lista(n.etiquetas).map(e => txt(e, 40)).filter(Boolean),
      prioridade: [1, 2, 3].includes(n.prioridade) ? n.prioridade : undefined,
      situacao: ["fazer", "fazendo", "feito"].includes(n.situacao) ? n.situacao : undefined,
      data: /^\d{4}-\d{2}-\d{2}$/.test(n.data) ? n.data : undefined, nota: txt(n.nota, 20000) || undefined,
      checklist: lista(n.checklist).map(c => ({ id: txt(c?.id, 60) || novoId(), texto: txt(c?.texto, 500), feito: !!c?.feito })),
      links: lista(n.links).flatMap(l => { const url = urlSegura(txt(l?.url, 2000)); return url ? [{ url, titulo: txt(l?.titulo, 200) }] : []; }),
      imagem: txt(n.imagem, 60) || undefined, recolhido: n.recolhido ? true : undefined,
    }));
  }
  if (!nos.length) throw new Error("O arquivo não contém tópicos válidos.");
  nos[0].pai = null;
  const porId = new Map(nos.map(n => [n.id, n]));
  const certo = new Set<string>();
  for (const n of nos) { // pai inexistente ou em círculo vira nó flutuante
    if (n.pai && !porId.has(n.pai)) n.pai = null;
    const caminho = new Set<string>();
    let a: No | undefined = n;
    while (a && !certo.has(a.id)) {
      if (caminho.has(a.id)) { a.pai = null; break; }
      caminho.add(a.id);
      a = a.pai ? porId.get(a.pai) : undefined;
    }
    caminho.forEach(i => certo.add(i));
  }
  const existe = (id: string) => porId.has(id);
  const vistas: Mapa["vistas"] = {};
  for (const k of ["mental", "radial", "organograma", "fluxograma"] as const) {
    const v = bruto.vistas?.[k];
    if (!v || !LAYOUTS.includes(v.layout) || typeof v.pos !== "object" || !v.pos) continue;
    const pos: Record<string, XY> = {};
    for (const [id, p] of Object.entries(v.pos)) if (existe(id) && Array.isArray(p)) pos[id] = [num(p[0], 0), num(p[1], 0)];
    vistas[k] = { layout: v.layout, pos };
  }
  const agora = Date.now();
  return {
    id: novoId(), nome: txt(bruto.nome, 200) || "Mapa importado", pasta: null, favorito: !!bruto.favorito,
    criado: num(bruto.criado, agora), atualizado: num(bruto.atualizado, agora), aberto: num(bruto.aberto, agora),
    visao: VISOES.includes(bruto.visao) ? bruto.visao : "mental", auto: bruto.auto !== false, nos, vistas,
    ligacoes: lista(bruto.ligacoes).filter(l => existe(l?.de) && existe(l?.para) && l.de !== l.para).map(l => semVazios({ id: novoId(), de: l.de, para: l.para, rotulo: txt(l.rotulo, 100) || undefined })),
    grupos: limparGrupos(lista(bruto.grupos).map(g => ({ id: novoId(), titulo: txt(g?.titulo, 100), cor: cor(g?.cor) ?? PALETA[0], nos: lista(g?.nos).filter(i => typeof i === "string") })), existe),
  };
}
