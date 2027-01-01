// Central de estudos: assuntos, dicionário, personagens, lugares com mapa, cronologia, costumes e livros da Bíblia.
import { useEffect, useState } from "react";
import { prefs } from "./estado.js";
import { getBiblia, META, nomeLivro, sigla, versoDe } from "./biblia.js";
import { abrirPainel, ir, lerEm } from "./nav.js";
import { Carregando, Ic, Vazio } from "./comum.jsx";
import { semAcento } from "./texto.js";
import { filtrar, getEnciclopedia } from "./enciclopedia";
import MapaBiblico, { Foto } from "./MapaBiblico";
import { lerRef, textoRef } from "./EstudoExtras";
import { abrirLexico } from "./Estudo.jsx";
import type { Enciclopedia, Peca, Ref, Verbete } from "./tipos";
const ABAS = [["assuntos", "Assuntos"], ["dicionario", "Dicionário"], ["pessoas", "Personagens"], ["lugares", "Mapas"], ["arqueologia", "Arqueologia"], ["cronologia", "Cronologia"], ["costumes", "Costumes"], ["livros", "Livros da Bíblia"], ["estante", "Leituras"]] as const;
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
export default function Estudos({ op }: { op: { aba?: Aba; q?: string } }) {
  const [letra, setLetra] = useState(""), [rota, setRota] = useState("");
  const [E, set] = useState<Enciclopedia | null | false>(null), [aba, setAba] = useState<Aba>(op.aba || "assuntos"), [q, setQ] = useState(op.q || ""), [sel, setSel] = useState(op.aba === "lugares" ? op.q || "" : "");
  useEffect(() => { getEnciclopedia().then(set).catch(() => set(false)); }, []);
  if (E === false) return <section className="vista"><Vazio>Os estudos ainda não foram baixados. Abra esta tela uma vez com internet.</Vazio></section>;
  if (!E) return <section className="vista"><Carregando t="Abrindo os estudos…" /></section>;
  const troca = (a: Aba) => { setAba(a); setQ(""); setSel(""); setLetra(""); setRota(""); };
  const itens: Verbete[] = aba === "assuntos" || aba === "livros" || aba === "estante" ? [] : filtrar(E[aba], q).filter(x => !letra || aba !== "dicionario" || semAcento(x.n)[0] === letra);
  const letras = [...new Set(E.dicionario.map(x => semAcento(x.n)[0] as string))].sort();
  const ls = E.livros.map((l, b) => ({ ...l, b, n: nomeLivro(b) as string })), livros = filtrar(ls, q), assuntos = filtrar(E.assuntos.map(a => ({ ...a, t: "" })), q);
  const tocar = (n: string) => { setQ(""); setSel(n); setTimeout(() => document.querySelector(".verb.sel")?.scrollIntoView({ block: "center", behavior: "smooth" }), 60); };
  return <section className="vista" aria-label="Estudos bíblicos"><h2 className="t">Estudos bíblicos</h2>
    <div className="abas-est" role="group" aria-label="Seções">{ABAS.map(([k, t]) => <button key={k} className="chip" aria-pressed={aba === k} onClick={() => troca(k)}>{t}</button>)}<button className="chip" onClick={abrirLexico}>Léxico</button></div>
    {aba !== "estante" && <input className="busca-lex" type="search" value={q} onChange={e => { setQ(e.target.value); setLetra(""); }} placeholder={"Procurar em " + ABAS.find(a => a[0] === aba)![1].toLowerCase()} aria-label="Procurar nos estudos" />}
    {aba === "dicionario" && <><div className="letras" role="group" aria-label="Letra inicial"><button aria-pressed={!letra} onClick={() => setLetra("")}>Tudo</button>{letras.map(l => <button key={l} aria-pressed={letra === l} onClick={() => { setLetra(l); setQ(""); }}>{l.toUpperCase()}</button>)}</div><p className="suave peq">{itens.length} {itens.length === 1 ? "verbete" : "verbetes"}</p></>}
    {aba === "arqueologia" && <p className="suave">A arqueologia ilustra o mundo da Bíblia e confirma nomes, lugares e costumes. Ela não prova nem substitui a fé. As peças discutidas trazem um aviso.</p>}
    {aba === "estante" && <><p className="suave">Obras em português recomendadas para se aprofundar. Estão protegidas por direitos autorais: por isso o app só as indica, sem copiar o texto. Confira a edição e a disponibilidade na editora.</p>{E.estante.map(x => <article className="verb" key={x.n}><h3>{x.n}</h3><p>{x.t}</p><ul className="obras">{x.o.map(o => <li key={o}>{o}</li>)}</ul><p className="suave peq">{x.e}</p></article>)}</>}
    {aba === "assuntos" && (assuntos.length ? <div className="grade-ass">{assuntos.map(a => <button key={a.n} onClick={() => abrirAssunto(a)}><b>{a.n}</b><small>{a.r.length} passagens</small></button>)}</div> : <Vazio>Nenhum assunto com esse nome. <button className="link" onClick={() => ir("buscar")}>Pesquisar na Bíblia</button></Vazio>)}
    {aba === "lugares" && <MapaBiblico ls={E.lugares} rotas={E.rotas} rota={rota} setRota={r => { setRota(r); setSel(""); }} sel={sel} tocar={tocar} />}
    {aba === "livros" && livros.map(l => <article className="verb" key={l.b}><h3>{l.n}</h3><dl className="ctx"><dt>Tema</dt><dd>{l.m}</dd><dt>Autor</dt><dd>{l.a}</dd><dt>Época</dt><dd>{l.d}</dd><dt>Cenário</dt><dd>{l.t}</dd><dt>Capítulos</dt><dd>{META[l.b][2].length}</dd></dl><button className="btn ghost peq" onClick={() => lerEm(l.b, 1)}>Ler {l.n}</button></article>)}
    {aba === "lugares" && <h3 className="sub">Lugares da Bíblia</h3>}
    {aba !== "assuntos" && aba !== "livros" && aba !== "estante" && (itens.length ? itens.map(x => <article key={x.n + (x.d || "")} className={"verb" + (sel === x.n ? " sel" : "")}>{x.d && <span className="data">{x.d}</span>}<h3>{x.n}</h3>{x.f && <Foto f={x.f} alt={x.n} />}{aba === "arqueologia" && (x as Peca).deb && <p className="debate">⚠ Interpretação ou autenticidade em debate</p>}<p>{x.t}</p>{aba === "arqueologia" && <dl className="ctx"><dt>Achado</dt><dd>{(x as Peca).a}</dd><dt>Onde está</dt><dd>{(x as Peca).o}</dd></dl>}<Refs r={x.r} />{aba === "lugares" && <button className="link" onClick={() => { setRota(""); setSel(x.n); document.querySelector(".mapa")?.scrollIntoView({ block: "center", behavior: "smooth" }); }}>Ver no mapa</button>}</article>) : <Vazio>Estudo ainda não disponível para “{q}”.</Vazio>)}
    {aba !== "estante" && <p className="suave peq">Sínteses editoriais do app, escritas com apoio de IA a partir das passagens citadas. Confira sempre no texto bíblico.</p>}</section>;
}
