import { useEffect, useRef, useState } from "react";
import { prefs, est, salvarPrefs, useEstado, registrarHistorico, ehFav, alternarFav, corDe, pintar } from "./estado.js";
import { META, VERS, getBiblia, getEstudo, marcarPalavras, nCaps, nomeLivro, refTxt, sigla, versaoInfo, versoDe, vizinho } from "./biblia.js";
import { abrirPainel, aviso, avisarMedalhas, copiar, compartilhar, ir, lerEm } from "./nav.js";
import { Carregando, CORES, Ic, useBiblia, Vazio } from "./comum.jsx";
import { lido, marcarCapitulo } from "./planos.js";
import Estudo from "./Estudo.jsx";
import Nota from "./Nota.jsx";
import { CompararVerso } from "./Comparar.jsx";

export const abrirEstudo = (b, c, v, ver, foco) => abrirPainel("Estudo · " + refTxt(b, c, v), <Estudo {...{ b, c, v, ver, foco }} />);
export async function trocarVersao(id) {
  prefs.versao = id; salvarPrefs();
  try { await getBiblia(id); } catch (_) { aviso("Sem internet: esta versão ainda não foi baixada."); }
}
export function EscolherVersao() {
  useEstado();
  return <div className="lista-op">{VERS.map(v => <button key={v.id} className={"op" + (v.id === prefs.versao ? " sel" : "")} aria-pressed={v.id === prefs.versao} onClick={() => { trocarVersao(v.id); history.back(); }}>
    <span className="t"><b>{v.nome} ({v.sigla})</b><small>{v.ano} · {v.licenca}. {v.obs}</small></span>{v.id === prefs.versao && <span className="selo ok">em uso</span>}</button>)}
    <button className="btn ghost" onClick={() => ir("comparar")}><Ic n="colunas" />Comparar versões lado a lado</button></div>;
}
function Seletor() {
  const [b, setB] = useState(prefs.b), [c, setC] = useState(0); useEstado();
  const caixa = useRef(); useEffect(() => { const p = document.getElementById("painelCorpo"); if (p) p.scrollTop = 0; }, [b, c]);
  if (b === null) {
    const bt = i => { const tot = nCaps(i); let n = 0; for (let k = 1; k <= tot; k++) if (lido(i, k)) n++; return <button key={i} className={n === tot ? "ok" : ""} onClick={() => setB(i)}>{nomeLivro(i)}<i>{n === tot ? "✓" : tot}</i></button>; };
    return <div ref={caixa}><h3 className="sub">Antigo Testamento</h3><div className="grade-livros">{META.slice(0, 39).map((_, i) => bt(i))}</div><h3 className="sub">Novo Testamento</h3><div className="grade-livros">{META.slice(39).map((_, i) => bt(i + 39))}</div></div>;
  }
  if (!c) return <><button className="btn ghost peq" onClick={() => setB(null)}>← Livros</button><h3 className="sub">{nomeLivro(b)} — escolha o capítulo</h3>
    <div className="grade-caps">{META[b][2].map((_, i) => <button key={i} className={(lido(b, i + 1) ? "lido " : "") + (b === prefs.b && i + 1 === prefs.c ? "atual" : "")} onClick={() => setC(i + 1)}>{i + 1}</button>)}</div></>;
  return <><button className="btn ghost peq" onClick={() => setC(0)}>← Capítulos</button><h3 className="sub">{refTxt(b, c)} — escolha o versículo</h3>
    <div className="acoes" style={{ marginBottom: 10 }}><button className="btn ouro" onClick={() => lerEm(b, c)}>Ler o capítulo inteiro</button></div>
    <div className="grade-caps">{Array.from({ length: META[b][2][c - 1] }, (_, i) => <button key={i} onClick={() => lerEm(b, c, i + 1)}>{i + 1}</button>)}</div></>;
}
export const abrirSeletor = () => abrirPainel("Livro, capítulo e versículo", <Seletor />);

export default function Ler({ op, seq }) {
  useEstado();
  if (!META[prefs.b] || prefs.c < 1 || prefs.c > nCaps(prefs.b)) { prefs.b = 0; prefs.c = 1; }
  const { b, c, versao } = prefs, { bib, erro } = useBiblia(versao), [E, setE] = useState(null), [menu, setMenu] = useState(0), [alvo, setAlvo] = useState(0);
  const [outra, setOutra] = useState(null), [slicer, setSlicer] = useState(false), pedido = useRef(0);   // outra = {v, id, t}: só este versículo em outra versão, enquanto estiver selecionado
  const toque = useRef([0, 0]), art = useRef();
  useEffect(() => { getEstudo().then(setE).catch(() => {}); }, []);
  useEffect(() => { setMenu(0); if (bib) registrarHistorico(b, c); }, [b, c, !!bib]);
  useEffect(() => {
    if (!bib || !op.v) return; setAlvo(op.v);
    const t1 = setTimeout(() => { const p = art.current && art.current.querySelector(`[data-v="${op.v}"]`); if (p) p.scrollIntoView({ block: "center" }); }, 60), t2 = setTimeout(() => setAlvo(0), 4500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [!!bib, seq]);
  useEffect(() => { const f = e => { if (!e.target.closest(".v")) setMenu(0); }; document.addEventListener("click", f); return () => document.removeEventListener("click", f); }, []);
  useEffect(() => { pedido.current++; setOutra(null); setSlicer(false); }, [menu, b, c, versao]);   // saiu do versículo: volta à versão principal
  const verEm = async (v, id) => {
    const n = ++pedido.current;
    if (id === versao) { setOutra(null); return; }
    try { const x = await getBiblia(id); if (n === pedido.current) setOutra({ v, id, t: versoDe(x, b, c, v) }); }
    catch (_) { if (n === pedido.current) aviso("Sem internet: esta versão ainda não foi baixada."); }
  };
  const passo = d => { const n = vizinho(b, c, d); if (n) lerEm(n[0], n[1]); }, ant = vizinho(b, c, -1), prox = vizinho(b, c, 1), feito = lido(b, c);
  const citar = (v, t, id) => `${refTxt(b, c, v)} (${sigla(id)}) — ${t}`;
  const cab = <div className="barra-ler">
    <button className="seta" aria-label="Capítulo anterior" disabled={!ant} onClick={() => passo(-1)}><Ic n="esq" /></button>
    <button className="sel-livro" aria-label="Escolher livro e capítulo" onClick={abrirSeletor}><span>{refTxt(b, c)}</span><small>▾</small></button>
    <button className="sel-versao" aria-label={"Trocar versão. Atual: " + versaoInfo(versao).nome} onClick={() => abrirPainel("Versão da Bíblia", <EscolherVersao />)}>{sigla(versao)}<small>▾</small></button>
    <button className="seta" aria-label="Próximo capítulo" disabled={!prox} onClick={() => passo(1)}><Ic n="dir" /></button></div>;
  if (erro) return <section className="vista">{cab}<Vazio>Esta versão ainda não foi baixada e você está sem internet. Toque na sigla acima e escolha outra, ou conecte-se para baixar.</Vazio></section>;
  if (!bib) return <section className="vista">{cab}<Carregando /></section>;
  const tocar = e => {
    const v = +(e.target.closest(".v") || { dataset: {} }).dataset.v, ws = e.target.closest(".ws"); if (!v || e.target.closest(".menu-v")) return;
    if (ws) { setMenu(0); abrirEstudo(b, c, v, outra && outra.v === v ? outra.id : undefined, ws.dataset.code); return; }
    if (e.type === "click" && String(getSelection()).length > 0) return;
    setMenu(menu === v ? 0 : v);
  };
  return <section className="vista" aria-label="Leitura">{cab}
    <article className="texto" ref={art} lang="pt-BR" onClick={tocar} onKeyDown={e => { if ((e.key === "Enter" || e.key === " ") && !e.target.closest(".menu-v") && e.target.closest(".v")) { e.preventDefault(); tocar(e); } }}
      onTouchStart={e => { toque.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
      onTouchEnd={e => { const dx = e.changedTouches[0].clientX - toque.current[0], dy = e.changedTouches[0].clientY - toque.current[1]; if (Math.abs(dx) > 90 && Math.abs(dy) < 50) passo(dx < 0 ? 1 : -1); }}>
      <h2 className="cap-titulo">{refTxt(b, c)} <small>{versaoInfo(versao).nome}</small></h2>
      {((bib[b] && bib[b][c - 1]) || []).map((base, i) => {
        if (!base) return null;
        const v = i + 1, k = `${b}.${c}.${v}`, alt = menu === v && outra && outra.v === v ? outra : null, vid = alt && alt.t ? alt.id : versao, t = alt && alt.t ? alt.t : base;
        const m = marcarPalavras(t, b, c, v, E), temEstudo = m.estudo || (alt && marcarPalavras(base, b, c, v, E).estudo), cor = corDe(k);
        return <div key={k} className={"v" + (m.estudo ? "" : " sem-estudo") + (m.soNota ? " so-nota" : "") + (est.notas[k] ? " tem-nota" : "") + (cor ? " cor-" + cor : "") + (menu === v || alvo === v ? " sel" : "") + (alvo === v ? " pisca" : "")} data-v={v} tabIndex={0} role="button" aria-label={`Versículo ${v}: ${t} Toque para abrir as opções.`}>
          <span className="n">{v}{ehFav(k) && <b className="fav">★</b>}</span>{alt && <b className="tag-ver">{sigla(alt.id)}</b>}{alt && !alt.t ? <i>Esta tradução não traz este versículo separado.</i> : m.partes.map((p, j) => typeof p === "string" ? p : <span key={j} className="ws" role="link" tabIndex={0} data-code={p.code}>{p.w}</span>)}
          {menu === v && <div className="menu-v" role="group" aria-label={"Opções do versículo " + v}>
            <div className="cores">{CORES.map(([id, n]) => <button key={id} className={"bola cor-" + id} aria-label={"Marcar em " + n} aria-pressed={cor === id} onClick={() => pintar(k, id)} />)}{cor && <button className="bola nada" aria-label="Tirar a cor" onClick={() => pintar(k, cor)}>✕</button>}</div>
            <button onClick={() => aviso(alternarFav(k) ? "Adicionado aos favoritos" : "Removido dos favoritos")}>{ehFav(k) ? "★ Favorito" : "☆ Favoritar"}</button>
            <button onClick={() => abrirPainel("Anotação · " + refTxt(b, c, v), <Nota k={k} texto={t} />)}>Anotar</button>
            <button onClick={() => abrirPainel("Versões · " + refTxt(b, c, v), <CompararVerso {...{ b, c, v }} />)}>Comparar</button>
            <button onClick={() => copiar(citar(v, t, vid), "Versículo copiado")}>Copiar</button>
            <button onClick={() => compartilhar(refTxt(b, c, v), citar(v, t, vid))}>Compartilhar</button>
            <div className="par-est">{temEstudo ? <button className="est" onClick={() => abrirEstudo(b, c, v, m.estudo ? vid : versao)}>Abrir estudo</button> : <small className="sem-txt">Sem estudo neste versículo</small>}
            <button className="ver-em" aria-expanded={slicer} onClick={() => setSlicer(!slicer)}>{alt ? "Lendo em " + sigla(alt.id) : "Ler em outra versão"} <small>{slicer ? "▴" : "▾"}</small></button></div>
            {slicer && <div className="slicer" role="group" aria-label={"Ler só o versículo " + v + " em outra versão"}>{VERS.map(x => { const on = x.id === (alt ? alt.id : versao); return <button key={x.id} aria-pressed={on} onClick={() => verEm(v, x.id)}><b>{x.sigla}</b><small>{x.id === versao ? "Sua versão principal" : x.nome}</small></button>; })}</div>}
          </div>}
        </div>;
      })}
    </article>
    <p className="dica-toque">Toque em um versículo para as opções · palavras sublinhadas abrem o original · deslize para mudar de capítulo</p>
    <div className="rodape-cap"><button className={"btn" + (feito ? " lido-ok" : "")} onClick={() => avisarMedalhas(marcarCapitulo(b, c, !feito))}>{feito ? "✓ Capítulo lido" : "Marcar capítulo como lido"}</button>
      <button className="btn ghost" onClick={() => ir("comparar")}><Ic n="colunas" />Comparar versões</button>
      {prox && <button className="btn ghost" onClick={() => passo(1)}>Próximo capítulo →</button>}</div>
  </section>;
}
