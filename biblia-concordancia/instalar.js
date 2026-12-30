// Botão "Baixar o APP": instala com um toque onde o sistema permite (Android/Chrome/Edge/desktop);
// no iPhone/iPad (Safari) abre um passo a passo visual de "Adicionar à Tela de Início".
// Também conta a instalação (uma vez por aparelho) no mesmo contador da página inicial.
(() => {
  "use strict";
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  // navegador aberto dentro de outro aplicativo (WhatsApp, Instagram...)
  const embutido = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/.test(ua) || (ios && !/Safari\//.test(ua) && !navigator.standalone);
  let convite = null, espera = null;
  const instalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

  addEventListener("beforeinstallprompt", e => { e.preventDefault(); convite = e; if (espera) espera(); });

  // ---- contador de instalações (lido na página inicial) ----
  const CONTA = "https://abacus.jasoncameron.dev/hit/roberiobc-github-io/";
  const chave = location.pathname.replace(/\/+$/, "").split("/").pop() || "site";
  let contando = false;
  function contar() {
    try {
      const k = "rbc-inst-" + chave;
      if (contando || localStorage.getItem(k)) return;
      contando = true;
      fetch(CONTA + chave, { cache: "no-store" })
        .then(r => { if (r.ok) localStorage.setItem(k, "1"); })
        .catch(() => {})
        .finally(() => { contando = false; });
    } catch (e) {}
  }
  // lembra que este aparelho já instalou (o botão e a faixa deixam de aparecer)
  const marcarInstalado = () => { try { localStorage.setItem("bc.instalado", "1"); } catch (e) {} };
  const jaInstalado = () => { try { return instalado() || localStorage.getItem("bc.instalado") === "1"; } catch (e) { return instalado(); } };
  if (instalado()) { marcarInstalado(); contar(); } // abriu como app instalado (cobre iPhone, que não avisa a instalação)

  addEventListener("appinstalled", () => {
    marcarInstalado();
    contar();
    convite = null;
    document.querySelectorAll("[data-baixar]").forEach(b => b.hidden = true);
    painel("App instalado", ["Procure o ícone <b>Bíblia e Harpa</b> na tela inicial ou na lista de aplicativos."]);
  });

  // ---- estilo do painel ----
  const css = document.createElement("style");
  css.textContent = `.inst{margin:auto;border:0;border-radius:20px;padding:22px;width:min(92vw,430px);max-height:92vh;overflow:auto;color:#1b2540;background:#fff;box-shadow:0 24px 60px rgba(4,22,63,.4);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.inst::backdrop{background:rgba(4,22,63,.7)}
.inst h3{margin:0;color:#04163f;font-size:1.25rem}
.inst p.nota{margin:8px 0 0;color:#56607a;font-size:.92rem}
.inst ol{margin:14px 0 14px;padding:0;list-style:none;counter-reset:i}
.inst li{counter-increment:i;margin-bottom:14px}
.inst li .linha{display:grid;grid-template-columns:32px 1fr;gap:10px;align-items:start}
.inst li .linha::before{content:counter(i);width:32px;height:32px;border-radius:50%;background:#04163f;color:#f5b417;display:grid;place-items:center;font-weight:800}
.inst .fig{margin:8px 0 0 42px;border:1px solid #d6deef;border-radius:12px;background:#f4f6fb;padding:10px;display:flex;align-items:center;gap:10px;font-size:.88rem;color:#1b2540}
.inst .fig .ico{flex:none;width:44px;height:44px;border-radius:10px;background:#fff;border:2px solid #0a4a9e;display:grid;place-items:center}
.inst .fig .ico.dest{border-color:#f5b417;box-shadow:0 0 0 4px rgba(245,180,23,.35)}
.inst svg{width:1.15em;height:1.15em;vertical-align:-.2em;fill:none;stroke:#0a4a9e;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.inst .fig svg{width:26px;height:26px;vertical-align:baseline;fill:none;stroke:#0a4a9e;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.inst .fig .barra{flex:1;height:44px;border-radius:22px;background:#e7ecf6;display:flex;align-items:center;justify-content:space-around;padding:0 8px}
.inst .fig .lista{flex:1;display:flex;flex-direction:column;gap:6px}
.inst .fig .item{background:#fff;border:1px solid #d6deef;border-radius:8px;padding:6px 10px;color:#56607a}
.inst .fig .item.dest{border:2px solid #f5b417;color:#04163f;font-weight:700;background:#fff8e2;display:flex;justify-content:space-between;align-items:center;gap:8px}
.inst button{font:inherit;font-weight:800;width:100%;padding:14px;border-radius:12px;border:2px solid #f5b417;background:#f5b417;color:#04163f;margin-top:8px;cursor:pointer;min-height:48px}
.inst .outro{background:#fff;border-color:#04163f}`;
  document.head.appendChild(css);

  function painel(titulo, passos, nota = "", copiar = false) {
    document.querySelectorAll(".inst").forEach(d => d.remove());
    const d = document.createElement("dialog"); d.className = "inst"; d.setAttribute("aria-label", titulo);
    d.innerHTML = `<h3>${titulo}</h3>${nota ? `<p class="nota">${nota}</p>` : ""}<ol>${passos.map(p => {
      const [txt, fig] = Array.isArray(p) ? p : [p, ""];
      return `<li><div class="linha"><span>${txt}</span></div>${fig}</li>`;
    }).join("")}</ol>
      ${copiar ? '<button type="button" class="outro" data-c>Copiar o link</button>' : ""}<button type="button" data-ok>Entendi</button>`;
    d.querySelector("[data-ok]").onclick = () => d.close();
    const c = d.querySelector("[data-c]");
    if (c) c.onclick = async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname + "?instalar=1"); c.textContent = "Link copiado"; } catch (_) { c.textContent = location.origin + location.pathname; } };
    d.onclose = () => d.remove();
    document.body.appendChild(d); d.showModal();
  }

  const svgEnviar = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
  const svgMais = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  const svgPontos = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>';
  const figCompartilhar = (extra = "") => `<div class="fig"><div class="barra"><span>‹</span><span>›</span><span class="ico dest">${svgEnviar}</span><span>▢</span></div><span>${extra || "Barra do Safari, embaixo"}</span></div>`;
  const figLista = `<div class="fig"><div class="lista"><div class="item">Copiar</div><div class="item dest"><span>Adicionar à Tela de Início</span><span class="ico" style="width:32px;height:32px">${svgMais}</span></div><div class="item">Favoritos</div></div></div>`;
  const figAdicionar = `<div class="fig"><div class="item dest" style="flex:1;text-align:center">Adicionar</div><span>Canto superior direito</span></div>`;

  function guia() {
    if (embutido) return painel("Abra no navegador",
      [`Toque no menu deste aplicativo e escolha <b>Abrir no ${ios ? "Safari" : "Chrome"}</b>.`, "Lá, toque de novo no botão <b>Baixar o APP</b>."],
      "Aqui dentro a instalação não funciona.", true);
    if (ios) {
      const abrir = /EdgiOS|FxiOS/.test(ua) ? ["Abra este link no <b>Safari</b> (a Apple só permite instalar por ele).", ""]
        : /CriOS/.test(ua) ? [`Toque em <b>Compartilhar</b> ${svgEnviar}, na barra do endereço (no alto).`, figCompartilhar("Barra de endereço do Chrome")]
        : [`Toque no botão <b>Compartilhar</b> ${svgEnviar}. Se não aparecer, toque antes em <b>•••</b>.`, figCompartilhar()];
      return painel("Adicionar à Tela de Início", [
        abrir,
        ["Role a lista e toque em <b>Adicionar à Tela de Início</b>.", figLista],
        ["Toque em <b>Adicionar</b>. O ícone aparece junto dos seus apps e abre sem internet.", figAdicionar]
      ], "No iPhone e iPad a Apple não deixa nenhum site instalar sozinho por um botão. São só 3 toques:");
    }
    // Android aberto por dentro de outro app (janela embutida do Chrome): ali o sistema não instala
    if (android && (/^android-app:\/\//.test(document.referrer) || /[?&]de=app/.test(location.search)) && !instalado()) return painel("Abra no Chrome para instalar",
      [["Toque no menu <b>⋮</b>, no canto superior direito.", `<div class="fig"><span class="ico dest">${svgPontos}</span><span>Três pontinhos, no alto da tela</span></div>`],
       "Toque em <b>Abrir no navegador Chrome</b> (primeiro item do menu).", "No Chrome, toque de novo em <b>Baixar o APP</b> e confirme <b>Instalar</b>."],
      "Você abriu por dentro de outro aplicativo. Nessa janela o Android não deixa instalar.", true);
    if (android) return painel("Instalar no Android",
      [["Toque no menu <b>⋮</b> (três pontinhos) no canto superior direito.", `<div class="fig"><span class="ico dest">${svgPontos}</span><span>Se aparecer <b>Abrir no Chrome</b>, toque nele primeiro: você está dentro de outro aplicativo.</span></div>`],
       "Escolha <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>).", "Confirme em <b>Instalar</b>. O ícone <b>Bíblia e Harpa</b> aparece na tela inicial e abre sem a barra do navegador."],
      "O Chrome não abriu a instalação automática. Pelo menu ela é igual:");
    if (/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Edg\//.test(ua)) return painel("Instalar no Mac",
      ["No menu do Safari, abra <b>Arquivo</b>.", "Escolha <b>Adicionar ao Dock</b>."]);
    if (/Firefox\//.test(ua)) return painel("Use o Chrome ou o Edge", ["Copie o link.", "Abra no <b>Chrome</b> ou no <b>Edge</b> e toque de novo no botão."], "", true);
    painel("Instalar no computador", ["Clique no ícone de <b>instalar</b>, no fim da barra de endereço, ou abra o menu do navegador.", "Confirme a instalação."],
      "Se o app já está instalado, abra pelo menu Iniciar.");
  }

  async function instalar() {
    // o Chrome/Edge pode demorar um instante para liberar a instalação
    if (!convite && !ios && !embutido && "onbeforeinstallprompt" in window)
      await new Promise(ok => { espera = ok; setTimeout(ok, 2500); });
    espera = null;
    if (convite) { const c = convite; convite = null; try { await c.prompt(); return; } catch (_) {} }
    guia();
  }

  window.RBCInstalar = { instalado, jaInstalado, instalar, ios, rotulo: ios ? "Adicionar à tela inicial" : "Baixar o APP" };
})();
