// RBC Gestão Inteligente: menu, atalho, gráficos ao rolar, painel de exemplo e mensagem do WhatsApp.
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Menu no celular */
  const cab = $(".cabeca"), bt = $(".abre-menu");
  const menu = on => { cab.classList.toggle("aberta", on); bt.setAttribute("aria-expanded", on); bt.setAttribute("aria-label", on ? "Fechar menu" : "Abrir menu"); };
  bt.onclick = () => menu(!cab.classList.contains("aberta"));
  $$(".cabeca nav a").forEach(a => a.addEventListener("click", () => menu(false)));
  addEventListener("keydown", e => { if (e.key === "Escape" && cab.classList.contains("aberta")) { menu(false); bt.focus(); } });
  document.addEventListener("click", e => { if (!cab.contains(e.target)) menu(false); });

  /* No celular, as fichas começam resumidas */
  if (matchMedia("(max-width:640px)").matches) $$(".ficha details").forEach(d => d.open = false);

  /* Seção atual no menu, gráficos ao entrar na tela, atalho fora da abertura e do contato */
  const ver = (els, f, op) => { if (!("IntersectionObserver" in window)) return els.forEach(e => f(e, true)); const o = new IntersectionObserver(l => l.forEach(x => f(x.target, x.isIntersecting)), op); els.forEach(e => o.observe(e)); };
  ver($$(".tracar"), (e, on) => on && e.classList.add("visto"), { threshold: .3 });
  const links = $$(".cabeca nav a[data-s]");
  ver(links.map(a => document.getElementById(a.dataset.s)).filter(Boolean), (e, on) => { const a = links.find(x => x.dataset.s === e.id); on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); }, { rootMargin: "-45% 0px -50% 0px" });
  const atalho = $(".atalho"), zonas = new Set();
  if (atalho) ver($$("[data-sem-atalho]"), (e, on) => { on ? zonas.add(e) : zonas.delete(e); atalho.classList.toggle("mostra", !zonas.size); });

  /* Mensagem pronta para o WhatsApp */
  const form = $("#montar");
  if (form) {
    const previa = $("#previa"), zap = $("#zap"), base = zap.href.split("?")[0];
    const atualizar = () => {
      const m = form.querySelector("input:checked")?.dataset.msg;
      const t = "Olá, Robério! Vim pelo site da RBC Gestão Inteligente. " + (m || "Tenho um desafio na minha operação e gostaria de conversar.");
      previa.textContent = t; zap.href = base + "?text=" + encodeURIComponent(t);
    };
    form.addEventListener("change", atualizar); atualizar();
  }

  /* Total de instalações (contador que já existia na página) */
  const inst = $("#instalados");
  if (inst) ver([inst.parentNode], async (e, on) => {
    if (!on || inst.dataset.ok) return; inst.dataset.ok = 1;
    const v = await Promise.all(inst.dataset.apps.split(",").map(async k => { try { const r = await fetch("https://abacus.jasoncameron.dev/get/roberiobc-github-io/" + k, { cache: "no-store", signal: AbortSignal.timeout(6000) }); return r.ok ? +(await r.json()).value || 0 : 0; } catch { return 0; } }));
    const t = v.reduce((a, b) => a + b, 0);
    if (t) { inst.innerHTML = `<b>${t.toLocaleString("pt-BR")} ${t === 1 ? "instalação registrada" : "instalações registradas"}</b> nos aplicativos. É uma estimativa: conta uma por aparelho.`; inst.hidden = false; }
  }, { rootMargin: "400px" });

  /* ===== Painel de exemplo: todos os números são fictícios =====
     mc/mt: meta de clientes e de ticket até hoje · vc/vt: variação do realizado sobre a meta */
  const demo = $("#demo"); if (!demo) return;
  const DIA = 18, DIAS = 30;
  const L = [
    { n: "Loja A", mc: 5400, mt: 62, vc: .03, vt: .02, rup: 3.1, perda: .42, check: 8.9, item: 2.4, eq: [["Ana", .3], ["Bruno", .26], ["Carla", .24], ["Diego", .2]] },
    { n: "Loja B", mc: 4200, mt: 58, vc: .04, vt: -.11, rup: 3.6, perda: .55, check: 7.8, item: 1.7, eq: [["Elisa", .33], ["Fábio", .27], ["Gabi", .22], ["Hugo", .18]] },
    { n: "Loja C", mc: 4800, mt: 66, vc: -.09, vt: .03, rup: 7.4, perda: .61, check: 7.2, item: 2.3, eq: [["Iara", .29], ["João", .27], ["Karen", .25], ["Léo", .19]] },
    { n: "Loja D", mc: 6100, mt: 49, vc: .02, vt: .04, rup: 2.8, perda: .38, check: 9.1, item: 2.5, eq: [["Mara", .28], ["Nilo", .26], ["Olga", .24], ["Paulo", .22]] },
    { n: "Loja E", mc: 3100, mt: 61, vc: -.07, vt: -.06, rup: 6.2, perda: .88, check: 5.9, item: 1.8, eq: [["Rita", .36], ["Saulo", .25], ["Tânia", .22], ["Vitor", .17]] },
    { n: "Loja F", mc: 3900, mt: 55, vc: -.01, vt: .05, rup: 4.0, perda: .47, check: 8.2, item: 2.2, eq: [["Wanda", .31], ["Ivo", .25], ["Yasmin", .24], ["Zeca", .2]] }
  ];
  L.forEach(l => { l.meta = l.mc * l.mt; l.cli = Math.round(l.mc * (1 + l.vc)); l.fat = l.cli * l.mt * (1 + l.vt); l.tk = l.fat / l.cli; });
  const soma = k => L.reduce((s, l) => s + l[k], 0), media = k => L.reduce((s, l) => s + l[k] * l.fat, 0) / soma("fat");
  const rede = { n: "Todas as lojas", mc: soma("mc"), cli: soma("cli"), meta: soma("meta"), fat: soma("fat"), rup: media("rup"), perda: media("perda"), check: soma("check") / L.length, item: L.reduce((s, l) => s + l.item * l.cli, 0) / soma("cli") };
  rede.tk = rede.fat / rede.cli; rede.mt = rede.meta / rede.mc;
  const R = v => "R$ " + Math.round(v).toLocaleString("pt-BR"), mil = v => "R$ " + Math.round(v / 1000).toLocaleString("pt-BR") + " mil";
  const D = (v, c = 1) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c }), pct = v => D(v * 100) + "%";
  const comp = v => `<small class="${v >= -.0005 ? "sobe" : "desce"}">${v >= -.0005 ? D(Math.abs(v) * 100) + "% acima da meta" : D(-v * 100) + "% abaixo da meta"}</small>`;
  const ritmo = [.8, .95, 1, 1.02, 1.06, 1.22, .95]; // peso de cada dia da semana
  let sel = -1;

  function curva(x) {
    const W = 460, H = 210, x0 = 8, x1 = 452, y0 = 178, y1 = 14, metaMes = x.meta / DIA * DIAS, proj = x.fat / DIA * DIAS, topo = Math.max(metaMes, proj) * 1.04;
    const X = d => x0 + (x1 - x0) * d / DIAS, Y = v => y0 - (y0 - y1) * v / topo;
    const pesos = Array.from({ length: DIA }, (_, i) => ritmo[(i + 4) % 7] * (1 + .05 * Math.sin(i * 2.1 + x.fat % 7))), tot = pesos.reduce((a, b) => a + b, 0);
    let ac = 0; const pts = [[X(0), Y(0)], ...pesos.map((p, i) => { ac += p; return [X(i + 1), Y(x.fat * ac / tot)]; })];
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Faturamento acumulado até o dia ${DIA}: ${R(x.fat)}. Projeção para o mês: ${R(proj)}. Meta do mês: ${R(metaMes)}.">
      <path class="g-eixo" d="M${x0} ${y0}H${x1}"/><path class="g-eixo" d="M${X(DIA)} ${y1}V${y0}"/>
      <path class="g-meta" d="M${X(0)} ${Y(0)}L${X(DIAS)} ${Y(metaMes)}"/>
      <path class="g-proj" d="M${X(DIA)} ${Y(x.fat)}L${X(DIAS)} ${Y(proj)}"/>
      <path class="g-real" pathLength="1" d="M${pts.map(p => p.map(v => v.toFixed(1)).join(" ")).join("L")}"/>
      <circle cx="${X(DIA)}" cy="${Y(x.fat)}" r="5" fill="#1f5eff" stroke="#fff" stroke-width="2"/>
      <text class="g-txt" x="${x0}" y="${H - 8}">dia 1</text><text class="g-txt" x="${X(DIA)}" y="${H - 8}" text-anchor="middle">hoje, dia ${DIA}</text><text class="g-txt" x="${x1}" y="${H - 8}" text-anchor="end">dia ${DIAS}</text></svg>
      <p class="legenda"><span><i></i>Realizado</span><span><i class="m"></i>Meta</span><span>Projeção do mês: <b>${mil(proj)}</b></span></p>`;
  }
  function leitura(x) {
    const vc = x.cli / x.mc - 1, vt = x.tk / x.mt - 1, dc = (x.cli - x.mc) * x.mt, dt = x.cli * (x.tk - x.mt), falta = x.fat - x.meta;
    let t;
    if (sel < 0) { const fora = L.filter(l => l.fat < l.meta); t = `${fora.length} das ${L.length} lojas estão abaixo da meta até hoje: ${fora.map(l => l.n.slice(5)).join(", ").replace(/, (\S+)$/, " e $1")}. Cada uma por um motivo. Toque na loja para ver qual.`; }
    else if (vc >= -.02 && vt >= -.02) t = "Fluxo e ticket estão no ritmo. É hora de registrar o que a loja faz bem e levar para as outras.";
    else if (vc >= -.02) t = `O cliente entra, mas leva pouco: ${D(x.item)} itens por atendimento. O foco é o balcão, com oferta do item adicional e exposição dos complementares.`;
    else if (vt >= -.02) t = `Quem entra compra bem. Falta cliente.${x.rup > 5 ? ` A ruptura de ${pct(x.rup / 100)} pode estar mandando gente embora.` : ""} Comece pelos itens de maior giro e pelos clientes de uso contínuo.`;
    else t = `Faltam clientes e ticket, com ruptura de ${pct(x.rup / 100)} e checklist em ${D(x.check)}. O problema é de base: abastecimento e rotina vêm antes de campanha.`;
    const lim = Math.max(Math.abs(dc), Math.abs(dt), x.meta * .06), parte = (n, v) => { const w = Math.abs(v) / lim * 48; return `<div class="parte"><span>${n}</span><div class="eixo"><i style="left:${v < 0 ? 50 - w : 50}%;width:${w}%"></i></div><b>${v < 0 ? "−" : "+"} ${R(Math.abs(v))}</b></div>`; };
    return `<div><h3>Leitura para o gestor</h3><p>${t}</p></div><div class="conta"><span>Diferença para a meta até hoje: <b>${falta < 0 ? "−" : "+"} ${R(Math.abs(falta))}</b></span>${parte("Vem dos clientes", dc)}${parte("Vem do ticket", dt)}</div>`;
  }
  function pintar(primeira) {
    const x = sel < 0 ? rede : L[sel], ok = b => `<small class="${b ? "sobe" : "desce"}">${b ? "no esperado" : "pede atenção"}</small>`;
    $("#kpis").innerHTML = `<div><dt>Faturamento</dt><dd>${R(x.fat)}${comp(x.fat / x.meta - 1)}</dd></div><div><dt>Ticket médio</dt><dd>R$ ${D(x.tk, 2)}${comp(x.tk / x.mt - 1)}</dd></div><div><dt>Número de clientes</dt><dd>${x.cli.toLocaleString("pt-BR")}${comp(x.cli / x.mc - 1)}</dd></div><div><dt>Meta do período</dt><dd>${pct(x.fat / x.meta)}<small class="suave">de ${R(x.meta)}</small></dd></div>`;
    $("#curva").innerHTML = curva(x);
    if (primeira) {
      $("#filtro").innerHTML = [rede, ...L].map((l, i) => `<button type="button" data-l="${i - 1}">${l.n}</button>`).join("");
      $("#porloja").innerHTML = L.map((l, i) => { const p = l.fat / l.meta; return `<button type="button" class="barra" data-l="${i}" aria-label="${l.n}: ${pct(p)} da meta"><span>${l.n}</span><span class="trilho"><i class="${p < 1 ? "baixo" : ""}" style="width:${p / 1.2 * 100}%"></i></span><b>${Math.round(p * 100)}%</b></button>`; }).join("");
    }
    $$("[data-l]", demo).forEach(b => b.setAttribute("aria-pressed", +b.dataset.l === sel));
    const eq = sel < 0 ? L.map(l => { const e = l.eq[0]; return [e[0], e[1] * l.fat, l.meta / 4, l.n]; }) : x.eq.map(e => [e[0], e[1] * x.fat, x.meta / 4]);
    const mx = Math.max(...eq.map(e => e[1])) * 1.05;
    $("#equipe-t").textContent = sel < 0 ? "Quem mais vendeu em cada loja" : "Desempenho da equipe";
    $("#equipe").innerHTML = eq.map(e => `<div class="barra"><span>${e[0]}</span><span class="trilho" style="--alvo:${e[2] / mx * 100}%"><i class="${e[1] < e[2] ? "baixo" : ""}" style="width:${e[1] / mx * 100}%"></i></span><b>${Math.round(e[1] / 1000)} mil</b></div>`).join("");
    $("#operacao").innerHTML = `<div><dt>Itens por atendimento</dt><dd>${D(x.item)}${ok(x.item >= 2)}</dd></div><div><dt>Ruptura de estoque</dt><dd>${pct(x.rup / 100)}${ok(x.rup <= 5)}</dd></div><div><dt>Perdas sobre a venda</dt><dd>${D(x.perda, 2)}%${ok(x.perda <= .6)}</dd></div><div><dt>Nota do checklist</dt><dd>${D(x.check)}${ok(x.check >= 7)}</dd></div>`;
    $("#leitura").innerHTML = leitura(x);
  }
  demo.addEventListener("click", e => { const b = e.target.closest("[data-l]"); if (!b) return; const v = +b.dataset.l; sel = v === sel && b.classList.contains("barra") ? -1 : v; pintar(); });
  pintar(true); demo.hidden = false;
})();
