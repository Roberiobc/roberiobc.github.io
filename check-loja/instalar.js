// Botão "Baixar o app": instala com um toque onde o sistema permite; no resto, guia o passo certo.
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
  // Contador de instalações (lido na página inicial). Conta uma vez por aparelho e por app.
  const CONTA = "https://abacus.jasoncameron.dev/hit/roberiobc-github-io/";
  const chave = location.pathname.replace(/\/+$/, "").split("/").pop() || "site";
  let contando = false;
  function contar() {
    try {
      const k = "rbc-inst2-" + chave;
      if (contando || localStorage.getItem(k)) return;
      contando = true;
      fetch(CONTA + chave, { cache: "no-store" })
        .then(r => { if (r.ok) localStorage.setItem(k, "1"); })
        .catch(() => {})
        .finally(() => { contando = false; });
    } catch (e) {}
  }
  if (instalado()) contar(); // abriu como app instalado (cobre iPhone, que não avisa a instalação)

  addEventListener("appinstalled", () => {
    contar();
    convite = null;
    document.querySelectorAll("[data-baixar]").forEach(b => b.hidden = true);
    painel("App instalado", ["Procure o ícone do app na tela inicial ou na lista de aplicativos."]);
  });

  const css = document.createElement("style");
  css.textContent = `.inst{margin:auto;border:0;border-radius:20px;padding:22px;width:min(92vw,420px);color:#1b2540;background:#fff;box-shadow:0 24px 60px rgba(4,22,63,.4);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.inst::backdrop{background:rgba(4,22,63,.65)}
.inst h3{margin:0;color:#04163f;font-size:1.2rem}
.inst p{margin:8px 0 0;color:#56607a;font-size:.92rem}
.inst ol{margin:14px 0 16px;padding:0;list-style:none;counter-reset:i}
.inst li{counter-increment:i;display:grid;grid-template-columns:30px 1fr;gap:10px;margin-bottom:10px}
.inst li::before{content:counter(i);width:30px;height:30px;border-radius:50%;background:#04163f;color:#f5b417;display:grid;place-items:center;font-weight:800}
.inst button{font:inherit;font-weight:800;width:100%;padding:13px;border-radius:12px;border:2px solid #f5b417;background:#f5b417;color:#04163f;margin-top:8px;cursor:pointer}
.inst .outro{background:#fff;border-color:#04163f}
.inst svg{width:1.15em;height:1.15em;vertical-align:-.2em;fill:none;stroke:#0a4a9e;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}`;
  document.head.appendChild(css);

  function painel(titulo, passos, nota = "", copiar = false){
    document.querySelectorAll(".inst").forEach(d => d.remove());
    const d = document.createElement("dialog"); d.className = "inst"; d.setAttribute("aria-label", titulo);
    d.innerHTML = `<h3>${titulo}</h3>${nota ? `<p>${nota}</p>` : ""}<ol>${passos.map(p => `<li><span>${p}</span></li>`).join("")}</ol>
      ${copiar ? '<button type="button" class="outro" data-c>Copiar o link</button>' : ""}<button type="button" data-ok>Entendi</button>`;
    d.querySelector("[data-ok]").onclick = () => d.close();
    const c = d.querySelector("[data-c]");
    if (c) c.onclick = async () => { try{ await navigator.clipboard.writeText(location.origin + location.pathname); c.textContent = "Link copiado"; }catch(_){ c.textContent = location.origin + location.pathname; } };
    d.onclose = () => d.remove();
    document.body.appendChild(d); d.showModal();
  }

  const enviarIcone = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
  function guia(){
    if (embutido) return painel("Abra no navegador",
      [`Toque no menu deste aplicativo e escolha <b>Abrir no ${ios ? "Safari" : "Chrome"}</b>.`, "Lá, toque de novo no botão de instalar."],
      "Aqui dentro a instalação não funciona.", true);
    if (ios) {
      const abrir = /EdgiOS|FxiOS/.test(ua) ? "Toque no menu <b>☰</b> e em <b>Compartilhar</b>."
        : /CriOS/.test(ua) ? `Toque em <b>Compartilhar</b> ${enviarIcone}, na barra do endereço.`
        : `Toque em <b>Compartilhar</b> ${enviarIcone}. Se não aparecer, toque antes em <b>•••</b>.`;
      return painel("Falta um passo seu", [abrir, "Role a lista e toque em <b>Adicionar à Tela de Início</b>.", "Toque em <b>Adicionar</b>. O ícone aparece junto dos seus apps."],
        "A Apple não deixa nenhum site instalar sozinho por um botão.");
    }
    if (android) return painel("Instalar pelo menu",
      ["Abra o menu do navegador (<b>⋮</b> ou <b>☰</b>).", "Escolha <b>Instalar app</b>, <b>Adicionar à tela inicial</b> ou <b>Adicionar ao telefone</b>.", "Confirme em <b>Instalar</b> ou <b>Adicionar</b>."],
      "Este navegador não abriu a instalação automática. Se o app já está instalado, abra pelo ícone.");
    if (/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Edg\//.test(ua)) return painel("Instalar no Mac",
      ["No menu do Safari, abra <b>Arquivo</b>.", "Escolha <b>Adicionar ao Dock</b>."]);
    if (/Firefox\//.test(ua)) return painel("Use o Chrome ou o Edge", ["Copie o link.", "Abra no <b>Chrome</b> ou no <b>Edge</b> e toque de novo no botão."], "", true);
    painel("Instalar no computador", ["Clique no ícone de <b>instalar</b>, no fim da barra de endereço, ou abra o menu do navegador.", "Confirme a instalação."],
      "Se o app já está instalado, abra pelo menu Iniciar.");
  }

  async function instalar(){
    // o Chrome/Edge pode demorar um instante para liberar a instalação
    if (!convite && !ios && !embutido && "onbeforeinstallprompt" in window)
      await new Promise(ok => { espera = ok; setTimeout(ok, 2500); });
    espera = null;
    if (convite) { const c = convite; convite = null; try{ await c.prompt(); return; }catch(_){} }
    guia();
  }

  // Quem chega pelo botão "Baixar grátis" da página (link com ?instalar=1) recebe o convite na abertura.
  function chegada(){
    const q = new URLSearchParams(location.search);
    if (!q.has("instalar")) return;
    q.delete("instalar"); history.replaceState(history.state, "", location.pathname + (q.size ? "?" + q : "") + location.hash);
    if (instalado()) return;
    if (ios || embutido) return guia();
    const nome = document.title.split(/ [·|] /)[0], texto = document.querySelector('meta[name="description"]')?.content || "";
    const d = document.createElement("dialog"); d.className = "inst"; d.setAttribute("aria-label", "Instalar " + nome);
    const h = document.createElement("h3"), p = document.createElement("p"), sim = document.createElement("button"), nao = document.createElement("button");
    h.textContent = "Instalar " + nome; p.textContent = texto; p.style.marginBottom = "14px";
    sim.type = nao.type = "button"; sim.textContent = "Baixar grátis"; nao.textContent = "Usar no navegador"; nao.className = "outro";
    sim.onclick = () => { d.close(); instalar(); }; nao.onclick = () => d.close(); d.onclose = () => d.remove();
    d.append(h, p, sim, nao); document.body.appendChild(d); d.showModal();
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", () => setTimeout(chegada, 400)); else setTimeout(chegada, 400);

  window.RBCInstalar = { instalado, instalar, rotulo: ios ? "Adicionar à tela inicial" : "Baixar o app" };
})();
