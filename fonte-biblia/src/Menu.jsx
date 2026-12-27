import { useEffect, useRef, useState } from "react";
import { anotar, alternarFav, alternarFavHino, corDe, ehFav, ehFavHino, est, estVazio, hojeISO, pintar, prefs, salvarEst, salvarPrefs, useEstado, zerarTudo } from "./estado.js";
import { chaveRef, getBiblia, instalada, refTxt, removerVersao, sigla, VERS, versaoInfo, versoDe } from "./biblia.js";
import { abrirPainel, aviso, compartilhar, ir, lerEm } from "./nav.js";
import { CORES, Convite, Ic, quando, useBiblia, Vazio } from "./comum.jsx";
import Aparencia, { aplicarAparencia } from "./Aparencia.jsx";
import Nota from "./Nota.jsx";
import Novidades from "./Novidades.jsx";
import { abrirLexico } from "./Estudo.jsx";
import { abrirHino } from "./Harpa.jsx";
import { getHarpa, hino, importarPacote, meusHinos } from "./harpa.js";

const URL_APP = "https://roberiobc.github.io/biblia-concordancia/";
const ordem = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
const Op = ({ ic, t, d, fn, n }) => <button className="op" onClick={fn}><span className="ic"><Ic n={ic} /></span><span className="t"><b>{t}</b><small>{d}</small></span>{n > 0 && <span className="selo">{n}</span>}<Ic n="dir" /></button>;

export function Menu() {
  useEstado();
  const nf = Object.keys(est.favs).filter(ehFav).length + Object.keys(est.favHinos).filter(ehFavHino).length, nc = Object.keys(est.cores).filter(corDe).length;
  return <section className="vista" aria-label="Menu"><h2 className="t">Menu</h2>
    <div className="lista-op"><Op ic="estrela" t="Favoritos e marcações" d="Versículos, cores e hinos" n={nf + nc} fn={() => ir("favoritos")} /><Op ic="lapis" t="Anotações" d="Seus estudos por versículo" n={Object.keys(est.notas).length} fn={() => ir("anotacoes")} />
      <Op ic="relogio" t="Histórico" d="Capítulos abertos recentemente" fn={() => ir("historico")} /><Op ic="colunas" t="Comparar versões" d="O capítulo lado a lado" fn={() => ir("comparar")} /><Op ic="letras" t="Léxico" d="Hebraico, aramaico e grego, no formato Strong" fn={abrirLexico} />
      <button className="op op-conta" onClick={() => window.RBCConta && RBCConta.abrir()}><span className="ic"><Ic n="pessoa" /></span><span className="t"><b>Minha conta <small className="selo">opcional</small></b><small id="resumoConta">{window.RBCConta && RBCConta.conectada() ? "Conta conectada" : "Sincronize entre aparelhos"}</small></span><Ic n="dir" /></button>
      <Op ic="engre" t="Configurações" d="Versões, aparência, backup e licenças" fn={() => ir("config")} /><Op ic="enviar" t="Compartilhar o app" d="Envie o link para a sua igreja" fn={() => compartilhar("RBC_Bíblia de Estudo e Harpa Cristã", "Bíblia de estudo em 6 versões, Harpa Cristã e planos de leitura. Grátis e funciona sem internet.", URL_APP)} /></div>
    <Convite /><p className="lema">Palavra • Louvor • Estudo • Comunhão</p></section>;
}
function Lista({ ks, extra }) {
  const { bib } = useBiblia(prefs.versao);
  return ks.map(k => { const [b, c, v] = k.split(".").map(Number); return <article key={k} className="res"><div className="ref"><button className="link" onClick={() => lerEm(b, c, v)}>{chaveRef(k)}</button><span className="vt">{sigla(prefs.versao)}</span>{extra(k, b, c, v)}</div><p className={"rt" + (corDe(k) ? " cor-" + corDe(k) : "")} onClick={() => lerEm(b, c, v)}>{bib ? versoDe(bib, b, c, v) : "…"}</p></article>; });
}
export function Favoritos() {
  useEstado();
  const [aba, setAba] = useState("v"), [cor, setCor] = useState(""), [H, setH] = useState(null); useEffect(() => { getHarpa().then(setH).catch(() => {}); }, []);
  const fv = Object.keys(est.favs).filter(ehFav).sort(ordem), cs = Object.keys(est.cores).filter(k => corDe(k) && (!cor || corDe(k) === cor)).sort(ordem), fh = Object.keys(est.favHinos).map(Number).filter(ehFavHino).sort((a, b) => a - b);
  return <section className="vista"><h2 className="t">Favoritos e marcações</h2>
    <div className="seg tres"><button aria-pressed={aba === "v"} onClick={() => setAba("v")}>Versículos</button><button aria-pressed={aba === "c"} onClick={() => setAba("c")}>Cores</button><button aria-pressed={aba === "h"} onClick={() => setAba("h")}>Hinos</button></div>
    {aba === "v" && (fv.length ? <Lista ks={fv} extra={k => <button className="abrir-cap" onClick={() => alternarFav(k)}>Remover</button>} /> : <Vazio>Nenhum versículo favorito. Na Bíblia, toque em um versículo e depois em Favoritar.</Vazio>)}
    {aba === "c" && <><div className="chips"><button className="chip" aria-pressed={!cor} onClick={() => setCor("")}>Todas</button>{CORES.map(([id, n]) => <button key={id} className="chip" aria-pressed={cor === id} onClick={() => setCor(id)}><span className={"bola p cor-" + id} />{n}</button>)}</div>
      {cs.length ? <Lista ks={cs} extra={k => <button className="abrir-cap" onClick={() => pintar(k, corDe(k))}>Tirar cor</button>} /> : <Vazio>Nenhuma marcação. Na Bíblia, toque em um versículo e escolha uma cor.</Vazio>}</>}
    {aba === "h" && (fh.length && H ? <div className="hinos">{fh.map(n => <button key={n} onClick={() => abrirHino(n)}><span className="num">{n}</span><span className="t"><b>{hino(n).t}</b><small>{hino(n).c}</small></span><i>★</i></button>)}</div> : <Vazio>Nenhum hino favorito. Abra um hino na Harpa e toque em Favoritar.</Vazio>)}</section>;
}
export function Anotacoes() {
  useEstado();
  const [q, setQ] = useState(""), ks = Object.keys(est.notas).filter(k => (est.notas[k] + " " + chaveRef(k)).toLowerCase().includes(q.toLowerCase())).sort(ordem);
  return <section className="vista"><h2 className="t">Anotações</h2><input className="busca-lex" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Procurar nas anotações" aria-label="Procurar nas anotações" />
    {!ks.length && <Vazio>{q ? "Nada encontrado." : "Você ainda não tem anotações. Na Bíblia, toque em um versículo e depois em Anotar."}</Vazio>}
    {ks.map(k => { const [b, c, v] = k.split(".").map(Number); return <article className="res" key={k}><div className="ref"><button className="link" onClick={() => lerEm(b, c, v)}>{chaveRef(k)}</button><button className="abrir-cap" onClick={() => abrirPainel("Anotação · " + chaveRef(k), <Nota k={k} />)}>Editar</button><button className="abrir-cap" onClick={() => { if (confirm("Apagar esta anotação?")) anotar(k, ""); }}>Apagar</button></div><p className="nota-txt">{est.notas[k]}</p></article>; })}</section>;
}
export function Historico() {
  useEstado(); let ult = "";
  return <section className="vista"><h2 className="t">Histórico</h2>{!est.hist.length && <Vazio>Os capítulos que você abrir aparecem aqui.</Vazio>}
    <div className="lista-op">{est.hist.map((h, i) => { const d = quando(h.t), novo = d !== ult; ult = d; return <div key={i}>{novo && <h3 className="sub">{d}</h3>}<button className="op" onClick={() => lerEm(h.b, h.c)}><span className="t"><b>{refTxt(h.b, h.c)}</b></span><small className="suave">{new Date(h.t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</small></button></div>; })}</div>
    {est.hist.length > 0 && <div className="acoes"><button className="btn ghost peq" onClick={() => { if (confirm("Limpar o histórico?")) { est.hist = []; salvarEst(); } }}>Limpar histórico</button></div>}</section>;
}
function exportar() {
  const d = { app: "biblia-concordancia", versao: 2, data: new Date().toISOString(), prefs, est, hinos: meusHinos() };
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: "application/json" })); a.download = "RBC-biblia-harpa-backup-" + hojeISO() + ".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); aviso("Backup gerado");
}
async function importar(arq) {        // junta o backup com o que já existe (nada é perdido); aceita também os backups do app antigo
  try {
    const d = JSON.parse(await arq.text()); if (d.app !== "biblia-concordancia" || !d.est) throw 0;
    const base = estVazio(); Object.assign(est, window.RBCConta ? RBCConta.mesclar(est, Object.assign(base, d.est)) : Object.assign(base, d.est));
    if (d.prefs) { const { b, c, fonte, linha, tema, fam, versao, padrao, comparar } = Object.assign({}, prefs, d.prefs); Object.assign(prefs, { b, c, fonte, linha, tema, fam, versao: versaoInfo(versao).id, padrao, comparar }); }
    if (d.hinos && d.hinos.length) { await getHarpa(); await importarPacote({ hinos: d.hinos }).catch(() => {}); }
    salvarEst(); salvarPrefs(); aplicarAparencia(); aviso("Backup restaurado");
  } catch (_) { aviso("Arquivo de backup inválido"); }
}
function Versoes() {
  useEstado(); const [st, set] = useState({}), [baix, setB] = useState("");
  const ver = () => Promise.all(VERS.map(async v => [v.id, await instalada(v.id)])).then(l => set(Object.fromEntries(l))); useEffect(() => { ver(); }, []);
  const baixar = async id => { setB(id); try { await getBiblia(id); await new Promise(r => setTimeout(r, 400)); aviso(versaoInfo(id).nome + " pronta para uso sem internet"); } catch (_) { aviso("Sem internet: não foi possível baixar agora."); } setB(""); ver(); };
  return <><label className="campo">Versão padrão ao abrir o app<select value={prefs.padrao} onChange={e => { prefs.padrao = e.target.value; if (prefs.padrao) prefs.versao = prefs.padrao; salvarPrefs(); }}><option value="">A última que eu usei</option>{VERS.map(v => <option key={v.id} value={v.id}>{v.nome} ({v.sigla})</option>)}</select></label>
    <div className="lista-op">{VERS.map(v => <div className="op" key={v.id}><span className="t"><b>{v.nome} ({v.sigla})</b><small>{v.ano} · {v.licenca}{st[v.id] ? " · pronta sem internet ✓" : " · cerca de 4 MB"}</small></span>
      {st[v.id] ? (v.id !== "TB" && v.id !== prefs.versao && <button className="btn ghost peq" onClick={async () => { await removerVersao(v.id); aviso(v.sigla + " removida do aparelho"); ver(); }}>Remover</button>) : <button className="btn peq" disabled={!!baix} onClick={() => baixar(v.id)}>{baix === v.id ? "Baixando…" : "Baixar"}</button>}</div>)}</div></>;
}
export function Config() {
  useEstado(); const arq = useRef(), I = window.RBCInstalar, inst = I && I.jaInstalado();
  return <section className="vista config"><h2 className="t">Configurações</h2>
    <div className="cartao"><b>{inst ? "✓ App instalado neste aparelho" : "Instale o app no seu aparelho"}</b><p className="suave">{inst ? "Procure o ícone Bíblia e Harpa na tela inicial. Se você o removeu, instale de novo pelo botão." : "Android, iPhone e computador. Depois do primeiro acesso, funciona sem internet."}</p>{I && <div className="acoes"><button className="btn ouro" onClick={() => I.instalar()}>Baixar o APP</button></div>}</div>
    <h2 className="t">Versões da Bíblia</h2><Versoes />
    <h2 className="t">Aparência</h2><div className="cartao"><Aparencia /></div>
    <h2 className="t">Backup</h2><div className="lista-op"><Op ic="baixar" t="Exportar backup" d="Favoritos, anotações, progresso e letras em um arquivo JSON" fn={exportar} /><Op ic="enviar" t="Importar backup" d="Junta o arquivo com o que já está aqui, sem apagar nada" fn={() => arq.current.click()} />
      <button className="op perigo" onClick={() => { if (confirm("Apagar TODO o progresso, favoritos, marcações, medalhas e anotações deste aparelho?")) { zerarTudo(); aviso("Dados apagados"); } }}><span className="t"><b>Apagar meus dados</b><small>Leitura, medalhas, favoritos, marcações e anotações deste aparelho</small></span></button></div>
    <input type="file" ref={arq} accept="application/json,.json" hidden onChange={e => { const f = e.target.files[0]; if (f) importar(f); e.target.value = ""; }} />
    <h2 className="t">Sobre e licenças</h2><div className="cartao sobre">
      <p><b>RBC_Bíblia de Estudo e Harpa Cristã</b>, versão 3.0. Gratuito, sem anúncios. <button className="link" onClick={() => abrirPainel("O que há de novo", <Novidades />)}>O que há de novo</button></p>
      <h3>Textos bíblicos</h3><p>Somente traduções em domínio público ou de licença aberta. Não há NAA, ARA, NVI, KJA nem ARC moderna, que têm direitos autorais. Textos de damarals/biblias e seven1m/open-bibles (eBible.org).</p>
      <ul>{VERS.map(v => <li key={v.id}><b>{v.nome} ({v.sigla})</b>, {v.ano}. {v.licenca}.{v.credito ? " " + v.credito : ""}</li>)}</ul>
      <h3>Harpa Cristã</h3><p>Índice (número e título) dos 640 hinos do hinário das Assembleias de Deus no Brasil, publicado pela CPAD. O app não tem vínculo com a CPAD. As letras incluídas são de autores e tradutores antigos, já em domínio público: H. M. Wright, Almeida Sobrinho, Adriano Nobre, Kalley, Richard Holden, R. H. Moreton, J. T. Houston, Santos Neves, João Gomes da Rocha, W. E. Entzminger, Justus H. Nelson e os autores dos hinos pátrios. Cada hino mostra o seu crédito.</p>
      <h3>Pesquisa</h3><p>A equivalência usa um dicionário de palavras que as traduções alternam. Ela só ajuda a encontrar: o texto exibido é sempre o original de cada versão.</p>
      <h3>Línguas originais</h3><p>Léxico inicial no formato de Strong (domínio público). Sempre confira o texto original em uma edição crítica.</p>
      <h3>Notas teológicas</h3><p>São sínteses de autores clássicos (Scofield 1917, Darby, Bullinger), apresentadas separadas do texto bíblico e do léxico. São inferências teológicas, não o texto sagrado.</p>
      <h3>Privacidade</h3><p>Tudo fica no seu aparelho. Se você criar uma conta (opcional), seu e-mail e seus dados de leitura, favoritos, marcações e anotações ficam no Firebase, do Google, somente para sincronizar entre seus aparelhos, e só você acessa. Você pode excluir a conta e os dados da nuvem em Menu → Minha conta.</p></div></section>;
}
