import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, IndentDecrease, IndentIncrease, ChevronRight, CalendarPlus, GripVertical, Plus, SlidersHorizontal } from "lucide-react";
import type { Mapa, No, Situacao } from "./tipos";
import { alterarNo, emOrdem, indice, mover, trocarOrdem } from "./modelo";
import { aplicar, criar, criarFilho, criarIrmao, editar, estrutura, excluir, recolher, selecionar, useLoja } from "./loja";
import { SITUACOES } from "./Detalhes";
import { dataCurta } from "./medida";
import { Icone } from "./ui";
import { TOQUE, useTeclado, vibrar } from "./toque";

const abrirDetalhes = (id: string) => { selecionar([id]); useLoja.setState({ detalhes: true }); };
const Selos = ({ n }: { n: No }) => (
  <span className="flex flex-wrap gap-1 text-xs font-semibold">
    {n.prioridade && <span className={`rounded-full px-2 py-0.5 ${["bg-[#FEE2E2] text-[#991B1B]", "bg-[#FEF3C7] text-[#854D0E]", "bg-[#DBEAFE] text-[#1E40AF]"][n.prioridade - 1]}`}>{["Alta", "Média", "Baixa"][n.prioridade - 1]}</span>}
    {n.data && <span className="rounded-full bg-campo px-2 py-0.5">{dataCurta(n.data)}</span>}
    {n.checklist?.length ? <span className="rounded-full bg-campo px-2 py-0.5">✓ {n.checklist.filter(c => c.feito).length}/{n.checklist.length}</span> : null}
    {n.etiquetas?.map(e => <span key={e} className="rounded-full bg-roxo/20 px-2 py-0.5">#{e}</span>)}
  </span>
);

// ---------- lista hierárquica ----------
export function Lista({ mapa }: { mapa: Mapa }) {
  const { editando, selecao } = useLoja(), { nivel, cor, filhos, porId } = indice(mapa.nos), nos = useMemo(() => emOrdem(mapa.nos), [mapa.nos]);
  const teclado = useTeclado(), atual = TOQUE && selecao.length === 1 ? porId.get(selecao[0]) : undefined, irm = atual?.pai ? filhos.get(atual.pai)! : [], ia = atual ? irm.indexOf(atual) : -1;
  const recuar = (n: No, dentro: boolean) => {
    if (!n.pai) return;
    if (dentro) { const irm = filhos.get(n.pai)!, i = irm.indexOf(n); if (i > 0) estrutura(m => mover(m, n.id, irm[i - 1].id)); }
    else { const avo = porId.get(n.pai)!.pai; if (avo) estrutura(m => mover(m, n.id, avo, n.pai!)); }
  };
  return (<>
    <div className="h-full overflow-y-auto pb-[50dvh] pt-[84px]"><div className="mx-auto max-w-3xl px-3">
      <p className="mb-3 text-sm text-suave">{TOQUE ? "Toque em um tópico para escrever. A barra de baixo muda o nível e a ordem." : "Enter cria o próximo. Tab e Shift+Tab mudam o nível. Alt+↑ e Alt+↓ mudam a ordem."}</p>
      {nos.map(n => {
        const nv = nivel.get(n.id)!, k = filhos.has(n.id);
        return (
          <div key={n.id} className={`flex min-h-11 items-center gap-1 rounded-xl ${selecao.includes(n.id) ? "bg-[#2563EB]/12" : ""}`} style={{ paddingLeft: Math.min(nv, 8) * 20, contentVisibility: "auto", containIntrinsicSize: "auto 44px" }}>
            {k ? <button aria-label={n.recolhido ? "Expandir" : "Recolher"} aria-expanded={!n.recolhido} className="grid h-11 w-9 shrink-0 place-items-center" onClick={() => { vibrar(); recolher(n.id); }}><ChevronRight size={18} className={`transition ${n.recolhido ? "" : "rotate-90"}`} /></button> : <span className="grid size-9 shrink-0 place-items-center"><i className="size-2 rounded-full" style={{ background: cor.get(n.id) }} /></span>}
            {n.situacao && <input type="checkbox" aria-label={"Feito: " + n.titulo} className="size-6 shrink-0 accent-[#2563EB]" checked={n.situacao === "feito"} onChange={() => aplicar(m => alterarNo(m, n.id, { situacao: n.situacao === "feito" ? "fazer" : "feito" }))} />}
            {n.icone && <span>{n.icone}</span>}
            <input aria-label="Tópico" ref={el => { if (el && editando === n.id && document.activeElement !== el) el.focus(); }} value={n.titulo} placeholder="Escreva a ideia" maxLength={1000}
              className={`min-w-0 flex-1 bg-transparent py-2 outline-none ${nv === 0 ? "font-titulo text-xl! font-bold" : nv === 1 ? "font-semibold" : ""} ${n.situacao === "feito" ? "text-suave line-through" : ""}`}
              onFocus={() => { if (selecao[0] !== n.id || selecao.length > 1) selecionar([n.id]); }} onBlur={() => editando === n.id && editar(null)}
              onChange={e => estrutura(m => alterarNo(m, n.id, { titulo: e.target.value }), { chave: n.id + "titulo" })}
              onKeyDown={e => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === "Enter") { e.preventDefault(); criarIrmao(n.id); }
                else if (e.key === "Tab" && n.pai) { e.preventDefault(); recuar(n, !e.shiftKey); editar(n.id); }
                else if (e.key === "Backspace" && !n.titulo && n.pai) { e.preventDefault(); const a = nos[nos.indexOf(n) - 1]; excluir([n.id]); editar(a.id); }
                else if (e.altKey && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); estrutura(m => trocarOrdem(m, n.id, e.key === "ArrowUp" ? -1 : 1)); }
                else if (/^Arrow(Up|Down)$/.test(e.key)) { const a = nos[nos.indexOf(n) + (e.key === "ArrowUp" ? -1 : 1)]; if (a) { e.preventDefault(); editar(a.id); } }
              }} />
            <span className="max-sm:hidden"><Selos n={n} /></span>
            {!TOQUE && selecao.includes(n.id) && <><Icone nome="Novo subtópico" icone={Plus} onClick={() => criarFilho(n.id)} /><Icone nome="Detalhes" icone={SlidersHorizontal} onClick={() => abrirDetalhes(n.id)} /></>}
          </div>
        );
      })}
    </div></div>
    {atual && <div role="toolbar" aria-label="Ações da lista" className="vidro absolute inset-x-2 z-10 mx-auto flex max-w-lg justify-between rounded-2xl bg-painel! p-1" style={{ bottom: teclado ? teclado + 6 : "max(10px, env(safe-area-inset-bottom))" }} onMouseDown={e => e.preventDefault()}>
      <Icone nome="Subir um nível" icone={IndentDecrease} disabled={!atual.pai || !porId.get(atual.pai)!.pai} onClick={() => { vibrar(); recuar(atual, false); }} />
      <Icone nome="Descer um nível" icone={IndentIncrease} disabled={ia < 1} onClick={() => { vibrar(); recuar(atual, true); }} />
      <Icone nome="Mover para cima" icone={ArrowUp} disabled={ia < 1} onClick={() => { vibrar(); estrutura(m => trocarOrdem(m, atual.id, -1)); }} />
      <Icone nome="Mover para baixo" icone={ArrowDown} disabled={ia < 0 || ia === irm.length - 1} onClick={() => { vibrar(); estrutura(m => trocarOrdem(m, atual.id, 1)); }} />
      <Icone nome="Novo subtópico" icone={Plus} onClick={() => { vibrar(); criarFilho(atual.id); }} />
      <Icone nome="Detalhes" icone={SlidersHorizontal} onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); abrirDetalhes(atual.id); }} />
      <Icone nome="Concluir" icone={Check} onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); selecionar([]); }} />
    </div>}
  </>);
}

// ---------- quadro Kanban ----------
export function Kanban({ mapa }: { mapa: Mapa }) {
  const { porId, filhos, cor } = indice(mapa.nos), [arr, setArr] = useState<{ id: string; x: number; y: number; sobre: string } | null>(null), quadro = useRef<HTMLDivElement>(null);
  const cartoes = useMemo(() => emOrdem(mapa.nos, true).filter(n => n.pai && (n.situacao || !filhos.has(n.id))), [mapa.nos, filhos]);
  const colunas: [Situacao | "", string][] = [["", "Ideias"], ...SITUACOES];
  const mudar = (id: string, s: string) => estrutura(m => alterarNo(m, id, { situacao: (s || undefined) as Situacao | undefined }));
  const sob = (x: number, y: number) => document.elementsFromPoint(x, y).find(e => e instanceof HTMLElement && e.dataset.coluna !== undefined) as HTMLElement | undefined;
  return (
    <div ref={quadro} className="flex h-full snap-x gap-3 overflow-x-auto px-3 pb-6 pt-[84px] md:justify-center">
      {colunas.map(([s, nome]) => {
        const lista = cartoes.filter(n => (n.situacao ?? "") === s);
        return (
          <section key={s} data-coluna={s} className={`flex w-[min(82vw,290px)] shrink-0 snap-center flex-col rounded-2xl border-2 bg-campo ${arr?.sobre === s ? "border-verde" : "border-transparent"}`}>
            <h2 className="flex items-center gap-2 px-4 py-3 font-titulo text-base font-bold">{nome}<span className="rounded-full bg-painel px-2 text-sm">{lista.length}</span></h2>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2 pb-3">
              {lista.map(n => (
                <article key={n.id} className={`flex gap-1 rounded-xl border-l-4 bg-painel p-2 shadow-sm ${arr?.id === n.id ? "opacity-40" : ""}`} style={{ borderColor: cor.get(n.id), contentVisibility: "auto", containIntrinsicSize: "auto 96px" }}>
                  <button aria-label={"Arrastar " + n.titulo} className="-ml-1 grid w-11 shrink-0 cursor-grab touch-none place-items-center text-suave"
                    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); vibrar(); setArr({ id: n.id, x: e.clientX, y: e.clientY, sobre: s }); }}
                    onPointerMove={e => { if (!arr) return; const q = quadro.current!.getBoundingClientRect(); if (e.clientX > q.right - 40) quadro.current!.scrollLeft += 14; else if (e.clientX < q.left + 40) quadro.current!.scrollLeft -= 14; setArr({ ...arr, x: e.clientX, y: e.clientY, sobre: sob(e.clientX, e.clientY)?.dataset.coluna ?? arr.sobre }); }}
                    onPointerUp={() => { if (arr && arr.sobre !== s) { vibrar(18); mudar(n.id, arr.sobre); } setArr(null); }} onPointerCancel={() => setArr(null)}><GripVertical size={18} /></button>
                  <div className="min-w-0 flex-1">
                    <button className="w-full text-left" onClick={() => abrirDetalhes(n.id)}><span className="block text-xs text-suave">{porId.get(n.pai!)!.titulo}</span><span className={`block font-semibold ${s === "feito" ? "line-through" : ""}`}>{n.icone} {n.titulo || "Sem título"}</span></button>
                    <Selos n={n} />
                    <select aria-label={"Situação de " + n.titulo} value={s} onChange={e => mudar(n.id, e.target.value)} className="mt-1 h-11 w-full rounded-lg bg-campo px-2 text-sm!">{colunas.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
                  </div>
                </article>
              ))}
              {!lista.length && <p className="px-3 py-6 text-center text-sm text-suave">Arraste um cartão para cá.</p>}
            </div>
          </section>
        );
      })}
      {arr && <div className="pointer-events-none fixed z-50 max-w-60 rounded-xl bg-[#2563EB] px-3 py-2 font-semibold text-white shadow-2xl" style={{ left: arr.x + 10, top: arr.y - 18 }}>{porId.get(arr.id)?.titulo}</div>}
    </div>
  );
}

// ---------- linha do tempo ----------
export function Tempo({ mapa }: { mapa: Mapa }) {
  const { porId, cor } = indice(mapa.nos), nos = emOrdem(mapa.nos, true), hoje = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const com = nos.filter(n => n.data).sort((a, b) => a.data! < b.data! ? -1 : a.data! > b.data! ? 1 : 0), sem = nos.filter(n => !n.data && n.pai);
  const meses = [...new Set(com.map(n => n.data!.slice(0, 7)))];
  const dar = (id: string, data: string) => estrutura(m => alterarNo(m, id, { data: data || undefined }));
  return (
    <div className="h-full overflow-y-auto pb-24 pt-[84px]"><div className="mx-auto max-w-3xl px-4">
      {!com.length && <div className="rounded-2xl border border-dashed border-linha p-6 text-center"><CalendarPlus className="mx-auto mb-2" /><p className="font-semibold">Nenhum tópico tem data ainda.</p><p className="text-suave">Escolha uma data na lista abaixo e o tópico entra na linha do tempo.</p></div>}
      {meses.map(mes => (
        <section key={mes}>
          <h2 className="mb-2 mt-6 font-titulo text-lg font-bold first-letter:uppercase">{new Date(mes + "-15T12:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</h2>
          <ol className="border-l-2 border-linha">
            {com.filter(n => n.data!.startsWith(mes)).map(n => (
              <li key={n.id} className="relative mb-3 pl-6">
                <i className="absolute -left-[9px] top-4 size-4 rounded-full border-4 border-fundo" style={{ background: cor.get(n.id) }} />
                <button className="w-full rounded-2xl border border-linha bg-painel p-3 text-left" onClick={() => abrirDetalhes(n.id)}>
                  <span className={`text-sm font-bold ${n.situacao !== "feito" && n.data! < hoje ? "text-perigo" : "text-azul"}`}>{new Date(n.data! + "T12:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" })}{n.data === hoje ? " · hoje" : n.situacao !== "feito" && n.data! < hoje ? " · atrasado" : ""}</span>
                  <span className={`block font-semibold ${n.situacao === "feito" ? "text-suave line-through" : ""}`}>{n.icone} {n.titulo}</span>
                  {n.pai && <span className="block text-sm text-suave">{porId.get(n.pai)!.titulo}</span>}
                </button>
              </li>
            ))}
          </ol>
        </section>
      ))}
      {sem.length > 0 && <><h2 className="mb-2 mt-8 font-titulo text-lg font-bold">Sem data ({sem.length})</h2>
        {sem.map(n => <div key={n.id} className="flex min-h-12 items-center gap-3 border-b border-linha py-1" style={{ contentVisibility: "auto", containIntrinsicSize: "auto 52px" }}><span className="min-w-0 flex-1 truncate">{n.icone} {n.titulo || "Sem título"}</span><input type="date" aria-label={"Data de " + n.titulo} className="h-10 w-40 rounded-xl border border-linha bg-campo px-2" onChange={e => e.target.value.length === 10 && +e.target.value.slice(0, 4) > 1900 && dar(n.id, e.target.value)} /></div>)}</>}
      <button className="mt-6 min-h-11 font-semibold text-azul" onClick={() => { useLoja.setState({ detalhes: true }); criar(mapa.nos[0].id, undefined, "Novo evento"); aplicar(m => alterarNo(m, m.nos[m.nos.length - 1].id, { data: hoje }), { historico: false }); editar(null); }}>+ Novo evento hoje</button>
    </div></div>
  );
}
