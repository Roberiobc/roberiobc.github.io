import { useEffect, useState } from "react";
import { est, ehFavHino, alternarFavHino, registrarHino, useEstado } from "./estado.js";
import { buscarHinos, getHarpa, hino, importarPacote, letraTexto, salvarLetra } from "./harpa.js";
import { abrirPainel, aviso, compartilhar, fecharPainel, ir } from "./nav.js";
import { Carregando, Vazio } from "./comum.jsx";
const f = { q: "", cat: "", letra: false, fav: false, rec: false, lim: 80 };

function Editar({ n, feito }) {
  const h = hino(n), [t, set] = useState(h.meu ? letraTexto(h) : "");
  return <><p className="suave">A letra fica só neste aparelho e no seu backup. Separe as estrofes com uma linha em branco e comece o coro com a palavra <b>Coro</b>.</p>
    <textarea className="minha-nota" rows={12} value={t} onChange={e => set(e.target.value)} aria-label="Letra do hino" placeholder={"1ª estrofe\n...\n\nCoro:\n..."} />
    <div className="acoes"><button className="btn ouro" onClick={async () => { try { await salvarLetra(n, t); aviso(t.trim() ? "Letra salva" : "Letra removida"); feito(); } catch (_) { aviso("Não foi possível salvar neste aparelho"); } }}>Salvar letra</button></div></>;
}
function Hino({ n0 }) {
  useEstado();
  const [n, setN] = useState(n0), [ed, setEd] = useState(false), h = hino(n), fav = ehFavHino(n);
  useEffect(() => { registrarHino(n); }, [n]);
  const vai = d => { setEd(false); setN(n + d); const p = document.getElementById("painelCorpo"); if (p) p.scrollTop = 0; };
  return <><div className="hino-cab"><span className="num">{n}</span><div><h3>{h.t}</h3><small>{h.c}</small></div></div>
    <div className="acoes"><button className="btn ghost peq" aria-pressed={fav} onClick={() => alternarFavHino(n)}>{fav ? "★ Favorito" : "☆ Favoritar"}</button>
      {h.e && <button className="btn ghost peq" onClick={() => ir("apresentar", { tipo: "h", n })}>Apresentar</button>}
      {h.e && !h.meu && <button className="btn ghost peq" onClick={() => compartilhar(`Harpa Cristã ${n} — ${h.t}`, `Harpa Cristã ${n} — ${h.t}\n\n${letraTexto(h)}`)}>Compartilhar</button>}
      {(!h.e || h.meu) && !ed && <button className="btn ghost peq" onClick={() => setEd(true)}>{h.meu ? "Editar letra" : "Adicionar letra"}</button>}</div>
    {ed ? <Editar n={n} feito={() => setEd(false)} /> : h.e ? <div className="letra">{h.e.map((e, i) => <div key={i}><p><b className="n">{i + 1}</b>{e.map((x, j) => <span key={j}>{x}</span>)}</p>{h.r && i === 0 && <p className="coro"><b>Coro</b>{h.r.map((x, j) => <span key={j}>{x}</span>)}</p>}</div>)}
      <footer>{h.meu ? (h.a || "Letra acrescentada por você, salva só neste aparelho.") : <>Letra em português: {h.a}. Domínio público.</>}</footer></div>
      : <div className="sem-letra"><b>Letra ainda não disponível</b><p>Este hino está no índice, mas a letra tem direitos autorais ou autoria sem confirmação. Ela entra quando houver autorização. Se você tem a sua Harpa em mãos, pode acrescentar a letra para uso pessoal.</p></div>}
    <div className="hino-nav"><button className="btn ghost peq" disabled={n === 1} onClick={() => vai(-1)}>← Anterior</button><button className="btn ghost peq" disabled={n === 640} onClick={() => vai(1)}>Próximo →</button></div></>;
}
export const abrirHino = n => abrirPainel("Harpa Cristã", <Hino n0={n} />);

function Importar({ feito }) {
  const ler = async e => { const a = e.target.files[0]; if (!a) return; try { const n = await importarPacote(JSON.parse(await a.text())); aviso(n + (n === 1 ? " hino incluído" : " hinos incluídos")); feito(); fecharPainel(); } catch (_) { aviso("Arquivo inválido. Confira o formato abaixo."); } };
  return <><p>Para igrejas ou editoras que têm autorização para distribuir as letras. O pacote é um arquivo JSON e fica salvo neste aparelho.</p>
    <label className="btn ouro arq">Escolher arquivo<input type="file" accept="application/json,.json" onChange={ler} /></label>
    <h3 className="sub">Formato</h3><pre className="cod">{`{"hinos":[
  {"n": 1,
   "e": [["verso 1","verso 2"], ["..."]],
   "r": ["verso do coro"],
   "a": "Autor e autorização"}
]}`}</pre></>;
}
export default function Harpa() {
  useEstado();
  const [H, set] = useState(null), [, forca] = useState(0), up = (o, lim = 80) => { Object.assign(f, o, { lim }); forca(x => x + 1); };
  useEffect(() => { getHarpa().then(set).catch(() => set(false)); }, []);
  if (H === false) return <section className="vista"><Vazio>A Harpa ainda não foi baixada. Abra esta tela uma vez com internet.</Vazio></section>;
  if (!H) return <section className="vista"><Carregando t="Abrindo a Harpa…" /></section>;
  const { lista: achados, aprox } = buscarHinos(f.q, f.cat, f.letra, f.fav && ehFavHino);
  const pos = new Map(est.histH.map((h, i) => [h.n, i])), lista = f.rec ? achados.filter(h => pos.has(h.n)).sort((a, b) => pos.get(a.n) - pos.get(b.n)) : achados;
  return <section className="vista" aria-label="Harpa Cristã">
    <div className="campo-busca"><div className="linha"><input type="search" value={f.q} onChange={e => up({ q: e.target.value })} placeholder="Número, título ou palavra" aria-label="Pesquisar hino" enterKeyHint="search" /></div>
      <div className="opcoes"><select className="chip" aria-label="Categoria" value={f.cat} onChange={e => up({ cat: e.target.value })}><option value="">Todos os temas</option>{H.categorias.map(c => <option key={c}>{c}</option>)}</select>
        <button className="chip" aria-pressed={f.fav} onClick={() => up({ fav: !f.fav })}>★ Favoritos</button><button className="chip" aria-pressed={f.letra} onClick={() => up({ letra: !f.letra })}>Com letra</button><button className="chip" aria-pressed={f.rec} onClick={() => up({ rec: !f.rec })}>Recentes</button></div></div>
    <p className="resumo">{lista.length} {lista.length === 1 ? "hino" : "hinos"}{aprox && <span className="suave"> parecidos com o que você digitou</span>}</p>
    {!lista.length && <Vazio>{f.rec ? "Os hinos que você abrir aparecem aqui." : f.fav ? "Nenhum favorito aqui. Abra um hino e toque em Favoritar." : "Nenhum hino encontrado."}</Vazio>}
    <div className="hinos">{lista.slice(0, f.lim).map(h => <button key={h.n} onClick={() => abrirHino(h.n)}><span className="num">{h.n}</span><span className="t"><b>{h.t}</b><small>{h.c}</small></span>{ehFavHino(h.n) && <i>★</i>}{hino(h.n).e && <span className="selo ok">letra</span>}</button>)}</div>
    {lista.length > f.lim && <div style={{ textAlign: "center", margin: 12 }}><button className="btn" onClick={() => up({}, f.lim + 120)}>Mostrar mais ({lista.length - f.lim})</button></div>}
    <div className="cartao" style={{ marginTop: 16 }}><b>Sobre as letras</b><p className="suave">O índice traz os 640 hinos. As letras incluídas são só as que têm domínio público confirmado ({H.hinos.filter(h => h.e).length}). As demais dependem de autorização. Os temas são uma classificação do app, feita pelo título.</p>
      <div className="acoes"><button className="btn ghost peq" onClick={() => abrirPainel("Incluir letras autorizadas", <Importar feito={() => forca(x => x + 1)} />)}>Incluir letras autorizadas</button></div></div>
  </section>;
}
