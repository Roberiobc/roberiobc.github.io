import { createRoot } from "react-dom/client";
import "./estilos.css";
import App from "./App.jsx";
import Novidades, { VERSAO_NOVIDADES } from "./Novidades.jsx";
import { guardarCopia } from "./copias";
import { hinosDoUsuario } from "./db.js";
import { baixar, EXTRAS } from "./conteudos";
import { antesDaMigracao, carregarEstado, prefs, est, salvarPrefs, salvarEst, jaUsava, avisarMudanca } from "./estado.js";
import { carregarBase, META, nCaps, refDigitada } from "./biblia.js";
import { iniciarNav, abrirPainel, aviso, marcarNovaVersao } from "./nav.js";
import { aplicarAparencia } from "./Aparencia.jsx";
import { atualizarConteudos } from "./atualizar.js";

const VISTAS = ["inicio", "ler", "buscar", "harpa", "plano", "mais", "favoritos", "anotacoes", "historico", "comparar", "config", "estudos", "privacidade"];
async function iniciar() {
  await carregarEstado();
  aplicarAparencia();
  // primeira abertura de cada versão nova: guarda um retrato dos dados como estavam antes
  if (prefs.app !== __VERSAO__) {
    if (jaUsava && antesDaMigracao) { const a = antesDaMigracao; hinosDoUsuario().catch(() => []).then(h => guardarCopia("Antes da atualização para " + __VERSAO__, a.est, a.prefs, h)).catch(() => {}); }
    prefs.app = __VERSAO__; salvarPrefs();
  }
  const raiz = createRoot(document.getElementById("raiz"));
  try { await carregarBase(); }
  catch (_) {
    raiz.render(<p className="vazio" style={{ paddingTop: "30vh" }}>Não foi possível carregar os dados. Abra o app uma vez com internet para baixar a Bíblia.<br /><br /><button className="btn" onClick={() => location.reload()}>Tentar de novo</button></p>);
    registrarSW(); return;
  }
  // links antigos (#l/42/3) continuam funcionando
  const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^l\/(\d+)(?:\/(\d+))?/);
  if (m && META[+m[1]]) { prefs.b = +m[1]; prefs.c = Math.min(Math.max(+m[2] || 1, 1), nCaps(prefs.b)); iniciarNav("ler", { b: prefs.b, c: prefs.c }); }
  else iniciarNav(VISTAS.includes(h) ? h : "inicio");
  if (window.RBCConta) RBCConta.init({
    est, aviso, abrirPainel, esc: s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
    salvarLocal: () => salvarEst(true), atualizar: avisarMudanca
  });
  raiz.render(<App />);
  // quem já usava vê uma única vez o que mudou; quem é novo não vê
  if (prefs.novidades !== VERSAO_NOVIDADES) {
    prefs.novidades = VERSAO_NOVIDADES; salvarPrefs();
    if (jaUsava) setTimeout(() => abrirPainel("O que há de novo", <Novidades />), 500);
  }
  registrarSW();
  const s = document.createElement("script"); s.src = "/rbc-convite.js"; s.defer = true; s.onload = avisarMudanca; document.body.appendChild(s);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
// referências cruzadas e mapas (cerca de 0,5 MB na rede): baixam em segundo plano, sem atrasar a abertura
function baixarExtras() { const c = navigator.connection; if (navigator.onLine && !(c && c.saveData)) baixar(EXTRAS[2]).catch(() => {}); }
function registrarSW() {
  if (!("serviceWorker" in navigator) || import.meta.env.DEV) return;
  // avisa só quando o service worker novo é de uma versão diferente da que está aberta na tela
  navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.versao && e.data.versao !== __VERSAO__) marcarNovaVersao(); });
  navigator.serviceWorker.addEventListener("controllerchange", () => { const c = navigator.serviceWorker.controller; if (c) c.postMessage("versao"); });
  navigator.serviceWorker.register("sw.js").then(reg => {
    let ult = Date.now();
    document.addEventListener("visibilitychange", () => { if (!document.hidden && navigator.onLine && Date.now() - ult > 36e5) { ult = Date.now(); reg.update().catch(() => {}); atualizarConteudos(); } });
    navigator.serviceWorker.ready.then(() => setTimeout(() => atualizarConteudos().then(baixarExtras), 4000));
  }).catch(() => {});
}
iniciar();
