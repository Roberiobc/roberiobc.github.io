import { useCallback, useEffect, useRef, useState } from "react";
import { prefs, est, salvarPrefs, useEstado, registrarHistorico, ehFav, alternarFav, corDe, pintar } from "./estado.js";
import { META, VERS, getBiblia, getEstudo, marcarPalavras, nCaps, nomeLivro, refTxt, sigla, versaoInfo, versoDe, vizinho } from "./biblia.js";
import { abrirPainel, aviso, avisarMedalhas, copiar, ir, lerEm } from "./nav.js";
import { Carregando, CORES, Ic, useBiblia, Vazio } from "./comum.jsx";
import { lido, marcarCapitulo } from "./planos.js";
import Estudo from "./Estudo.jsx";
import Nota from "./Nota.jsx";
import { CompararVerso } from "./Comparar.jsx";
import { falar, parar, temVoz, useVoz } from "./voz";
import { doOnline, ONLINE } from "./catalogo";
import { getCap, motivo } from "./online";
import { Credito } from "./Credito";
import { abrirCartao } from "./CartaoVerso.jsx";
import { Chamada, mostrarRodape, Rodape, SobreCapitulo, versosComNota } from "./Mestres";

export const abrirEstudo = (b, c, v, ver, foco) => abrirPainel("Estudo · " + refTxt(b, c, v), <Estudo {...{ b, c, v, ver, foco }} />);
export async function trocarVersao(id) {
  if (doOnline(id)) { prefs.online = id; salvarPrefs(); return; }       // a versão baixada continua valendo no resto do app (pesquisa, início, favoritos)
  prefs.online = ""; prefs.versao = id; salvarPrefs();
  try { await getBiblia(id); } catch (_) { aviso("Sem internet: esta versão ainda não foi baixada."); }
}
export function EscolherVersao() {
  useEstado();
  const uso = prefs.online || prefs.versao, op = v => <button key={v.id} className={"op" + (v.id === uso ? " sel" : "")} aria-pressed={v.id === uso} onClick={() => { trocarVersao(v.id); history.back(); }}>
    <span className="t"><b>{v.nome} ({v.sigla})</b><small>{v.ano ? v.ano + " · " : ""}{v.licenca}. {v.obs}</small></span>{v.id === uso && <span className="selo ok">em uso</span>}</button>;
  return <div className="lista-op"><h3 className="sub">Funcionam sem internet</h3>{VERS.map(op)}<h3 className="sub">Precisam de internet</h3>{ONLINE.map(op)}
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

// ----- leitura em voz alta: um versículo por vez, com o texto da versão que está na tela -----
async function ouvir(b, c, v = 1, trocar = false) {
  try {
    const id = prefs.online || prefs.versao, on = doOnline(id); if (on && !on.voz) return aviso("A editora desta versão não autoriza a leitura em voz alta.");
    const bib = await getCap(id, b, c), vs = (bib[b] && bib[b][c - 1]) || [], fila = vs.map((t, i) => ({ id: `${b}.${c}.${i + 1}`, t })).filter(x => x.t);
    if (trocar) lerEm(b, c);
    const fim = () => { const n = !on && prefs.continua && vizinho(b, c, 1); if (n) ouvir(n[0], n[1], 1, true); return !!n; };
    if (!falar(refTxt(b, c) + " · " + sigla(id), fila, Math.max(0, fila.findIndex(x => x.id === `${b}.${c}.${v}`)), fim, !!on)) aviso(on ? "Esta versão só pode ser lida com uma voz instalada no próprio aparelho." : "Este navegador não tem leitura em voz alta.");
  } catch (e) { parar(); aviso(doOnline(prefs.online) ? motivo(e) : "Sem internet: esta versão ainda não foi baixada."); }
}
const podeOuvir = id => temVoz() && (!doOnline(id) || doOnline(id).voz);
// Capítulos das versões online: chegam um a um. Nas demais, a Bíblia inteira já está no aparelho.
function useTexto(versao, caps) {
  const on = !!doOnline(versao), local = useBiblia(on ? prefs.versao : versao), [s, set] = useState({ id: "", bib: [] }), [vez, setVez] = useState(0);
  useEffect(() => {
    if (!on) return; let vivo = true;
    caps.forEach(([b, c], i) => getCap(versao, b, c).then(x => vivo && set(a => { const bib = a.id === versao ? [...a.bib] : []; bib[b] = [...(bib[b] || [])]; bib[b][c - 1] = x[b][c - 1]; return { id: versao, bib, cred: x.cred }; })).catch(e => vivo && !i && set({ id: versao, bib: [], erro: motivo(e), em: b + "." + c })));
    return () => { vivo = false; };
  }, [on, versao, caps.map(x => x.join(".")).join(), vez]);
  if (!on) return local;
  const [b, c] = caps[0], tem = s.id === versao && s.bib[b] && s.bib[b][c - 1];
  return tem ? { bib: s.bib, cred: s.cred } : s.id === versao && s.em === b + "." + c ? { erro: s.erro, denovo: () => { set({ id: "", bib: [] }); setVez(x => x + 1); } } : {};
}
// Um capítulo com as opções por versículo. outra = {v, id, t}: só aquele versículo em outra versão, enquanto estiver selecionado
function Capitulo({ b, c, bib, versao, E, v0 = 0, seq, continuo, aoVer }) {
  const [menu, setMenu] = useState(0), [alvo, setAlvo] = useState(0), [outra, setOutra] = useState(null), [slicer, setSlicer] = useState(false), pedido = useRef(0), art = useRef(), fala = useVoz();
  const lendo = fala.ligada && fala.fila[fala.i] ? fala.fila[fala.i].id : "", feito = lido(b, c);
  useEffect(() => { setMenu(0); }, [b, c]);
  useEffect(() => {
    if (!v0) return; setAlvo(v0);
    const t1 = setTimeout(() => { const p = art.current && art.current.querySelector(`[data-v="${v0}"]`); if (p) p.scrollIntoView({ block: "center" }); }, 60), t2 = setTimeout(() => setAlvo(0), 4500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [seq]);
  useEffect(() => { const f = e => { if (!e.target.closest(".v")) setMenu(0); }; document.addEventListener("click", f); return () => document.removeEventListener("click", f); }, []);
  useEffect(() => { pedido.current++; setOutra(null); setSlicer(false); }, [menu, b, c, versao]);   // saiu do versículo: volta à versão principal
  useEffect(() => { if (lendo.startsWith(`${b}.${c}.`) && art.current) { const p = art.current.querySelector(".lendo"); if (p) p.scrollIntoView({ block: "center", behavior: "smooth" }); } }, [lendo]);
  useEffect(() => {      // leitura contínua: avisa quando este capítulo passa a ocupar a tela
    if (!aoVer || !window.IntersectionObserver) return;
    const o = new IntersectionObserver(l => { if (l[0].isIntersecting) aoVer(b, c); }, { rootMargin: "-45% 0px -45% 0px" }); o.observe(art.current); return () => o.disconnect();
  }, [b, c, aoVer]);
  const verEm = async (v, id) => {
    const n = ++pedido.current;
    if (id === versao) { setOutra(null); return; }
    try { const x = await getCap(id, b, c); if (n === pedido.current) setOutra({ v, id, t: versoDe(x, b, c, v), cred: x.cred }); }
    catch (e) { if (n === pedido.current) aviso(doOnline(id) ? motivo(e) : "Sem internet: esta versão ainda não foi baixada."); }
  };
  const comNota = mostrarRodape() && E ? versosComNota(E.M, b, c) : [];
  const citar = (v, t, id) => `${refTxt(b, c, v)} (${sigla(id)}) — ${t}`;
  const tocar = e => {
    const v = +(e.target.closest(".v") || { dataset: {} }).dataset.v, ws = e.target.closest(".ws"); if (!v || e.target.closest(".menu-v, .chamada")) return;
    if (ws) { setMenu(0); abrirEstudo(b, c, v, outra && outra.v === v ? outra.id : versao, ws.dataset.code); return; }
    if (e.type === "click" && String(getSelection()).length > 0) return;
    setMenu(menu === v ? 0 : v);
  };
  return <><article className={"texto" + (doOnline(versao) ? " protegido" : "")} ref={art} lang="pt-BR" onClick={tocar} onKeyDown={e => { if ((e.key === "Enter" || e.key === " ") && !e.target.closest(".menu-v") && e.target.closest(".v")) { e.preventDefault(); tocar(e); } }}>
    <h2 className="cap-titulo">{refTxt(b, c)} <small>{versaoInfo(versao).nome}</small></h2>
    {((bib[b] && bib[b][c - 1]) || []).map((base, i) => {
      if (!base) return null;
      const v = i + 1, k = `${b}.${c}.${v}`, alt = menu === v && outra && outra.v === v ? outra : null, vid = alt && alt.t ? alt.id : versao, t = alt && alt.t ? alt.t : base;
      const m = marcarPalavras(t, b, c, v, E), temEstudo = m.estudo || (alt && marcarPalavras(base, b, c, v, E).estudo), cor = corDe(k);
      return <div key={k} className={"v" + (m.estudo ? "" : " sem-estudo") + (m.soNota ? " so-nota" : "") + (est.notas[k] ? " tem-nota" : "") + (cor ? " cor-" + cor : "") + (lendo === k ? " lendo" : "") + (menu === v || alvo === v ? " sel" : "") + (alvo === v ? " pisca" : "")} data-v={v} tabIndex={0} role="button" aria-label={`Versículo ${v}: ${t} Toque para abrir as opções.`}>
        <span className="n">{v}{ehFav(k) && <b className="fav">★</b>}</span>{alt && <b className="tag-ver">{sigla(alt.id)}</b>}{alt && !alt.t ? <i>Esta tradução não traz este versículo separado.</i> : m.partes.map((p, j) => typeof p === "string" ? p : <span key={j} className="ws" role="link" tabIndex={0} data-code={p.code}>{p.w}</span>)}
        {comNota.includes(v) && <Chamada {...{ b, c, v }} n={comNota.indexOf(v) + 1} />}
        {menu === v && <div className="menu-v" role="group" aria-label={"Opções do versículo " + v}>
          <div className="cores">{CORES.map(([id, n]) => <button key={id} className={"bola cor-" + id} aria-label={"Marcar em " + n} aria-pressed={cor === id} onClick={() => pintar(k, id, vid)} />)}{cor && <button className="bola nada" aria-label="Tirar a cor" onClick={() => pintar(k, cor)}>✕</button>}</div>
          <button onClick={() => aviso(alternarFav(k, vid) ? "Adicionado aos favoritos" : "Removido dos favoritos")}>{ehFav(k) ? "★ Favorito" : "☆ Favoritar"}</button>
          <button onClick={() => abrirPainel("Anotação · " + refTxt(b, c, v), <Nota k={k} texto={t} ver={vid} />)}>Anotar</button>
          <button onClick={() => abrirPainel("Versões · " + refTxt(b, c, v), <CompararVerso {...{ b, c, v }} />)}>Comparar</button>
          <button onClick={() => copiar(citar(v, t, vid), "Versículo copiado")}>Copiar</button>
          <button onClick={() => abrirCartao(b, c, v, t, vid)}>Compartilhar</button>
          {podeOuvir(versao) && <button onClick={() => { setMenu(0); ouvir(b, c, v); }}>Ouvir daqui</button>}
          <button onClick={() => ir("apresentar", { tipo: "b", b, c, v, ver: vid })}>Apresentar</button>
          <div className="par-est"><button className="est" onClick={() => abrirEstudo(b, c, v, m.estudo || !temEstudo ? vid : versao)}>Abrir estudo</button>
          <button className="ver-em" aria-expanded={slicer} onClick={() => setSlicer(!slicer)}>{alt ? "Lendo em " + sigla(alt.id) : "Ler em outra versão"} <small>{slicer ? "▴" : "▾"}</small></button></div>
          {slicer && <div className="slicer" role="group" aria-label={"Ler só o versículo " + v + " em outra versão"}>{[...VERS, ...ONLINE].map(x => { const on = x.id === (alt ? alt.id : versao); return <button key={x.id} aria-pressed={on} onClick={() => verEm(v, x.id)}><b>{x.sigla}</b><small>{x.id === versao ? "Sua versão atual" : x.nome}{x.online ? " · online" : ""}</small></button>; })}</div>}
          {alt && alt.cred && <p className="cred-v">{alt.cred}</p>}
        </div>}
      </div>;
    })}
  </article><SobreCapitulo C={E && E.C} b={b} c={c} /><Rodape M={E && E.M} b={b} c={c} />{continuo && <div className="acoes fim-cap"><button className={"btn ghost peq" + (feito ? " lido-ok" : "")} onClick={() => avisarMedalhas(marcarCapitulo(b, c, !feito))}>{feito ? "✓ " + refTxt(b, c) + " lido" : "Marcar " + refTxt(b, c) + " como lido"}</button></div>}</>;
}

export default function Ler({ op, seq }) {
  useEstado();
  if (!META[prefs.b] || prefs.c < 1 || prefs.c > nCaps(prefs.b)) { prefs.b = 0; prefs.c = 1; }
  if (prefs.online && !doOnline(prefs.online)) prefs.online = "";
  const { b, c, continua } = prefs, versao = prefs.online || prefs.versao, [E, setE] = useState(null), [ext, setExt] = useState(0), [foco, setFoco] = useState(false);
  // leitura contínua: o próximo capítulo entra sozinho, e "Continuar leitura" guarda o último que esteve na tela
  const caps = [[b, c]]; if (continua) for (let i = 0; i < ext; i++) { const n = vizinho(...caps[caps.length - 1], 1); if (!n) break; caps.push(n); }
  const { bib, erro, cred, denovo } = useTexto(versao, caps);
  const toque = useRef([0, 0]), fundo = useRef(), naTela = useRef(null);
  useEffect(() => { getEstudo().then(setE).catch(() => {}); }, []);
  useEffect(() => { setExt(0); naTela.current = null; if (bib) registrarHistorico(b, c); }, [b, c, !!bib, seq]);
  // modo concentração: só o texto na tela
  useEffect(() => { document.body.classList.toggle("foco", foco); const t = e => { if (e.key === "Escape") setFoco(false); }; addEventListener("keydown", t); return () => { document.body.classList.remove("foco"); removeEventListener("keydown", t); }; }, [foco]);
  useEffect(() => {
    if (!continua || !bib || !fundo.current || !window.IntersectionObserver) return;
    const o = new IntersectionObserver(l => { if (l[0].isIntersecting) setExt(x => x + 1); }, { rootMargin: "700px 0px" }); o.observe(fundo.current); return () => o.disconnect();
  }, [continua, !!bib, ext]);
  const aoVer = useCallback((x, y) => { const u = naTela.current; if (u && u[0] === x && u[1] === y) return; naTela.current = [x, y]; if (u) registrarHistorico(x, y); }, []);
  useEffect(() => {
    const guardar = () => { const u = naTela.current; if (u && prefs.continua && (u[0] !== prefs.b || u[1] !== prefs.c)) { prefs.b = u[0]; prefs.c = u[1]; salvarPrefs(); } };
    addEventListener("pagehide", guardar); return () => { removeEventListener("pagehide", guardar); guardar(); };
  }, []);
  const passo = d => { const n = vizinho(b, c, d); if (n) lerEm(n[0], n[1]); }, ant = vizinho(b, c, -1), prox = vizinho(b, c, 1), feito = lido(b, c);
  const cab = <div className="barra-ler">
    <button className="seta" aria-label="Capítulo anterior" disabled={!ant} onClick={() => passo(-1)}><Ic n="esq" /></button>
    <button className="sel-livro" aria-label="Escolher livro e capítulo" onClick={abrirSeletor}><span>{refTxt(b, c)}</span><small>▾</small></button>
    <button className="sel-versao" aria-label={"Trocar versão. Atual: " + versaoInfo(versao).nome} onClick={() => abrirPainel("Versão da Bíblia", <EscolherVersao />)}>{sigla(versao)}<small>▾</small></button>
    <button className="seta" aria-label="Próximo capítulo" disabled={!prox} onClick={() => passo(1)}><Ic n="dir" /></button></div>;
  if (denovo) return <section className="vista">{cab}<Vazio>{erro}<br /><br /><button className="btn" onClick={denovo}>Tentar de novo</button> <button className="btn ghost" onClick={() => trocarVersao(prefs.versao)}>Ler na {sigla(prefs.versao)}, sem internet</button></Vazio></section>;
  if (erro) return <section className="vista">{cab}<Vazio>Esta versão ainda não foi baixada e você está sem internet. Toque na sigla acima e escolha outra, ou conecte-se para baixar.</Vazio></section>;
  if (!bib) return <section className="vista">{cab}<Carregando /></section>;
  return <section className="vista" aria-label="Leitura">{cab}
    <div className="ferr-ler" role="group" aria-label="Modos de leitura">
      {podeOuvir(versao) && <button className="chip" onClick={() => ouvir(b, c)}><Ic n="som" />Ouvir</button>}
      <button className="chip" onClick={() => setFoco(true)}><Ic n="foco" />Concentração</button>
      <button className="chip" onClick={() => ir("apresentar", { tipo: "b", b, c, v: 1, ver: versao })}><Ic n="tela" />Apresentar</button>
      <button className="chip" aria-pressed={!!continua} onClick={() => { prefs.continua = !continua; salvarPrefs(); aviso(prefs.continua ? "Leitura contínua: o próximo capítulo aparece ao rolar" : "Leitura por capítulo"); }}><Ic n="seguir" />Contínua</button>
      <button className="chip" aria-pressed={mostrarRodape()} onClick={() => { prefs.rodape = !mostrarRodape(); salvarPrefs(); aviso(prefs.rodape ? "Explicação e notas no fim do capítulo" : "Explicação e notas escondidas"); }}><Ic n="estudo" />Notas</button></div>
    {foco && <button className="sair-foco" onClick={() => setFoco(false)}>Sair da concentração</button>}
    <div onTouchStart={e => { toque.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
      onTouchEnd={e => { const dx = e.changedTouches[0].clientX - toque.current[0], dy = e.changedTouches[0].clientY - toque.current[1]; if (Math.abs(dx) > 90 && Math.abs(dy) < 50) passo(dx < 0 ? 1 : -1); }}>
      {caps.map(([x, y], i) => <Capitulo key={i ? x + "." + y : "0"} {...{ b: x, c: y, bib, versao, E, seq }} v0={i ? 0 : op.v} continuo={!!continua} aoVer={continua ? aoVer : null} />)}
    </div>
    {continua && <div ref={fundo} className="fundo-cont" aria-hidden="true" />}
    <Credito ids={[versao]} texto={cred} />
    <p className="dica-toque">Toque em um versículo para as opções · palavras sublinhadas abrem o original · deslize para mudar de capítulo</p>
    <div className="rodape-cap">{!continua && <button className={"btn" + (feito ? " lido-ok" : "")} onClick={() => avisarMedalhas(marcarCapitulo(b, c, !feito))}>{feito ? "✓ Capítulo lido" : "Marcar capítulo como lido"}</button>}
      <button className="btn ghost" onClick={() => ir("comparar")}><Ic n="colunas" />Comparar versões</button>
      {prox && !continua && <button className="btn ghost" onClick={() => passo(1)}>Próximo capítulo →</button>}</div>
  </section>;
}
