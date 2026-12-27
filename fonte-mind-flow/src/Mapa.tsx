import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Background, ConnectionMode, Handle, MiniMap, ReactFlow, useReactFlow, type Edge, type Node, type NodeProps, type OnNodeDrag } from "@xyflow/react";
import { animate } from "motion/react";
import type { Mapa as TMapa, No, XY } from "./tipos";
import { descendentes, emOrdem, indice } from "./modelo";
import { ALTURA_IMG, medir, type Medida } from "./medida";
import { ponto, tracado, type Lado } from "./layout";
import { CHIP, TEMAS, coresNo, type Tema } from "./estilo";
import { POSICAO, limitesDoMapa } from "./exportar";
import { imagemNaMemoria, lerImagem } from "./banco";
import { conectar, criar, criarFilho, editar, estrutura, layoutAtual, mudarPai, posicionar, recolher, selecionar, useLoja, vistaAtual } from "./loja";
import { alterarNo, remover } from "./modelo";

const LADOS: Lado[] = ["d", "e", "t", "b", "c"];
type DadosNo = { no: No; nivel: number; cor: string; medida: Medida; sel: boolean; editando: boolean; alvo: boolean; dentro: number; tema: Tema; raio: number };
type NoTopico = Node<DadosNo, "topico">;
type NoGrupo = Node<{ titulo: string; cor: string }, "grupo">;

export function useImagem(id?: string) {
  const [d, set] = useState(() => id ? imagemNaMemoria(id) : undefined);
  useEffect(() => { let vivo = true; if (id) lerImagem(id).then(x => vivo && set(x)); else set(undefined); return () => { vivo = false; }; }, [id]);
  return d;
}

function Editor({ no, m }: { no: No; m: Medida }) {
  const [v, set] = useState(no.titulo), ref = useRef<HTMLTextAreaElement>(null), feito = useRef(false);
  useLayoutEffect(() => { ref.current!.focus({ preventScroll: true }); ref.current!.select(); }, []);
  const fim = (depois?: () => void, cancelar = false) => {
    if (feito.current) return;
    feito.current = true;
    const t = v.trim();
    editar(null);
    if (!no.titulo && (!t || cancelar)) { selecionar(no.pai ? [no.pai] : []); return estrutura(x => remover(x, [no.id]), { historico: false }); }
    if (!cancelar && t && t !== no.titulo) estrutura(x => alterarNo(x, no.id, { titulo: t }), { chave: "novo" + no.id, historico: !!no.titulo });
    depois?.();
  };
  return (
    <textarea ref={ref} className="nodrag nopan nowheel" aria-label="Texto do tópico" value={v} placeholder="Escreva a ideia" maxLength={1000} style={{ fontSize: Math.max(16, m.fonte), fontWeight: m.peso }}
      onChange={e => set(e.target.value)} onBlur={() => fim()} onClick={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()}
      onKeyDown={e => {
        e.stopPropagation();
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); fim(); }
        else if (e.key === "Tab") { e.preventDefault(); if (v.trim()) fim(() => criarFilho(no.id)); }
        else if (e.key === "Escape") fim(undefined, true);
      }} />
  );
}

// pontos de ligação invisíveis: o React Flow mede estes elementos para saber de onde sai cada linha
const Pontos = memo(() => <>{LADOS.map(l => <Handle key={l} id={l} type="source" position={POSICAO[l]} isConnectable={false} className="ponto" style={l === "c" ? { left: 18 } : undefined} />)}</>);
const Topico = memo(({ data: d }: NodeProps<NoTopico>) => {
  const { no, medida: m, tema } = d, c = coresNo(d.nivel, d.cor, tema, !!no.cor), img = useImagem(no.imagem);
  const larg = m.chips.length ? m.chips[m.chips.length - 1].x + m.chips[m.chips.length - 1].w : 0, x0 = (m.w - larg) / 2 - 2;
  return (
    <div className={`topico${d.sel ? " sel" : ""}${d.alvo ? " alvo" : ""}`} style={{ background: c.css, borderColor: c.borda, color: c.texto, borderRadius: d.raio }}>
      <Pontos />
      {img && <img src={img} alt="" draggable={false} style={{ position: "absolute", left: 10, top: 6, width: m.w - 24, height: ALTURA_IMG, objectFit: "contain" }} />}
      {m.linhas.map((l, i) => <span key={i} className="linha" style={{ top: m.topo - 2 + i * m.entre, lineHeight: m.entre + "px", fontSize: m.fonte, fontWeight: m.peso, textDecoration: no.situacao === "feito" ? "line-through" : undefined }}>{l}</span>)}
      {m.chips.map((k, i) => <span key={i} className="chip" style={{ left: x0 + k.x, top: m.topo - 2 + m.linhas.length * m.entre + 5, width: k.w, background: CHIP[k.tipo][tema][0], color: CHIP[k.tipo][tema][1] }}>{k.texto}</span>)}
      {d.dentro > 0 && <button className={`dobra nodrag${no.recolhido ? "" : " aberta"}`} style={{ borderColor: d.cor }} aria-label={`${no.recolhido ? "Expandir" : "Recolher"} ${no.titulo}`} onClick={e => { e.stopPropagation(); recolher(no.id); }}>{no.recolhido ? d.dentro : "−"}</button>}
      {d.editando && <Editor no={no} m={m} />}
    </div>
  );
});
const Grupo = memo(({ data }: NodeProps<NoGrupo>) => (
  <div style={{ width: "100%", height: "100%", borderRadius: 18, border: `1.5px dashed ${data.cor}`, background: data.cor + "17" }}>
    <button className="grupo-titulo pointer-events-auto absolute left-2 top-1 rounded-lg px-2 py-1 text-[13px] font-bold text-tinta">{data.titulo}</button>
  </div>
));
const tiposNo = { topico: Topico, grupo: Grupo };
const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Mapa({ mapa, abrirGrupo, abrirLigacao }: { mapa: TMapa; abrirGrupo: (id: string) => void; abrirLigacao: (id: string) => void }) {
  const { selecao, editando, multi, conectando, tema, enquadrar } = useLoja();
  const rf = useReactFlow(), [pronto, setPronto] = useState(false);
  const vista = vistaAtual(mapa), layout = layoutAtual(mapa), pos = mapa.vistas[vista]?.pos;
  const visiveis = useMemo(() => emOrdem(mapa.nos), [mapa.nos]);
  const [alvo, setAlvo] = useState<string | null>(null);
  const [mostradas, setMostradas] = useState<Record<string, XY>>(pos ?? {});
  const mostradasRef = useRef(mostradas);
  const mostrar = useCallback((p: Record<string, XY>) => { mostradasRef.current = p; setMostradas(p); }, []);
  const arrasto = useRef<{ ini: Record<string, XY>; base: XY; ids: Set<string>; unico: boolean } | null>(null);
  const semAnimar = useRef(true), grande = visiveis.length > 300;

  // leva cada tópico da posição antiga à nova
  useEffect(() => {
    if (!pos || arrasto.current) return;
    const antes = mostradasRef.current;
    const mudou = visiveis.some(n => pos[n.id] && (antes[n.id]?.[0] !== pos[n.id][0] || antes[n.id]?.[1] !== pos[n.id][1]));
    if (!mudou) { if (antes !== pos) mostrar(pos); semAnimar.current = false; return; }
    if (semAnimar.current || grande || semMovimento()) { semAnimar.current = false; mostrar(pos); return; }
    const ini: Record<string, XY> = {};
    for (const n of visiveis) ini[n.id] = antes[n.id] ?? (n.pai && antes[n.pai]) ?? pos[n.id];
    const a = animate(0, 1, { duration: 0.45, ease: [0.3, 0.7, 0.2, 1], onUpdate: t => {
      if (t >= 1) return mostrar(pos);
      const p: Record<string, XY> = {};
      for (const n of visiveis) { const de = ini[n.id], para = pos[n.id]; if (de && para) p[n.id] = [de[0] + (para[0] - de[0]) * t, de[1] + (para[1] - de[1]) * t]; }
      mostrar(p);
    }, onComplete: () => mostrar(pos) });
    return () => a.stop();
  }, [pos, visiveis, grande, mostrar]);

  const ultimoEnquadre = useRef(-1);
  useEffect(() => {
    if (!pronto || !pos || ultimoEnquadre.current === enquadrar) return;
    const l = limitesDoMapa(mapa, pos);
    if (!l) return;
    const primeira = ultimoEnquadre.current === -1;
    ultimoEnquadre.current = enquadrar;
    const el = document.querySelector(".react-flow")!.getBoundingClientRect(), z = Math.min(el.width / (l.width + 60), (el.height - 150) / (l.height + 60), 1.1);
    const duration = semMovimento() || grande || primeira ? 0 : 450;
    if (primeira && z < 0.3) { const r = pos[mapa.nos[0].id]; void rf.setCenter(r[0] + 60, r[1] + 20, { zoom: 0.6, duration }); } // mapa enorme abre legível, no tópico central
    else void rf.setViewport({ zoom: z, x: el.width / 2 - (l.x + l.width / 2) * z, y: (el.height - 30) / 2 - (l.y + l.height / 2) * z }, { duration });
  }, [pronto, pos, enquadrar, mapa, rf, grande]);

  const cache = useRef(new Map<string, NoTopico>());
  const { nivel, cor, total } = indice(mapa.nos);
  const selec = useMemo(() => new Set(selecao), [selecao]);
  const nodes = useMemo(() => {
    const novo = new Map<string, NoTopico>(), saida: Node[] = [];
    for (const g of mapa.grupos) {
      const b = limitesDoMapa(mapa, mostradas, new Set(g.nos));
      if (b) saida.push({ id: "g:" + g.id, type: "grupo", position: { x: b.x - 18, y: b.y - 38 }, width: b.width + 36, height: b.height + 56, measured: { width: b.width + 36, height: b.height + 56 }, handles: [], zIndex: -1, draggable: false, data: { titulo: g.titulo, cor: g.cor }, style: { pointerEvents: "none" } });
    }
    for (const n of visiveis) {
      const p = mostradas[n.id];
      if (!p) continue;
      const nv = nivel.get(n.id)!, velho = cache.current.get(n.id), medida = medir(n, nv), k = cor.get(n.id)!, dentro = total.get(n.id)!;
      const sel = selec.has(n.id), ed = editando === n.id, al = alvo === n.id || conectando === n.id, d = velho?.data;
      let node: NoTopico;
      if (d && d.no === n && d.medida === medida && d.cor === k && d.sel === sel && d.editando === ed && d.alvo === al && d.dentro === dentro && d.tema === tema && d.nivel === nv) {
        node = velho!.position.x === p[0] && velho!.position.y === p[1] ? velho! : { ...velho!, position: { x: p[0], y: p[1] } };
      } else {
        const cx = { x: 0, y: 0, w: medida.w, h: medida.h };
        node = {
          id: n.id, type: "topico", position: { x: p[0], y: p[1] }, width: medida.w, height: medida.h, measured: { width: medida.w, height: medida.h }, zIndex: ed ? 10 : 1,
          ariaLabel: n.titulo, draggable: !ed && !conectando,
          handles: LADOS.map(l => { const [x, y] = ponto(l, cx); return { id: l, type: "source" as const, position: POSICAO[l], x, y, width: 0.01, height: 0.01 }; }),
          data: { no: n, nivel: nv, cor: k, medida, sel, editando: ed, alvo: al, dentro, tema, raio: nv === 0 ? 18 : vista === "fluxograma" && !dentro ? 22 : 12 },
        };
      }
      novo.set(n.id, node); saida.push(node);
    }
    cache.current = novo;
    return saida;
  }, [visiveis, mostradas, mapa, nivel, cor, total, selec, editando, alvo, conectando, tema, vista]);

  const edges = useMemo(() => {
    if (!pos) return [];
    const T = TEMAS[tema], cx = new Map<string, { x: number; y: number; w: number; h: number }>(), saida: Edge[] = [];
    for (const n of visiveis) if (pos[n.id]) { const t = medir(n, nivel.get(n.id)!); cx.set(n.id, { x: pos[n.id][0], y: pos[n.id][1], w: t.w, h: t.h }); }
    for (const n of visiveis) {
      const a = n.pai && cx.get(n.pai), b = cx.get(n.id);
      if (!a || !b) continue;
      const t = tracado(layout, a, b, nivel.get(n.pai!)!), k = cor.get(n.id)!;
      saida.push({ id: "r:" + n.id, source: n.pai!, target: n.id, sourceHandle: t.de, targetHandle: t.para, type: t.reta ? "smoothstep" : "default", focusable: false, interactionWidth: 0, style: { stroke: k, strokeWidth: nivel.get(n.id) === 1 ? 3 : 1.8 }, ...(layout === "fluxograma" ? { markerEnd: { type: "arrowclosed" as any, color: k } } : {}) });
    }
    for (const l of mapa.ligacoes) {
      const a = cx.get(l.de), b = cx.get(l.para);
      if (!a || !b) continue;
      const t = tracado("organico", a, b, 0);
      saida.push({ id: "l:" + l.id, source: l.de, target: l.para, sourceHandle: t.de, targetHandle: t.para, label: l.rotulo, interactionWidth: 28, zIndex: 0, focusable: false, style: { stroke: T.suave, strokeWidth: 1.8, strokeDasharray: "6 5", cursor: "pointer" }, labelStyle: { fill: T.tinta, fontSize: 12 }, labelBgStyle: { fill: T.fundo }, markerEnd: { type: "arrowclosed" as any, color: T.suave } });
    }
    return saida;
  }, [visiveis, pos, layout, mapa.ligacoes, nivel, cor, tema]);

  const pegar: OnNodeDrag = (_, node) => {
    const base = mostradasRef.current[node.id];
    if (!base) return;
    const vis = new Set(visiveis.map(n => n.id)), lista = selec.has(node.id) ? selecao : [node.id];
    const ids = new Set(lista.flatMap(i => [i, ...descendentes(mapa.nos, i)]).filter(i => vis.has(i)));
    arrasto.current = { ini: { ...mostradasRef.current }, base: [...base], ids, unico: lista.length === 1 && node.id !== mapa.nos[0].id };
    if (!selec.has(node.id)) selecionar([node.id]);
  };
  const mexer: OnNodeDrag = (e, node) => {
    const a = arrasto.current;
    if (!a) return;
    const dx = node.position.x - a.base[0], dy = node.position.y - a.base[1], p = { ...a.ini };
    for (const i of a.ids) if (a.ini[i]) p[i] = [a.ini[i][0] + dx, a.ini[i][1] + dy];
    mostrar(p);
    if (!a.unico) return;
    const t = "touches" in e ? (e as any).touches[0] ?? (e as any).changedTouches[0] : e, q = rf.screenToFlowPosition({ x: t.clientX, y: t.clientY });
    const pai = indice(mapa.nos).porId.get(node.id)?.pai;
    const em = visiveis.find(n => { if (a.ids.has(n.id) || n.id === pai) return false; const o = a.ini[n.id], m = medir(n, nivel.get(n.id)!); return o && q.x >= o[0] && q.x <= o[0] + m.w && q.y >= o[1] && q.y <= o[1] + m.h; });
    setAlvo(em?.id ?? null);
  };
  const soltar: OnNodeDrag = (_, node) => {
    const a = arrasto.current;
    arrasto.current = null;
    setAlvo(null);
    if (!a) return;
    if (alvo) { mudarPai(node.id, alvo); if (!useLoja.getState().mapa!.auto && pos) mostrar(pos); return; }
    const p = mostradasRef.current;
    if (Math.hypot(p[node.id][0] - a.base[0], p[node.id][1] - a.base[1]) < 3) { mostrar(a.ini); return; }
    posicionar(Object.fromEntries([...a.ids].map(i => [i, [Math.round(p[i][0]), Math.round(p[i][1])] as XY])));
  };

  const ultimoToque = useRef({ id: "", t: 0 });
  return (
    <ReactFlow
      className={visiveis.length > 200 ? "rapido" : ""} nodes={nodes} edges={edges} nodeTypes={tiposNo} connectionMode={ConnectionMode.Loose}
      nodesConnectable={false} elementsSelectable={false} nodesFocusable={false} edgesFocusable={false} disableKeyboardA11y
      onlyRenderVisibleElements={visiveis.length > 120} minZoom={0.03} maxZoom={2.5} zoomOnDoubleClick={false} nodeDragThreshold={6} deleteKeyCode={null} attributionPosition="bottom-left" colorMode={tema === "escuro" ? "dark" : "light"}
      onInit={() => setPronto(true)} onNodeDragStart={pegar} onNodeDrag={mexer} onNodeDragStop={soltar}
      onNodeClick={(e, n) => {
        if (n.id.startsWith("g:")) return abrirGrupo(n.id.slice(2));
        if (conectando) { conectar(conectando, n.id); useLoja.setState({ conectando: null }); return selecionar([n.id]); }
        const agora = Date.now(), dois = ultimoToque.current.id === n.id && agora - ultimoToque.current.t < 380;
        ultimoToque.current = { id: n.id, t: agora };
        if (multi || e.shiftKey || e.ctrlKey || e.metaKey) return selecionar(selec.has(n.id) ? selecao.filter(i => i !== n.id) : [...selecao, n.id]);
        if (dois) return editar(n.id);
        if (editando !== n.id) selecionar([n.id]);
      }}
      onEdgeClick={(_, e) => e.id.startsWith("l:") && abrirLigacao(e.id.slice(2))}
      onPaneClick={e => {
        const agora = Date.now(), dois = ultimoToque.current.id === "fundo" && agora - ultimoToque.current.t < 380;
        ultimoToque.current = { id: "fundo", t: agora };
        useLoja.setState({ conectando: null });
        if (dois) { const q = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY }); criar(null, undefined, "", [Math.round(q.x - 40), Math.round(q.y - 20)]); } // dois toques no fundo: nó flutuante
        else if (!multi) selecionar([]);
      }}
    >
      <Background color={TEMAS[tema].ponto} gap={24} size={1.6} />
      {visiveis.length > 12 && <MiniMap className="max-lg:hidden!" pannable zoomable style={{ width: 170, height: 110 }} bgColor={TEMAS[tema].painel} maskColor={tema === "escuro" ? "rgb(11 17 32 / .6)" : "rgb(203 213 225 / .45)"} nodeColor={n => n.type === "grupo" ? "transparent" : (n.data as DadosNo).cor} />}
    </ReactFlow>
  );
}
