import { useEffect, useRef, useState } from "react";
import { useEstado } from "./estado.js";
import { useUI, ir, fecharPainel, abrirPainel } from "./nav.js";
import { Ic } from "./comum.jsx";
import Aparencia from "./Aparencia.jsx";
import Inicio from "./Inicio.jsx";
import Ler from "./Ler.jsx";
import Buscar from "./Buscar.jsx";
import Harpa from "./Harpa.jsx";
import Plano from "./Plano.jsx";
import Comparar from "./Comparar.jsx";
import Estudos from "./Estudos";
import Apresentar from "./Apresentar";
import BarraVoz from "./BarraVoz";
import Privacidade from "./Privacidade";
import { Menu, Config, Favoritos, Anotacoes, Historico } from "./Menu.jsx";

const ABAS = [["inicio", "Início", "casa"], ["ler", "Bíblia", "livro"], ["buscar", "Pesquisa", "lupa"], ["harpa", "Harpa", "harpa"], ["plano", "Planos", "bandeira"]];
const TELAS = { inicio: Inicio, ler: Ler, buscar: Buscar, harpa: Harpa, plano: Plano, mais: Menu, favoritos: Favoritos, anotacoes: Anotacoes, historico: Historico, comparar: Comparar, config: Config, estudos: Estudos, apresentar: Apresentar, privacidade: Privacidade };

function Painel({ p }) {
  const caixa = useRef(), fechar = useRef(), html = typeof p.corpo === "string";
  useEffect(() => { fechar.current && fechar.current.focus({ preventScroll: true }); }, [p.k]);
  useEffect(() => {
    const t = e => {
      if (e.key === "Escape") fecharPainel();
      if (e.key !== "Tab" || !caixa.current) return;             // o foco fica dentro do painel
      const f = [...caixa.current.querySelectorAll("button,a[href],input,textarea,select,summary")].filter(x => !x.disabled && x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    document.body.style.overflow = "hidden"; addEventListener("keydown", t);
    return () => { document.body.style.overflow = ""; removeEventListener("keydown", t); };
  }, []);
  return <>
    <div className="fundo" onClick={() => fecharPainel()} />
    <div className={"painel" + (p.largo ? " largo" : "")} role="dialog" aria-modal="true" aria-labelledby="painelTitulo" ref={caixa}>
      <div className="painel-topo"><h2 id="painelTitulo">{p.titulo}</h2><button type="button" className="fechar" aria-label="Fechar" ref={fechar} onClick={() => fecharPainel()}>✕</button></div>
      {html ? <div key={p.k} id="painelCorpo" className="painel-corpo" ref={el => { if (el && !el.dataset.posto) { el.dataset.posto = "1"; el.innerHTML = p.corpo; } }} />
        : <div key={p.k} id="painelCorpo" className="painel-corpo">{p.corpo}</div>}
    </div></>;
}
function FaixaInstalar() {
  const I = window.RBCInstalar, [on, set] = useState(() => {
    if (!I || I.jaInstalado()) return false;
    try { return /[?&]instalar=1/.test(location.search) || Date.now() - Number(localStorage.getItem("bc.faixa") || 0) >= 3 * 864e5; } catch (_) { return true; }
  });
  useEffect(() => { const f = () => set(false); addEventListener("appinstalled", f); return () => removeEventListener("appinstalled", f); }, []);
  useEffect(() => { document.body.classList.toggle("com-faixa", on); return () => document.body.classList.remove("com-faixa"); }, [on]);
  if (!on) return null;
  const fechar = () => { set(false); try { localStorage.setItem("bc.faixa", String(Date.now())); } catch (_) {} };
  return <div className="faixa-baixar"><span className="ft"><b>Instale o app</b><small>Funciona sem internet, como um aplicativo</small></span>
    <button type="button" className="fb" onClick={() => I.instalar()}>{I.rotulo}</button><button type="button" className="fx" aria-label="Fechar aviso" onClick={fechar}>×</button></div>;
}
function DialogoInstalar() {      // atalho ?instalar=1, vindo da página de trabalhos
  const I = window.RBCInstalar, ref = useRef(), [on, set] = useState(() => !!I && !I.jaInstalado() && /[?&]instalar=1/.test(location.search));
  useEffect(() => { if (on && ref.current && !ref.current.open) ref.current.showModal(); }, [on]);
  if (!on) return null;
  return <dialog className="inst" ref={ref} onClose={() => set(false)}><h3>Instalar RBC_Bíblia de Estudo e Harpa Cristã</h3>
    <p className="nota">{I.ios ? "No iPhone e iPad são 3 toques rápidos. Eu te mostro como." : "Um toque e o app fica na sua tela inicial, funcionando sem internet."}</p>
    <button type="button" onClick={() => { set(false); I.instalar(); }}>{I.ios ? "Ver como adicionar" : "Baixar o APP"}</button>
    <button type="button" className="outro" onClick={() => set(false)}>Agora não</button></dialog>;
}
export default function App() {
  useEstado();
  const u = useUI(), Tela = TELAS[u.vista] || Inicio, I = window.RBCInstalar;
  const [inst, setInst] = useState(() => !I || I.jaInstalado());
  useEffect(() => { const f = () => setInst(true); addEventListener("appinstalled", f); return () => removeEventListener("appinstalled", f); }, []);
  if (u.vista === "apresentar") return <Apresentar key={u.seq} op={u.op} />;
  const ativa = ABAS.some(a => a[0] === u.vista) ? u.vista : u.vista === "comparar" ? "ler" : "";
  return <>
    <a className="pular" href="#principal" onClick={e => { e.preventDefault(); document.getElementById("principal").focus(); }}>Ir para o conteúdo</a>
    <header className="topo">
      <button className="btn-menu" type="button" aria-label="Menu: favoritos, anotações, histórico e configurações" aria-current={!ativa ? "page" : undefined} onClick={() => ir("mais")}><Ic n="menu" /></button>
      <h1><a className="rbc-tag" href="https://roberiobc.github.io/" aria-label="RBC — página principal com mais trabalhos">RBC</a>Bíblia de Estudo <span>e Harpa Cristã</span></h1>
      <button className="btn-aa" type="button" aria-label="Aparência: tamanho da letra, espaçamento e tema" onClick={() => abrirPainel("Aparência do texto", <Aparencia />)}><span aria-hidden="true">A<small>a</small></span></button>
      {!inst && <button className="btn-baixar" type="button" aria-label="Baixar o APP" onClick={() => I.instalar()}><Ic n="baixar" /><span>Baixar</span></button>}
    </header>
    <main id="principal" tabIndex={-1}><Tela key={u.vista} op={u.op} seq={u.seq} /></main>
    <nav className="nav" aria-label="Navegação principal">{ABAS.map(([id, t, ic]) => <button key={id} type="button" aria-current={ativa === id ? "page" : undefined} onClick={() => ir(id)}><Ic n={ic} /><span>{t}</span></button>)}</nav>
    <BarraVoz />
    {u.novaVersao && <div className="nova-versao" role="status"><span>Chegou uma atualização do app.</span><button type="button" onClick={() => location.reload()}>Atualizar agora</button></div>}
    {!u.novaVersao && !u.aviso && <FaixaInstalar />}<DialogoInstalar />
    {u.painel && <Painel p={u.painel} />}
    {u.aviso && <div className="aviso" role="status" aria-live="polite">{u.aviso}</div>}
  </>;
}
