// Convite RBC: cartão "Conheça mais trabalhos" que leva à página principal.
// Uso em qualquer app (atual ou futuro): <script src="/rbc-convite.js" defer></script>
// Aparece sozinho no fim da página; para escolher o lugar, ponha <div data-rbc-convite></div>
// e (se o conteúdo for montado depois) chame window.RBCConvite && RBCConvite.montar().
(() => {
  "use strict";
  const HOME = "https://roberiobc.github.io/";
  if (!document.getElementById("rbc-convite-css")) {
    const s = document.createElement("style"); s.id = "rbc-convite-css";
    s.textContent = `
.rbc-convite{display:flex;align-items:center;gap:12px;box-sizing:border-box;width:calc(100% - 24px);max-width:560px;margin:18px auto;padding:14px;border-radius:16px;
  background:#04163f;color:#fff;border:2px solid #f5b417;text-decoration:none;font:inherit;line-height:1.3;text-align:left}
.rbc-convite *{box-sizing:border-box}
.rbc-convite .rbc-sel{flex:none;width:52px;height:52px;border-radius:14px;background:#f5b417;color:#04163f;display:grid;place-items:center;font-weight:900;font-size:1.1rem;letter-spacing:.5px;font-family:system-ui,sans-serif}
.rbc-convite .rbc-tx{flex:1;min-width:0;display:block}
.rbc-convite b{display:block;font-size:1rem;color:#fff}
.rbc-convite small{display:block;margin-top:2px;font-size:.85rem;color:#d7def0;font-weight:400}
.rbc-convite .rbc-go{flex:none;font-weight:800;color:#04163f;background:#f5b417;border-radius:10px;padding:10px 12px;font-size:.85rem;white-space:nowrap}
.rbc-convite:focus-visible{outline:3px solid #fff;outline-offset:2px}
@media print{.rbc-convite{display:none}}`;
    document.head.appendChild(s);
  }
  function cartao() {
    const a = document.createElement("a");
    a.className = "rbc-convite"; a.href = HOME; a.setAttribute("data-rbc-ok", "1");
    a.innerHTML = '<span class="rbc-sel" aria-hidden="true">RBC</span><span class="rbc-tx"><b>Conheça mais trabalhos importantes</b><small>Painéis e aplicativos de gestão — RBC Gestão Inteligente</small></span><span class="rbc-go">Ver todos ›</span>';
    return a;
  }
  function montar() {
    const alvos = document.querySelectorAll("[data-rbc-convite]");
    alvos.forEach(el => { if (!el.querySelector("[data-rbc-ok]")) el.appendChild(cartao()); });
    if (!alvos.length && !document.body.hasAttribute("data-rbc-manual") && !document.querySelector("[data-rbc-ok]")) {
      const base = document.querySelector("main") || document.body;
      const foot = document.querySelector("footer");
      (foot && foot.parentNode === base ? foot : null) ? base.insertBefore(cartao(), foot) : base.appendChild(cartao());
    }
  }
  window.RBCConvite = { montar };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();
})();
