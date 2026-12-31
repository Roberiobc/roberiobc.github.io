import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Background, ConnectionMode, Handle, MiniMap, NodeToolbar, Position, ReactFlow, useReactFlow, useStore, type Edge, type Node, type NodeProps, type OnNodeDrag } from "@xyflow/react";
import { animate } from "motion/react";
import { Minus, Plus } from "lucide-react";
import type { Mapa as TMapa, No, XY } from "./tipos";
import { descendentes, emOrdem, indice } from "./modelo";
import { ALTURA_IMG, medir, type Medida } from "./medida";
import { ponto, tracado, type Lado } from "./layout";
import { CHIP, TEMAS, coresNo, type Tema } from "./estilo";
import { POSICAO, limitesDoMapa } from "./exportar";
import { imagemNaMemoria, lerImagem } from "./banco";
import { conectar, criar, criarFilho, editar, estrutura, layoutAtual, mudarPai, posicionar, recolher, selecionar, useLoja, vistaAtual } from "./loja";
import { alterarNo, remover } from "./modelo";
import { TOQUE, usePrefs, useTeclado, vibrar } from "./toque";

const LADOS: Lado[] = ["d", "e", "t", "b", "c"];
type DadosNo = { no: No; nivel: number; cor: string; medida: Medida; sel: boolean; editando: boolean; alvo: boolean; dentro: number; tema: Tema; raio: number; fora: boolean };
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
    <div className={`topico${d.sel ? " sel" : ""}${d.alvo ? " alvo" : ""}${d.fora ? " fora" : ""}`} style={{ background: c.css, borderColor: c.borda, color: c.texto, borderRadius: d.raio }}>
      <Pontos />
      {img && <img src={img} alt="" draggable={false} style={{ position: "absolute", left: 10, top: 6, width: m.w - 24, height: ALTURA_IMG, objectFit: "contain" }} />}
      {m.linhas.map((l, i) => <span key={i} className="linha" style={{ top: m.topo - 2 + i * m.entre, lineHeight: m.entre + "px", fontSize: m.fonte, fontWeight: m.peso, textDecoration: no.situacao === "feito" ? "line-through" : undefined }}>{l}</span>)}
      {m.chips.map((k, i) => <span key={i} className="chip" style={{ left: x0 + k.x, top: m.topo - 2 + m.linhas.length * m.entre + 5, width: k.w, background: CHIP[k.tipo][tema][0], color: CHIP[k.tipo][tema][1] }}>{k.texto}</span>)}
      {d.dentro > 0 && <button className={`dobra nodrag${no.recolhido ? "" : " aberta"}`} style={{ borderColor: d.cor }} aria-label={`${no.recolhido ? "Expandir" : "Recolher"} ${no.titulo}`} onClick={e => { e.stopPropagation(); vibrar(); recolher(no.id); }}>{no.recolhido ? d.dentro : "−"}</button>}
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
/** Botões do tamanho do dedo ao lado do tópico selecionado. Não encolhem quando o mapa é afastado. */
function BotoesDoTopico({ id, lado, dentro, recolhido, cor }: { id: string; lado: Position; dentro: number; recolhido: boolean; cor: string }) {
  if (useStore(s => s.transform[2]) < 0.5) return null;
  const deitado = lado === Position.Bottom;
  return (
    <NodeToolbar nodeId={id} isVisible position={lado} offset={8} style={{ zIndex: 5 }}>
      <div className={`flex gap-2 ${deitado ? "" : "flex-col"}`}>
        <button type="button" aria-label="Criar subtópico aqui" className="no-botao bg-[#2563EB] text-white" onClick={() => { vibrar(); criarFilho(id); }}><Plus size={24} strokeWidth={2.6} aria-hidden /></button>
        {dentro > 0 && <button type="button" aria-label={recolhido ? "Abrir os subtópicos" : "Fechar os subtópicos"} className="no-botao border-2 bg-painel text-tinta" style={{ borderColor: cor }} onClick={() => { vibrar(); recolher(id); }}>{recolhido ? dentro : <Minus size={20} strokeWidth={2.6} aria-hidden />}</button>}
      </div>
    </NodeToolbar>
  );
}
const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Mapa({ mapa, abrirGrupo, abrirLigacao, abrirAcoes }: { mapa: TMapa; abrirGrupo: (id: string) => void; abrirLigacao: (id: string) => void; abrirAcoes: (id: string) => void }) {
  const { selecao, editando, multi, conectando, tema, enquadrar, foco, passo } = useLoja(), teclado = useTeclado();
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

  // leva um tópico para a parte livre da tela, entre o cabeçalho e as barras de baixo
  const enquadrarCaixa = useCallback((b: { x: number; y: number; width: number; height: number }, zMin: number, zMax: number, sempre: boolean) => {
    const s = useLoja.getState(), el = document.querySelector(".react-flow")!.getBoundingClientRect(), v = rf.getViewport();
    const topo = s.passo !== null ? 16 : 76, baixo = s.passo !== null ? 90 : TOQUE && s.editando ? teclado + 130 : 190, h = Math.max(80, el.height - topo - baixo);
    const z = sempre ? Math.min(el.width / (b.width + 60), h / (b.height + 40), zMax) : Math.min(Math.max(v.zoom, zMin), zMax);
    const x = b.x * v.zoom + v.x, y = b.y * v.zoom + v.y;
    if (!sempre && z === v.zoom && x > 8 && y > topo && x + b.width * z < el.width - 8 && y + b.height * z < topo + h) return;
    void rf.setViewport({ zoom: z, x: el.width / 2 - (b.x + b.width / 2) * z, y: topo + h / 2 - (b.y + b.height / 2) * z }, { duration: semMovimento() ? 0 : 280 });
  }, [rf, teclado]);
  const trazer = useCallback((id: string, zMin = 0) => {
    const m = useLoja.getState().mapa, p = m?.vistas[vistaAtual(m)]?.pos, b = m && p?.[id] && limitesDoMapa(m, p, new Set([id]));
    if (b) enquadrarCaixa(b, zMin, 2.5, false);
  }, [enquadrarCaixa]);
  /** Ao tocar em um texto pequeno: chega perto mostrando também os subtópicos, se couberem na largura. */
  const chegarPerto = useCallback((id: string) => {
    const m = useLoja.getState().mapa, p = m?.vistas[vistaAtual(m)]?.pos;
    if (!m || !p || !usePrefs.getState().aproximar || rf.getZoom() >= 0.7) return trazer(id);
    const so = limitesDoMapa(m, p, new Set([id])), b = limitesDoMapa(m, p, new Set([id, ...(indice(m.nos).filhos.get(id) ?? []).map(n => n.id)]));
    if (!so || !b) return;
    const z = Math.min(0.95, (innerWidth - 28) / b.width);
    // muito alto ou largo para caber: fica só o tópico, no meio
    enquadrarCaixa(z >= 0.7 ? { x: b.x, width: b.width, y: so.y, height: so.height } : so, z >= 0.7 ? z : 0.95, 2.5, false);
  }, [rf, trazer, enquadrarCaixa]);
  useEffect(() => { if (TOQUE && editando && pronto) trazer(editando, 0.9); }, [editando, pos, pronto, trazer]);
  const ramo = useMemo(() => foco && mapa.nos.some(n => n.id === foco) ? new Set([foco, ...descendentes(mapa.nos, foco)]) : null, [foco, mapa.nos]);
  useEffect(() => {
    const b = ramo && pos && pronto && limitesDoMapa(mapa, pos, ramo);
    if (b) enquadrarCaixa(b, 0, 1.6, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ramo, pos, pronto, passo]);

  const cache = useRef(new Map<string, NoTopico>());
  const { nivel, cor, total } = indice(mapa.nos);
  const selec = useMemo(() => new Set(selecao), [selecao]);
  // no toque, só o tópico selecionado se move: deslizar sobre os outros anda pelo mapa, sem tirar nada do lugar
  const solto = (id: string, ed: boolean) => !ed && !conectando && !multi && editando !== id && (!TOQUE || selec.has(id));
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
      const sel = selec.has(n.id), ed = editando === n.id && !TOQUE, fora = !!ramo && !ramo.has(n.id), al = alvo === n.id || conectando === n.id, d = velho?.data;
      let node: NoTopico;
      if (d && d.no === n && d.medida === medida && d.cor === k && d.sel === sel && d.editando === ed && d.alvo === al && d.dentro === dentro && d.tema === tema && d.nivel === nv && d.fora === fora && velho!.draggable === solto(n.id, ed)) {
        node = velho!.position.x === p[0] && velho!.position.y === p[1] ? velho! : { ...velho!, position: { x: p[0], y: p[1] } };
      } else {
        const cx = { x: 0, y: 0, w: medida.w, h: medida.h };
        node = {
          id: n.id, type: "topico", position: { x: p[0], y: p[1] }, width: medida.w, height: medida.h, measured: { width: medida.w, height: medida.h }, zIndex: ed ? 10 : 1,
          ariaLabel: n.titulo, draggable: solto(n.id, ed),
          handles: LADOS.map(l => { const [x, y] = ponto(l, cx); return { id: l, type: "source" as const, position: POSICAO[l], x, y, width: 0.01, height: 0.01 }; }),
          data: { no: n, nivel: nv, cor: k, medida, sel, editando: ed, alvo: al, dentro, tema, fora, raio: nv === 0 ? 18 : vista === "fluxograma" && !dentro ? 22 : 12 },
        };
      }
      novo.set(n.id, node); saida.push(node);
    }
    cache.current = novo;
    return saida;
  }, [visiveis, mostradas, mapa, nivel, cor, total, selec, editando, alvo, conectando, multi, tema, vista, ramo]);

  const edges = useMemo(() => {
    if (!pos) return [];
    const T = TEMAS[tema], cx = new Map<string, { x: number; y: number; w: number; h: number }>(), saida: Edge[] = [];
    for (const n of visiveis) if (pos[n.id]) { const t = medir(n, nivel.get(n.id)!); cx.set(n.id, { x: pos[n.id][0], y: pos[n.id][1], w: t.w, h: t.h }); }
    for (const n of visiveis) {
      const a = n.pai && cx.get(n.pai), b = cx.get(n.id);
      if (!a || !b) continue;
      const t = tracado(layout, a, b, nivel.get(n.pai!)!), k = cor.get(n.id)!;
      saida.push({ id: "r:" + n.id, className: "galho", source: n.pai!, target: n.id, sourceHandle: t.de, targetHandle: t.para, type: t.reta ? "smoothstep" : "default", focusable: false, interactionWidth: 0, style: { stroke: k, strokeWidth: nivel.get(n.id) === 1 ? 3 : 1.8, opacity: ramo && !(ramo.has(n.id) && ramo.has(n.pai!)) ? 0.12 : 1 }, ...(layout === "fluxograma" ? { markerEnd: { type: "arrowclosed" as any, color: k } } : {}) });
    }
    for (const l of mapa.ligacoes) {
      const a = cx.get(l.de), b = cx.get(l.para);
      if (!a || !b) continue;
      const t = tracado("organico", a, b, 0);
      saida.push({ id: "l:" + l.id, source: l.de, target: l.para, sourceHandle: t.de, targetHandle: t.para, label: l.rotulo, interactionWidth: 28, zIndex: 0, focusable: false, style: { stroke: T.suave, strokeWidth: 1.8, strokeDasharray: "6 5", cursor: "pointer", opacity: ramo && !(ramo.has(l.de) && ramo.has(l.para)) ? 0.12 : 1 }, labelStyle: { fill: T.tinta, fontSize: 12 }, labelBgStyle: { fill: T.fundo }, markerEnd: { type: "arrowclosed" as any, color: T.suave } });
    }
    return saida;
  }, [visiveis, pos, layout, mapa.ligacoes, nivel, cor, tema, ramo]);

  const pegar: OnNodeDrag = (_, node) => {
    const base = mostradasRef.current[node.id];
    clearTimeout(segura.current.t);
    if (!base || segura.current.abriu) return;
    vibrar();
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
    if (em && em.id !== alvo) vibrar(15);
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

  const ultimoToque = useRef({ id: "", t: 0 }), espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const segura = useRef<{ t?: ReturnType<typeof setTimeout>; x: number; y: number; abriu: boolean; fim: number; dedo: number }>({ x: 0, y: 0, abriu: false, fim: 0, dedo: -1 });
  useEffect(() => () => { clearTimeout(espera.current); clearTimeout(segura.current.t); }, []);
  const soltarDedo = () => { clearTimeout(segura.current.t); segura.current.fim = Date.now(); };
  /** O clique que sobra depois de segurar o dedo não pode valer como toque. */
  const sobra = () => segura.current.abriu && Date.now() - segura.current.fim < 400;
  const tocar = (id: string, somar: boolean) => {
    if (conectando) { if (id !== conectando) vibrar(18); conectar(conectando, id); useLoja.setState({ conectando: null }); return selecionar([id]); }
    const agora = Date.now(), dois = ultimoToque.current.id === id && agora - ultimoToque.current.t < 380;
    ultimoToque.current = { id, t: agora };
    clearTimeout(espera.current);
    if (multi || somar) { vibrar(); return selecionar(selec.has(id) ? selecao.filter(i => i !== id) : [...selecao, id]); }
    if (dois) return editar(id);
    if (editando === id) return;
    vibrar();
    selecionar([id]);
    // espera passar o tempo do segundo toque para o tópico não sair debaixo do dedo
    if (TOQUE) espera.current = setTimeout(() => { const s = useLoja.getState(); if (s.editando || s.selecao[0] !== id || arrasto.current || document.querySelector("dialog[open]")) return; chegarPerto(id); }, 400);
  };
  /** Dedo não tem pontaria: um toque até 24 px ao lado vale para o tópico mais próximo. */
  const maisPerto = (cx: number, cy: number) => {
    const q = rf.screenToFlowPosition({ x: cx, y: cy }), z = rf.getZoom();
    let id = "", menor = 24;
    for (const n of visiveis) { const p = mostradasRef.current[n.id]; if (!p) continue; const m = medir(n, nivel.get(n.id)!), d = Math.hypot(Math.max(p[0] - q.x, 0, q.x - p[0] - m.w), Math.max(p[1] - q.y, 0, q.y - p[1] - m.h)) * z; if (d < menor) { menor = d; id = n.id; } }
    return id;
  };
  const so = selecao.length === 1 ? indice(mapa.nos).porId.get(selecao[0]) : undefined;
  const ladoBotoes = !so || !["horizontal", "radial", "organico"].includes(layout) ? Position.Bottom : so.pai && pos?.[so.id] && pos[so.pai] && pos[so.id][0] < pos[so.pai][0] ? Position.Left : Position.Right;
  return (
    <ReactFlow
      className={visiveis.length > 200 ? "rapido" : ""} nodes={nodes} edges={edges} nodeTypes={tiposNo} connectionMode={ConnectionMode.Loose}
      nodesConnectable={false} elementsSelectable={false} nodesFocusable={false} edgesFocusable={false} disableKeyboardA11y
      onlyRenderVisibleElements={visiveis.length > 120} minZoom={0.03} maxZoom={2.5} zoomOnDoubleClick={false} nodeDragThreshold={6} deleteKeyCode={null} attributionPosition="bottom-left" colorMode={tema === "escuro" ? "dark" : "light"}
      onInit={() => setPronto(true)} onNodeDragStart={pegar} onNodeDrag={mexer} onNodeDragStop={soltar}
      onNodeClick={(e, n) => {
        if (sobra()) return;
        if (n.id.startsWith("g:")) return abrirGrupo(n.id.slice(2));
        tocar(n.id, e.shiftKey || e.ctrlKey || e.metaKey);
      }}
      onPointerDownCapture={e => {
        const s = segura.current;
        clearTimeout(s.t);
        if (e.pointerType === "mouse") { s.abriu = false; s.dedo = -1; return; }
        if (!e.isPrimary) return; // segundo dedo: é pinça
        Object.assign(s, { x: e.clientX, y: e.clientY, abriu: false, dedo: e.pointerId });
        const alvoDedo = e.target as HTMLElement;
        if (conectando || multi || alvoDedo.closest("button")) return;
        const id = alvoDedo.closest<HTMLElement>(".react-flow__node-topico")?.dataset.id ?? (alvoDedo.closest(".react-flow__pane") ? maisPerto(e.clientX, e.clientY) : "");
        if (id) s.t = setTimeout(() => { s.abriu = true; s.fim = Date.now(); clearTimeout(espera.current); vibrar(25); selecionar([id]); abrirAcoes(id); }, 460);
      }}
      onPointerMoveCapture={e => { const s = segura.current; if (e.pointerId === s.dedo && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 9) clearTimeout(s.t); }}
      onPointerUpCapture={soltarDedo} onPointerCancelCapture={soltarDedo}
      onNodeContextMenu={(e, n) => { e.preventDefault(); if (segura.current.dedo === -1 && n.type === "topico" && editando !== n.id) { selecionar([n.id]); abrirAcoes(n.id); } }}
      onPaneContextMenu={e => { if (TOQUE) e.preventDefault(); }}
      onEdgeClick={(_, e) => e.id.startsWith("l:") && abrirLigacao(e.id.slice(2))}
      onPaneClick={e => {
        if (sobra()) return;
        const perto = TOQUE ? maisPerto(e.clientX, e.clientY) : "";
        if (perto) return tocar(perto, false);
        const agora = Date.now(), dois = ultimoToque.current.id === "fundo" && agora - ultimoToque.current.t < 380;
        ultimoToque.current = { id: "fundo", t: agora };
        useLoja.setState({ conectando: null });
        if (dois) { const q = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY }); criar(null, undefined, "", [Math.round(q.x - 40), Math.round(q.y - 20)]); } // dois toques no fundo: nó flutuante
        else if (!multi) selecionar([]);
      }}
    >
      {TOQUE && so && !multi && !conectando && !editando && passo === null && <BotoesDoTopico id={so.id} lado={ladoBotoes} dentro={total.get(so.id) ?? 0} recolhido={!!so.recolhido} cor={cor.get(so.id)!} />}
      <Background color={TEMAS[tema].ponto} gap={24} size={1.6} />
      {visiveis.length > 12 && <MiniMap className="max-lg:hidden!" pannable zoomable style={{ width: 170, height: 110 }} bgColor={TEMAS[tema].painel} maskColor={tema === "escuro" ? "rgb(11 17 32 / .6)" : "rgb(203 213 225 / .45)"} nodeColor={n => n.type === "grupo" ? "transparent" : (n.data as DadosNo).cor} />}
    </ReactFlow>
  );
}
