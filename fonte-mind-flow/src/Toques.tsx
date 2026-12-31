// Peças da interface de toque: escrever com o teclado aberto, folha de ações, vários tópicos de uma vez, apresentação e dica inicial.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, ChevronLeft, ChevronRight, CircleCheckBig, Copy, CornerDownRight, FoldVertical, Focus, Group, Link2, ListPlus, Mic, Pencil, Plus, SlidersHorizontal, Trash2, UnfoldVertical, X, type LucideIcon } from "lucide-react";
import type { Mapa, No } from "./tipos";
import { alterarNo, indice, remover, trocarOrdem } from "./modelo";
import { ramosDoTexto } from "./motor";
import { aplicar, apresentar, avisar, criarFilho, criarIrmao, editar, estrutura, excluir, focar, paradas, recolher, selecionar, useLoja } from "./loja";
import { TEM_VOZ, mudarPrefs, ouvir, usePrefs, useTeclado, useVoltar, vibrar } from "./toque";
import { Cores } from "./Detalhes";
import { Botao, CAMPO, Icone, Janela } from "./ui";

/** Barra de escrita presa acima do teclado. O campo é sempre o mesmo, então o teclado não fecha entre uma ideia e outra. */
export function BarraEscrita({ no }: { no: No }) {
  const campo = useRef<HTMLTextAreaElement>(null), antes = useRef({ id: "", titulo: "" }), parar = useRef<(() => void) | null>(null);
  const [ouvindo, setOuvindo] = useState(false), teclado = useTeclado();
  useLayoutEffect(() => {
    antes.current = { id: no.id, titulo: no.titulo };
    campo.current!.focus({ preventScroll: true });
    if (no.titulo) campo.current!.select();
    return () => { // saiu por outro caminho (troca de visualização, desfazer): não deixa tópico vazio para trás
      parar.current?.();
      const m = useLoja.getState().mapa, n = m?.nos.find(x => x.id === no.id);
      if (n && !n.titulo.trim() && !antes.current.titulo) estrutura(x => remover(x, [n.id]), { historico: false });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [no.id]);
  const escrever = (titulo: string) => aplicar(m => alterarNo(m, no.id, { titulo }), { chave: "escrita" + no.id, historico: !!antes.current.titulo });
  /** Fecha a edição. Devolve falso quando o tópico ficou vazio e foi descartado. */
  const concluir = () => {
    const e = useLoja.getState();
    if (e.editando !== no.id) return false;
    parar.current?.();
    const n = e.mapa?.nos.find(x => x.id === no.id), t = n?.titulo.trim() ?? "", era = antes.current.titulo;
    editar(null);
    if (!n) return false;
    if (!t && !era) { selecionar(no.pai ? [no.pai] : []); estrutura(m => remover(m, [no.id]), { historico: false }); return false; }
    if (t !== era || n.titulo !== t) estrutura(m => alterarNo(m, no.id, { titulo: t || era }), { historico: false });
    return true;
  };
  const seguir = (criar: (id: string) => void) => { if (concluir()) { vibrar(); criar(no.id); } };
  const ditar = () => {
    if (parar.current) return parar.current();
    const base = campo.current!.value.trim();
    try {
      vibrar();
      parar.current = ouvir({ texto: t => { if (useLoja.getState().editando === no.id) escrever((base ? base + " " + t : t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 1000)); }, fim: erro => { parar.current = null; setOuvindo(false); if (erro) avisar(erro, { erro: true }); } });
      setOuvindo(true);
    } catch { avisar("Não consegui abrir o microfone.", { erro: true }); }
  };
  useVoltar(true, concluir);
  const B = ({ icone: I, children, ...p }: { icone: LucideIcon; children: string; onClick: () => void; disabled?: boolean; className?: string }) => <button type="button" {...p} className={`pressao flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold ${p.className ?? "bg-campo"}`}><I size={18} aria-hidden className="shrink-0" />{children}</button>;
  const manter = (e: React.SyntheticEvent) => { if (!(e.target as HTMLElement).closest("textarea")) e.preventDefault(); }; // tocar nos botões não fecha o teclado
  return (
    <div className="absolute inset-x-0 z-40 rounded-t-3xl border-t border-linha bg-painel p-2 shadow-[0_-8px_30px_rgb(15_23_42/.18)]" style={{ bottom: teclado, paddingBottom: teclado ? 8 : "max(8px, env(safe-area-inset-bottom))" }} onMouseDown={manter} role="group" aria-label="Escrever tópico">
      <div className="flex items-end gap-2">
        <textarea ref={campo} rows={1} aria-label="Texto do tópico" placeholder="Escreva a ideia" maxLength={1000} value={no.titulo} enterKeyHint={(antes.current.id === no.id ? antes.current.titulo : no.titulo) ? "done" : "next"} autoCapitalize="sentences"
          className={CAMPO + " max-h-[22dvh] resize-none text-[17px]! [field-sizing:content]"} onChange={e => escrever(e.target.value)} onBlur={() => setTimeout(() => { if (document.activeElement !== campo.current && document.hasFocus()) concluir(); }, 120)}
          onKeyDown={e => {
            e.stopPropagation();
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (antes.current.titulo) concluir(); else seguir(criarIrmao); }
            else if (e.key === "Tab") { e.preventDefault(); seguir(criarFilho); }
            else if (e.key === "Escape") concluir();
          }} />
        <button type="button" aria-label="Concluir" onClick={concluir} className="pressao grid size-11 shrink-0 place-items-center rounded-xl bg-[#2563EB] text-white"><Check size={22} /></button>
      </div>
      <div className="mt-2 flex gap-2">
        <B icone={CornerDownRight} onClick={() => seguir(criarFilho)}>Subtópico</B>
        <B icone={Plus} onClick={() => seguir(criarIrmao)}>Próximo</B>
        {TEM_VOZ && <B icone={Mic} onClick={ditar} className={ouvindo ? "animate-pulse bg-[#B91C1C] text-white" : "bg-campo"}>{ouvindo ? "Ouvindo…" : "Ditar"}</B>}
      </div>
    </div>
  );
}

/** Tudo o que dá para fazer com um tópico, com nome em cada ação. Abre ao segurar o dedo, com o botão direito ou em Mais. */
export function FolhaAcoes({ mapa, id, fechar, abrirVarios, duplicar, agrupar }: { mapa: Mapa; id: string; fechar: () => void; abrirVarios: () => void; duplicar: () => void; agrupar: () => void }) {
  const { porId, filhos, nivel } = indice(mapa.nos), no = porId.get(id);
  if (!no) return null;
  const irmaos = no.pai ? filhos.get(no.pai)! : [], i = irmaos.indexOf(no), tem = filhos.has(id), feito = no.situacao === "feito";
  const A = ({ icone: I, children, fazer, fica, off, cor = "bg-campo" }: { icone: LucideIcon; children: string; fazer: () => void; fica?: boolean; off?: boolean; cor?: string }) => (
    <button type="button" disabled={off} onClick={() => { vibrar(); if (!fica) fechar(); fazer(); }} className={`pressao flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-center text-[13px] font-semibold leading-tight ${cor}`}><I size={22} aria-hidden />{children}</button>
  );
  return (
    <Janela titulo={(no.icone ? no.icone + " " : "") + (no.titulo || "Sem título")} fechar={fechar} largura={460}>
      <div className="grid grid-cols-4 gap-2">
        <A icone={CornerDownRight} cor="bg-[#2563EB] text-white" fazer={() => criarFilho(id)}>Subtópico</A>
        <A icone={Plus} fazer={() => criarIrmao(id)}>Ao lado</A>
        <A icone={ListPlus} fazer={abrirVarios}>Vários de uma vez</A>
        <A icone={Pencil} fazer={() => editar(id)}>Editar texto</A>
        <A icone={CircleCheckBig} cor={feito ? "bg-verde text-[#04251B]" : "bg-campo"} fazer={() => estrutura(m => alterarNo(m, id, { situacao: feito ? undefined : "feito" }))}>{feito ? "Reabrir" : "Marcar feito"}</A>
        <A icone={SlidersHorizontal} fazer={() => { selecionar([id]); useLoja.setState({ detalhes: true }); }}>Detalhes</A>
        <A icone={Focus} off={!tem} fazer={() => focar(id)}>Focar no ramo</A>
        <A icone={no.recolhido ? UnfoldVertical : FoldVertical} off={!tem} fazer={() => recolher(id)}>{no.recolhido ? "Abrir ramo" : "Fechar ramo"}</A>
        <A icone={ArrowUp} fica off={i < 1} fazer={() => estrutura(m => trocarOrdem(m, id, -1))}>Subir</A>
        <A icone={ArrowDown} fica off={i < 0 || i === irmaos.length - 1} fazer={() => estrutura(m => trocarOrdem(m, id, 1))}>Descer</A>
        <A icone={Link2} fazer={() => useLoja.setState({ conectando: id })}>Conectar</A>
        <A icone={Copy} fazer={duplicar}>Duplicar</A>
      </div>
      <h3 className="mb-2 mt-5 text-sm font-bold text-suave">Cor do ramo</h3>
      <Cores atual={no.cor} mudar={cor => { vibrar(); aplicar(m => alterarNo(m, id, { cor })); }} />
      <div className="mt-5 flex flex-wrap gap-2">
        {tem && nivel.get(id)! > 0 && <Botao icone={Group} className="flex-1" onClick={() => { fechar(); agrupar(); }}>Destacar como grupo</Botao>}
        {id !== mapa.nos[0].id && <Botao tipo="perigo" icone={Trash2} className="flex-1" onClick={() => { fechar(); excluir([id]); }}>Excluir</Botao>}
      </div>
    </Janela>
  );
}

export function VariosTopicos({ mapa, id, fechar }: { mapa: Mapa; id: string; fechar: () => void }) {
  const [t, set] = useState(""), novos = ramosDoTexto(t, id), pai = indice(mapa.nos).porId.get(id);
  if (!pai) return null;
  const por = () => { estrutura(m => ({ ...m, nos: [...m.nos.map(n => n.id === id && n.recolhido ? { ...n, recolhido: undefined } : n), ...novos] })); selecionar([id]); vibrar(18); avisar(novos.length > 1 ? `${novos.length} tópicos adicionados.` : "Tópico adicionado."); fechar(); };
  return (
    <Janela titulo="Vários de uma vez" fechar={fechar} rodape={<><Botao onClick={fechar}>Cancelar</Botao><Botao tipo="principal" disabled={!novos.length} onClick={por}>Adicionar{novos.length ? ` ${novos.length}` : ""}</Botao></>}>
      <label htmlFor="varios" className="mb-2 block">Uma ideia por linha, dentro de <b>{pai.titulo || "Sem título"}</b>. Pode colar uma lista do WhatsApp.</label>
      <textarea id="varios" autoFocus rows={7} className={CAMPO} value={t} maxLength={50000} placeholder={"Conferir a meta\nLigar para clientes\n- Organizar a gôndola"} onChange={e => set(e.target.value)} />
      <p className="mt-2 text-sm text-suave">Comece a linha com espaços para criar um nível abaixo.</p>
    </Janela>
  );
}

/** Apresentação ramo a ramo: tocar na direita avança, na esquerda volta. */
export function Apresentacao({ mapa, passo }: { mapa: Mapa; passo: number }) {
  const lista = paradas(mapa), id = lista[passo], x0 = useRef(0), sair = () => apresentar(null);
  useVoltar(true, sair);
  useEffect(() => {
    const el = document.documentElement;
    el.requestFullscreen?.().catch(() => {}); // sem tela cheia (iPhone), a apresentação continua igual
    let trava: any;
    (navigator as any).wakeLock?.request("screen").then((t: any) => { trava = t; }, () => {}); // a tela não apaga no meio da reunião
    return () => { trava?.release().catch(() => {}); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  }, []);
  return (
    <>
      <div className="absolute inset-0 z-30 touch-none" onPointerDown={e => { x0.current = e.clientX; }} onPointerUp={e => { const d = e.clientX - x0.current; apresentar(passo + (Math.abs(d) > 40 ? (d < 0 ? 1 : -1) : e.clientX > innerWidth * 0.35 ? 1 : -1)); }} />
      <div className="vidro absolute bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 z-40 flex w-[min(94vw,440px)] -translate-x-1/2 items-center gap-1 rounded-2xl p-1" role="toolbar" aria-label="Apresentação">
        <Icone nome="Ramo anterior" icone={ChevronLeft} disabled={!passo} onClick={() => apresentar(passo - 1)} />
        <p className="min-w-0 flex-1 truncate px-2 text-center font-semibold" aria-live="polite">{id ? indice(mapa.nos).porId.get(id)?.titulo : mapa.nome} <span className="text-suave">{passo + 1}/{lista.length}</span></p>
        <Icone nome="Próximo ramo" icone={ChevronRight} disabled={passo === lista.length - 1} onClick={() => apresentar(passo + 1)} />
        <Icone nome="Encerrar apresentação" icone={X} onClick={sair} />
      </div>
    </>
  );
}

export function Dica() {
  const ver = usePrefs(p => p.dica);
  if (!ver) return null;
  return (
    <div className="vidro pointer-events-auto w-full max-w-md rounded-2xl bg-painel! p-4">
      <ul className="space-y-1.5 text-[15px]">
        <li><b>Toque</b> para selecionar</li><li><b>Segure o dedo</b> para ver todas as ações</li><li><b>Dois toques</b> para editar o texto</li><li><b>Selecione e arraste</b> para mudar de lugar</li>
      </ul>
      <Botao tipo="principal" className="mt-3 w-full" onClick={() => mudarPrefs({ dica: false })}>Entendi</Botao>
    </div>
  );
}
