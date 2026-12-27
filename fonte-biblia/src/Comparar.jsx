import { Fragment, useEffect, useState } from "react";
import { prefs, salvarPrefs, useEstado } from "./estado.js";
import { VERS, getBiblia, refTxt, sigla, versaoInfo, versoDe, vizinho, META } from "./biblia.js";
import { ir, copiar, abrirPainel, aviso } from "./nav.js";
import { Carregando, Ic } from "./comum.jsx";
import { abrirSeletor } from "./Ler.jsx";
import { ONLINE } from "./catalogo";
import { getCap, motivo } from "./online";
import { Credito } from "./Credito";

export function CompararVerso({ b, c, v }) {        // um versículo em todas as versões
  const [T, set] = useState({}), [O, setO] = useState({});
  const pedir = x => { setO(a => ({ ...a, [x.id]: {} })); getCap(x.id, b, c).then(y => setO(a => ({ ...a, [x.id]: { t: versoDe(y, b, c, v) || "(sem este versículo)", ok: 1 } }))).catch(e => setO(a => ({ ...a, [x.id]: { t: motivo(e) } }))); };
  useEffect(() => { let vivo = true; VERS.forEach(x => getBiblia(x.id).then(bib => vivo && set(a => ({ ...a, [x.id]: versoDe(bib, b, c, v) || "(sem este versículo)" }))).catch(() => vivo && set(a => ({ ...a, [x.id]: null })))); return () => { vivo = false; }; }, [b, c, v]);
  return <>{VERS.map(x => <article className="res" key={x.id}><div className="ref"><b>{x.nome} ({x.sigla})</b>{T[x.id] && <button className="abrir-cap" onClick={() => copiar(`${refTxt(b, c, v)} (${x.sigla}) — ${T[x.id]}`, "Versículo copiado")}>Copiar</button>}</div>
    <p className="rt">{T[x.id] === undefined ? "…" : T[x.id] === null ? "Versão não baixada. Conecte-se à internet para ver." : T[x.id]}</p></article>)}
    <h3 className="sub">Versões online</h3>{ONLINE.some(x => !O[x.id]) && <><p className="suave peq">Toque para ver este versículo. Precisa de internet.</p><div className="chips">{ONLINE.filter(x => !O[x.id]).map(x => <button key={x.id} className="chip" aria-label={"Ver na " + x.nome} onClick={() => pedir(x)}>{x.sigla}</button>)}</div></>}
    {ONLINE.filter(x => O[x.id]).map(x => <article className="res" key={x.id}><div className="ref"><b>{x.nome} ({x.sigla})</b>{O[x.id].ok && <button className="abrir-cap" onClick={() => copiar(`${refTxt(b, c, v)} (${x.sigla}) — ${O[x.id].t}`, "Versículo copiado")}>Copiar</button>}</div><p className="rt protegido">{O[x.id].t || "…"}</p></article>)}
    <Credito ids={ONLINE.filter(x => O[x.id] && O[x.id].ok).map(x => x.id)} />
    <p className="suave peq">A divisão dos versículos pode variar um pouco entre as traduções.</p></>;
}
function Cartoes({ sel, T, b, c, total, uma, setUma }) {      // celular: uma versão por vez, trocando no mesmo versículo
  return <><div className="abas-ver" role="tablist" aria-label="Versão exibida">{sel.map(id => <button key={id} role="tab" aria-selected={id === uma} onClick={() => setUma(id)}><b>{sigla(id)}</b><small>{versaoInfo(id).nome}</small></button>)}</div>
    <div className="comp-cartao" role="tabpanel">{T[uma] === undefined ? <Carregando /> : T[uma] === null ? <p className="vazio">Texto indisponível agora. Conecte-se à internet para ver.</p> : Array.from({ length: total }, (_, i) => <button key={i} className="cv" onClick={() => abrirPainel("Versões · " + refTxt(b, c, i + 1), <CompararVerso b={b} c={c} v={i + 1} />)}><span><span className="n">{i + 1}</span>{versoDe(T[uma], b, c, i + 1) || "—"}</span></button>)}</div></>;
}
export default function Comparar() {
  useEstado();
  const { b, c } = prefs, [T0, set] = useState({}), [uma, setUma] = useState("");
  const cartoes = prefs.compModo ? prefs.compModo === "cartoes" : innerWidth < 600;
  let sel = (prefs.comparar || []).filter(id => [...VERS, ...ONLINE].some(v => v.id === id));
  if (sel.length < 2) sel = [prefs.versao, prefs.versao === "TB" ? "BLIVRE" : "TB"];
  const on = id => ONLINE.some(v => v.id === id), ch = id => on(id) ? `${id}.${b}.${c}` : id, T = Object.fromEntries(sel.map(id => [id, T0[ch(id)]]));     // online: guardado por capítulo
  useEffect(() => { sel.forEach(id => { const k = ch(id); getCap(id, b, c).then(bib => set(a => ({ ...a, [k]: bib }))).catch(() => set(a => ({ ...a, [k]: null }))); }); }, [sel.join(), sel.some(on) && b + "." + c]);
  const alternar = id => {
    const n = sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id];
    if (n.length < 2) return aviso("Deixe ao menos duas versões"); if (n.length > 4) return aviso("Até 4 versões por vez");
    prefs.comparar = n; salvarPrefs();
  };
  const passo = d => { const n = vizinho(b, c, d); if (n) { prefs.b = n[0]; prefs.c = n[1]; salvarPrefs(); scrollTo(0, 0); } };
  const total = Math.max(META[b][2][c - 1], ...sel.map(id => (T[id] && T[id][b] && T[id][b][c - 1] || []).length));
  return <section className="vista larga" aria-label="Comparar versões"><h2 className="t">Comparar versões</h2>
    <div className="barra-ler"><button className="seta" aria-label="Capítulo anterior" disabled={!vizinho(b, c, -1)} onClick={() => passo(-1)}><Ic n="esq" /></button>
      <button className="sel-livro" onClick={abrirSeletor}><span>{refTxt(b, c)}</span><small>▾</small></button>
      <button className="seta" aria-label="Próximo capítulo" disabled={!vizinho(b, c, 1)} onClick={() => passo(1)}><Ic n="dir" /></button></div>
    <div className="chips" role="group" aria-label="Versões comparadas">{[...VERS, ...ONLINE].map(v => <button key={v.id} className="chip" aria-pressed={sel.includes(v.id)} onClick={() => alternar(v.id)}>{v.sigla}{v.online && <small> online</small>}</button>)}</div>
    <div className="seg"><button aria-pressed={!cartoes} onClick={() => { prefs.compModo = "colunas"; salvarPrefs(); }}>Lado a lado</button><button aria-pressed={cartoes} onClick={() => { prefs.compModo = "cartoes"; salvarPrefs(); }}>Cartões</button></div>
    {cartoes ? <Cartoes {...{ sel, T, b, c, total, uma: sel.includes(uma) ? uma : sel[0], setUma }} /> : <div className="comp" style={{ "--n": sel.length }}>
      {sel.map(id => <div key={id} className="ch"><b>{sigla(id)}</b><small>{versaoInfo(id).nome}</small></div>)}
      {sel.every(id => T[id] === undefined) ? <div className="cheia"><Carregando /></div> : Array.from({ length: total }, (_, i) => <Fragment key={i}>{sel.map(id => <button key={id} className="cv" onClick={() => abrirPainel("Versões · " + refTxt(b, c, i + 1), <CompararVerso b={b} c={c} v={i + 1} />)}>
        <span><span className="n">{i + 1}</span>{T[id] === undefined ? "…" : T[id] === null ? "indisponível" : versoDe(T[id], b, c, i + 1) || "—"}</span></button>)}</Fragment>)}
    </div>}
    <Credito ids={sel} />
    <p className="suave peq">Cada coluna ou cartão é uma tradução inteira, sem mistura de textos. A divisão dos versículos pode variar um pouco entre elas.</p>
    <div className="acoes"><button className="btn ghost" onClick={() => ir("ler", { b, c })}>Voltar à leitura</button></div></section>;
}
