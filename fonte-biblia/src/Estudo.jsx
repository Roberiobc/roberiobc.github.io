// Estudo do versículo: texto · exegese lexical · referências · contexto histórico · nota teológica · mestres da Palavra · vozes da tradição · aplicação · anotação
import { useEffect, useState } from "react";
import { prefs } from "./estado.js";
import { ehAT, getBiblia, getEstudo, refTxt, sigla, versaoInfo, versoDe } from "./biblia.js";
import { semAcento } from "./texto.js";
import { abrirPainel, copiar, ir, lerEm } from "./nav.js";
import { Carregando, Vazio } from "./comum.jsx";
import { getCap, motivo } from "./online";
import { doOnline } from "./catalogo";
import { Credito } from "./Credito";
import Nota from "./Nota.jsx";
import { busca } from "./Buscar.jsx";
import { AplicacaoPratica, ComentarioCapitulo, ContextoHistorico, Referencias } from "./EstudoExtras";
import { CompararVerso } from "./Comparar.jsx";
import { SecaoMestres } from "./Mestres";
const IDIOMA = { "hebraico": ["he", "rtl"], "aramaico": ["arc", "rtl"], "grego koiné": ["grc", "ltr"] };
export function CartaoLex({ code, S, foco }) {
  const w = S[code]; if (!w) return null; const [lang, dir] = IDIOMA[w.l] || ["", "ltr"];
  return <div className={"lex" + (foco ? " foco" : "")} data-lex={code}><div className="orig" lang={lang} dir={dir}>{w.o}</div>
    <div className="meta"><b>{w.t}</b><i>({w.p})</i><span className="codigo">{code}</span></div><div className="cls">{w.c} · {w.l}</div><p>{w.m}</p>
    {w.k && w.k.length > 0 && <button className="btn ghost peq" onClick={() => { Object.assign(busca, { q: w.k[0], escopo: code[0] === "H" ? "at" : "nt", ver: prefs.versao, livro: null, tipoF: "" }); ir("buscar"); }}>Buscar na Bíblia (concordância)</button>}</div>;
}
function dispensacaoDe(D, b, c, v) { let cur = D[0]; for (const d of D) { const [db, dc, dv] = d.i; if (b > db || (b === db && (c > dc || (c === dc && v >= dv)))) cur = d; else break; } return cur; }
export default function Estudo({ b, c, v, ver, foco }) {
  const vid = ver || prefs.versao, ref = refTxt(b, c, v), chave = `${b}.${c}.${v}`, [d, set] = useState(null), [erro, setErro] = useState(false);
  useEffect(() => { Promise.all([getCap(vid, b, c), getEstudo()]).then(([bib, E]) => set({ bib, E })).catch(e => setErro(doOnline(vid) ? motivo(e) : "Não foi possível carregar os dados de estudo sem internet.")); }, []);
  useEffect(() => { if (d && foco) setTimeout(() => { const a = document.querySelector(`[data-lex="${foco}"]`); if (a) a.scrollIntoView({ block: "center" }); }, 80); }, [d]);
  if (erro) return <Vazio>{erro}</Vazio>;
  if (!d) return <Carregando t="Carregando estudo…" />;
  const { bib, E } = d, texto = versoDe(bib, b, c, v), nota = E.N[chave], disp = dispensacaoDe(E.D, b, c, v), diretos = nota ? nota.o : [], trad = E.T[chave] || [];
  const ps = [...new Set(semAcento(texto).match(/[a-z]+/g) || [])], sug = [];
  for (const [code, w] of Object.entries(E.S)) {
    if ((code[0] === "H") !== ehAT(b) || diretos.includes(code) || code === foco || !w.k.length) continue;
    if (w.k.some(k => ps.includes(k) || (k.length >= 5 && ps.some(p => p.startsWith(k))))) sug.push(code);
    if (sug.length >= 8) break;
  }
  return <>
    <section className="sec s-texto"><span className="etiqueta">Texto bíblico explícito</span><blockquote>{texto}</blockquote>
      <p className="fonte">{ref} · {versaoInfo(vid).nome} ({doOnline(vid) ? "online" : versaoInfo(vid).licenca.toLowerCase()})</p><Credito ids={[vid]} texto={bib.cred} />
      <div className="acoes"><button className="btn ghost peq" onClick={() => copiar(`${ref} (${sigla(vid)}) — ${texto}`, "Versículo copiado")}>Copiar versículo</button><button className="btn ghost peq" onClick={() => abrirPainel("Versões · " + ref, <CompararVerso {...{ b, c, v }} />)}>Comparar versões</button><button className="btn ghost peq" onClick={() => lerEm(b, c, v)}>Abrir capítulo</button></div></section>
    <ComentarioCapitulo C={E.C} b={b} c={c} />
    <section className="sec s-lex"><span className="etiqueta">Exegese lexical · línguas originais</span>
      <p className="suave" style={{ fontSize: ".84rem" }}>Formato do léxico de Strong (domínio público): termo original, transliteração, fonética em português, código, classe gramatical e significado literal. <b>RR</b> = som gutural (ח/χ); letras maiúsculas = sílaba tônica.</p>
      {foco && E.S[foco] && !diretos.includes(foco) && <><h3 className="sub">Palavra tocada</h3><CartaoLex code={foco} S={E.S} foco /></>}
      {nota ? <><h3 className="sub">Palavras do original neste versículo</h3>{nota.o.map(x => <CartaoLex key={x} code={x} S={E.S} foco={x === foco} />)}{nota.obs && <p className="suave" style={{ marginTop: 8 }}><b>Observação gramatical:</b> {nota.obs}</p>}</>
        : <p className="suave" style={{ marginTop: 8 }}><b>Estudo ainda não disponível</b> palavra por palavra neste versículo.{sug.length > 0 && " Veja abaixo termos-chave do léxico relacionados ao texto."}</p>}
      {sug.length > 0 && <details className="suger"><summary>Termos-chave relacionados ({sug.length}) — correspondência indicativa</summary><p className="suave" style={{ fontSize: ".8rem" }}>Sugestões por palavra em português; confirme no texto original antes de concluir.</p>{sug.map(x => <CartaoLex key={x} code={x} S={E.S} />)}</details>}
      <div className="acoes"><button className="btn ghost peq" onClick={abrirLexico}>Abrir léxico completo</button></div></section>
    <Referencias {...{ b, c, v }} ver={doOnline(vid) ? prefs.versao : vid} />
    <ContextoHistorico {...{ b, c, v, texto }} />
    <section className="sec s-teo"><span className="etiqueta">Nota teológica</span>
      <p className="aviso-teo">Isto é <b>interpretação</b>, não texto bíblico. Fontes de domínio público (Scofield, Darby, Bullinger). Outras tradições leem de modo diferente: confira sempre o texto.</p>
      <div className="disp"><h4>Dispensação neste trecho: {disp.nome}</h4><dl><dt>Responsabilidade</dt><dd>{disp.resp}</dd><dt>Falha</dt><dd>{disp.falha}</dd><dt>Juízo</dt><dd>{disp.juizo}</dd></dl>
        <p className="suave" style={{ fontSize: ".76rem", marginTop: 6 }}>Esquema clássico de sete dispensações (síntese). Os limites são aproximados.</p></div>
      {nota ? <div className="nota-teo"><div className="fonte">{nota.f}</div><p>{nota.n}</p></div> : <p className="suave" style={{ marginTop: 8 }}>Este versículo não tem nota própria nesta seção. {E.M && E.M.v[chave] ? "Veja abaixo a dos mestres da Palavra." : "Veja o comentário do capítulo, no começo do estudo."}</p>}</section>
    <SecaoMestres M={E.M} k={chave} />
    {trad.length > 0 && <section className="sec s-trad"><span className="etiqueta">Vozes da tradição · pais e mestres da Igreja</span>
      <p className="aviso-teo">Trechos de comentaristas antigos (séc. II–XI) de domínio público, com autor, obra e link da fonte. A tradução para o português é <b>livre e resumida</b> a partir do inglês; confira sempre a fonte. São leituras históricas, não texto bíblico.</p>
      {trad.map((e, i) => <blockquote className="trad" key={i}><p>{e.t}</p><footer><b>{e.a}</b>{e.y ? ` (c. ${e.y})` : ""} · <i>{e.o}</i> · <a href={e.u} target="_blank" rel="noopener">fonte ↗</a></footer></blockquote>)}</section>}
    <AplicacaoPratica k={chave} />
    <section className="sec s-minha"><span className="etiqueta">Minha anotação</span><Nota k={chave} simples ver={vid} /></section>
  </>;
}
function Lexico() {
  const [E, set] = useState(null), [q, setQ] = useState(""); useEffect(() => { getEstudo().then(set).catch(() => set(false)); }, []);
  if (E === false) return <Vazio>O léxico ainda não foi baixado. Conecte-se à internet.</Vazio>;
  if (!E) return <Carregando t="Abrindo o léxico…" />;
  const cs = Object.keys(E.S), s = semAcento(q).trim(), l = cs.filter(c => { const w = E.S[c]; return !s || semAcento([c, w.t, w.o, w.m, w.p, w.k.join(" ")].join(" ")).includes(s); }).slice(0, 60);
  return <><input className="busca-lex" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Código (H430, G26), transliteração ou palavra…" aria-label="Buscar no léxico" />
    {l.length ? l.map(c => <CartaoLex key={c} code={c} S={E.S} />) : <Vazio>Nada encontrado.</Vazio>}<p className="suave" style={{ fontSize: ".8rem" }}>{cs.length} termos-chave.</p></>;
}
export const abrirLexico = () => abrirPainel("Léxico (formato Strong)", <Lexico />);
