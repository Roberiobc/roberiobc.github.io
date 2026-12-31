import { useEffect, useState } from "react";
import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { AnimatePresence, m as mo } from "motion/react";
import { Presentation, ListPlus, ArrowLeft, BrainCircuit, Check, ChevronUp, Copy, CornerDownRight, Ellipsis, FoldVertical, Group, History, Link2, ListTree, LoaderCircle, Maximize, Minus, Moon, Network, Palette, Pencil, Plus, Redo2, Search, Share2, SlidersHorizontal, SquareCheckBig, Sun, Trash2, TriangleAlert, Undo2, UnfoldVertical, Waypoints, Workflow, CalendarRange, List, Kanban as IKanban, CircleDot, X } from "lucide-react";
import Mapa from "./Mapa";
import Detalhes, { Cores } from "./Detalhes";
import { Kanban, Lista, Tempo } from "./Visoes";
import { Analise } from "./Inteligente";
import { Ajuda, ConfirmarGrupo, Exportar, JanelaLigacao, Versoes } from "./Dialogos";
import type { Layout, Visao } from "./tipos";
import { ehVisaoMapa } from "./tipos";
import { PALETA, alterarNo, duplicar, indice, novoId } from "./modelo";
import { normalizar } from "./motor";
import { aplicar, avisar, criarFilho, criarIrmao, desfazer, editar, estrutura, excluir, layoutAtual, organizar, recolher, recolherTudo, refazer, salvarAgora, selecionar, trocarTema, trocarVisao, apresentar, focar, useLoja, vistaAtual } from "./loja";
import { Icone } from "./ui";
import { Apresentacao, BarraEscrita, Dica, FolhaAcoes, VariosTopicos } from "./Toques";
import { TOQUE, useVoltar, vibrar } from "./toque";

const VISOES: [Visao, string, typeof List][] = [["mental", "Mapa mental", Network], ["radial", "Radial", CircleDot], ["organograma", "Organograma", ListTree], ["fluxograma", "Fluxograma", Workflow], ["tempo", "Linha do tempo", CalendarRange], ["lista", "Lista", List], ["kanban", "Kanban", IKanban]];
const LAYOUTS: [Layout, string][] = [["horizontal", "Horizontal"], ["vertical", "Vertical"], ["radial", "Radial"], ["hierarquico", "Hierárquico"], ["arvore", "Árvore"], ["organico", "Orgânico"], ["fluxograma", "Fluxograma"]];
type Janela = null | "exportar" | "versoes" | "analise" | "ajuda" | { grupo: string } | { ligacao: string } | { acoes: string } | { varios: string };
const Item = ({ icone: I, children, ...p }: { icone: typeof List; children: React.ReactNode; onClick: () => void; disabled?: boolean }) => <button role="menuitem" {...p} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-campo"><I size={18} className="shrink-0 text-suave" />{children}</button>;

export default function Editor({ sair }: { sair: () => void }) { return <ReactFlowProvider><Tela sair={sair} /></ReactFlowProvider>; }

function Tela({ sair }: { sair: () => void }) {
  const { mapa: mm, selecao, multi, conectando, detalhes, salvo, organizando, passado, futuro, tema, editando, foco, passo } = useLoja(), mapa = mm!;
  const [janela, setJanela] = useState<Janela>(null), [menu, setMenu] = useState<null | "visao" | "layout" | "mais" | "cor">(null), [busca, setBusca] = useState<string | null>(null);
  const rf = useReactFlow(), ehMapa = ehVisaoMapa(mapa.visao), { porId, filhos, nivel } = indice(mapa.nos);
  const um = selecao.length === 1 ? porId.get(selecao[0]) : undefined, [, nomeVisao, IVisao] = VISOES.find(v => v[0] === mapa.visao)!, layout = layoutAtual(mapa);
  const achados = busca && normalizar(busca) ? mapa.nos.filter(n => normalizar(n.titulo + " " + (n.nota ?? "") + " " + (n.etiquetas ?? []).join(" ")).includes(normalizar(busca))) : [];

  const escrevendo = TOQUE && ehMapa && editando ? porId.get(editando) : undefined;
  // voltar do Android: fecha uma coisa por vez, da mais recente para a mais antiga
  useVoltar(!!menu, () => setMenu(null));
  useVoltar(busca !== null, () => setBusca(null));
  useVoltar(detalhes && !!um, () => useLoja.setState({ detalhes: false }));
  useVoltar(multi || !!conectando, () => useLoja.setState({ multi: false, conectando: null }));
  useVoltar(!!foco && passo === null, () => focar(null));

  const irAte = (id: string) => {
    const ancestrais: string[] = [];
    for (let p = porId.get(id)?.pai; p; p = porId.get(p)?.pai) ancestrais.push(p);
    if (ancestrais.some(a => porId.get(a)!.recolhido)) estrutura(m => ({ ...m, nos: m.nos.map(n => ancestrais.includes(n.id) ? { ...n, recolhido: undefined } : n) }));
    selecionar([id]);
    const ir = () => { const m = useLoja.getState().mapa!, p = m.vistas[vistaAtual(m)]?.pos[id]; if (p && ehMapa) void rf.setCenter(p[0] + 70, p[1] + 20, { zoom: Math.max(rf.getZoom(), 0.8), duration: 350 }); else editar(id); };
    setTimeout(ir, ancestrais.some(a => porId.get(a)!.recolhido) ? 700 : 0);
  };
  const duplicarSel = () => { if (!um) return; vibrar(); let novo = ""; estrutura(m => { const r = duplicar(m, um.id); novo = r.novo; return r.mapa; }); selecionar([novo]); if (!mapa.auto) void organizar({ silencioso: true }); };
  const agruparSel = () => { const id = novoId(); aplicar(m => ({ ...m, grupos: [...m.grupos, { id, titulo: "Novo grupo", cor: PALETA[m.grupos.length % PALETA.length], nos: selecao }] })); useLoja.setState({ multi: false }); selecionar([]); setJanela({ grupo: id }); };
  const agruparRamo = () => { if (!um) return; const ids = [um.id], id = novoId(); for (let i = 0; i < ids.length; i++) filhos.get(ids[i])?.forEach(f => ids.push(f.id)); aplicar(m => ({ ...m, grupos: [...m.grupos, { id, titulo: um.titulo.slice(0, 60), cor: indice(m.nos).cor.get(um.id)!, nos: ids }] })); };

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement, ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (document.querySelector("dialog[open]")) return;
      const p = useLoja.getState().passo;
      if (p !== null) {
        if (/^(ArrowRight|ArrowDown|PageDown| |Enter)$/.test(e.key)) { e.preventDefault(); apresentar(p + 1); }
        else if (/^(ArrowLeft|ArrowUp|PageUp)$/.test(e.key)) { e.preventDefault(); apresentar(p - 1); }
        else if (e.key === "Escape") apresentar(null);
        return;
      }
      const campo = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
      if (ctrl && k === "s") { e.preventDefault(); void salvarAgora(); return; }
      if (ctrl && k === "f") { e.preventDefault(); setBusca(b => b ?? ""); return; }
      if (campo) return;
      if (ctrl && k === "z") { e.preventDefault(); e.shiftKey ? refazer() : desfazer(); return; }
      if (ctrl && k === "y") { e.preventDefault(); refazer(); return; }
      if (e.key === "Escape") { setMenu(null); setBusca(null); useLoja.setState({ conectando: null, multi: false, detalhes: false }); if (foco) focar(null); return; }
      const s = useLoja.getState().selecao;
      if (!ehMapa) return;
      if (/^(Delete|Backspace)$/.test(e.key) && s.length) { e.preventDefault(); excluir(s); return; }
      if (s.length !== 1) { if (/^Arrow|^Enter$/.test(e.key) && el === document.body) selecionar([mapa.nos[0].id]); return; }
      if (el.tagName === "BUTTON" && (e.key === "Enter" || e.key === " ")) return;
      const id = s[0], n = porId.get(id);
      if (!n) return;
      if (ctrl && k === "d") { e.preventDefault(); duplicarSel(); return; }
      if (ctrl) return;
      if (e.key === "Tab" && (el === document.body || el.closest(".react-flow"))) { e.preventDefault(); criarFilho(id); }
      else if (e.key === "Enter") { e.preventDefault(); criarIrmao(id); }
      else if (e.key === "F2") { e.preventDefault(); editar(id); }
      else if (e.key === " ") { e.preventDefault(); recolher(id); }
      else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        const pos = mapa.vistas[vistaAtual(mapa)]?.pos ?? {}, a = pos[id]; // vai para o tópico mais próximo na direção da seta
        const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]!;
        let melhor = "", nota = Infinity;
        if (a) for (const [i, p] of Object.entries(pos)) { if (i === id || !porId.has(i)) continue; const dx = p[0] - a[0], dy = p[1] - a[1], f = dx * d[0] + dy * d[1], l = Math.abs(dx * d[1]) + Math.abs(dy * d[0]); if (f > 5 && f + l * 2.5 < nota) { nota = f + l * 2.5; melhor = i; } }
        if (melhor) selecionar([melhor]);
      } else if (e.key.length === 1 && !e.altKey && /\S/.test(e.key)) editar(id);
    };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  });

  return (
    <div className="relative h-dvh overflow-hidden">
      <main className="h-full" aria-label={"Mapa " + mapa.nome}>
        {ehMapa ? <Mapa mapa={mapa} abrirGrupo={grupo => setJanela({ grupo })} abrirLigacao={ligacao => setJanela({ ligacao })} abrirAcoes={acoes => setJanela({ acoes })} /> : mapa.visao === "lista" ? <Lista mapa={mapa} /> : mapa.visao === "kanban" ? <Kanban mapa={mapa} /> : <Tempo mapa={mapa} />}
      </main>
      {menu && <div className="fixed inset-0 z-20" onPointerDown={() => setMenu(null)} />}

      {passo !== null && <Apresentacao mapa={mapa} passo={passo} />}
      {escrevendo && <BarraEscrita no={escrevendo} />}
      <header hidden={passo !== null} className="vidro absolute inset-x-2 top-[max(8px,env(safe-area-inset-top))] z-30 flex [&[hidden]]:hidden items-center rounded-2xl p-1 md:inset-x-3">
        <Icone nome="Voltar aos meus mapas" icone={ArrowLeft} onClick={sair} />
        <input aria-label="Nome do mapa" className="w-20 min-w-0 flex-1 truncate rounded-lg bg-transparent px-2 py-1 font-titulo text-lg! font-bold md:max-w-80" value={mapa.nome} maxLength={200} onChange={e => aplicar(m => ({ ...m, nome: e.target.value }), { chave: "nome" })} onBlur={() => !mapa.nome.trim() && aplicar(m => ({ ...m, nome: "Mapa sem nome" }))} />
        <span role="status" title={salvo === "salvo" ? "Salvo neste aparelho" : salvo === "erro" ? "Não foi possível salvar" : "Salvando"} className={`flex items-center gap-1 px-1 text-sm ${salvo === "erro" ? "text-perigo" : "text-suave"}`}>{salvo === "salvo" ? <Check size={16} /> : salvo === "erro" ? <TriangleAlert size={16} /> : <LoaderCircle size={16} className="animate-spin" />}<span className="max-md:sr-only">{salvo === "salvo" ? "Salvo" : salvo === "erro" ? "Não salvou" : "Salvando"}</span></span>
        <span className="flex-1 max-md:hidden" />
        <div className="relative">
          <button aria-haspopup="menu" aria-expanded={menu === "visao"} aria-label={"Visualização: " + nomeVisao} onClick={() => setMenu(menu === "visao" ? null : "visao")} className="flex h-11 items-center gap-2 rounded-xl bg-campo px-3 font-semibold"><IVisao size={18} /><span className="max-md:hidden">{nomeVisao}</span></button>
          {menu === "visao" && <div role="menu" className="vidro absolute right-0 top-13 z-40 w-56 rounded-2xl bg-painel! p-1">{VISOES.map(([v, t, I]) => <button key={v} role="menuitemradio" aria-checked={v === mapa.visao} onClick={() => { trocarVisao(v); setMenu(null); }} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left font-medium ${v === mapa.visao ? "bg-[#2563EB] text-white" : "hover:bg-campo"}`}><I size={18} />{t}</button>)}</div>}
        </div>
        <Icone nome="Desfazer" icone={Undo2} disabled={!passado.length} onClick={desfazer} className={ehMapa ? "max-md:hidden" : ""} /><Icone nome="Refazer" icone={Redo2} disabled={!futuro.length} onClick={refazer} className="max-md:hidden" />
        <Icone nome="Pesquisar no mapa" icone={Search} onClick={() => setBusca(busca === null ? "" : null)} className={ehMapa ? "" : "max-md:hidden"} />
        <Icone nome="Exportar" icone={Share2} onClick={() => setJanela("exportar")} className="max-md:hidden" />
        <div className="relative">
          <Icone nome="Mais opções" icone={Ellipsis} aria-haspopup="menu" aria-expanded={menu === "mais"} onClick={() => setMenu(menu === "mais" ? null : "mais")} />
          {menu === "mais" && <div role="menu" onClick={() => setMenu(null)} className="vidro absolute right-0 top-13 z-40 max-h-[calc(100dvh-90px)] w-72 overflow-y-auto rounded-2xl bg-painel! p-1">
            {ehMapa && <Item icone={Presentation} onClick={() => apresentar(0)}>Apresentar ramo a ramo</Item>}
            <Item icone={ListPlus} onClick={() => setJanela({ varios: um?.id ?? mapa.nos[0].id })}>Adicionar vários de uma vez</Item>
            <Item icone={BrainCircuit} onClick={() => setJanela("analise")}>Organizar ideias</Item>
            <Item icone={Search} onClick={() => setBusca("")}>Pesquisar no mapa</Item>
            <Item icone={Redo2} disabled={!futuro.length} onClick={refazer}>Refazer</Item>
            {ehMapa && <Item icone={SquareCheckBig} onClick={() => { useLoja.setState({ multi: true }); avisar("Toque nos tópicos que quer selecionar."); }}>Selecionar vários</Item>}
            <Item icone={FoldVertical} onClick={() => recolherTudo(true)}>Recolher todos os ramos</Item><Item icone={UnfoldVertical} onClick={() => recolherTudo(false)}>Expandir todos os ramos</Item>
            <Item icone={Share2} onClick={() => setJanela("exportar")}>Compartilhar e exportar</Item><Item icone={History} onClick={() => setJanela("versoes")}>Histórico de versões</Item>
            <Item icone={tema === "escuro" ? Sun : Moon} onClick={trocarTema}>Modo {tema === "escuro" ? "claro" : "escuro"}</Item><Item icone={CornerDownRight} onClick={() => setJanela("ajuda")}>Gestos e atalhos</Item>
          </div>}
        </div>
      </header>

      {busca !== null && <div className="vidro absolute left-2 right-2 top-[68px] z-20 rounded-2xl bg-painel! p-2 md:left-auto md:right-3 md:w-96">
        <div className="flex items-center gap-1"><input autoFocus aria-label="Pesquisar no mapa" className="min-h-11 flex-1 rounded-xl bg-campo px-3" placeholder="Pesquisar tópicos, notas e etiquetas" value={busca} onChange={e => setBusca(e.target.value)} onKeyDown={e => { if (e.key === "Escape") setBusca(null); if (e.key === "Enter" && achados[0]) irAte(achados[0].id); }} /><Icone nome="Fechar pesquisa" icone={X} onClick={() => setBusca(null)} /></div>
        {normalizar(busca) && <ul className="max-h-64 overflow-y-auto">{achados.slice(0, 50).map(n => <li key={n.id}><button className="min-h-11 w-full rounded-lg px-3 text-left hover:bg-campo" onClick={() => irAte(n.id)}>{n.icone} <b>{n.titulo}</b>{n.pai && <span className="text-sm text-suave"> · {porId.get(n.pai)!.titulo}</span>}</button></li>)}{!achados.length && <li className="p-3 text-suave">Nada encontrado.</li>}</ul>}
      </div>}

      {ehMapa && passo === null && !escrevendo && <div className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-2 pb-[max(12px,env(safe-area-inset-bottom))] ${menu === "layout" || menu === "cor" ? "z-30" : "z-10"} ${detalhes ? "max-md:hidden md:pr-[360px]" : ""}`}>
        <AnimatePresence>
          {foco && !conectando && !multi && <mo.div key="foco" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="vidro pointer-events-auto flex max-w-full items-center rounded-2xl py-1 pl-4 pr-1 font-semibold"><span className="truncate">Foco: {porId.get(foco)?.titulo}</span><Icone nome="Sair do foco" icone={X} onClick={() => focar(null)} /></mo.div>}
          {(conectando || multi) && <mo.div key="modo" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="vidro pointer-events-auto flex items-center gap-2 rounded-2xl py-1 pl-4 pr-1 font-semibold">
            {conectando ? "Toque no tópico que quer conectar" : `${selecao.length} selecionados`}
            {multi && <><Icone nome="Agrupar selecionados" icone={Group} disabled={selecao.length < 2} onClick={agruparSel} /><Icone nome="Excluir selecionados" icone={Trash2} disabled={!selecao.length} onClick={() => excluir(selecao)} /></>}
            <Icone nome="Cancelar" icone={X} onClick={() => { useLoja.setState({ conectando: null, multi: false }); }} />
          </mo.div>}
          {um && !multi && !conectando && <mo.div key="no" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 14 }} transition={{ duration: 0.16 }} className="pointer-events-auto relative max-w-full">
            {menu === "cor" && <div className="vidro absolute bottom-14 left-0 z-40 w-72 max-w-[94vw] rounded-2xl bg-painel! p-3"><Cores atual={um.cor} mudar={cor => { aplicar(m => alterarNo(m, um.id, { cor })); setMenu(null); }} /></div>}
            {TOQUE ? <div role="toolbar" aria-label="Ações do tópico" className="vidro flex w-[min(96vw,460px)] rounded-2xl p-1">
              {([["Novo subtópico", "Subtópico", CornerDownRight, () => criarFilho(um.id)], ["Novo tópico ao lado", "Ao lado", Plus, () => criarIrmao(um.id)], ["Editar texto", "Editar", Pencil, () => editar(um.id)], ["Cor", "Cor", Palette, () => setMenu(menu === "cor" ? null : "cor")], ["Excluir", "Excluir", Trash2, () => excluir([um.id])], ["Mais ações", "Mais", Ellipsis, () => setJanela({ acoes: um.id })]] as const).map(([nome, t, I, f]) =>
                <button key={nome} type="button" aria-label={nome} disabled={nome === "Excluir" && um.id === mapa.nos[0].id} onClick={() => { vibrar(); f(); }} className={`pressao flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold ${nome === "Novo subtópico" ? "bg-[#2563EB] text-white" : nome === "Excluir" ? "text-perigo" : ""}`}><I size={21} aria-hidden />{t}</button>)}
            </div> : <div role="toolbar" aria-label="Ações do tópico" className="vidro sem-barra flex max-w-full overflow-x-auto rounded-2xl p-1">
              <Icone nome="Novo subtópico (Tab)" icone={CornerDownRight} onClick={() => criarFilho(um.id)} className="bg-[#2563EB] text-white! hover:bg-[#1D4ED8]!" />
              <Icone nome="Novo tópico ao lado (Enter)" icone={Plus} onClick={() => criarIrmao(um.id)} />
              <Icone nome="Editar texto (F2)" icone={Pencil} onClick={() => editar(um.id)} />
              <Icone nome="Detalhes" icone={SlidersHorizontal} ativo={detalhes} onClick={() => useLoja.setState({ detalhes: !detalhes })} />
              <Icone nome="Cor" icone={Palette} onClick={() => setMenu(menu === "cor" ? null : "cor")} />
              <Icone nome="Excluir" icone={Trash2} disabled={um.id === mapa.nos[0].id} onClick={() => excluir([um.id])} className="text-perigo!" />
              <Icone nome="Conectar a outro tópico" icone={Link2} onClick={() => useLoja.setState({ conectando: um.id })} />
              {filhos.has(um.id) && <Icone nome={um.recolhido ? "Expandir ramo" : "Recolher ramo"} icone={um.recolhido ? UnfoldVertical : FoldVertical} onClick={() => recolher(um.id)} />}
              <Icone nome="Duplicar" icone={Copy} onClick={duplicarSel} />
              {filhos.has(um.id) && nivel.get(um.id)! > 0 && <Icone nome="Destacar ramo como grupo" icone={Group} onClick={agruparRamo} />}
              <Icone nome="Mais ações" icone={Ellipsis} onClick={() => setJanela({ acoes: um.id })} />
            </div>}
          </mo.div>}
        </AnimatePresence>
        {TOQUE && !um && !multi && !conectando && <Dica />}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="vidro flex rounded-2xl md:hidden"><Icone nome="Desfazer" icone={Undo2} disabled={!passado.length} onClick={() => { vibrar(); desfazer(); }} /><Icone nome="Refazer" icone={Redo2} disabled={!futuro.length} onClick={() => { vibrar(); refazer(); }} /></div>
          <div className="relative flex rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white shadow-lg shadow-[#2563EB]/30">
            <button aria-label="Organizar automaticamente" disabled={organizando} onClick={() => { vibrar(); void organizar(); }} className="pressao flex h-12 items-center gap-2 rounded-l-2xl pl-3 pr-2 md:pl-4 md:pr-3 text-[15px] font-bold disabled:opacity-80">{organizando ? <LoaderCircle size={18} className="animate-spin" /> : <span aria-hidden>✨</span>}<span>Organizar<span className="max-md:hidden"> automaticamente</span></span></button>
            <button aria-label="Escolher o layout" aria-haspopup="menu" aria-expanded={menu === "layout"} onClick={() => setMenu(menu === "layout" ? null : "layout")} className="grid w-11 place-items-center rounded-r-2xl border-l border-white/30 max-md:w-10"><ChevronUp size={18} /></button>
            {menu === "layout" && <div role="menu" className="vidro absolute bottom-14 right-0 z-40 w-64 rounded-2xl bg-painel! p-1 text-tinta">
              {LAYOUTS.map(([v, t]) => <button key={v} role="menuitemradio" aria-checked={v === layout} onClick={() => { void organizar({ layout: v }); setMenu(null); }} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left font-medium ${v === layout ? "bg-[#2563EB] text-white" : "hover:bg-campo"}`}><Waypoints size={18} />{t}</button>)}
              <label className="flex min-h-12 items-center gap-3 border-t border-linha px-3 text-sm"><input type="checkbox" className="size-5 accent-[#2563EB]" checked={mapa.auto} onChange={e => { const auto = e.target.checked; aplicar(m => ({ ...m, auto }), { historico: false }); if (auto) void organizar({ silencioso: true }); }} />Organizar sozinho a cada mudança</label>
            </div>}
          </div>
          <div className="vidro flex rounded-2xl"><Icone nome="Diminuir" icone={Minus} className="max-md:hidden" onClick={() => rf.zoomOut({ duration: 200 })} /><Icone nome="Aumentar" icone={Plus} className="max-md:hidden" onClick={() => rf.zoomIn({ duration: 200 })} /><Icone nome="Ver o mapa inteiro" icone={Maximize} onClick={() => useLoja.setState(s => ({ enquadrar: s.enquadrar + 1 }))} /></div>
          {TOQUE && !um && <button type="button" aria-label="Nova ideia" onClick={() => { vibrar(); criarFilho(mapa.nos[0].id); }} className="pressao grid size-12 shrink-0 place-items-center rounded-2xl bg-verde text-[#04251B] shadow-lg"><Plus size={26} strokeWidth={2.6} aria-hidden /></button>}
        </div>
      </div>}

      {detalhes && um && <Detalhes key={um.id} no={um} />}
      {janela === "exportar" && <Exportar mapa={mapa} fechar={() => setJanela(null)} />}
      {janela === "versoes" && <Versoes mapa={mapa} fechar={() => setJanela(null)} />}
      {janela === "analise" && <Analise mapa={mapa} fechar={() => setJanela(null)} />}
      {janela === "ajuda" && <Ajuda fechar={() => setJanela(null)} />}
      {janela && typeof janela === "object" && "acoes" in janela && <FolhaAcoes mapa={mapa} id={janela.acoes} fechar={() => setJanela(null)} abrirVarios={() => setJanela({ varios: janela.acoes })} duplicar={duplicarSel} agrupar={agruparRamo} />}
      {janela && typeof janela === "object" && "varios" in janela && <VariosTopicos key={janela.varios} mapa={mapa} id={janela.varios} fechar={() => setJanela(null)} />}
      {janela && typeof janela === "object" && "grupo" in janela && <ConfirmarGrupo mapa={mapa} id={janela.grupo} fechar={() => setJanela(null)} />}
      {janela && typeof janela === "object" && "ligacao" in janela && <JanelaLigacao mapa={mapa} id={janela.ligacao} fechar={() => setJanela(null)} />}
    </div>
  );
}
