// Central de estudos: assuntos, dicionário, personagens, lugares com mapa, cronologia, costumes e livros da Bíblia.
import { useEffect, useMemo, useState } from "react";
import { prefs } from "./estado.js";
import { getBiblia, META, nomeLivro, sigla, versoDe } from "./biblia.js";
import { abrirPainel, ir, lerEm } from "./nav.js";
import { Carregando, Ic, Vazio } from "./comum.jsx";
import { semAcento } from "./texto.js";
import { filtrar, getEnciclopedia, getMapa, type Mapa } from "./enciclopedia";
import { lerRef, textoRef } from "./EstudoExtras";
import { abrirLexico } from "./Estudo.jsx";
import type { Enciclopedia, Ref, Verbete } from "./tipos";
const ABAS = [["assuntos", "Assuntos"], ["dicionario", "Dicionário"], ["pessoas", "Personagens"], ["lugares", "Lugares e mapa"], ["cronologia", "Cronologia"], ["costumes", "Costumes"], ["livros", "Livros da Bíblia"]] as const;
type Aba = typeof ABAS[number][0];
const Refs = ({ r }: { r: Ref[] }) => <div className="chips">{r.map(x => <button key={x.join()} className="chip" onClick={() => lerRef(x)}>{textoRef(x)}</button>)}</div>;
function Assunto({ r }: { r: Ref[] }) {
  const [bib, set] = useState<string[][][] | null>(null); useEffect(() => { getBiblia(prefs.versao).then(set).catch(() => {}); }, []);
  return <><p className="suave">Seleção temática feita pelo app, com o texto da {sigla(prefs.versao)}. Não é o resultado de uma pesquisa por palavra: leia cada passagem no contexto.</p>
    {r.map(x => <article className="res" key={x.join()}><div className="ref"><button className="link" onClick={() => lerRef(x)}>{textoRef(x)}</button></div><p className="rt" onClick={() => lerRef(x)}>{bib ? Array.from({ length: (x[3] || x[2]) - x[2] + 1 }, (_, i) => versoDe(bib, x[0], x[1], x[2] + i)).join(" ") : "…"}</p></article>)}</>;
}
export const abrirAssunto = (a: { n: string; r: Ref[] }) => abrirPainel("Assunto · " + a.n, <Assunto r={a.r} />, undefined);
export function SugestaoAssunto({ q }: { q: string }) {
  const [E, set] = useState<Enciclopedia | null>(null); useEffect(() => { getEnciclopedia().then(set).catch(() => {}); }, []);
  const s = semAcento(q).trim(); if (!E || s.length < 2) return null;
  const l = E.assuntos.filter(a => (" " + semAcento(a.n)).includes(" " + s)).slice(0, 4); if (!l.length) return null;
  return <div className="chips sug-ass"><span className="suave peq">Por assunto (seleção do app):</span>{l.map(a => <button key={a.n} className="chip" onClick={() => abrirAssunto(a)}><Ic n="estudo" />{a.n}</button>)}</div>;
}
const PRINCIPAIS = ["Jerusalém", "Belém", "Nazaré", "Mar da Galileia", "Cafarnaum", "Mar Morto", "Éfeso", "Antioquia da Síria", "Ur dos caldeus", "Roma"], peso = (n: string) => { const i = PRINCIPAIS.indexOf(n); return i < 0 ? 99 : i; };
const caminho = (l: number[]) => { let d = ""; for (let i = 0; i < l.length; i += 2) d += (i ? "L" : "M") + l[i] + " " + -l[i + 1]; return d + "Z"; };
function MapaBiblico({ ls, sel, tocar }: { ls: Verbete[]; sel: string; tocar: (n: string) => void }) {
  const [M, set] = useState<Record<"mundo" | "israel", Mapa> | null | false>(null), [zona, setZona] = useState<"israel" | "mundo">("israel");
  useEffect(() => { getMapa().then(set).catch(() => set(false)); }, []);
  const m = M ? M[zona] : null, cabe = (l: Verbete, z: Mapa) => !!l.g && l.g[0] > z.cx[0] && l.g[0] < z.cx[2] && l.g[1] > z.cx[1] && l.g[1] < z.cx[3];
  useEffect(() => { const l = ls.find(x => x.n === sel); if (l && M) setZona(cabe(l, M.israel) ? "israel" : "mundo"); }, [sel, !!M]);
  const pts = useMemo(() => {       // rótulos: só entram os que não se sobrepõem; o selecionado sempre aparece
    if (!m) return []; const e = (m.cx[2] - m.cx[0]) / 100, usados: number[][] = [], pontos: number[][] = [];
    const v = ls.filter(l => cabe(l, m) && (zona === "israel" || l.n === "Jerusalém" || l.n === sel || !cabe(l, (M as Record<"israel", Mapa>).israel)));
    v.forEach(l => pontos.push([l.g![0] - .7 * e, -l.g![1] - .7 * e, l.g![0] + .7 * e, -l.g![1] + .7 * e]));
    return [...v].sort((a, b) => +(b.n === sel) - +(a.n === sel) || peso(a.n) - peso(b.n)).map(l => {
      const [x, y] = [l.g![0], -l.g![1]], w = l.n.length * 1.65 * e, h = 3.3 * e, lados = [[x + 1.6 * e, y + 1.1 * e, 0], [x - 1.6 * e - w, y + 1.1 * e, 1], [x - w / 2, y - 1.8 * e, 2], [x - w / 2, y + 4 * e, 2]];
      const livre = (obst: number[][]) => lados.find(([a, b]) => a > m.cx[0] && a + w < m.cx[2] && !obst.some(u => a < u[2] && a + w > u[0] && b - h < u[3] && b > u[1])), c = livre([...usados, ...pontos]) || (l.n === sel || peso(l.n) < 99 ? livre(usados) : undefined);
      if (c) usados.push([c[0], c[1] - h, c[0] + w, c[1]]); return { l, x, y, e, c };
    });
  }, [m, sel, ls]);
  if (M === false) return <p className="suave">O mapa ainda não foi baixado. Conecte-se à internet uma vez.</p>;
  if (!m) return <Carregando t="Abrindo o mapa…" />;
  const [x0, y0, x1, y1] = m.cx, e = (x1 - x0) / 100;
  return <><div className="seg"><button aria-pressed={zona === "israel"} onClick={() => setZona("israel")}>Terra de Israel</button><button aria-pressed={zona === "mundo"} onClick={() => setZona("mundo")}>Mundo bíblico</button></div>
    <svg className="mapa" viewBox={`${x0} ${-y1} ${x1 - x0} ${y1 - y0}`} role="group" aria-label={"Mapa: " + (zona === "israel" ? "terra de Israel" : "mundo bíblico")} style={{ "--e1": e * .15, "--e2": e * .25, "--e3": e * .7, maxWidth: `calc(78vh * ${(x1 - x0) / (y1 - y0)})` } as React.CSSProperties}>
      <rect className="mar" x={x0} y={-y1} width={x1 - x0} height={y1 - y0} />{m.terra.map((p, i) => <path key={i} className="terra" d={caminho(p)} />)}{m.lagos.map((p, i) => <path key={i} className="mar" d={caminho(p)} />)}
      {pts.map(({ l, x, y, c }) => <g key={l.n} className={"pt" + (l.n === sel ? " sel" : "")} role="button" tabIndex={0} aria-label={l.n} onClick={() => tocar(l.n)} onKeyDown={ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); tocar(l.n); } }}>
        <circle cx={x} cy={y} r={e * 2.4} fill="transparent" /><circle className="bol" cx={x} cy={y} r={e * (l.n === sel ? 1.2 : .8)} /></g>)}
      {pts.map(({ l, x, c, e }) => <g key={"t" + l.n} className={"pt" + (l.n === sel ? " sel" : "")} aria-hidden="true" onClick={() => tocar(l.n)}>{c && <text x={c[2] === 0 ? c[0] : c[2] === 1 ? x - 1.6 * e : x} y={c[1]} textAnchor={c[2] === 0 ? "start" : c[2] === 1 ? "end" : "middle"} fontSize={e * 2.75}>{l.n}</text>}</g>)}
    </svg><p className="suave peq">Contorno atual do litoral. Alguns locais são debatidos entre os estudiosos. Fontes em Configurações → Sobre e licenças.</p></>;
}
export default function Estudos({ op }: { op: { aba?: Aba; q?: string } }) {
  const [E, set] = useState<Enciclopedia | null | false>(null), [aba, setAba] = useState<Aba>(op.aba || "assuntos"), [q, setQ] = useState(op.q || ""), [sel, setSel] = useState(op.aba === "lugares" ? op.q || "" : "");
  useEffect(() => { getEnciclopedia().then(set).catch(() => set(false)); }, []);
  if (E === false) return <section className="vista"><Vazio>Os estudos ainda não foram baixados. Abra esta tela uma vez com internet.</Vazio></section>;
  if (!E) return <section className="vista"><Carregando t="Abrindo os estudos…" /></section>;
  const troca = (a: Aba) => { setAba(a); setQ(""); setSel(""); };
  const itens: Verbete[] = aba === "assuntos" || aba === "livros" ? [] : filtrar(E[aba], q);
  const ls = E.livros.map((l, b) => ({ ...l, b, n: nomeLivro(b) as string })), livros = filtrar(ls, q), assuntos = filtrar(E.assuntos.map(a => ({ ...a, t: "" })), q);
  const tocar = (n: string) => { setQ(""); setSel(n); setTimeout(() => document.querySelector(".verb.sel")?.scrollIntoView({ block: "center", behavior: "smooth" }), 60); };
  return <section className="vista" aria-label="Estudos bíblicos"><h2 className="t">Estudos bíblicos</h2>
    <div className="abas-est" role="group" aria-label="Seções">{ABAS.map(([k, t]) => <button key={k} className="chip" aria-pressed={aba === k} onClick={() => troca(k)}>{t}</button>)}<button className="chip" onClick={abrirLexico}>Léxico</button></div>
    <input className="busca-lex" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={"Procurar em " + ABAS.find(a => a[0] === aba)![1].toLowerCase()} aria-label="Procurar nos estudos" />
    {aba === "assuntos" && (assuntos.length ? <div className="grade-ass">{assuntos.map(a => <button key={a.n} onClick={() => abrirAssunto(a)}><b>{a.n}</b><small>{a.r.length} passagens</small></button>)}</div> : <Vazio>Nenhum assunto com esse nome. <button className="link" onClick={() => ir("buscar")}>Pesquisar na Bíblia</button></Vazio>)}
    {aba === "lugares" && <MapaBiblico ls={E.lugares} sel={sel} tocar={tocar} />}
    {aba === "livros" && livros.map(l => <article className="verb" key={l.b}><h3>{l.n}</h3><dl className="ctx"><dt>Tema</dt><dd>{l.m}</dd><dt>Autor</dt><dd>{l.a}</dd><dt>Época</dt><dd>{l.d}</dd><dt>Cenário</dt><dd>{l.t}</dd><dt>Capítulos</dt><dd>{META[l.b][2].length}</dd></dl><button className="btn ghost peq" onClick={() => lerEm(l.b, 1)}>Ler {l.n}</button></article>)}
    {aba !== "assuntos" && aba !== "livros" && (itens.length ? itens.map(x => <article key={x.n + (x.d || "")} className={"verb" + (sel === x.n ? " sel" : "")}>{x.d && <span className="data">{x.d}</span>}<h3>{x.n}</h3><p>{x.t}</p><Refs r={x.r} />{aba === "lugares" && <button className="link" onClick={() => { setSel(x.n); document.querySelector(".mapa")?.scrollIntoView({ block: "center", behavior: "smooth" }); }}>Ver no mapa</button>}</article>) : <Vazio>Estudo ainda não disponível para “{q}”.</Vazio>)}
    <p className="suave peq">Sínteses editoriais do app, escritas a partir das passagens citadas. Confira sempre no texto bíblico.</p></section>;
}
