import { create } from "zustand";
import type { Layout, Mapa, No, Visao, VisaoMapa, XY } from "./tipos";
import { LAYOUT_PADRAO, ehVisaoMapa } from "./tipos";
import { alterarNo, emOrdem, indice, inserir, lugarLivre, mover, novoId, remover } from "./modelo";
import { banco, explicarErro, guardarVersao } from "./banco";
import { calcular } from "./layout";
import { medir } from "./medida";
import { elk } from "./elk";
import { vibrar } from "./toque";

export interface Aviso { id: number; texto: string; erro?: boolean; acao?: { nome: string; fazer: () => void } }
interface Estado {
  mapa: Mapa | null;
  passado: Mapa[]; futuro: Mapa[]; chave: string; quando: number;
  selecao: string[]; editando: string | null; multi: boolean; conectando: string | null; detalhes: boolean;
  salvo: "salvo" | "salvando" | "erro"; organizando: boolean;
  enquadrar: number; // muda quando a tela deve centralizar o mapa
  foco: string | null; // ramo em destaque; o resto do mapa fica apagado
  passo: number | null; // apresentação: 0 mostra o mapa inteiro, depois um ramo por vez
  avisos: Aviso[];
  tema: "claro" | "escuro";
}
const preferido = (): Estado["tema"] => {
  try { const t = localStorage.getItem("mfp-tema"); if (t === "claro" || t === "escuro") return t; } catch { /* sem armazenamento */ }
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro";
};
export const useLoja = create<Estado>(() => ({
  mapa: null, passado: [], futuro: [], chave: "", quando: 0, selecao: [], editando: null, multi: false, conectando: null, detalhes: false,
  salvo: "salvo", organizando: false, enquadrar: 0, foco: null, passo: null, avisos: [], tema: preferido(),
}));
const { setState: set, getState: get } = useLoja;

// ---------- avisos e tema ----------
let nAviso = 0;
export function avisar(texto: string, op: Partial<Aviso> = {}) {
  const id = ++nAviso;
  set(s => ({ avisos: [...s.avisos.slice(-2), { id, texto, ...op }] }));
  setTimeout(() => fecharAviso(id), op.acao || op.erro ? 8000 : 3500);
}
export const fecharAviso = (id: number) => set(s => ({ avisos: s.avisos.filter(a => a.id !== id) }));
export const falhou = (e: unknown) => { console.error(e); avisar(explicarErro(e), { erro: true }); };
export function trocarTema() {
  const tema = get().tema === "claro" ? "escuro" : "claro";
  set({ tema });
  try { localStorage.setItem("mfp-tema", tema); } catch { /* só não lembra */ }
}

// ---------- abrir, salvar ----------
let espera: ReturnType<typeof setTimeout> | undefined, ultimaVersao = 0, versaoDe: Mapa | null = null;
export async function abrir(id: string): Promise<boolean> {
  const m = await banco.mapas.get(id);
  if (!m) return false;
  const mapa = { ...m, aberto: Date.now() };
  set({ mapa, passado: [], futuro: [], chave: "", selecao: [], editando: null, multi: false, conectando: null, detalhes: false, foco: null, passo: null, salvo: "salvo" });
  ultimaVersao = Date.now(); versaoDe = m;
  banco.mapas.update(id, { aberto: mapa.aberto }).catch(() => {});
  garantirVista();
  return true;
}
export async function salvarAgora() {
  clearTimeout(espera); espera = undefined;
  const m = get().mapa;
  if (!m || get().salvo === "salvo") return;
  try {
    await banco.mapas.put(m);
    if (get().mapa === m) set({ salvo: "salvo" }); else agendar();
    if (Date.now() - ultimaVersao > 5 * 60_000 && versaoDe && versaoDe.nos !== m.nos) { ultimaVersao = Date.now(); versaoDe = m; await guardarVersao(m, "Automática"); }
  } catch (e) { set({ salvo: "erro" }); falhou(e); }
}
function agendar() { set({ salvo: "salvando" }); clearTimeout(espera); espera = setTimeout(salvarAgora, 500); }
export async function fechar() { await salvarAgora(); set({ mapa: null, passado: [], futuro: [], selecao: [], editando: null, detalhes: false, foco: null, passo: null }); }
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => { if (document.hidden) void salvarAgora(); });
  addEventListener("pagehide", () => void salvarAgora());
}

// ---------- alterações com desfazer ----------
interface Op { historico?: boolean; chave?: string }
/** `chave`: alterações seguidas com a mesma chave viram um único passo do desfazer. */
export function aplicar(fn: (m: Mapa) => Mapa, { historico = true, chave = "" }: Op = {}) {
  const s = get(), m = s.mapa;
  if (!m) return;
  const novo = fn(m);
  if (novo === m) return;
  const agora = Date.now(), junta = !!chave && chave === s.chave && agora - s.quando < 1500;
  set({
    mapa: { ...novo, atualizado: agora },
    ...(historico ? { passado: junta ? s.passado : [...s.passado.slice(-99), m], futuro: [], chave, quando: agora } : {}),
  });
  agendar();
}
/** Alteração que muda a forma do mapa: com o autoajuste ligado, reorganiza em seguida. */
export function estrutura(fn: (m: Mapa) => Mapa, op?: Op) {
  const antes = get().mapa;
  aplicar(fn, op);
  if (get().mapa !== antes && get().mapa?.auto) void organizar({ silencioso: true });
}
function viajar(de: "passado" | "futuro", para: "passado" | "futuro") {
  const s = get(), m = s.mapa, alvo = s[de][s[de].length - 1];
  if (!m || !alvo) return;
  pedido++; // descarta um autoajuste ainda em andamento
  const existe = new Set(alvo.nos.map(n => n.id));
  set({ mapa: { ...alvo, visao: m.visao, atualizado: Date.now() }, [de]: s[de].slice(0, -1), [para]: [...s[para], m], chave: "", editando: null, organizando: false, selecao: s.selecao.filter(i => existe.has(i)) } as Partial<Estado>);
  agendar();
  garantirVista();
}
export const desfazer = () => viajar("passado", "futuro");
export const refazer = () => viajar("futuro", "passado");

// ---------- organização automática ----------
let pedido = 0;
export const vistaAtual = (m: Mapa): VisaoMapa => ehVisaoMapa(m.visao) ? m.visao : "mental";
export const layoutAtual = (m: Mapa): Layout => m.vistas[vistaAtual(m)]?.layout ?? LAYOUT_PADRAO[vistaAtual(m)];

export async function organizar({ layout, silencioso = false, enquadrar = false }: { layout?: Layout; silencioso?: boolean; enquadrar?: boolean } = {}) {
  const m = get().mapa;
  if (!m) return;
  const vez = ++pedido, vista = vistaAtual(m), qual = layout ?? layoutAtual(m);
  set({ organizando: !silencioso });
  try {
    const { nivel } = indice(m.nos), nos = emOrdem(m.nos).map(n => { const t = medir(n, nivel.get(n.id)!); return { id: n.id, pai: n.pai, w: t.w, h: t.h }; });
    const pos = await calcular(qual, nos, m.ligacoes.map(l => [l.de, l.para]), elk, innerWidth < innerHeight * 0.8);
    const agora = get().mapa;
    if (vez !== pedido || !agora || agora.id !== m.id) return;
    const existe = new Set(agora.nos.map(n => n.id));
    aplicar(a => ({
      ...a, auto: silencioso ? a.auto : true,
      vistas: { ...a.vistas, [vista]: { layout: qual, pos: { ...a.vistas[vista]?.pos, ...Object.fromEntries(Object.entries(pos).filter(([i]) => existe.has(i))) } } },
    }), { historico: !silencioso });
    if (!silencioso || enquadrar) set(s => ({ enquadrar: s.enquadrar + 1 }));
  } catch (e) { if (vez === pedido) falhou(e); } finally { if (vez === pedido) set({ organizando: false }); }
}

/** Calcula as posições quando a visualização ainda não tem lugar para algum tópico visível. */
export function garantirVista() {
  const m = get().mapa;
  if (!m || !ehVisaoMapa(m.visao)) return;
  const pos = m.vistas[m.visao]?.pos;
  if (!pos || emOrdem(m.nos).some(n => !pos[n.id])) void organizar({ silencioso: true, enquadrar: true });
  else set(s => ({ enquadrar: s.enquadrar + 1 }));
}
export function trocarVisao(visao: Visao) {
  aplicar(m => ({ ...m, visao }), { historico: false });
  set({ editando: null, conectando: null, foco: null });
  garantirVista();
}
export function posicionar(novas: Record<string, XY>) {
  aplicar(m => { const v = vistaAtual(m); return { ...m, auto: false, vistas: { ...m.vistas, [v]: { layout: layoutAtual(m), pos: { ...m.vistas[v]?.pos, ...novas } } } }; });
}

// ---------- ações sobre tópicos ----------
export const selecionar = (ids: string[]) => set({ selecao: ids });
export const editar = (id: string | null) => set(id ? { editando: id, selecao: [id] } : { editando: null });
const mudarNo = (id: string, p: Partial<No>, chave?: string) => aplicar(m => alterarNo(m, id, p), { chave });
export const NO = { mudar: mudarNo };
/** Muda conteúdo que altera o tamanho do tópico; reorganiza se preciso. */
export const mudarConteudo = (id: string, p: Partial<No>, chave?: string) => estrutura(m => alterarNo(m, id, p), { chave });

export function criar(pai: string | null, depoisDe?: string, titulo = "", perto?: XY) {
  const m = get().mapa;
  if (!m) return;
  const no: No = { id: novoId(), pai, titulo };
  estrutura(a => {
    let r = inserir(a, no, depoisDe);
    const v = vistaAtual(a), vista = a.vistas[v];
    if (vista) {
      const { filhos, nivel, porId } = indice(a.nos), p = pai ? vista.pos[pai] : undefined, avo = pai && porId.get(pai)!.pai;
      const irmaos = (filhos.get(pai) ?? []).map(f => vista.pos[f.id]).filter(Boolean);
      const esquerda = !!(p && avo && vista.pos[avo] && p[0] < vista.pos[avo][0]) && vista.layout === "horizontal";
      const lugar = perto ?? lugarLivre(vista.pos, p, pai ? medir(porId.get(pai)!, nivel.get(pai)!).w : 0, pai ? irmaos : [], esquerda);
      r = { ...r, vistas: { ...r.vistas, [v]: { ...vista, pos: { ...vista.pos, [no.id]: lugar } } } };
    }
    return r;
  });
  editar(no.id);
}
export const criarFilho = (id: string) => criar(id);
export function criarIrmao(id: string) {
  const n = get().mapa?.nos.find(x => x.id === id);
  if (n) n.pai ? criar(n.pai, id) : criar(id);
}
export function excluir(ids: string[]) {
  const m = get().mapa;
  if (!m) return;
  if (ids.includes(m.nos[0].id)) { avisar("O tópico central não pode ser excluído."); ids = ids.filter(i => i !== m.nos[0].id); }
  if (!ids.length) return;
  const pai = indice(m.nos).porId.get(ids[0])?.pai, antes = m.nos.length;
  estrutura(a => remover(a, ids));
  vibrar(18);
  const n = antes - get().mapa!.nos.length;
  set({ selecao: pai && !ids.includes(pai) ? [pai] : [], editando: null, detalhes: false });
  if (n) avisar(n > 1 ? `${n} tópicos excluídos.` : "Tópico excluído.", { acao: { nome: "Desfazer", fazer: desfazer } });
}
export function recolher(id: string) {
  const m = get().mapa, i = m && indice(m.nos);
  if (!m || !i?.filhos.get(id)?.length) return;
  estrutura(a => alterarNo(a, id, { recolhido: i.porId.get(id)!.recolhido ? undefined : true }));
  if (!get().mapa!.auto) garantirPosicoes();
}
export function recolherTudo(fechado: boolean) {
  estrutura(m => { const { filhos, nivel } = indice(m.nos); return { ...m, nos: m.nos.map(n => filhos.has(n.id) && (nivel.get(n.id)! > 0 || !fechado) ? { ...n, recolhido: fechado || undefined } : n) }; });
  if (!get().mapa!.auto) garantirPosicoes();
  set(s => ({ enquadrar: s.enquadrar + 1 }));
}
function garantirPosicoes() {
  const m = get().mapa!, pos = m.vistas[vistaAtual(m)]?.pos;
  if (!pos || emOrdem(m.nos).some(n => !pos[n.id])) void organizar({ silencioso: true });
}
export function mudarPai(id: string, pai: string) {
  const antes = get().mapa;
  estrutura(m => mover(m, id, pai));
  if (get().mapa !== antes) vibrar(18);
  if (get().mapa !== antes) avisar(`Agora faz parte de “${antes!.nos.find(n => n.id === pai)!.titulo.slice(0, 40)}”.`, { acao: { nome: "Desfazer", fazer: desfazer } });
}
export function conectar(de: string, para: string) {
  if (de === para) return;
  aplicar(m => m.ligacoes.some(l => (l.de === de && l.para === para) || (l.de === para && l.para === de)) ? m : { ...m, ligacoes: [...m.ligacoes, { id: novoId(), de, para }] });
}

// ---------- foco e apresentação ----------
export function focar(id: string | null) { set({ foco: id, selecao: [], detalhes: false, editando: null }); if (!id) set(s => ({ enquadrar: s.enquadrar + 1 })); }
/** Paradas da apresentação: o mapa inteiro (null) e cada ramo principal. */
export const paradas = (m: Mapa): (string | null)[] => [null, ...(indice(m.nos).filhos.get(m.nos[0].id) ?? []).map(n => n.id)];
export function apresentar(passo: number | null) {
  const m = get().mapa;
  if (!m) return;
  if (passo === null) { set({ passo: null }); return focar(null); }
  const p = paradas(m);
  if (passo < 0 || passo >= p.length) return;
  vibrar();
  set({ passo, multi: false, conectando: null });
  focar(p[passo]);
}
