import { useEffect, useState } from "react";
import { anotar, alternarFav, alternarFavHino, corDe, ehFav, ehFavHino, est, pintar, prefs, salvarEst, useEstado } from "./estado.js";
import { chaveRef, refTxt, sigla, VERS, versoDe } from "./biblia.js";
import { abrirPainel, compartilhar, ir, lerEm } from "./nav.js";
import { CORES, Convite, Ic, quando, useBiblia, Vazio } from "./comum.jsx";
import Aparencia from "./Aparencia.jsx";
import Nota from "./Nota.jsx";
import Novidades from "./Novidades.jsx";
import { abrirLexico } from "./Estudo.jsx";
import { abrirHino } from "./Harpa.jsx";
import { getHarpa, hino } from "./harpa.js";
import Pacotes from "./Pacotes";
import Backup from "./Backup";
import { INDISPONIVEIS, ONLINE } from "./catalogo";

const ordem = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
const Op = ({ ic, t, d, fn, n }) => <button className="op" onClick={fn}><span className="ic"><Ic n={ic} /></span><span className="t"><b>{t}</b><small>{d}</small></span>{n > 0 && <span className="selo">{n}</span>}<Ic n="dir" /></button>;

export function Menu() {
  useEstado();
  const nf = Object.keys(est.favs).filter(ehFav).length + Object.keys(est.favHinos).filter(ehFavHino).length, nc = Object.keys(est.cores).filter(corDe).length;
  return <section className="vista" aria-label="Menu"><h2 className="t">Menu</h2>
    <div className="lista-op"><Op ic="estrela" t="Favoritos e marcações" d="Versículos, cores e hinos" n={nf + nc} fn={() => ir("favoritos")} /><Op ic="lapis" t="Anotações" d="Seus estudos por versículo" n={Object.keys(est.notas).length} fn={() => ir("anotacoes")} />
      <Op ic="relogio" t="Histórico" d="Capítulos abertos recentemente" fn={() => ir("historico")} /><Op ic="colunas" t="Comparar versões" d="O capítulo lado a lado" fn={() => ir("comparar")} /><Op ic="dic" t="Dicionário da Bíblia" d="Palavras, povos, costumes e doutrinas, de A a Z" fn={() => ir("estudos", { aba: "dicionario" })} /><Op ic="mapa" t="Mapas bíblicos" d="Lugares com fotos, Êxodo e viagens de Paulo" fn={() => ir("estudos", { aba: "lugares" })} /><Op ic="vaso" t="Arqueologia bíblica" d="Descobertas que iluminam o texto" fn={() => ir("estudos", { aba: "arqueologia" })} /><Op ic="estudo" t="Estudos bíblicos" d="Assuntos, personagens, cronologia, costumes e livros" fn={() => ir("estudos")} /><Op ic="letras" t="Léxico" d="Hebraico, aramaico e grego, no formato Strong" fn={abrirLexico} />
      <button className="op op-conta" onClick={() => window.RBCConta && RBCConta.abrir()}><span className="ic"><Ic n="pessoa" /></span><span className="t"><b>Minha conta <small className="selo">opcional</small></b><small id="resumoConta">{window.RBCConta && RBCConta.conectada() ? "Conta conectada" : "Sincronize entre aparelhos"}</small></span><Ic n="dir" /></button>
      <Op ic="engre" t="Configurações" d="Versões, aparência, backup e licenças" fn={() => ir("config")} /><Op ic="escudo" t="Privacidade e seus dados" d="O que fica no aparelho e como excluir" fn={() => ir("privacidade")} /><Op ic="enviar" t="Compartilhar o app" d="Envie o link para a sua igreja" fn={() => compartilhar("RBC_Bíblia de Estudo e Harpa Cristã", "Bíblia de estudo em 6 versões, Harpa Cristã e planos de leitura. Grátis e funciona sem internet.")} /></div>
    <Convite /><p className="lema">Palavra • Louvor • Estudo • Comunhão</p></section>;
}
function Lista({ ks, extra, origem }) {
  const { bib } = useBiblia(prefs.versao);
  return ks.map(k => { const [b, c, v] = k.split(".").map(Number); return <article key={k} className="res"><div className="ref"><button className="link" onClick={() => lerEm(b, c, v)}>{chaveRef(k)}</button><span className="vt">{sigla(prefs.versao)}</span>{extra(k, b, c, v)}{origem && origem(k) && origem(k) !== prefs.versao && <span className="orig-v">marcado na {sigla(origem(k))}</span>}</div><p className={"rt" + (corDe(k) ? " cor-" + corDe(k) : "")} onClick={() => lerEm(b, c, v)}>{bib ? versoDe(bib, b, c, v) : "…"}</p></article>; });
}
export function Favoritos() {
  useEstado();
  const [aba, setAba] = useState("v"), [cor, setCor] = useState(""), [H, setH] = useState(null); useEffect(() => { getHarpa().then(setH).catch(() => {}); }, []);
  const fv = Object.keys(est.favs).filter(ehFav).sort(ordem), cs = Object.keys(est.cores).filter(k => corDe(k) && (!cor || corDe(k) === cor)).sort(ordem), fh = Object.keys(est.favHinos).map(Number).filter(ehFavHino).sort((a, b) => a - b);
  return <section className="vista"><h2 className="t">Favoritos e marcações</h2>
    <div className="seg tres"><button aria-pressed={aba === "v"} onClick={() => setAba("v")}>Versículos</button><button aria-pressed={aba === "c"} onClick={() => setAba("c")}>Cores</button><button aria-pressed={aba === "h"} onClick={() => setAba("h")}>Hinos</button></div>
    {aba === "v" && (fv.length ? <Lista ks={fv} origem={k => est.favs[k].ver} extra={k => <button className="abrir-cap" onClick={() => alternarFav(k)}>Remover</button>} /> : <Vazio>Nenhum versículo favorito. Na Bíblia, toque em um versículo e depois em Favoritar.</Vazio>)}
    {aba === "c" && <><div className="chips"><button className="chip" aria-pressed={!cor} onClick={() => setCor("")}>Todas</button>{CORES.map(([id, n]) => <button key={id} className="chip" aria-pressed={cor === id} onClick={() => setCor(id)}><span className={"bola p cor-" + id} />{n}</button>)}</div>
      {cs.length ? <Lista ks={cs} origem={k => est.cores[k].ver} extra={k => <button className="abrir-cap" onClick={() => pintar(k, corDe(k))}>Tirar cor</button>} /> : <Vazio>Nenhuma marcação. Na Bíblia, toque em um versículo e escolha uma cor.</Vazio>}</>}
    {aba === "h" && (fh.length && H ? <div className="hinos">{fh.map(n => <button key={n} onClick={() => abrirHino(n)}><span className="num">{n}</span><span className="t"><b>{hino(n).t}</b><small>{hino(n).c}</small></span><i>★</i></button>)}</div> : <Vazio>Nenhum hino favorito. Abra um hino na Harpa e toque em Favoritar.</Vazio>)}</section>;
}
export function Anotacoes() {
  useEstado();
  const [q, setQ] = useState(""), ks = Object.keys(est.notas).filter(k => (est.notas[k] + " " + chaveRef(k)).toLowerCase().includes(q.toLowerCase())).sort(ordem);
  return <section className="vista"><h2 className="t">Anotações</h2><input className="busca-lex" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Procurar nas anotações" aria-label="Procurar nas anotações" />
    {!ks.length && <Vazio>{q ? "Nada encontrado." : "Você ainda não tem anotações. Na Bíblia, toque em um versículo e depois em Anotar."}</Vazio>}
    {ks.map(k => { const [b, c, v] = k.split(".").map(Number); return <article className="res" key={k}><div className="ref"><button className="link" onClick={() => lerEm(b, c, v)}>{chaveRef(k)}</button><button className="abrir-cap" onClick={() => abrirPainel("Anotação · " + chaveRef(k), <Nota k={k} />)}>Editar</button><button className="abrir-cap" onClick={() => { if (confirm("Apagar esta anotação?")) anotar(k, ""); }}>Apagar</button></div>{est.notasV[k] && <small className="orig-v">escrita sobre a {sigla(est.notasV[k])}</small>}<p className="nota-txt">{est.notas[k]}</p></article>; })}</section>;
}
export function Historico() {
  useEstado(); let ult = "";
  return <section className="vista"><h2 className="t">Histórico</h2>{!est.hist.length && <Vazio>Os capítulos que você abrir aparecem aqui.</Vazio>}
    <div className="lista-op">{est.hist.map((h, i) => { const d = quando(h.t), novo = d !== ult; ult = d; return <div key={i}>{novo && <h3 className="sub">{d}</h3>}<button className="op" onClick={() => lerEm(h.b, h.c)}><span className="t"><b>{refTxt(h.b, h.c)}</b></span><small className="suave">{new Date(h.t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</small></button></div>; })}</div>
    {est.hist.length > 0 && <div className="acoes"><button className="btn ghost peq" onClick={() => { if (confirm("Limpar o histórico?")) { est.hist = []; salvarEst(); } }}>Limpar histórico</button></div>}</section>;
}
export function Config() {
  useEstado(); const I = window.RBCInstalar, inst = I && I.jaInstalado();
  return <section className="vista config"><h2 className="t">Configurações</h2>
    <div className="cartao"><b>{inst ? "✓ App instalado neste aparelho" : "Instale o app no seu aparelho"}</b><p className="suave">{inst ? "Procure o ícone Bíblia e Harpa na tela inicial. Se você o removeu, instale de novo pelo botão." : "Android, iPhone e computador. Depois do primeiro acesso, funciona sem internet."}</p>{I && <div className="acoes"><button className="btn ouro" onClick={() => I.instalar()}>Baixar o APP</button></div>}</div>
    <h2 className="t">Versões da Bíblia</h2><Pacotes />
    <h2 className="t">Aparência</h2><div className="cartao"><Aparencia /></div>
    <h2 className="t">Backup</h2><Backup />
    <h2 className="t">Sobre e licenças</h2><div className="cartao sobre">
      <p><b>RBC_Bíblia de Estudo e Harpa Cristã</b>, versão 3.5 ({__VERSAO__}). Gratuito, sem anúncios. <button className="link" onClick={() => abrirPainel("O que há de novo", <Novidades />)}>O que há de novo</button></p>
      <h3>Textos bíblicos</h3><p>As versões que funcionam sem internet estão em domínio público ou têm licença aberta. As versões online são usadas com autorização das editoras, pela <a href="https://api.bible" target="_blank" rel="noopener">API.Bible</a>. Não há {INDISPONIVEIS.map(v => v.sigla).join(", ")}: elas dependem de outra autorização dos titulares. Textos de damarals/biblias e seven1m/open-bibles (eBible.org).</p>
      <ul>{VERS.map(v => <li key={v.id}><b>{v.nome} ({v.sigla})</b>, {v.ano}. {v.licenca}.{v.credito ? " " + v.credito : ""}</li>)}{ONLINE.map(v => <li key={v.id}><b>{v.nome} ({v.sigla})</b>. {v.licenca}.</li>)}</ul>
      <h3>Harpa Cristã</h3><p>Índice (número e título) dos 640 hinos do hinário das Assembleias de Deus no Brasil, publicado pela CPAD. O app não tem vínculo com a CPAD. As letras incluídas são de autores e tradutores antigos, já em domínio público: H. M. Wright, Almeida Sobrinho, Adriano Nobre, Kalley, Richard Holden, R. H. Moreton, J. T. Houston, Santos Neves, João Gomes da Rocha, W. E. Entzminger, Justus H. Nelson e os autores dos hinos pátrios. Cada hino mostra o seu crédito.</p>
      <h3>Pesquisa</h3><p>A equivalência usa um dicionário de palavras que as traduções alternam. Ela só ajuda a encontrar: o texto exibido é sempre o original de cada versão.</p>
      <h3>Línguas originais</h3><p>Léxico inicial no formato de Strong (domínio público). Sempre confira o texto original em uma edição crítica.</p>
      <h3>Notas teológicas</h3><p>São sínteses de autores clássicos (Scofield 1917, Darby, Bullinger), apresentadas separadas do texto bíblico e do léxico. São inferências teológicas, não o texto sagrado.</p>
      <h3>Notas de rodapé · Mestres da Palavra</h3><p>Arno C. Gaebelein (The Annotated Bible, 1913–1922), William Kelly (exposições bíblicas), C. H. Mackintosh (notas sobre Gênesis e Êxodo e A Vinda do Senhor), Sir Robert Anderson (O Príncipe que Há de Vir) e C. I. Scofield (notas de 1917). Obras em domínio público, em tradução livre e resumida do inglês, com a ligação para a fonte em cada nota. Textos consultados em Bible Hub, Project Gutenberg e Blue Letter Bible. Na versão 3.5 entraram Adam Clarke (comentário de 1810–1826, domínio público) e as Tyndale Open Study Notes (Tyndale House Publishers, licença CC BY-SA 4.0; os resumos em português seguem a mesma licença).</p>
      <h3>Comentário dos capítulos</h3><p>As explicações dos 1.189 capítulos são sínteses editoriais do app, escritas com apoio de IA a partir do texto bíblico. Não são citações de autores.</p>
      <h3>Enciclopédia e contextos</h3><p>Verbetes, contextos dos livros e listas por assunto são sínteses editoriais do app, escritas a partir das passagens citadas em cada um. Não são citações de autores. As datas são aproximadas, e há divergência entre estudiosos.</p>
      <h3>Referências cruzadas</h3><p>Dados de OpenBible.info, licença CC BY, distribuídos por scrollmapper/bible_databases. O app mostra até 8 das mais votadas por versículo.</p>
      <h3>Fotos</h3><p>Wikimedia Commons, com autor e licença em cada foto. Elas precisam de internet e são carregadas dos servidores da Wikimedia.</p>
      <h3>Mapas</h3><p>Litoral, lagos e rios: Natural Earth (domínio público), com o contorno atual. Posição dos lugares: Bible Geocoding Data, de OpenBible.info, licença CC BY 4.0. Alguns locais são debatidos.</p>
      <h3>Privacidade</h3><p>Tudo fica no seu aparelho. Se você criar uma conta (opcional), os dados também ficam no Firebase, do Google, só para sincronizar. <button className="link" onClick={() => ir("privacidade")}>Ler a política completa</button></p></div></section>;
}
