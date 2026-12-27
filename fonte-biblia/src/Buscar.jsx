import { useEffect, useRef, useState } from "react";
import { prefs } from "./estado.js";
import { VERS, abrevLivro, getBiblia, nomeLivro, partes, refDigitada, refTxt, sigla, versoDe } from "./biblia.js";
import { equivalentesDe, palavras } from "./texto.js";
import { lerEm } from "./nav.js";
import { Carregando, fmt, Vazio } from "./comum.jsx";
import { abrirEstudo } from "./Ler.jsx";
import { SugestaoAssunto } from "./Estudos";
import Worker from "./busca.worker.js?worker";

export const busca = { q: "", escopo: "todos", inteira: false, livro: null, ver: "*", tipoF: "", limite: 50 };
const TIPOS = { l: ["Literal", "O texto traz exatamente o que você digitou"], e: ["Equivalência", "Outra palavra para o mesmo termo (Senhor/Jeová) ou grafia antiga"], a: ["Aproximado", "As palavras principais aparecem juntas, ou a digitação foi corrigida"] };
let w = null, seq = 0, ouvir = null;
function pesquisar(cb) {
  if (!w) { w = new Worker(); w.onmessage = e => ouvir && ouvir(e.data); w.onerror = () => ouvir && ouvir({ n: seq, erro: true }); }
  const n = ++seq; ouvir = d => { if (d.n === n) cb(d); };
  const ids = busca.ver === "*" ? [prefs.versao, ...VERS.map(v => v.id).filter(i => i !== prefs.versao)] : [busca.ver];
  w.postMessage({ n, q: busca.q, escopo: busca.escopo, inteira: busca.inteira, livro: busca.livro, tipoF: busca.tipoF, limite: busca.limite, vers: ids.map(id => ({ id, urls: partes(id).map(u => new URL(u, document.baseURI).href) })) });
}
function Realce({ t, m }) { const out = []; let u = 0; m.forEach(([a, b], i) => { if (a < u) return; out.push(t.slice(u, a), <mark key={i}>{t.slice(a, b)}</mark>); u = b; }); out.push(t.slice(u)); return out; }

export default function Buscar() {
  const [q, setQ] = useState(busca.q), [R, setR] = useState(null), [, forca] = useState(0), [ref, setRef] = useState(null), t = useRef(), ini = useRef(true);
  const rodar = () => {
    const rf = refDigitada(busca.q); setRef(null);
    if (rf) { const id = busca.ver === "*" ? prefs.versao : busca.ver; setR(null); seq++; const x = seq; getBiblia(id).then(bib => x === seq && setRef({ rf, id, txt: rf[2] ? versoDe(bib, ...rf) : "" })).catch(() => x === seq && setRef({ rf, id, txt: "" })); return; }
    if (palavras(busca.q).map(p => p.w).join("").length < 2) { seq++; setR(null); return; }
    setR(a => a ? { ...a, pendente: true } : { pendente: true }); pesquisar(setR);
  };
  const mudar = (o, limpar = true) => { Object.assign(busca, limpar ? { limite: 50 } : {}, o); forca(x => x + 1); rodar(); };
  useEffect(() => { if (ini.current) { ini.current = false; busca.limite = 50; rodar(); return; } clearTimeout(t.current); t.current = setTimeout(() => mudar({ q, livro: null, tipoF: "" }), 260); return () => clearTimeout(t.current); }, [q]);
  const eq = [...new Set(palavras(q).flatMap(p => equivalentesDe(p.w)))].slice(0, 6);
  let ultimo = "";
  return <section className="vista" aria-label="Pesquisa">
    <div className="campo-busca"><div className="linha"><input type="search" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === "Enter") e.target.blur(); }} placeholder="Palavra, frase ou referência: Salmos 23:1" autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search" aria-label="Pesquisar na Bíblia" /></div>
      <div className="opcoes">
        <select className="chip" aria-label="Onde pesquisar" value={busca.escopo} onChange={e => mudar({ escopo: e.target.value, livro: null })}><option value="todos">AT e NT</option><option value="at">Antigo Testamento</option><option value="nt">Novo Testamento</option></select>
        <select className="chip" aria-label="Versão da pesquisa" value={busca.ver} onChange={e => mudar({ ver: e.target.value })}><option value="*">{VERS.length} versões</option>{VERS.map(v => <option key={v.id} value={v.id}>{v.sigla} · {v.nome}</option>)}</select>
        <button className="chip" aria-label="Só a palavra inteira" aria-pressed={busca.inteira} onClick={() => mudar({ inteira: !busca.inteira })}>Inteira</button></div></div>
    {!ref && <SugestaoAssunto q={q} />}
    {ref ? <><p className="resumo">Referência: <b>{refTxt(...ref.rf)}</b></p><article className="res"><div className="ref"><button className="link" onClick={() => lerEm(...ref.rf)}>{refTxt(...ref.rf)}</button><span className="vt">{sigla(ref.id)}</span><button className="abrir-cap" onClick={() => lerEm(...ref.rf)}>Abrir {ref.rf[2] ? "versículo" : "capítulo"} ›</button></div>{ref.txt && <p className="rt" onClick={() => abrirEstudo(...ref.rf, ref.id)}>{ref.txt}</p>}</article></>
      : !R ? <div className="ajuda-busca"><p>Pesquisa sem internet, sem depender de acento nem de maiúscula, em uma ou em todas as versões.</p>
        <div className="chips">{["O Senhor é meu pastor", "amor", "justific", "João 3:16", "caridade"].map(x => <button key={x} className="chip" onClick={() => setQ(x)}>{x}</button>)}</div>
        <dl>{Object.entries(TIPOS).map(([k, [n, d]]) => <div key={k}><dt><span className={"tp " + k}>{n}</span></dt><dd>{d}.</dd></div>)}</dl></div>
      : R.erro ? <Vazio>A pesquisa não abriu neste navegador. Feche e abra o app de novo.</Vazio>
      : !R.itens ? <Carregando t="Preparando a pesquisa…" />
      : !R.total ? (R.pendente ? <Carregando t="Pesquisando nas versões…" /> : !R.feitas ? <Vazio>As versões ainda não foram baixadas e você está sem internet.</Vazio> : <Vazio>Nenhum resultado para <b>{q}</b>. Tente menos palavras ou só o começo da palavra.</Vazio>)
      : <>
        <p className="resumo" role="status"><b>{fmt(R.total)}</b> {R.total === 1 ? "versículo" : "versículos"} <span className="suave">em {R.feitas} {R.feitas === 1 ? "versão" : "versões"}{R.pendente ? " · pesquisando nas demais…" : ""}</span></p>
        {R.corrigido && <p className="corr">Não achei “{q}”. Mostrando <b>{R.corrigido}</b>.</p>}
        {eq.length > 0 && R.tipos.e > 0 && <p className="suave peq">Equivalências consideradas: {eq.join(", ")}.</p>}
        {R.falhas.length > 0 && !R.pendente && <p className="suave peq">Fora desta pesquisa, por não estarem baixadas: {R.falhas.map(sigla).join(", ")}.</p>}
        <div className="chips" role="group" aria-label="Filtrar por tipo de resultado"><button className="chip" aria-pressed={!busca.tipoF} onClick={() => mudar({ tipoF: "", livro: null })}>Todos <b>{fmt(R.total)}</b></button>
          {Object.entries(TIPOS).map(([k, [n, d]]) => R.tipos[k] > 0 && <button key={k} className="chip" title={d} aria-pressed={busca.tipoF === k} onClick={() => mudar({ tipoF: k, livro: null })}>{n} <b>{fmt(R.tipos[k])}</b></button>)}</div>
        <div className="livros-chips" aria-label="Filtrar por livro"><button className="chip" aria-pressed={busca.livro === null} onClick={() => mudar({ livro: null })}>Todos os livros</button>{R.porLivro.map((n, b) => n > 0 && <button key={b} className="chip" aria-pressed={busca.livro === b} onClick={() => mudar({ livro: b })}>{abrevLivro(b)} <b>{fmt(n)}</b></button>)}</div>
        {R.itens.map(e => { const g = e.tipo + e.b, novo = g !== ultimo; ultimo = g; return <div key={e.b + "." + e.c + "." + e.v}>
          {novo && <div className="grupo-livro"><span>{nomeLivro(e.b)}</span><span className={"tp " + e.tipo}>{TIPOS[e.tipo][0]}</span></div>}
          <article className="res"><div className="ref"><button className="link" onClick={() => lerEm(e.b, e.c, e.v)}>{refTxt(e.b, e.c, e.v)}</button><span className="vt">{sigla(e.id)}</span>{e.q > 1 && <span className="qtd">{e.q}×</span>}<button className="abrir-cap" onClick={() => lerEm(e.b, e.c, e.v)}>Abrir ›</button></div>
            <p className="rt" onClick={() => abrirEstudo(e.b, e.c, e.v, e.id)}><Realce t={e.txt} m={e.m} /></p>{e.alt && <p className="alt"><span className="vt">{sigla(e.alt.id)}</span> <Realce t={e.alt.txt} m={e.alt.m} /> <span className="tp e">Equivalência</span></p>}{e.tambem.length > 0 && <p className="tambem">Também em: {e.tambem.map(sigla).join(", ")}</p>}</article></div>; })}
        {R.filtrados > R.itens.length && <div style={{ textAlign: "center", margin: "12px 0" }}><button className="btn" onClick={() => mudar({ limite: busca.limite + 50 }, false)}>Mostrar mais ({fmt(R.filtrados - R.itens.length)} restantes)</button></div>}
      </>}
  </section>;
}
