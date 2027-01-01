import { useState } from "react";
import { prefs, est, useEstado, ehFav, alternarFav } from "./estado.js";
import { META, nCaps, nomeLivro, refTxt, sigla, versiculoDoDia, versoDe } from "./biblia.js";
import { ir, lerEm } from "./nav.js";
import { abrirCartao } from "./CartaoVerso.jsx";
import { Ic, useBiblia, Convite } from "./comum.jsx";
import { lido, planoInfo, resumoPlano, diasDe, textoDia, inicioDe } from "./planos.js";
import { busca } from "./Buscar.jsx";

export default function Inicio() {
  useEstado();
  const { bib } = useBiblia(prefs.versao), [q, setQ] = useState("");
  const [b, c, v] = versiculoDoDia(), txt = bib ? versoDe(bib, b, c, v) : "", k = `${b}.${c}.${v}`;
  const id = est.plano.modo, P = planoInfo(id), R = resumoPlano(id), ativo = !!inicioDe(id), dia = R.hoje >= 0 ? diasDe(id)[R.hoje] : null;
  const cartao = b => { const tot = nCaps(b); let n = 0; for (let c = 1; c <= tot; c++) if (lido(b, c)) n++;
    return <button key={b} className={n === tot ? "ok" : ""} onClick={() => lerEm(b, 1)}><span>{nomeLivro(b)}</span><i>{n === tot ? "✓" : n ? n + "/" + tot : tot + " cap."}</i></button>; };
  return <section className="vista" aria-label="Início">
    <article className="do-dia"><small>Versículo do dia</small><blockquote>{txt || "…"}</blockquote><p>{refTxt(b, c, v)} <span>{sigla(prefs.versao)}</span></p>
      <div><button onClick={() => lerEm(b, c, v)}>Ler no contexto</button><button aria-pressed={ehFav(k)} onClick={() => alternarFav(k)}>{ehFav(k) ? "★ Favorito" : "☆ Favoritar"}</button><button disabled={!txt} onClick={() => abrirCartao(b, c, v, txt, prefs.versao)}>Compartilhar</button></div></article>
    <form className="busca-inicio" role="search" onSubmit={e => { e.preventDefault(); busca.q = q; busca.livro = null; busca.tipoF = ""; ir("buscar"); }}>
      <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Palavra, frase ou referência" aria-label="Pesquisar na Bíblia" enterKeyHint="search" /><button className="btn" aria-label="Pesquisar"><Ic n="lupa" /></button></form>
    <div className="atalhos">
      <button className="atalho cont" onClick={() => lerEm(prefs.b, prefs.c)}><Ic n="livro" /><small>Continuar leitura</small><b>{refTxt(prefs.b, prefs.c)}</b></button>
      <button className="atalho harp" onClick={() => ir("harpa")}><Ic n="harpa" /><small>Harpa Cristã</small><b>640 hinos</b></button>
      <button className="atalho" onClick={() => ir("estudos", { aba: "dicionario" })}><Ic n="dic" /><small>De A a Z</small><b>Dicionário da Bíblia</b></button>
      <button className="atalho" onClick={() => ir("estudos", { aba: "lugares" })}><Ic n="mapa" /><small>Lugares e viagens</small><b>Mapas bíblicos</b></button>
      <button className="atalho" onClick={() => ir("estudos", { aba: "arqueologia" })}><Ic n="vaso" /><small>Descobertas e fotos</small><b>Arqueologia</b></button>
      <button className="atalho" onClick={() => ir("estudos")}><Ic n="estudo" /><small>Estudos bíblicos</small><b>Assuntos e mais</b></button>
    </div>
    <button className="plano-inicio" onClick={() => ir("plano")}>
      <span className="anel mini" style={{ "--p": R.pct }}><span>{R.pct}%</span></span>
      <span className="t"><small>{ativo ? "Plano de leitura atual" : "Comece um plano de leitura"}</small><b>{P.curto}</b><small>{dia ? `Dia ${R.hoje + 1} de ${R.n}: ${dia.tema ? dia.tema + " · " : ""}${textoDia(dia)}` : "Plano concluído 🏆"}</small></span><Ic n="dir" /></button>
    <h3 className="sub">Antigo Testamento · 39 livros</h3><div className="grade-livros">{META.slice(0, 39).map((_, i) => cartao(i))}</div>
    <h3 className="sub">Novo Testamento · 27 livros</h3><div className="grade-livros">{META.slice(39).map((_, i) => cartao(i + 39))}</div>
    <Convite />
  </section>;
}
