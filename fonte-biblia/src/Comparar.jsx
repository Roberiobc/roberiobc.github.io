import { Fragment, useEffect, useState } from "react";
import { prefs, salvarPrefs, useEstado } from "./estado.js";
import { VERS, getBiblia, refTxt, sigla, versaoInfo, versoDe, vizinho, META } from "./biblia.js";
import { ir, copiar, abrirPainel, aviso } from "./nav.js";
import { Carregando, Ic } from "./comum.jsx";
import { abrirSeletor } from "./Ler.jsx";

export function CompararVerso({ b, c, v }) {        // um versículo em todas as versões
  const [T, set] = useState({});
  useEffect(() => { let vivo = true; VERS.forEach(x => getBiblia(x.id).then(bib => vivo && set(a => ({ ...a, [x.id]: versoDe(bib, b, c, v) || "(sem este versículo)" }))).catch(() => vivo && set(a => ({ ...a, [x.id]: null })))); return () => { vivo = false; }; }, [b, c, v]);
  return <>{VERS.map(x => <article className="res" key={x.id}><div className="ref"><b>{x.nome} ({x.sigla})</b>{T[x.id] && <button className="abrir-cap" onClick={() => copiar(`${refTxt(b, c, v)} (${x.sigla}) — ${T[x.id]}`, "Versículo copiado")}>Copiar</button>}</div>
    <p className="rt">{T[x.id] === undefined ? "…" : T[x.id] === null ? "Versão não baixada. Conecte-se à internet para ver." : T[x.id]}</p></article>)}
    <p className="suave peq">A divisão dos versículos pode variar um pouco entre as traduções.</p></>;
}
function Cartoes({ sel, T, b, c, total, uma, setUma }) {      // celular: uma versão por vez, trocando no mesmo versículo
  return <><div className="abas-ver" role="tablist" aria-label="Versão exibida">{sel.map(id => <button key={id} role="tab" aria-selected={id === uma} onClick={() => setUma(id)}><b>{sigla(id)}</b><small>{versaoInfo(id).nome}</small></button>)}</div>
    <div className="comp-cartao" role="tabpanel">{T[uma] === undefined ? <Carregando /> : T[uma] === null ? <p className="vazio">Versão não baixada. Conecte-se à internet para ver.</p> : Array.from({ length: total }, (_, i) => <button key={i} className="cv" onClick={() => abrirPainel("Versões · " + refTxt(b, c, i + 1), <CompararVerso b={b} c={c} v={i + 1} />)}><span><span className="n">{i + 1}</span>{versoDe(T[uma], b, c, i + 1) || "—"}</span></button>)}</div></>;
}
export default function Comparar() {
  useEstado();
  const { b, c } = prefs, [T, set] = useState({}), [uma, setUma] = useState("");
  const cartoes = prefs.compModo ? prefs.compModo === "cartoes" : innerWidth < 600;
  let sel = (prefs.comparar || []).filter(id => VERS.some(v => v.id === id));
  if (sel.length < 2) sel = [prefs.versao, prefs.versao === "TB" ? "BLIVRE" : "TB"];
  useEffect(() => { sel.forEach(id => getBiblia(id).then(bib => set(a => ({ ...a, [id]: bib }))).catch(() => set(a => ({ ...a, [id]: null })))); }, [sel.join()]);
  const alternar = id => {
    const n = sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id];
    if (n.length < 2) return aviso("Deixe ao menos duas versões"); if (n.length > 4) return aviso("Até 4 versões por vez");
    prefs.comparar = n; salvarPrefs();
  };
  const passo = d => { const n = vizinho(b, c, d); if (n) { prefs.b = n[0]; prefs.c = n[1]; salvarPrefs(); scrollTo(0, 0); } };
  const total = Math.max(META[b][2][c - 1], ...sel.map(id => (T[id] && T[id][b][c - 1] || []).length));
  return <section className="vista larga" aria-label="Comparar versões"><h2 className="t">Comparar versões</h2>
    <div className="barra-ler"><button className="seta" aria-label="Capítulo anterior" disabled={!vizinho(b, c, -1)} onClick={() => passo(-1)}><Ic n="esq" /></button>
      <button className="sel-livro" onClick={abrirSeletor}><span>{refTxt(b, c)}</span><small>▾</small></button>
      <button className="seta" aria-label="Próximo capítulo" disabled={!vizinho(b, c, 1)} onClick={() => passo(1)}><Ic n="dir" /></button></div>
    <div className="chips" role="group" aria-label="Versões comparadas">{VERS.map(v => <button key={v.id} className="chip" aria-pressed={sel.includes(v.id)} onClick={() => alternar(v.id)}>{v.sigla}</button>)}</div>
    <div className="seg"><button aria-pressed={!cartoes} onClick={() => { prefs.compModo = "colunas"; salvarPrefs(); }}>Lado a lado</button><button aria-pressed={cartoes} onClick={() => { prefs.compModo = "cartoes"; salvarPrefs(); }}>Cartões</button></div>
    {cartoes ? <Cartoes {...{ sel, T, b, c, total, uma: sel.includes(uma) ? uma : sel[0], setUma }} /> : <div className="comp" style={{ "--n": sel.length }}>
      {sel.map(id => <div key={id} className="ch"><b>{sigla(id)}</b><small>{versaoInfo(id).nome}</small></div>)}
      {sel.every(id => T[id] === undefined) ? <div className="cheia"><Carregando /></div> : Array.from({ length: total }, (_, i) => <Fragment key={i}>{sel.map(id => <button key={id} className="cv" onClick={() => abrirPainel("Versões · " + refTxt(b, c, i + 1), <CompararVerso b={b} c={c} v={i + 1} />)}>
        <span><span className="n">{i + 1}</span>{T[id] === undefined ? "…" : T[id] === null ? "não baixada" : versoDe(T[id], b, c, i + 1) || "—"}</span></button>)}</Fragment>)}
    </div>}
    <p className="suave peq">Cada coluna ou cartão é uma tradução inteira, sem mistura de textos. A divisão dos versículos pode variar um pouco entre elas.</p>
    <div className="acoes"><button className="btn ghost" onClick={() => ir("ler", { b, c })}>Voltar à leitura</button></div></section>;
}
