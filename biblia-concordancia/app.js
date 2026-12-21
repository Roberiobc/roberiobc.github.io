/* Bíblia e Concordância — PWA offline-first (HTML/CSS/JS puro, sem dependências).
   Organização do arquivo:
   1) utilidades e armazenamento   2) aparência (Aa)   3) dados (Bíblias JSON locais)
   4) painel inferior              5) leitura           6) concordância (busca)
   7) estudo (original + notas)    8) plano de leitura  9) "Mais" (versões, léxico, backup)
   10) inicialização e service worker */
(() => {
"use strict";

/* ========== 1) UTILIDADES E ARMAZENAMENTO ========== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = n => Number(n).toLocaleString("pt-BR");
const LS = {
  get(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const PREF_KEY = "bc.prefs.v1", EST_KEY = "bc.estado.v1";
// preferências visuais e última leitura (persistem no aparelho)
const prefs = Object.assign({ fonte: 1, linha: 1, tema: "claro", fam: "serif", versao: "TB", b: 0, c: 1 }, LS.get(PREF_KEY, {}));
// progresso: capítulos lidos, dias com atividade (sequência), plano escolhido, anotações e medalhas
const est = Object.assign({ lidos: {}, dias: {}, plano: { modo: "365", inicio: {} }, notas: {}, medalhas: {} }, LS.get(EST_KEY, {}));
est.plano = Object.assign({ modo: "365", inicio: {} }, est.plano);
const salvarPrefs = () => LS.set(PREF_KEY, prefs);
const salvarEst = () => { LS.set(EST_KEY, est); if (window.RBCConta && !window.__semSync) RBCConta.agendar(); };
// remove acentos e põe em minúsculas, mantendo o MESMO comprimento do texto (necessário para destacar trechos)
function semAcento(s) {
  let n = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (n.length === s.length) return n;
  let o = ""; // caminho lento: caractere a caractere
  for (let i = 0; i < s.length; i++) { const x = s[i].normalize("NFD")[0].toLowerCase(); o += x.length === 1 ? x : s[i]; }
  return o;
}
const hojeISO = () => { const d = new Date(), z = n => String(n).padStart(2, "0"); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); };
function aviso(msg, ms = 2800) {
  const a = $("#aviso"); a.textContent = msg; a.hidden = false;
  clearTimeout(aviso.t); aviso.t = setTimeout(() => { a.hidden = true; }, ms);
}

/* ========== 2) APARÊNCIA (Aa) ========== */
const FONTES = [["Pequeno", 16], ["Médio", 19], ["Grande", 22], ["Extra-grande", 27], ["Máximo", 33]];
const LINHAS = [["Compacto", 1.45], ["Normal", 1.75], ["Amplo", 2.05], ["Extra-amplo", 2.4]];
const TEMAS = [["claro", "Claro", "Branco"], ["sepia", "Sépia", "Leitura papel"], ["escuro", "Escuro", "Cinza grafite"], ["contraste", "Alto contraste", "Preto OLED + amarelo"]];
function aplicarAparencia() {
  const r = document.documentElement;
  prefs.fonte = Math.min(Math.max(prefs.fonte, 0), FONTES.length - 1);
  prefs.linha = Math.min(Math.max(prefs.linha, 0), LINHAS.length - 1);
  r.style.setProperty("--fs", FONTES[prefs.fonte][1] + "px");
  r.style.setProperty("--lh", LINHAS[prefs.linha][1]);
  r.style.setProperty("--fam", prefs.fam === "serif" ? "var(--serif)" : "var(--sans)");
  r.dataset.theme = prefs.tema;
  $("#metaTema").content = prefs.tema === "contraste" ? "#000000" : "#04163f";
  salvarPrefs();
}
function abrirAparencia() {
  const corpo = () => `
    <div class="ctl"><span class="rot">Tamanho da letra</span>
      <button class="pm" data-f="-1" aria-label="Diminuir letra" ${prefs.fonte === 0 ? "disabled" : ""}>A−</button>
      <span class="val">${FONTES[prefs.fonte][0]}</span>
      <button class="pm" data-f="1" aria-label="Aumentar letra" ${prefs.fonte === FONTES.length - 1 ? "disabled" : ""}>A+</button></div>
    <div class="ctl"><span class="rot">Espaço entre linhas</span>
      <button class="pm" data-l="-1" aria-label="Diminuir espaçamento" ${prefs.linha === 0 ? "disabled" : ""}>−</button>
      <span class="val">${LINHAS[prefs.linha][0]}</span>
      <button class="pm" data-l="1" aria-label="Aumentar espaçamento" ${prefs.linha === LINHAS.length - 1 ? "disabled" : ""}>+</button></div>
    <div class="ctl"><span class="rot">Tipo de letra</span>
      <button class="chip" data-fam="serif" aria-pressed="${prefs.fam === "serif"}">Com serifa</button>
      <button class="chip" data-fam="sans" aria-pressed="${prefs.fam === "sans"}">Sem serifa</button></div>
    <h3 class="sub">Tema / tela de fundo</h3>
    <div class="temas">${TEMAS.map(t => `<button class="tema-op t-${t[0]}" data-t="${t[0]}" aria-pressed="${prefs.tema === t[0]}">${t[1]}<small>${t[2]}</small></button>`).join("")}</div>
    <h3 class="sub">Pré-visualização</h3>
    <p class="previa">No princípio, criou Deus o céu e a terra.</p>`;
  abrirPainel("Aparência do texto", corpo(), c => {
    c.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.f) prefs.fonte += +b.dataset.f;
      else if (b.dataset.l) prefs.linha += +b.dataset.l;
      else if (b.dataset.fam) prefs.fam = b.dataset.fam;
      else if (b.dataset.t) prefs.tema = b.dataset.t;
      else return;
      aplicarAparencia(); c.innerHTML = corpo();
    });
  });
}

/* ========== 3) DADOS ========== */
let META = null, VERS = null, ESTUDO = null;
const BIBLIAS = {}, INDICES = {};
async function getJSON(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + " " + r.status); return r.json(); }
async function carregarBase() { [META, VERS] = await Promise.all([getJSON("data/canonical/meta.json"), getJSON("data/canonical/versions.json")]); }
const versaoInfo = id => VERS.find(v => v.id === id) || VERS[0];
async function getBiblia(id) {
  if (BIBLIAS[id]) return BIBLIAS[id];
  // Cada versão fica em 2 partes (AT: livros 0-38, NT: 39-65) para caber nos limites de upload do GitHub
  const base = versaoInfo(id).arquivo.replace(/\.json$/, "");
  const [a, b] = await Promise.all([getJSON(base + "-1.json"), getJSON(base + "-2.json")]);
  BIBLIAS[id] = a.concat(b);   // [livro][capítulo][versículo]
  return BIBLIAS[id];
}
async function getEstudo() {
  if (ESTUDO) return ESTUDO;
  const [S, N, T] = await Promise.all([getJSON("data/study/strong.json"), getJSON("data/study/notes.json"), getJSON("data/study/tradicao.json").catch(() => ({ v: {} }))]);
  ESTUDO = { S, D: N.dispensacoes, N: N.versiculos, T: T.v };
  return ESTUDO;
}
const nomeLivro = b => META[b][0];
const abrevLivro = b => META[b][1];
const nCaps = b => META[b][2].length;
const ehAT = b => b < 39;
const refTxt = (b, c, v) => `${nomeLivro(b)} ${c}${v ? ":" + v : ""}`;
const refCurta = (b, c, v) => `${abrevLivro(b)} ${c}${v ? ":" + v : ""}`;
const ckey = (b, c) => b + "." + c;
const lido = (b, c) => !!est.lidos[ckey(b, c)];

/* ========== 4) PAINEL INFERIOR (com botão Voltar do celular) ========== */
let painelAberto = false, focoAnterior = null;
function abrirPainel(titulo, html, aoMontar) {
  $("#painelTitulo").textContent = titulo;
  const corpo = $("#painelCorpo"); corpo.innerHTML = html; corpo.scrollTop = 0;
  if (!painelAberto) { history.pushState({ painel: 1 }, ""); focoAnterior = document.activeElement; }
  painelAberto = true;
  $("#fundo").hidden = false; $("#painel").hidden = false;
  if (aoMontar) aoMontar(corpo);
  $("#painelFechar").focus({ preventScroll: true });
}
function fecharPainel(manual = true) {
  if (!painelAberto) return;
  painelAberto = false;
  $("#fundo").hidden = true; $("#painel").hidden = true;
  if (manual && history.state && history.state.painel) history.back();
  if (focoAnterior && focoAnterior.focus) { try { focoAnterior.focus({ preventScroll: true }); } catch (e) {} }
}
addEventListener("popstate", () => { if (painelAberto) fecharPainel(false); });
addEventListener("keydown", e => { if (e.key === "Escape") fecharPainel(); });
$("#painelFechar").onclick = () => fecharPainel();
$("#fundo").onclick = () => fecharPainel();

/* ========== 5) LEITURA ========== */
let tokLer = 0;
const SETA_E = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', SETA_D = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
function vizinho(b, c, d) {
  c += d;
  if (c < 1) { if (b === 0) return null; b--; c = nCaps(b); }
  else if (c > nCaps(b)) { if (b === 65) return null; b++; c = 1; }
  return [b, c];
}
// Palavras com exegese/Strong: sublinhadas no texto, levam direto ao estudo daquela palavra.
let KW = null;
function indiceKW(E) {
  if (KW || !E) return KW;
  KW = { H: [], G: [] };
  for (const [code, w] of Object.entries(E.S)) for (const k of (w.k || [])) KW[code[0]].push([semAcento(k), code]);
  return KW;
}
function marcarPalavras(t, b, c, v, E) {
  const nota = E && (E.N[`${b}.${c}.${v}`] || E.T[`${b}.${c}.${v}`]), K = E && indiceKW(E);
  if (!K) return { html: esc(t), tem: false };
  const lista = K[ehAT(b) ? "H" : "G"];
  let out = "", ult = 0, n = 0, m; const re = /[\p{L}]+/gu;
  while ((m = re.exec(t))) {
    const s = semAcento(m[0].toLowerCase()), hit = lista.find(([k]) => s === k || (k.length >= 5 && s.startsWith(k)));
    out += esc(t.slice(ult, m.index));
    if (hit) { n++; out += `<span class="ws" role="link" tabindex="0" data-code="${hit[1]}">${esc(m[0])}</span>`; } else out += esc(m[0]);
    ult = m.index + m[0].length;
  }
  return { html: out + esc(t.slice(ult)), tem: n > 0 || !!nota, soNota: n === 0 && !!nota };
}
async function renderLer(v) {
  const el = $("#v-ler"), tok = ++tokLer;
  let { b, c } = prefs;
  if (!META[b] || c < 1 || c > nCaps(b)) { b = 0; c = 1; prefs.b = 0; prefs.c = 1; }
  const ant = vizinho(b, c, -1), prox = vizinho(b, c, 1);
  const cab = `<div class="barra-ler">
      <button class="seta" id="lerAnt" aria-label="Capítulo anterior" ${ant ? "" : "disabled"}>${SETA_E}</button>
      <button class="sel-livro" id="lerSel" aria-label="Escolher livro e capítulo"><span>${esc(refTxt(b, c))}</span><small>${esc(versaoInfo(prefs.versao).sigla)} ▾</small></button>
      <button class="seta" id="lerProx" aria-label="Próximo capítulo" ${prox ? "" : "disabled"}>${SETA_D}</button></div>`;
  el.innerHTML = cab + '<div class="carregando">Abrindo a Bíblia…</div>';
  let bib, E = null;
  try { bib = await getBiblia(prefs.versao); }
  catch (e) { if (tok === tokLer) el.innerHTML = cab + '<div class="vazio">Esta versão ainda não foi baixada e você está sem internet. Em <b>Mais → Versões</b>, escolha a Tradução Brasileira ou conecte-se para baixar.</div>'; ligarLer(); return; }
  if (tok !== tokLer) return;
  try { E = await getEstudo(); } catch (_) { E = null; }   // sem os dados de estudo, o texto aparece sem marcas
  if (tok !== tokLer) return;
  const vs = (bib[b] && bib[b][c - 1]) || [];
  const notas = Object.keys(est.notas);
  const html = vs.map((t, i) => {
    if (!t) return "";
    const m = marcarPalavras(t, b, c, i + 1, E), minha = notas.includes(`${b}.${c}.${i + 1}`) ? " tem-nota" : "";
    return m.tem
      ? `<p class="v${m.soNota ? " so-nota" : ""}${minha}" data-v="${i + 1}" tabindex="0" role="button" aria-label="Versículo ${i + 1}. Toque para copiar ou abrir o estudo."><span class="n">${i + 1}</span>${m.html}</p>`
      : `<p class="v sem-estudo${minha}" data-v="${i + 1}" tabindex="0" role="button" aria-label="Versículo ${i + 1}. Sem estudo cadastrado."><span class="n">${i + 1}</span>${m.html}</p>`;
  }).join("");
  const feito = lido(b, c);
  el.innerHTML = cab + `<article class="texto" id="texto" lang="pt-BR"><h2 class="cap-titulo">${esc(refTxt(b, c))}</h2>${html}</article>
    <p class="dica-toque">Toque em um versículo para ver o original, o léxico e as notas · deslize para mudar de capítulo</p>
    <div class="rodape-cap">
      <button class="btn ${feito ? "lido-ok" : ""}" id="btnLido">${feito ? "✓ Capítulo lido" : "Marcar capítulo como lido"}</button>
      ${prox ? '<button class="btn ghost" id="btnProx">Próximo capítulo →</button>' : ""}</div>`;
  ligarLer();
  if (v) {
    const p = $(`#texto .v[data-v="${v}"]`, el);
    if (p) { p.classList.add("sel"); setTimeout(() => p.scrollIntoView({ block: "center" }), 60); setTimeout(() => p.classList.remove("sel"), 4500); }
  } else window.scrollTo(0, 0);
}
// Toque no versículo: mostra, ao lado, um menu discreto (copiar / abrir estudo)
function fecharMenuVerso() { $$(".menu-v").forEach(m => { m.parentElement.classList.remove("sel"); m.remove(); }); }
function menuVerso(p) {
  const aberto = !!p.querySelector(".menu-v"); fecharMenuVerso(); if (aberto) return;
  const m = document.createElement("span"); m.className = "menu-v";
  m.innerHTML = '<button type="button" data-mv="copiar">Copiar vers.</button>' + (p.classList.contains("sem-estudo") ? '<small class="sem-txt">Sem estudo neste versículo</small>' : '<button type="button" data-mv="estudo">Abrir estudo</button>');
  p.appendChild(m); p.classList.add("sel");
}
async function acaoVerso(acao, p) {
  if (!p) return;
  const v = +p.dataset.v, b = prefs.b, c = prefs.c;
  fecharMenuVerso();
  if (acao === "estudo") { abrirEstudo(b, c, v); return; }
  try {
    const bib = await getBiblia(prefs.versao), texto = (bib[b][c - 1] || [])[v - 1] || "";
    await navigator.clipboard.writeText(`${refTxt(b, c, v)} (${versaoInfo(prefs.versao).sigla}) — ${texto}`); aviso("Versículo copiado");
  } catch (_) { aviso("Não foi possível copiar"); }
}
document.addEventListener("click", e => { if (!e.target.closest(".v")) fecharMenuVerso(); });
function ligarLer() {
  const el = $("#v-ler");
  const ir = (d) => { const n = vizinho(prefs.b, prefs.c, d); if (n) irPara(n[0], n[1]); };
  const a = $("#lerAnt", el), p = $("#lerProx", el), s = $("#lerSel", el);
  if (a) a.onclick = () => ir(-1);
  if (p) p.onclick = () => ir(1);
  if (s) s.onclick = abrirSeletor;
  const bp = $("#btnProx", el); if (bp) bp.onclick = () => ir(1);
  const bl = $("#btnLido", el);
  if (bl) bl.onclick = () => { marcarCapitulo(prefs.b, prefs.c, !lido(prefs.b, prefs.c)); renderLer(); };
  const t = $("#texto", el); if (!t) return;
  t.onclick = e => {
    const ws = e.target.closest(".ws");
    if (ws) { fecharMenuVerso(); abrirEstudo(prefs.b, prefs.c, +ws.closest(".v").dataset.v, undefined, ws.dataset.code); return; }
    const mb = e.target.closest("[data-mv]");
    if (mb) { acaoVerso(mb.dataset.mv, mb.closest(".v")); return; }
    const p = e.target.closest(".v"); if (!p) return;
    if (String(getSelection()).length > 0) return; // não abre o menu se a pessoa está selecionando texto
    menuVerso(p);
  };
  t.onkeydown = e => { if (e.target.closest("[data-mv]")) return; const w = e.target.closest(".ws"); if (w && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrirEstudo(prefs.b, prefs.c, +w.closest(".v").dataset.v, undefined, w.dataset.code); return; } if (e.key === "Enter" || e.key === " ") { const p = e.target.closest(".v"); if (p) { e.preventDefault(); menuVerso(p); } } };
  let x0 = 0, y0 = 0;                                     // deslizar: capítulo anterior/próximo
  t.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  t.addEventListener("touchend", e => {
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 90 && Math.abs(dy) < 50) ir(dx < 0 ? 1 : -1);
  }, { passive: true });
}
function irPara(b, c, v) {
  prefs.b = b; prefs.c = c; salvarPrefs();
  if (abaAtual !== "ler") mostrarAba("ler", { v }); else renderLer(v);
}
function abrirSeletor() {
  const vers = () => `<div class="livros-chips" style="flex-wrap:wrap">${VERS.map(v => `<button class="chip" data-ver="${v.id}" aria-pressed="${v.id === prefs.versao}">${esc(v.sigla)}</button>`).join("")}</div>`;
  const livros = () => {
    const bt = (b) => { const tot = nCaps(b); let n = 0; for (let c = 1; c <= tot; c++) if (lido(b, c)) n++; return `<button data-b="${b}" class="${n === tot ? "ok" : ""}">${esc(nomeLivro(b))}<i>${n === tot ? "✓" : tot}</i></button>`; };
    return `<h3 class="sub">Versão</h3>${vers()}<h3 class="sub">Antigo Testamento</h3><div class="grade-livros">${META.slice(0, 39).map((_, b) => bt(b)).join("")}</div>
      <h3 class="sub">Novo Testamento</h3><div class="grade-livros">${META.slice(39).map((_, i) => bt(i + 39)).join("")}</div>`;
  };
  const caps = (b) => `<button class="btn ghost peq" data-voltar>← Livros</button><h3 class="sub">${esc(nomeLivro(b))} — escolha o capítulo</h3>
    <div class="grade-caps">${META[b][2].map((_, i) => `<button data-c="${i + 1}" class="${lido(b, i + 1) ? "lido" : ""} ${b === prefs.b && i + 1 === prefs.c ? "atual" : ""}">${i + 1}</button>`).join("")}</div>`;
  const versos = (b, cap, n) => `<button class="btn ghost peq" data-voltar-caps>← Capítulos</button><h3 class="sub">${esc(refTxt(b, cap))} — escolha o versículo</h3>
    <div class="acoes" style="margin-bottom:10px"><button class="btn ouro" data-todo>Ler o capítulo inteiro</button></div>
    <div class="grade-caps">${Array.from({ length: n }, (_, k) => `<button data-vv="${k + 1}">${k + 1}</button>`).join("")}</div>`;
  // abre direto nos capítulos do livro em que a pessoa está
  abrirPainel("Livro, capítulo e versículo", caps(prefs.b), c => {
    c.dataset.b = prefs.b;
    c.addEventListener("click", async e => {
      const x = e.target.closest("button"); if (!x) return;
      if (x.dataset.ver) { prefs.versao = x.dataset.ver; salvarPrefs(); c.innerHTML = livros(); return; }
      if (x.dataset.b) { c.dataset.b = x.dataset.b; c.innerHTML = caps(+x.dataset.b); c.scrollTop = 0; return; }
      if (x.dataset.voltar !== undefined) { c.innerHTML = livros(); c.scrollTop = 0; return; }
      if (x.dataset.voltarCaps !== undefined) { c.innerHTML = caps(+c.dataset.b); c.scrollTop = 0; return; }
      if (x.dataset.c) {
        const b = +c.dataset.b, cap = +x.dataset.c; c.dataset.c = cap;
        let n = 0; try { const bib = await getBiblia(prefs.versao); n = (bib[b][cap - 1] || []).length; } catch (err) {}
        if (!n) { fecharPainel(); irPara(b, cap); return; }
        c.innerHTML = versos(b, cap, n); c.scrollTop = 0; return;
      }
      if (x.dataset.todo !== undefined) { const b = +c.dataset.b, cap = +c.dataset.c; fecharPainel(); irPara(b, cap); return; }
      if (x.dataset.vv) { const b = +c.dataset.b, cap = +c.dataset.c, v = +x.dataset.vv; fecharPainel(); irPara(b, cap, v); }
    });
  });
}
function marcarCapitulo(b, c, on) {
  const k = ckey(b, c);
  if (on) { est.lidos[k] = hojeISO(); est.dias[hojeISO()] = (est.dias[hojeISO()] || 0) + 1; }
  else delete est.lidos[k];
  salvarEst(); verificarMedalhas();
}

/* ========== 5b) INÍCIO: todos os livros, com link direto ========== */
function renderInicio() {
  const el = $("#v-inicio");
  const cartao = (b) => { const tot = nCaps(b); let n = 0; for (let c = 1; c <= tot; c++) if (lido(b, c)) n++;
    return `<a class="livro-link ${n === tot ? "ok" : ""}" href="#l/${b}" data-livro-ir="${b}"><span>${esc(nomeLivro(b))}</span><i>${n === tot ? "✓" : n ? n + "/" + tot : tot + " cap."}</i></a>`; };
  const ult = META[prefs.b] ? `<a class="continuar" href="#l/${prefs.b}/${prefs.c}" data-livro-ir="${prefs.b}" data-cap="${prefs.c}"><small>Continuar de onde parei</small><b>${esc(refTxt(prefs.b, prefs.c))}</b><span>${esc(versaoInfo(prefs.versao).sigla)} ›</span></a>` : "";
  el.innerHTML = `<h2 class="t">Bíblia e Concordância</h2>${ult}
    <h3 class="sub">Antigo Testamento · 39 livros</h3><div class="grade-livros livros-inicio">${META.slice(0, 39).map((_, b) => cartao(b)).join("")}</div>
    <h3 class="sub">Novo Testamento · 27 livros</h3><div class="grade-livros livros-inicio">${META.slice(39).map((_, i) => cartao(i + 39)).join("")}</div>
    <p class="suave" style="font-size:.8rem;margin:14px 0">Toque em um livro para abrir no capítulo 1. Para ir a outro capítulo, use o título na aba Ler.</p><div data-rbc-convite></div>`;
  window.RBCConvite && RBCConvite.montar();
  if (!el.dataset.ligado) {
    el.dataset.ligado = "1";
    el.addEventListener("click", e => {
      const a = e.target.closest("[data-livro-ir]"); if (!a) return;
      e.preventDefault(); irPara(+a.dataset.livroIr, a.dataset.cap ? +a.dataset.cap : 1);
    });
  }
}

/* ========== 6) CONCORDÂNCIA (busca por trecho, sem acento, em ordem canônica) ========== */
const busca = { q: "", escopo: "todos", inteira: false, livro: null, mostrar: 50, ver: null, pronta: false };
async function indice(id) {
  if (INDICES[id]) return INDICES[id];
  const bib = await getBiblia(id);
  let n = 0; bib.forEach(l => l.forEach(c => { n += c.length; }));
  const bk = new Uint8Array(n), ch = new Uint8Array(n), vs = new Uint8Array(n), off = new Int32Array(n + 1);
  const partes = new Array(n); let i = 0, pos = 0, ntIni = n;
  bib.forEach((l, b) => { if (b === 39) ntIni = i; l.forEach((c, ci) => c.forEach((t, vi) => {
    const s = semAcento(t); partes[i] = s; bk[i] = b; ch[i] = ci + 1; vs[i] = vi + 1; off[i] = pos; pos += s.length + 1; i++;
  })); });
  off[n] = pos;
  return (INDICES[id] = { n, bk, ch, vs, off, blob: partes.join("\n"), ntIni, bib });
}
const ehLetra = c => (c >= "a" && c <= "z") || (c >= "0" && c <= "9");
function buscar(ix, q, escopo, inteira) {
  const [bi, bf] = Array.isArray(inteira) ? inteira : [inteira, inteira];
  const { blob, off, bk, n } = ix, L = q.length;
  const vis = [], cont = [], porLivro = new Array(66).fill(0), vPorLivro = new Array(66).fill(0);
  let de = escopo === "nt" ? off[ix.ntIni] : 0, ate = escopo === "at" ? off[ix.ntIni] : blob.length;
  let p, vi = escopo === "nt" ? ix.ntIni : 0, total = 0, atual = -1;
  while ((p = blob.indexOf(q, de)) !== -1 && p < ate) {
    if ((bi && p > 0 && ehLetra(blob[p - 1])) || (bf && ehLetra(blob[p + L] || " "))) { de = p + 1; continue; }
    while (off[vi + 1] <= p) vi++;
    if (vi !== atual) { atual = vi; vis.push(vi); cont.push(0); vPorLivro[bk[vi]]++; }
    cont[cont.length - 1]++; porLivro[bk[vi]]++; total++;
    de = p + L;
  }
  return { vis, cont, porLivro, vPorLivro, total };
}
function destacar(texto, q, inteira) {
  const [bi, bf] = Array.isArray(inteira) ? inteira : [inteira, inteira];
  const nt = semAcento(texto), L = q.length; let out = "", ult = 0, p = 0;
  while ((p = nt.indexOf(q, p)) !== -1) {
    if ((bi && p > 0 && ehLetra(nt[p - 1])) || (bf && ehLetra(nt[p + L] || " "))) { p++; continue; }
    out += esc(texto.slice(ult, p)) + "<mark>" + esc(texto.slice(p, p + L)) + "</mark>"; ult = p + L; p += L;
  }
  return out + esc(texto.slice(ult));
}
// Palavras de ligação: não contam na busca por "todas as palavras"
const STOP = new Set("o a os as um uma uns umas de do da dos das e em no na nos nas que se por para com ao aos me te lhe ha".split(" "));
// Fallback para frases: versículos em que as palavras importantes aparecem JUNTAS (próximas), mesmo com palavras diferentes no meio
// ex.: "Jeová é meu pastor" acha "Jeová é o meu pastor". Começo de palavra sempre; fim de palavra só para termos curtos.
function posTermo(s, t) {
  const r = [], fimRigido = t.length <= 4; let p = 0;
  while ((p = s.indexOf(t, p)) !== -1) {
    if (!(p > 0 && ehLetra(s[p - 1])) && (!fimRigido || !ehLetra(s[p + t.length] || " "))) r.push(p);
    p++;
  }
  return r;
}
function achaProximo(s, termos) {
  const pos = termos.map(t => posTermo(s, t)); if (pos.some(x => !x.length)) return null;
  const lim = 20 + 15 * termos.length; let melhor = null, mSpan = 1e9;
  for (const a of pos[0]) {
    let lo = a, hi = a + termos[0].length; const marcas = [[a, a + termos[0].length]];
    for (let k = 1; k < termos.length; k++) {
      let b = pos[k][0]; for (const x of pos[k]) if (Math.abs(x - a) < Math.abs(b - a)) b = x;
      lo = Math.min(lo, b); hi = Math.max(hi, b + termos[k].length); marcas.push([b, b + termos[k].length]);
    }
    if (hi - lo < mSpan) { mSpan = hi - lo; melhor = marcas; }
  }
  return mSpan <= lim ? melhor : null;
}
const termosChave = q => q.split(" ").filter(t => !STOP.has(t));
function buscarPalavras(ix, termos, escopo) {
  const { blob, off, bk, n } = ix, vis = [], cont = [], porLivro = new Array(66).fill(0), vPorLivro = new Array(66).fill(0);
  const de = escopo === "nt" ? ix.ntIni : 0, ate = escopo === "at" ? ix.ntIni : n;
  for (let i = de; i < ate; i++) {
    if (!achaProximo(blob.slice(off[i], off[i + 1] - 1), termos)) continue;
    vis.push(i); cont.push(1); porLivro[bk[i]]++; vPorLivro[bk[i]]++;
  }
  return { vis, cont, porLivro, vPorLivro, total: vis.length, fb: true };
}
function destacarMulti(texto, termos) {
  const marcas = achaProximo(semAcento(texto), termos); if (!marcas) return esc(texto);
  marcas.sort((x, y) => x[0] - y[0]); let out = "", ult = 0;
  for (const [i, j] of marcas) { if (i < ult) continue; out += esc(texto.slice(ult, i)) + "<mark>" + esc(texto.slice(i, j)) + "</mark>"; ult = j; }
  return out + esc(texto.slice(ult));
}
function renderBuscar() {
  const el = $("#v-buscar");
  if (!busca.pronta) {
    busca.pronta = true; busca.ver = "*";
    el.innerHTML = `<div class="campo-busca">
      <div class="linha"><input type="search" id="q" placeholder="Palavra, trecho ou referência: amor, Salmos 23:1…" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" aria-label="Buscar na Bíblia"></div>
      <div class="opcoes">
        <button class="chip" data-esc="todos">Toda a Bíblia</button><button class="chip" data-esc="at">Antigo T.</button><button class="chip" data-esc="nt">Novo T.</button>
        <button class="chip" id="bInteira" aria-pressed="false">Palavra inteira</button>
        <button class="chip" id="bVer" aria-label="Trocar versão da busca"></button></div></div>
      <div id="resultados"><p class="vazio">Busca em <b>todas as versões</b> de uma vez: o versículo aparece mesmo que a palavra só exista em uma delas. Ignora acentos e maiúsculas e acha a palavra no <b>início</b>, no <b>meio</b> ou no <b>fim</b>.<br>Ex.: <b>amor</b>, <b>justific</b>, <b>pastor</b>, <b>Salmos 23:1</b>.</p></div>`;
    const q = $("#q", el); let t;
    q.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { busca.q = q.value; busca.livro = null; busca.mostrar = 50; rodarBusca(); }, 180); });
    q.addEventListener("keydown", e => { if (e.key === "Enter") q.blur(); });
    el.addEventListener("click", e => {
      const b = e.target.closest("button, a"); if (!b) return;
      if (b.dataset.esc) { busca.escopo = b.dataset.esc; busca.livro = null; busca.mostrar = 50; rodarBusca(); }
      else if (b.id === "bInteira") { busca.inteira = !busca.inteira; busca.mostrar = 50; rodarBusca(); }
      else if (b.id === "bVer") { const ciclo = ["*", ...VERS.map(v => v.id)], i = ciclo.indexOf(busca.ver); busca.ver = ciclo[(i + 1) % ciclo.length]; busca.mostrar = 50; rodarBusca(); }
      else if (b.dataset.livro !== undefined) { busca.livro = b.dataset.livro === "" ? null : +b.dataset.livro; busca.mostrar = 50; rodarBusca(true); }
      else if (b.dataset.mais !== undefined) { busca.mostrar += 50; rodarBusca(true); }
      else if (b.dataset.abrir) { e.preventDefault(); const [bb, cc, vv] = b.dataset.abrir.split(".").map(Number); irPara(bb, cc, vv); }
    });
    el.addEventListener("click", e => { const r = e.target.closest(".rt"); if (r) { const [bb, cc, vv] = r.dataset.estudo.split(".").map(Number); abrirEstudo(bb, cc, vv, r.dataset.ver || prefs.versao); } });
  }
  $("#q", el).value = busca.q;
  rodarBusca(true);
}
// Referência digitada (ex.: "Salmos 23:1", "sl 23", "1 jo 4:8") → [livro, capítulo, versículo|0]
function refDigitada(txt) {
  const m = txt.trim().match(/^(.+?)\s+(\d{1,3})(?:\s*[:.,]\s*(\d{1,3}))?$/); if (!m) return null;
  const nome = semAcento(m[1]).replace(/[\s.]/g, ""); if (nome.length < 2) return null;
  const n = META.map(x => semAcento(x[0]).replace(/\s/g, "")), ab = META.map(x => semAcento(x[1]).replace(/\s/g, ""));
  let b = n.indexOf(nome); if (b < 0) b = ab.indexOf(nome);
  if (b < 0 && nome.length >= 3) b = n.findIndex(x => x.startsWith(nome));
  if (b < 0 || +m[2] < 1 || +m[2] > nCaps(b)) return null;
  return [b, +m[2], m[3] ? +m[3] : 0];
}
async function rodarBusca(manterScroll) {
  const el = $("#v-buscar"), res = $("#resultados", el), TODAS = busca.ver === "*";
  $$("[data-esc]", el).forEach(b => b.setAttribute("aria-pressed", b.dataset.esc === busca.escopo));
  $("#bInteira", el).setAttribute("aria-pressed", busca.inteira);
  $("#bVer", el).textContent = (TODAS ? "Todas as versões" : versaoInfo(busca.ver).sigla) + " ▾";
  const q = semAcento(busca.q).trim().replace(/\s+/g, " ");
  const tok = (rodarBusca.tok = (rodarBusca.tok || 0) + 1);
  // 1) o que foi digitado é uma referência? (Salmos 23:1)
  const rf = META && refDigitada(busca.q);
  if (rf) {
    const [b, c, v] = rf, vid = TODAS ? prefs.versao : busca.ver; let txt = "";
    try { const bib = await getBiblia(vid); txt = v ? ((bib[b][c - 1] || [])[v - 1] || "") : ""; } catch (e) {}
    if (tok !== rodarBusca.tok) return;
    const k = `${b}.${c}.${v || 1}`;
    res.innerHTML = `<p class="resumo">Referência: <b>${esc(refTxt(b, c, v || 0))}</b></p>
      <article class="res"><div class="ref"><a href="#" data-abrir="${k}">${esc(refTxt(b, c, v || 0))}</a><a href="#" class="abrir-cap" data-abrir="${k}">Abrir ${v ? "versículo" : "capítulo"} ›</a></div>
      ${txt ? `<p class="rt" data-estudo="${k}" data-ver="${esc(vid)}">${esc(txt)}</p>` : ""}</article>`;
    return;
  }
  if (q.length < 2) { res.innerHTML = `<p class="vazio">${q.length ? "Digite pelo menos 2 letras." : "Digite uma palavra ou trecho para buscar."}</p>`; return; }
  // 2) busca por texto: em uma versão ou em todas (a versão escolhida primeiro; as demais vão entrando)
  // frase com várias palavras: não deixa "o senhor" casar com "do senhor" (palavras de ligação nas pontas exigem início/fim de palavra)
  const ws = q.split(" ");
  busca.lim = busca.inteira ? [true, true] : ws.length > 1 ? [STOP.has(ws[0]), STOP.has(ws[ws.length - 1])] : [false, false];
  const ids = TODAS ? [prefs.versao, ...VERS.map(v => v.id).filter(i => i !== prefs.versao)] : [busca.ver];
  const feitos = [];
  for (let k = 0; k < ids.length; k++) {
    if (!INDICES[ids[k]] && k === 0) res.innerHTML = '<div class="carregando">Preparando a busca offline…</div>';
    let ix;
    try { await new Promise(r => setTimeout(r, 0)); ix = await indice(ids[k]); }
    catch (e) { if (!TODAS) { res.innerHTML = '<p class="vazio">Esta versão não está disponível sem internet. Toque em <b>' + esc(versaoInfo(busca.ver).sigla) + '</b> para trocar.</p>'; return; } continue; }
    if (tok !== rodarBusca.tok) return;
    let R = buscar(ix, q, busca.escopo, busca.lim);
    if (!R.total && termosChave(q).length >= 2) R = buscarPalavras(ix, termosChave(q), busca.escopo);
    feitos.push({ id: ids[k], ix, R });
    desenharBusca(res, feitos, q, TODAS, k < ids.length - 1, ids.length, k > 0 || manterScroll);
  }
  if (!feitos.length) res.innerHTML = '<p class="vazio">As versões ainda não foram baixadas e você está sem internet.</p>';
}
function desenharBusca(res, feitos, q, TODAS, pendente, totalVers, manterScroll) {
  // junta os resultados de cada versão por versículo (livro.capítulo.versículo), em ordem canônica
  const mapa = new Map();
  for (const f of feitos) f.R.vis.forEach((vi, i) => {
    const ix = f.ix, k = ix.bk[vi] * 1e6 + ix.ch[vi] * 1e3 + ix.vs[vi];
    let e = mapa.get(k); if (!e) { e = { k, b: ix.bk[vi], c: ix.ch[vi], v: ix.vs[vi], vs: [] }; mapa.set(k, e); }
    e.vs.push({ f, n: f.R.cont[i] });
  });
  const todos = [...mapa.values()].sort((x, y) => x.k - y.k);
  const porLivro = new Array(66).fill(0);
  todos.forEach(e => porLivro[e.b]++);
  const nome = esc(busca.q.trim());
  if (!todos.length) { res.innerHTML = pendente ? '<div class="carregando">Buscando nas versões…</div>' : `<p class="vazio">Nenhuma ocorrência de <mark>${nome}</mark> ${TODAS ? "em nenhuma das versões" : "em " + esc(versaoInfo(busca.ver).sigla)}.</p>`; return; }
  const lista = busca.livro === null ? todos : todos.filter(e => e.b === busca.livro);
  const chips = [`<button class="chip ${busca.livro === null ? "on" : ""}" data-livro="">Todos <b>${fmt(todos.length)}</b></button>`]
    .concat(porLivro.map((n, b) => n ? `<button class="chip ${busca.livro === b ? "on" : ""}" data-livro="${b}">${esc(abrevLivro(b))} <b>${fmt(n)}</b></button>` : "")).join("");
  const R0 = feitos[0].R, nv = todos.length;
  const resumo = TODAS
    ? `<b>${fmt(nv)}</b> ${nv === 1 ? "versículo" : "versículos"} — <mark>${nome}</mark> <span class="suave">(em ${feitos.length}${pendente ? " de " + totalVers : ""} ${feitos.length === 1 && !pendente ? "versão" : "versões"}, ordem canônica${pendente ? " · buscando nas demais…" : ""})</span>`
    : `<b>${fmt(R0.total)}</b> ${R0.total === 1 ? "ocorrência" : "ocorrências"} em <b>${fmt(nv)}</b> ${nv === 1 ? "versículo" : "versículos"} — <mark>${nome}</mark> <span class="suave">(${esc(versaoInfo(busca.ver).sigla)}, ordem canônica)</span>`;
  const aviso2 = feitos.some(f => f.R.fb) ? `<p class="suave" style="font-size:.8rem;margin:-4px 0 8px">Algumas versões não têm a frase exata: nelas, aparecem versículos que trazem as palavras principais juntas.</p>` : "";
  let html = `<p class="resumo">${resumo}</p>${aviso2}<div class="livros-chips" aria-label="Filtrar por livro">${chips}</div>`;
  let ult = -1;
  for (const e of lista.slice(0, busca.mostrar)) {
    const { b, c, v } = e, p = e.vs[0], txt = p.f.ix.bib[b][c - 1][v - 1], k = `${b}.${c}.${v}`;
    if (b !== ult) { ult = b; html += `<div class="grupo-livro"><span>${esc(nomeLivro(b))}</span><span>${fmt(porLivro[b])} vers.</span></div>`; }
    const outras = e.vs.slice(1).map(x => esc(versaoInfo(x.f.id).sigla));
    html += `<article class="res"><div class="ref"><a href="#" data-abrir="${k}">${esc(refTxt(b, c, v))}</a>${p.n > 1 ? `<span class="qtd">${p.n}× neste versículo</span>` : ""}${TODAS ? `<span class="vt">${esc(versaoInfo(p.f.id).sigla)}</span>` : ""}<a href="#" class="abrir-cap" data-abrir="${k}">Abrir capítulo ›</a></div><p class="rt" data-estudo="${k}" data-ver="${esc(p.f.id)}">${p.f.R.fb ? destacarMulti(txt, termosChave(q)) : destacar(txt, q, busca.lim)}</p>${TODAS && outras.length ? `<p class="tambem">Também em: ${outras.join(", ")}</p>` : ""}</article>`;
  }
  if (lista.length > busca.mostrar) html += `<div style="text-align:center;margin:12px 0"><button class="btn" data-mais>Mostrar mais (${fmt(lista.length - busca.mostrar)} restantes)</button></div>`;
  const y = scrollY; res.innerHTML = html; if (manterScroll) scrollTo(0, y);
}
function buscarTermo(termo, escopo) {
  fecharPainel(); busca.q = termo; busca.livro = null; busca.mostrar = 50; busca.escopo = escopo || "todos"; busca.ver = prefs.versao;
  mostrarAba("buscar");
}

/* ========== 7) ESTUDO: texto + exegese lexical + nota teológica ========== */
const IDIOMA = { "hebraico": ["he", "rtl"], "aramaico": ["arc", "rtl"], "grego koiné": ["grc", "ltr"] };
function cartaoLex(code, S, extra = "") {
  const w = S[code]; if (!w) return "";
  const [lang, dir] = IDIOMA[w.l] || ["", "ltr"];
  return `<div class="lex" data-lex="${code}"><div class="orig" lang="${lang}" dir="${dir}">${esc(w.o)}</div>
    <div class="meta"><b>${esc(w.t)}</b><i>(${esc(w.p)})</i><span class="codigo">${esc(code)}</span></div>
    <div class="cls">${esc(w.c)} · ${esc(w.l)}</div><p>${esc(w.m)}</p>${extra ? `<p class="suave"><small>${esc(extra)}</small></p>` : ""}
    ${w.k && w.k.length ? `<button class="btn ghost peq" data-busca="${esc(w.k[0])}" data-esc="${code[0] === "H" ? "at" : "nt"}">Buscar na Bíblia (concordância)</button>` : ""}</div>`;
}
function dispensacaoDe(D, b, c, v) {
  let cur = D[0];
  for (const d of D) { const [db, dc, dv] = d.i; if (b > db || (b === db && (c > dc || (c === dc && v >= dv)))) cur = d; else break; }
  return cur;
}
async function abrirEstudo(b, c, v, verId, foco) {
  const ref = refTxt(b, c, v), vid = verId || prefs.versao;
  abrirPainel("Estudo · " + ref, '<div class="carregando">Carregando estudo…</div>');
  let bib, E;
  try { [bib, E] = await Promise.all([getBiblia(vid), getEstudo()]); }
  catch (e) { $("#painelCorpo").innerHTML = '<p class="vazio">Não foi possível carregar os dados de estudo sem internet.</p>'; return; }
  if (!painelAberto) return;
  const texto = (bib[b][c - 1] || [])[v - 1] || "";
  const chave = `${b}.${c}.${v}`, nota = E.N[chave], disp = dispensacaoDe(E.D, b, c, v);
  // palavras do original citadas especificamente neste versículo
  const diretos = nota ? nota.o : [];
  // sugestões por palavra-chave (indicativas): termos do léxico relacionados às palavras do versículo
  const palavras = new Set(semAcento(texto).match(/[a-z]+/g) || []);
  const sug = [];
  for (const [code, w] of Object.entries(E.S)) {
    if ((code[0] === "H") !== ehAT(b) || diretos.includes(code) || code === foco || !w.k.length) continue;
    if (w.k.some(k => palavras.has(k) || (k.length >= 5 && [...palavras].some(p => p.startsWith(k))))) sug.push(code);
    if (sug.length >= 8) break;
  }
  const minha = est.notas[chave] || "";
  const trad = E.T[chave] || [];
  const secTrad = trad.length ? `
  <section class="sec s-trad"><span class="etiqueta">Vozes da tradição · pais e mestres da Igreja</span>
    <p class="aviso-teo">Trechos de comentaristas antigos (séc. II–XI) de domínio público, com autor, obra e link da fonte. A tradução para o português é <b>livre e resumida</b> a partir do inglês; confira sempre a fonte. São leituras históricas, não texto bíblico.</p>
    ${trad.map(e => `<blockquote class="trad"><p>${esc(e.t)}</p><footer><b>${esc(e.a)}</b>${e.y ? ` (c. ${e.y})` : ""} · <i>${esc(e.o)}</i> · <a href="${esc(e.u)}" target="_blank" rel="noopener">fonte ↗</a></footer></blockquote>`).join("")}
  </section>` : "";
  const html = `
  <section class="sec s-texto"><span class="etiqueta">Texto bíblico explícito</span>
    <blockquote>${esc(texto)}</blockquote>
    <p class="fonte">${esc(ref)} · ${esc(versaoInfo(vid).nome)} (${esc(versaoInfo(vid).licenca.toLowerCase())})</p>
    <div class="acoes"><button class="btn ghost peq" data-copiar>Copiar versículo</button><button class="btn ghost peq" data-ler>Abrir capítulo</button></div></section>

  <section class="sec s-lex"><span class="etiqueta">Exegese lexical · línguas originais</span>
    <p class="suave" style="font-size:.84rem">Formato do léxico de Strong (domínio público): termo original, transliteração, fonética em português, código, classe gramatical e significado literal. <b>RR</b> = som gutural (ח/χ); letras maiúsculas = sílaba tônica.</p>
    ${foco && E.S[foco] && !diretos.includes(foco) ? `<h3 class="sub">Palavra tocada</h3>${cartaoLex(foco, E.S)}` : ""}
    ${nota ? `<h3 class="sub">Palavras do original neste versículo</h3>${nota.o.map(code => cartaoLex(code, E.S)).join("")}${nota.obs ? `<p class="suave" style="margin-top:8px"><b>Observação gramatical:</b> ${esc(nota.obs)}</p>` : ""}`
        : `<p class="suave" style="margin-top:8px">Ainda não há análise palavra por palavra cadastrada para este versículo. Veja abaixo termos-chave do léxico relacionados ao texto, ou amplie o arquivo <code>data/study/notes.json</code>.</p>`}
    ${sug.length ? `<details class="suger"><summary>Termos-chave relacionados (${sug.length}) — correspondência indicativa</summary>
      <p class="suave" style="font-size:.8rem">Sugestões por palavra em português; confirme no texto original antes de concluir.</p>${sug.map(code => cartaoLex(code, E.S)).join("")}</details>` : ""}
    <div class="acoes"><button class="btn ghost peq" data-lexico>Abrir léxico completo</button></div></section>

  <section class="sec s-teo"><span class="etiqueta">Nota teológica</span>
    <p class="aviso-teo">Isto é <b>interpretação</b>, não texto bíblico. Fontes de domínio público (Scofield, Darby, Bullinger). Outras tradições leem de modo diferente: confira sempre o texto.</p>
    <div class="disp"><h4>Dispensação neste trecho: ${esc(disp.nome)}</h4>
      <dl><dt>Responsabilidade</dt><dd>${esc(disp.resp)}</dd><dt>Falha</dt><dd>${esc(disp.falha)}</dd><dt>Juízo</dt><dd>${esc(disp.juizo)}</dd></dl>
      <p class="suave" style="font-size:.76rem;margin-top:6px">Esquema clássico de sete dispensações (síntese). Os limites são aproximados.</p></div>
    ${nota ? `<div class="nota-teo"><div class="fonte">${esc(nota.f)}</div><p>${esc(nota.n)}</p></div>` : `<p class="suave" style="margin-top:8px">Sem nota específica para este versículo. Use o campo abaixo para registrar a sua.</p>`}
    <h3 class="sub">Minha anotação</h3>
    <textarea class="minha-nota" id="minhaNota" placeholder="Escreva aqui seu estudo deste versículo (salvo neste aparelho)…" aria-label="Minha anotação">${esc(minha)}</textarea></section>${secTrad}`;
  const corpo = $("#painelCorpo"); corpo.innerHTML = html; corpo.scrollTop = 0;
  if (foco) {   // leva direto ao cartão da palavra tocada e o destaca
    const alvo = corpo.querySelector(`[data-lex="${foco}"]`);
    if (alvo) setTimeout(() => { alvo.scrollIntoView({ block: "center" }); alvo.classList.add("foco"); setTimeout(() => alvo.classList.remove("foco"), 2500); }, 80);
  }
  corpo.onclick = async e => {
    const x = e.target.closest("button"); if (!x) return;
    if (x.dataset.copiar !== undefined) {
      const t = `${ref} (${versaoInfo(vid).sigla}) — ${texto}`;
      try { await navigator.clipboard.writeText(t); aviso("Versículo copiado"); } catch (_) { aviso("Não foi possível copiar"); }
    } else if (x.dataset.ler !== undefined) { fecharPainel(); irPara(b, c, v); }
    else if (x.dataset.busca) buscarTermo(x.dataset.busca, x.dataset.esc);
    else if (x.dataset.lexico !== undefined) abrirLexico();
  };
  let tt; $("#minhaNota", corpo).addEventListener("input", ev => {
    clearTimeout(tt); tt = setTimeout(() => { const t = ev.target.value.trim(); if (t) est.notas[chave] = t; else delete est.notas[chave]; salvarEst(); }, 400);
  });
}
async function abrirLexico() {
  const E = await getEstudo();
  const codigos = Object.keys(E.S);
  const lista = f => {
    const q = semAcento(f).trim();
    return codigos.filter(c => { const w = E.S[c]; return !q || semAcento([c, w.t, w.o, w.m, w.p, w.k.join(" ")].join(" ")).includes(q); }).slice(0, 60);
  };
  const cards = f => lista(f).map(c => cartaoLex(c, E.S)).join("") || '<p class="vazio">Nada encontrado.</p>';
  abrirPainel("Léxico (formato Strong)", `<input class="busca-lex" id="buscaLex" type="search" placeholder="Código (H430, G26), transliteração ou palavra…" aria-label="Buscar no léxico"><div id="lexLista">${cards("")}</div>
    <p class="suave" style="font-size:.8rem">${codigos.length} termos-chave iniciais. Para ampliar, acrescente entradas em <code>data/study/strong.json</code>.</p>`, c => {
    let t; $("#buscaLex", c).addEventListener("input", e => { clearTimeout(t); t = setTimeout(() => { $("#lexLista", c).innerHTML = cards(e.target.value); }, 150); });
    c.addEventListener("click", e => { const x = e.target.closest("[data-busca]"); if (x) buscarTermo(x.dataset.busca, x.dataset.esc); });
  });
}

/* ========== 8) PLANO DE LEITURA (6 meses / 1 ano), progresso e medalhas ========== */
const PLANOS = {};
// Divide os 1.189 capítulos em N dias, equilibrando a quantidade de versículos por dia (todo dia tem ao menos 1 capítulo).
function genPlano(N) {
  const caps = []; META.forEach((m, b) => m[2].forEach((nv, i) => caps.push([b, i + 1, nv])));
  let resto = caps.reduce((a, x) => a + x[2], 0), idx = 0; const dias = [];
  for (let d = 0; d < N; d++) {
    const diasRest = N - d, alvo = resto / diasRest, dia = []; let soma = 0;
    while (idx < caps.length) {
      if (dia.length > 0) {
        if (caps.length - idx <= diasRest - 1) break;            // deixa ao menos 1 capítulo para cada dia que falta
        if (d < N - 1 && soma + caps[idx][2] / 2 > alvo) break;  // já atingiu a meta de versículos do dia
      }
      dia.push([caps[idx][0], caps[idx][1]]); soma += caps[idx][2]; idx++;
    }
    resto -= soma; dias.push(dia);
  }
  return dias;
}
const planoAtual = () => PLANOS[est.plano.modo] || (PLANOS[est.plano.modo] = genPlano(+est.plano.modo));
function textoDia(dia) {
  const g = [];
  for (const [b, c] of dia) { const u = g[g.length - 1]; if (u && u.b === b && u.f === c - 1) u.f = c; else g.push({ b, i: c, f: c }); }
  return g.map(x => x.i === x.f ? `${nomeLivro(x.b)} ${x.i}` : `${nomeLivro(x.b)} ${x.i}–${x.f}`).join("; ");
}
const diaFeito = dia => dia.every(([b, c]) => lido(b, c));
const totalCaps = () => META.reduce((a, m) => a + m[2].length, 0);
const nLidos = () => Object.keys(est.lidos).length;
function lidosEm(b0, b1) { let t = 0, l = 0; for (let b = b0; b <= b1; b++) for (let c = 1; c <= nCaps(b); c++) { t++; if (lido(b, c)) l++; } return [l, t]; }
function streaks() {
  const ds = Object.keys(est.dias).sort(); let melhor = 0, run = 0, prev = null;
  for (const k of ds) { const t = Date.parse(k + "T12:00:00"); run = (prev !== null && Math.round((t - prev) / 864e5) === 1) ? run + 1 : 1; melhor = Math.max(melhor, run); prev = t; }
  let atual = 0; const d = new Date(); d.setHours(12, 0, 0, 0);
  const z = n => String(n).padStart(2, "0"), iso = x => x.getFullYear() + "-" + z(x.getMonth() + 1) + "-" + z(x.getDate());
  if (!est.dias[iso(d)]) d.setDate(d.getDate() - 1);               // sequência continua se leu ontem
  while (est.dias[iso(d)]) { atual++; d.setDate(d.getDate() - 1); }
  return { atual, melhor };
}
const grupo = (b0, b1) => () => { const [l, t] = lidosEm(b0, b1); return l === t; };
const MEDALHAS = [
  { id: "p1", ic: "🌱", n: "Primeiro passo", d: "1º capítulo lido", ok: () => nLidos() >= 1 },
  { id: "s3", ic: "🔥", n: "3 dias seguidos", d: "Sequência de 3 dias", ok: () => streaks().melhor >= 3 },
  { id: "s7", ic: "🔥", n: "7 dias seguidos", d: "Uma semana de leitura", ok: () => streaks().melhor >= 7 },
  { id: "s30", ic: "🌟", n: "30 dias seguidos", d: "Um mês sem parar", ok: () => streaks().melhor >= 30 },
  { id: "penta", ic: "📜", n: "Pentateuco concluído", d: "Gênesis a Deuteronômio", ok: grupo(0, 4) },
  { id: "hist", ic: "🏛️", n: "Históricos concluídos", d: "Josué a Ester", ok: grupo(5, 16) },
  { id: "poet", ic: "🎵", n: "Poéticos concluídos", d: "Jó a Cânticos", ok: grupo(17, 21) },
  { id: "pmai", ic: "🦅", n: "Profetas Maiores", d: "Isaías a Daniel", ok: grupo(22, 26) },
  { id: "pmen", ic: "📯", n: "Profetas Menores", d: "Oséias a Malaquias", ok: grupo(27, 38) },
  { id: "evan", ic: "✝️", n: "Evangelhos concluídos", d: "Mateus a João", ok: grupo(39, 42) },
  { id: "atos", ic: "🕊️", n: "Atos concluído", d: "O livro de Atos", ok: grupo(43, 43) },
  { id: "paul", ic: "✉️", n: "Cartas de Paulo", d: "Romanos a Filemom", ok: grupo(44, 56) },
  { id: "ger", ic: "📖", n: "Cartas Gerais", d: "Hebreus a Judas", ok: grupo(57, 64) },
  { id: "ap", ic: "👑", n: "Apocalipse concluído", d: "O livro de Apocalipse", ok: grupo(65, 65) },
  { id: "at", ic: "🏺", n: "Antigo Testamento", d: "AT completo", ok: grupo(0, 38) },
  { id: "nt", ic: "⛪", n: "Novo Testamento", d: "NT completo", ok: grupo(39, 65) },
  { id: "q50", ic: "⭐", n: "Metade da Bíblia", d: "50% dos capítulos", ok: () => nLidos() >= totalCaps() / 2 },
  { id: "bib", ic: "🏆", n: "Bíblia completa", d: "Todos os capítulos", ok: () => nLidos() >= totalCaps() }
];
function verificarMedalhas() {
  let novas = [];
  for (const m of MEDALHAS) if (!est.medalhas[m.id] && m.ok()) { est.medalhas[m.id] = hojeISO(); novas.push(m); }
  if (novas.length) { salvarEst(); aviso("🏅 Nova medalha: " + novas.map(m => m.n).join(", "), 4200); }
}
let mesesAbertos = new Set();
function renderPlano() {
  const el = $("#v-plano"), modo = est.plano.modo, P = planoAtual(), N = P.length;
  if (!est.plano.inicio[modo]) { est.plano.inicio[modo] = hojeISO(); salvarEst(); }
  const feitos = P.filter(diaFeito).length, idxHoje = P.findIndex(d => !diaFeito(d));
  const total = totalCaps(), lidos = nLidos(), pct = Math.floor(lidos * 100 / total), st = streaks();
  const diaCal = Math.floor((Date.parse(hojeISO() + "T12:00:00") - Date.parse(est.plano.inicio[modo] + "T12:00:00")) / 864e5) + 1;
  const adiant = feitos - Math.max(diaCal, 1);   // dias concluídos além do esperado até hoje
  const ritmo = idxHoje < 0 ? "Plano concluído! Glória a Deus 🎉" : adiant > 0 ? `Você está ${adiant} dia${adiant > 1 ? "s" : ""} à frente do plano 🚀` : adiant === 0 ? "Você está em dia com o plano 👏" : `${-adiant} dia${-adiant > 1 ? "s" : ""} para recuperar. Sem pressa: continue de onde parou 🙂`;
  const dia = idxHoje >= 0 ? P[idxHoje] : null;
  const hoje = dia ? `<div class="cartao hoje"><h3>📖 Leitura de hoje · Dia ${idxHoje + 1} de ${N}</h3><p class="suave">${esc(textoDia(dia))}</p>
      ${dia.map(([b, c]) => `<div class="item-cap"><button class="check" role="checkbox" aria-checked="${lido(b, c)}" aria-label="${esc(refTxt(b, c))} lido" data-cap="${b}.${c}">✓</button><span class="nome">${esc(refTxt(b, c))}</span><a href="#" data-ler="${b}.${c}">Ler ›</a></div>`).join("")}
      <div class="acoes"><button class="btn ouro" data-dia="${idxHoje}">Concluir o dia ✓</button><button class="btn ghost" data-ler="${dia[0][0]}.${dia[0][1]}">Começar a ler</button></div></div>`
    : `<div class="cartao"><h3>🏆 Você concluiu este plano!</h3><p class="suave">Todos os dias estão marcados. Você pode trocar de plano acima.</p></div>`;
  const meses = []; for (let i = 0; i < N; i += 30) meses.push(i);
  const mesHoje = idxHoje < 0 ? -1 : Math.floor(idxHoje / 30);
  const listaMeses = meses.map((ini, mi) => {
    const fim = Math.min(ini + 30, N), f = P.slice(ini, fim).filter(diaFeito).length;
    const aberto = mesesAbertos.has(mi) || (mesesAbertos.size === 0 && mi === mesHoje);
    return `<details class="mes" data-m="${mi}" ${aberto ? "open" : ""}><summary><span>Dias ${ini + 1}–${fim}</span><span class="suave">${f}/${fim - ini} ✓</span></summary>
      ${P.slice(ini, fim).map((d, k) => { const i = ini + k, ok = diaFeito(d); return `<div class="dia ${ok ? "feito" : ""}"><button class="check" role="checkbox" aria-checked="${ok}" aria-label="Dia ${i + 1} concluído" data-dia="${i}">✓</button><span class="d">Dia ${i + 1}</span><span class="cs">${esc(textoDia(d))}</span><a href="#" data-ler="${d[0][0]}.${d[0][1]}">Ler ›</a></div>`; }).join("")}</details>`;
  }).join("");
  el.innerHTML = `
    <div class="seg" role="group" aria-label="Escolha o plano"><button data-modo="183" aria-pressed="${modo === "183"}">Plano de 6 Meses</button><button data-modo="365" aria-pressed="${modo === "365"}">Plano de 1 Ano</button></div>
    <div class="heroi"><div class="linha"><div class="anel" style="--p:${lidos * 100 / total}"><div>${pct}%</div></div>
      <div><h3>${modo === "365" ? "Bíblia em 1 ano" : "Bíblia em 6 meses"}</h3><p>${fmt(lidos)} de ${fmt(total)} capítulos lidos</p><p>${esc(ritmo)}</p></div></div>
      <div class="barra-prog" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso da leitura"><i style="width:${lidos * 100 / total}%"></i></div></div>
    <div class="mini-stats"><div><b>🔥 ${st.atual}</b><span>${st.atual === 1 ? "dia seguido" : "dias seguidos"}</span></div><div><b>${feitos}/${N}</b><span>dias concluídos</span></div><div><b>🏅 ${Object.keys(est.medalhas).length}</b><span>medalhas</span></div></div>
    ${hoje}
    <h2 class="t">Conquistas</h2>
    <div class="medalhas">${MEDALHAS.map(m => `<div class="medalha ${est.medalhas[m.id] ? "ok" : ""}"><span class="ic" aria-hidden="true">${m.ic}</span>${esc(m.n)}<small>${esc(m.d)}</small></div>`).join("")}</div>
    <h2 class="t" style="margin-top:16px">Todos os dias</h2>${listaMeses}
    <div class="acoes" style="margin:14px 0"><button class="btn ghost peq" data-reiniciar>Recomeçar a contagem do plano a partir de hoje</button></div>
    <p class="suave" style="font-size:.78rem">Seu progresso fica salvo automaticamente neste aparelho, sem login. Para levar a outro aparelho, use Mais → Backup.</p>`;
  $$("details.mes", el).forEach(d => d.addEventListener("toggle", () => { d.open ? mesesAbertos.add(+d.dataset.m) : mesesAbertos.delete(+d.dataset.m); }));
  if (!el.dataset.ligado) {
    el.dataset.ligado = "1";
    el.addEventListener("click", e => {
      const x = e.target.closest("button, a"); if (!x) return;
      const y = scrollY;
      if (x.dataset.modo) { est.plano.modo = x.dataset.modo; mesesAbertos = new Set(); salvarEst(); renderPlano(); }
      else if (x.dataset.cap) { const [b, c] = x.dataset.cap.split(".").map(Number); marcarCapitulo(b, c, !lido(b, c)); renderPlano(); scrollTo(0, y); }
      else if (x.dataset.dia !== undefined) {
        const d = planoAtual()[+x.dataset.dia], ok = diaFeito(d);
        d.forEach(([b, c]) => { if (ok || !lido(b, c)) marcarCapitulo(b, c, !ok); });
        if (!ok) aviso("🎉 Dia " + (+x.dataset.dia + 1) + " concluído!");
        renderPlano(); scrollTo(0, y);
      }
      else if (x.dataset.ler) { e.preventDefault(); const [b, c] = x.dataset.ler.split(".").map(Number); irPara(b, c); }
      else if (x.dataset.reiniciar !== undefined) { if (confirm("Recomeçar a contagem do plano a partir de hoje? Seus capítulos já lidos continuam marcados.")) { est.plano.inicio[est.plano.modo] = hojeISO(); salvarEst(); renderPlano(); } }
    });
  }
}

/* ========== 9) MAIS: instalar, versões, léxico, backup, sobre ========== */
async function emCache(url) { try { return !!(window.caches && await caches.match(url)); } catch (e) { return false; } }
async function renderMais() {
  const el = $("#v-mais"), inst = window.RBCInstalar && RBCInstalar.jaInstalado(), modoApp = window.RBCInstalar && RBCInstalar.instalado();
  const stat = await Promise.all(VERS.map(v => emCache(v.arquivo.replace(/\.json$/, "-2.json"))));
  el.innerHTML = `
    <h2 class="t">Mais</h2>
    <div data-rbc-convite></div>
    <button class="op op-conta" id="opConta"><span class="t"><b>👤 Minha conta <small class="selo">opcional</small></b><small id="resumoConta">${window.RBCConta ? RBCConta.resumo() : "Sincronize entre aparelhos"}</small></span>›</button>
    <div class="cartao"><b>${inst ? "✓ App instalado neste aparelho" : "Instale o app no seu aparelho"}</b><p class="suave">${inst ? "Procure o ícone Bíblia na tela inicial. Se você o removeu, use o botão abaixo para instalar de novo." : "Android, iPhone e computador. Depois do primeiro acesso, funciona 100% sem internet."}</p><div class="acoes"><button class="btn ouro" data-baixar>Baixar o APP</button></div><p class="suave" style="font-size:.78rem;margin-top:8px">Modo atual: ${modoApp ? "app instalado" : "navegador"}</p></div>
    <h2 class="t">Versão da Bíblia</h2>
    <div class="lista-op">${VERS.map((v, i) => `<button class="op ${v.id === prefs.versao ? "sel" : ""}" data-ver="${v.id}" aria-pressed="${v.id === prefs.versao}"><span class="t"><b>${esc(v.nome)} (${esc(v.sigla)})</b><small>${esc(v.ano)} · ${esc(v.licenca)}. ${esc(v.obs)}</small></span><span class="selo ${stat[i] ? "ok" : ""}">${stat[i] ? "offline ✓" : "baixar"}</span></button>`).join("")}</div>
    <h2 class="t" style="margin-top:16px">Estudo</h2>
    <div class="lista-op"><button class="op" id="opLex"><span class="t"><b>Léxico em hebraico, aramaico e grego</b><small>Busque por código Strong (H430, G26), transliteração ou palavra</small></span>›</button></div>
    <h2 class="t" style="margin-top:16px">Seus dados</h2>
    <div class="lista-op">
      <button class="op" id="opExp"><span class="t"><b>Exportar backup</b><small>Salva progresso, anotações e preferências em um arquivo</small></span>↓</button>
      <button class="op" id="opImp"><span class="t"><b>Importar backup</b><small>Restaura um arquivo salvo antes</small></span>↑</button>
      <button class="op" id="opZer"><span class="t"><b>Zerar progresso</b><small>Apaga leitura, medalhas e anotações deste aparelho</small></span>✕</button></div>
    <input type="file" id="arqImp" accept="application/json,.json" hidden>
    <h2 class="t" style="margin-top:16px">Sobre e licenças</h2>
    <div class="cartao sobre">
      <h3>Textos bíblicos</h3><p>Somente traduções em domínio público ou de licença aberta. Não há NAA, ARA, NVI, KJA nem ARC moderna (protegidas por direitos autorais). Textos de damarals/biblias e seven1m/open-bibles (eBible.org). Créditos exigidos pelas licenças:</p><ul style="margin:0 0 8px 18px;font-size:.88rem">${VERS.filter(v => v.credito).map(v => `<li>${esc(v.credito)}</li>`).join("")}</ul>
      <h3>Línguas originais</h3><p>Léxico inicial no formato de Strong (domínio público). Sempre confira o texto original em uma edição crítica.</p>
      <h3>Notas teológicas</h3><p>São sínteses de autores clássicos (Scofield 1917, Darby, Bullinger), apresentadas separadas do texto bíblico e do léxico. São inferências teológicas, não o texto sagrado.</p>
      <h3>Privacidade</h3><p>Tudo fica no seu aparelho. Se você criar uma conta (opcional), seu e-mail e os dados de leitura (progresso, plano, medalhas e anotações) ficam no Firebase, do Google, somente para sincronizar entre seus aparelhos, e só você acessa. Você pode excluir a conta e os dados da nuvem a qualquer momento, em Mais → Minha conta.</p>
      <h3>Como ampliar</h3><p>Veja o arquivo LEIAME.md do projeto: como incluir outra versão em JSON e como acrescentar notas e termos.</p></div>`;
  window.RBCConvite && RBCConvite.montar();
  if (!el.dataset.ligado) {
    el.dataset.ligado = "1";
    el.addEventListener("click", async e => {
      const x = e.target.closest("button"); if (!x) return;
      if (x.dataset.ver) {
        prefs.versao = x.dataset.ver; busca.ver = x.dataset.ver; salvarPrefs(); aviso("Carregando " + versaoInfo(x.dataset.ver).sigla + "…", 6000);
        try { await getBiblia(prefs.versao); aviso(versaoInfo(prefs.versao).nome + " pronta para uso offline"); } catch (err) { aviso("Sem internet: esta versão ainda não foi baixada."); }
        renderMais();
      }
      else if (x.id === "opLex") abrirLexico();
      else if (x.id === "opConta") { if (window.RBCConta) RBCConta.abrir(); }
      else if (x.id === "opExp") exportar();
      else if (x.id === "opImp") $("#arqImp", el).click();
      else if (x.id === "opZer") { if (confirm("Apagar TODO o progresso, medalhas e anotações deste aparelho?")) { est.lidos = {}; est.dias = {}; est.notas = {}; est.medalhas = {}; est.plano = { modo: est.plano.modo, inicio: {} }; salvarEst(); if (window.RBCConta) RBCConta.agendar(true); aviso("Progresso zerado"); renderMais(); } }
    });
    $("#arqImp", el).addEventListener("change", e => { const f = e.target.files[0]; if (f) importar(f); e.target.value = ""; });
  }
}
function exportar() {
  const dados = { app: "biblia-concordancia", versao: 1, data: new Date().toISOString(), prefs, est };
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(dados)], { type: "application/json" }));
  a.download = "biblia-backup-" + hojeISO() + ".json"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000); aviso("Backup gerado");
}
function importar(arq) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (d.app !== "biblia-concordancia" || !d.est) throw new Error("arquivo inválido");
      Object.assign(est, { lidos: {}, dias: {}, notas: {}, medalhas: {} }, d.est); est.plano = Object.assign({ modo: "365", inicio: {} }, d.est.plano);
      if (d.prefs) Object.assign(prefs, d.prefs);
      salvarEst(); aplicarAparencia(); aviso("Backup restaurado"); renderMais();
    } catch (e) { aviso("Arquivo de backup inválido"); }
  };
  r.readAsText(arq);
}

/* ========== 10) ABAS, INICIALIZAÇÃO E SERVICE WORKER ========== */
let abaAtual = "inicio";
function mostrarAba(a, op = {}) {
  abaAtual = a;
  $$(".vista").forEach(v => { v.hidden = v.id !== "v-" + a; });
  $$(".nav button").forEach(b => { if (b.dataset.aba === a) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  if (a === "inicio") renderInicio(); else if (a === "ler") renderLer(op.v); else if (a === "buscar") renderBuscar(); else if (a === "plano") renderPlano(); else renderMais();
  if (!(a === "ler" && op.v)) scrollTo(0, 0);
}
function registrarSW() {
  if (!("serviceWorker" in navigator)) return;
  const reg = () => navigator.serviceWorker.register("sw.js").catch(() => {});
  if (document.readyState === "complete") reg(); else addEventListener("load", reg);
}
// Faixa "Baixar o APP" (reforço do botão do topo) e atalho ?instalar=1 vindo do portfólio
function faixaInstalar() {
  if (!window.RBCInstalar || RBCInstalar.jaInstalado()) return;
  const veioDoSite = /[?&]instalar=1/.test(location.search);
  let fechada = false;
  try { fechada = Date.now() - Number(localStorage.getItem("bc.faixa") || 0) < 3 * 864e5; } catch (e) {}
  if (veioDoSite) {
    const d = document.createElement("dialog"); d.className = "inst";
    d.innerHTML = `<h3>Instalar Bíblia e Concordância</h3>
      <p class="nota">${RBCInstalar.ios ? "No iPhone e iPad são 3 toques rápidos. Eu te mostro como." : "Um toque e o app fica na sua tela inicial, funcionando sem internet."}</p>
      <button type="button" data-baixar data-ok2>${RBCInstalar.ios ? "Ver como adicionar" : "Baixar o APP"}</button>
      <button type="button" class="outro" data-fechar>Agora não</button>`;
    d.querySelector("[data-fechar]").onclick = () => d.close();
    d.querySelector("[data-ok2]").addEventListener("click", () => d.close());
    d.onclose = () => d.remove();
    document.body.appendChild(d); d.showModal();
    return;
  }
  if (fechada) return;
  const f = document.createElement("div"); f.className = "faixa-baixar";
  f.innerHTML = `<span class="ft"><b>Instale o app</b><small>Funciona sem internet, como um aplicativo</small></span>
    <button type="button" class="fb" data-baixar>${RBCInstalar.rotulo}</button>
    <button type="button" class="fx" aria-label="Fechar aviso">×</button>`;
  f.querySelector(".fx").onclick = () => { f.remove(); try { localStorage.setItem("bc.faixa", String(Date.now())); } catch (e) {} };
  document.body.appendChild(f);
}
async function iniciar() {
  aplicarAparencia();
  $("#btnAa").onclick = abrirAparencia;
  $$(".nav button").forEach(b => { b.onclick = () => { if (painelAberto) fecharPainel(); mostrarAba(b.dataset.aba); }; });
  document.addEventListener("click", e => { if (e.target.closest("[data-baixar]") && window.RBCInstalar) RBCInstalar.instalar(); });
  if (window.RBCInstalar && RBCInstalar.jaInstalado()) $("#btnBaixar").hidden = true;
  faixaInstalar();
  if (window.RBCConta) RBCConta.init({
    est, esc, aviso, abrirPainel,
    salvarLocal: () => { window.__semSync = true; try { salvarEst(); } finally { window.__semSync = false; } },
    atualizar: () => { if (abaAtual === "mais" && !painelAberto) renderMais(); else if (abaAtual === "plano") renderPlano(); else if (abaAtual === "ler") renderLer(); }
  });
  try { await carregarBase(); }
  catch (e) { $("#v-ler").innerHTML = '<p class="vazio">Não foi possível carregar os dados. Abra o app uma vez com internet para baixar a Bíblia.</p>'; registrarSW(); return; }
  const m = location.hash.match(/^#l\/(\d+)(?:\/(\d+))?/);
  if (m && META[+m[1]]) irPara(+m[1], Math.min(Math.max(+m[2] || 1, 1), nCaps(+m[1]))); else mostrarAba("inicio");
  registrarSW();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
iniciar();
})();
