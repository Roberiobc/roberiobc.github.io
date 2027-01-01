// Gera o site da RBC Gestão Inteligente a partir de dados.json.
// Uso: node fonte-site/gerar.mjs   (não precisa instalar nada)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const { site: SITE, contato: C, categorias, solucoes, outrasPaginas } = JSON.parse(readFileSync(join(RAIZ, "fonte-site/dados.json"), "utf8"));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const versao = f => createHash("md5").update(readFileSync(join(RAIZ, f))).digest("hex").slice(0, 8); // evita arquivo antigo em cache
const CSS = "/site/site.css?v=" + versao("site/site.css"), JS = "/site/site.js?v=" + versao("site/site.js");
const zap = t => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(t)}`;
const ANO = new Date().getFullYear();
const gravar = (f, t) => { mkdirSync(dirname(join(RAIZ, f)), { recursive: true }); writeFileSync(join(RAIZ, f), t); console.log("gerado:", f); };

// Conferência dos dados: melhor parar aqui do que publicar link quebrado.
const ids = new Set(categorias.map(c => c.id)), erros = [];
for (const s of solucoes) {
  if (!ids.has(s.categoria)) erros.push(`${s.nome}: categoria "${s.categoria}" não existe`);
  if (!existsSync(join(RAIZ, s.pasta, "index.html"))) erros.push(`${s.nome}: não achei ${s.pasta}/index.html`);
  for (const [t] of s.telas) if (!existsSync(join(RAIZ, "site/img", t + ".webp"))) erros.push(`${s.nome}: não achei a imagem site/img/${t}.webp`);
}
if (erros.length) { console.error("Corrija antes de publicar:\n- " + erros.join("\n- ")); process.exit(1); }

const dimensao = n => { // largura e altura do .webp (VP8 simples)
  const b = readFileSync(join(RAIZ, "site/img", n + ".webp"));
  return b.toString("latin1", 12, 16) === "VP8 " ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : [640, 1313];
};
const img = ([n, alt], extra = 'loading="lazy"') => { const [w, h] = dimensao(n); return `<img src="/site/img/${n}.webp" width="${w}" height="${h}" alt="${esc(alt)}" ${extra} decoding="async">`; };
const deitada = t => { const [w, h] = dimensao(t[0]); return w > h; };

const IC = {
  baixa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
  zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 20.500l1.300-4.300A8.500 8.500 0 1 1 8 19.400z"/><path d="M9 8.200c-.3 3.600 3.200 7 6.800 6.800l.7-1.900-2.200-1.100-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1L10.900 7.500z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>'
};
const NAV = [["solucoes", "Soluções"], ["inteligencia", "Indicadores"], ["publicos", "Para quem"], ["como-funciona", "Como funciona"], ["sobre", "Sobre"]];

const pagina = ({ url, titulo, descricao, ogTitulo = titulo, og = "site/img/compartilhar.jpg", ld, corpo, semIndice, atalho }) => `<!DOCTYPE html>
<!-- Página gerada por fonte-site/gerar.mjs. Para mudar textos e aplicativos, edite fonte-site/dados.json. -->
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
${semIndice ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${url}">`}
<meta name="author" content="Robério Barros Cavalcante">
<meta name="theme-color" content="#04163f">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="RBC Gestão Inteligente">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:title" content="${esc(ogTitulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:image" content="${SITE}${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogTitulo)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/site/img/icone-48.png" sizes="48x48" type="image/png">
<link rel="icon" href="/site/img/icone-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="/site/img/icone-180.png">
<link rel="preload" href="/site/fonts/manrope.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${CSS}">
<script>document.documentElement.classList.add("js")</script>
<script src="${JS}" defer></script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` : ""}
</head>
<body>
<a class="pular" href="#conteudo">Ir para o conteúdo</a>
<header class="cabeca">
  <div class="area">
    <a class="marca" href="/" aria-label="RBC Gestão Inteligente, página inicial"><img src="/site/img/marca.webp" width="360" height="136" alt=""><span>Gestão Inteligente</span></a>
    <button class="abre-menu" type="button" aria-expanded="false" aria-controls="menu" aria-label="Abrir menu">${IC.menu}</button>
    <nav id="menu" aria-label="Principal"><ul>${NAV.map(([id, n]) => `<li><a href="${url === "" ? "" : "/"}#${id}" data-s="${id}">${n}</a></li>`).join("")}</ul></nav>
    <a class="botao cheio" href="${url === "" ? "" : "/"}#contato">Conversar</a>
  </div>
</header>
<main id="conteudo">
${corpo}
</main>
<footer class="rodape" data-sem-atalho>
  <div class="area">
    <div>
      <div><img src="/site/img/logo-completo.webp" width="720" height="342" loading="lazy" alt="RBC Gestão Inteligente: planejamento, estratégia e resultados"><p>Aplicativos, painéis e ferramentas de gestão criados por quem vive a operação do varejo.</p></div>
      <nav aria-label="Seções do site"><h2>Navegar</h2><ul>${NAV.map(([id, n]) => `<li><a href="/#${id}">${n}</a></li>`).join("")}<li><a href="/#contato">Contato</a></li></ul></nav>
      <nav aria-label="Aplicativos"><h2>Aplicativos</h2><ul>${solucoes.map(s => `<li><a href="/solucoes/${s.pasta}/">${esc(s.nome)}</a></li>`).join("")}</ul></nav>
      <div><h2>Contato</h2><ul><li><a href="${zap("Olá, Robério! Vim pelo site da RBC Gestão Inteligente.")}" target="_blank" rel="noopener">WhatsApp ${C.whatsappVisivel}</a></li><li><a href="mailto:${C.email}">${C.email}</a></li>${C.linkedin ? `<li><a href="${C.linkedin}" target="_blank" rel="noopener">LinkedIn</a></li>` : ""}</ul></div>
    </div>
    <p class="fim">© ${ANO} RBC Gestão Inteligente, por Robério Barros Cavalcante. Os números exibidos nas telas e nos painéis deste site são fictícios e servem apenas de exemplo.</p>
  </div>
</footer>
${atalho || `<a class="botao atalho" href="${zap("Olá, Robério! Vim pelo site da RBC Gestão Inteligente.")}" target="_blank" rel="noopener">${IC.zap}<span>Fale comigo</span></a>`}
</body>
</html>
`;

/* ---------- Fichas de solução ---------- */
const baixar = s => `/${s.pasta}/?instalar=1`, rotulo = s => s.pago ? "Começar grátis" : "Baixar grátis";
const garantia = s => s.pago ? "Plano grátis, sem cadastro e sem cartão. Funciona sem internet." : "Sem cadastro, sem anúncio e sem custo. Funciona sem internet.";
const ficha = (s, larga) => {
  const t = s.telas[0];
  return `<article class="ficha${larga ? " larga" : ""}">
  <div class="vitrine${deitada(t) ? " tela" : ""}">${img([t[0], ""])}</div>
  <div class="corpo">
    <div><p class="nome-app">${esc(s.nome)}</p><h4>${esc(s.chamada)}</h4></div>
    <p>${esc(s.descricao)}</p>
    <dl>
      <div><dt>Problema que resolve</dt><dd>${esc(s.problema)}</dd></div>
    </dl>
    <details open><summary>Funcionalidades e público</summary><dl>
      <div><dt>Principais funcionalidades</dt><dd><ul>${s.funcoes.slice(0, 3).map(f => `<li>${esc(f[0])}</li>`).join("")}</ul></dd></div>
      <div><dt>Indicado para</dt><dd>${esc(s.publico)}</dd></div>
    </dl></details>
    <div class="acoes"><a class="botao cheio" href="${baixar(s)}">${IC.baixa}${rotulo(s)}<span class="oculto"> o ${esc(s.nome)}</span></a><a class="elo" href="/solucoes/${s.pasta}/">Conhecer solução<span class="oculto"> ${esc(s.nome)}</span></a></div>
    <p class="garantia">${garantia(s)}</p>
  </div>
</article>`;
};
const sobMedida = `<div class="sob-medida">
  <div><h4>Uma solução desenvolvida para sua realidade.</h4><p>Você descreve a rotina, e a ferramenta nasce em volta dela: com os seus indicadores, os seus pesos e a sua marca.</p><a class="botao claro" href="/#contato">Desenvolver uma solução</a></div>
  <ul><li>Painéis de metas por loja, equipe e período</li><li>Controle de estoque, ruptura e validade</li><li>Checklists com as perguntas da sua empresa</li><li>Relatórios que hoje são montados à mão</li></ul>
</div>`;
const reserva = c => `<div class="reserva"><h4>Espaço reservado para o próximo aplicativo</h4><p>Ainda não há um aplicativo publicado nesta categoria. Enquanto isso, você pode usar o painel de exemplo desta página e ver como os indicadores se transformam em leitura de gestão.</p><a class="botao linha-b" href="/#inteligencia">Ver o painel de exemplo</a></div>`;
const grupos = () => categorias.map(c => {
  const l = solucoes.filter(s => s.categoria === c.id);
  const dentro = c.id === "personalizados" && !l.length ? sobMedida : l.length ? l.map(s => ficha(s, s.largo || l.length === 1)).join("\n") : reserva(c);
  return `<section class="grupo" aria-labelledby="g-${c.id}"><header><h3 id="g-${c.id}">${esc(c.nome)}</h3><p>${esc(c.texto)}</p></header><div class="fichas">${dentro}</div></section>`;
}).join("\n");
const contador = `<p class="instalados" id="instalados" data-apps="${solucoes.map(s => s.pasta).join(",")}" hidden></p>`;

/* ---------- Página inicial ---------- */
const PUBLICOS = [
  ["Proprietários e gestores de drogarias", "O dia é consumido pelo balcão, pelas compras e pela equipe. O resultado só aparece no fechamento, quando já não dá para mudar.", "Meta do dia, margem e perdas à vista, em telas que abrem no celular entre um atendimento e outro."],
  ["Supervisores e gerentes regionais", "Muitas lojas, pouco tempo em cada uma e informação espalhada em planilhas, grupos de mensagens e cadernos.", "Lojas comparadas pelo mesmo critério, visitas registradas e prioridade clara de onde ir primeiro."],
  ["Gerentes comerciais e operacionais", "Campanhas, escalas e relatórios disputam atenção, e boa parte da semana vai em montar número em vez de agir sobre ele.", "Processos repetidos viram ferramenta. Sobra tempo para treinar a equipe e acompanhar a execução."],
  ["Empresas e profissionais do canal farma", "É preciso provar o resultado de uma ação na ponta, mas cada rede informa de um jeito e em um prazo diferente.", "Apurações padronizadas, materiais de apoio e calculadoras que o ponto de venda realmente usa."]
];
const ETAPAS = [["Entendimento da necessidade", "Conhecer a rotina, identificar gargalos e entender o problema."], ["Planejamento da solução", "Definir funcionalidades, indicadores e objetivos."], ["Desenvolvimento", "Criar uma ferramenta funcional, intuitiva e adequada à realidade operacional."], ["Evolução", "Avaliar possibilidades de melhoria e novas funcionalidades."]];
const DESAFIOS = [["Metas e resultados", "Quero acompanhar melhor as metas e os resultados das lojas."], ["Estoque e perdas", "Preciso controlar melhor estoque, ruptura e perdas."], ["Equipe e escala", "Preciso organizar melhor a equipe, a escala e o desempenho."], ["Rotina e checklists", "Quero padronizar a rotina e os checklists da operação."], ["Relatórios manuais", "Gasto muito tempo montando relatórios e gostaria de automatizar."], ["Outro desafio", ""]];
const DESC = "Soluções digitais, aplicativos e painéis gerenciais para simplificar a gestão e melhorar resultados no varejo farmacêutico.";

const pessoa = { "@type": "Person", "@id": SITE + "#roberio", name: "Robério Barros Cavalcante", jobTitle: "Gestor comercial e de operações no varejo farmacêutico", url: SITE + "#sobre", ...(C.linkedin && { sameAs: [C.linkedin] }) };
const marca = { "@type": "Organization", "@id": SITE + "#rbc", name: "RBC Gestão Inteligente", url: SITE, logo: SITE + "site/img/icone-512.png", description: DESC, founder: { "@id": SITE + "#roberio" }, areaServed: "BR", knowsAbout: ["Gestão farmacêutica", "Aplicativos para drogarias", "Indicadores comerciais", "Gestão operacional no varejo"], contactPoint: { "@type": "ContactPoint", contactType: "sales", telephone: "+" + C.whatsapp, email: C.email, availableLanguage: "pt-BR" } };
const app = s => ({ "@type": "SoftwareApplication", "@id": `${SITE}solucoes/${s.pasta}/#app`, name: s.nome, description: s.seo, url: `${SITE}solucoes/${s.pasta}/`, applicationCategory: s.pasta === "meus-gastos" ? "FinanceApplication" : "BusinessApplication", operatingSystem: "Android, iOS, Windows, macOS (navegador)", inLanguage: "pt-BR", image: `${SITE}site/img/${s.telas[0][0]}.webp`, offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" }, author: { "@id": SITE + "#roberio" }, publisher: { "@id": SITE + "#rbc" } });

gravar("index.html", pagina({
  url: "", titulo: "RBC Gestão Inteligente | Aplicativos e painéis para a gestão de drogarias e varejo", ogTitulo: "RBC Gestão Inteligente", descricao: DESC,
  ld: { "@context": "https://schema.org", "@graph": [{ "@type": "WebSite", "@id": SITE + "#site", url: SITE, name: "RBC Gestão Inteligente", inLanguage: "pt-BR", publisher: { "@id": SITE + "#rbc" } }, marca, pessoa, { "@type": "ItemList", name: "Aplicativos da RBC Gestão Inteligente", itemListElement: solucoes.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.nome, url: `${SITE}solucoes/${s.pasta}/` })) }] },
  corpo: `
<section class="abertura noite" data-sem-atalho>
  <div class="area">
    <div>
      <h1>Gestão mais inteligente. Operações mais eficientes.</h1>
      <p class="abre">Aplicativos, painéis gerenciais e soluções digitais desenvolvidos para simplificar processos, melhorar controles e transformar informações em decisões.</p>
      <div class="botoes"><a class="botao cheio" href="#solucoes">Conhecer soluções</a><a class="botao linha-b" href="#contato">Desenvolver uma solução</a></div>
      <p class="fato">${solucoes.length} aplicativos prontos, grátis para começar. Instalam no celular em poucos toques, sem cadastro e sem loja de aplicativos.</p>
    </div>
    <figure class="cena">
      <div class="painel tracar">
        <div class="titulo">Faturamento do mês <p class="legenda"><span><i></i>Realizado</span><span><i class="m"></i>Meta</span></p></div>
        <div class="linha-n"><div><b>R$ 412 mil</b><span>realizado até hoje</span></div><div><b>103%</b><span>da meta do período</span></div></div>
        <svg viewBox="0 0 520 210" role="img" aria-label="Gráfico de exemplo: o faturamento acumulado em azul começa abaixo da meta, em dourado, e termina acima dela">
          <path class="g-eixo" d="M0 190H520M0 130H520M0 70H520"/><path class="g-meta" d="M0 190L520 28"/>
          <path class="g-real" pathLength="1" d="M0 190C50 184 90 172 130 162S205 150 240 134 300 108 345 88 420 60 450 45.600"/><circle cx="450" cy="45.600" r="6" fill="#1f5eff" stroke="#fff" stroke-width="2.500"/>
        </svg>
      </div>
      <div class="fone f1">${img(["check-loja-1", "RBC_Check Loja: mapa das lojas por organização e vendas"], 'fetchpriority="high"')}</div>
      <div class="fone f2">${img(["calc-farma-2", "RBC_Calc Farma: duas caixas para o tratamento completo"], "")}</div>
      <figcaption>Aplicativos reais e painel de exemplo, com dados fictícios.</figcaption>
    </figure>
  </div>
</section>

<section class="faixa" id="solucoes">
  <div class="area">
    <h2>Tecnologia aplicada aos desafios reais da gestão.</h2>
    <p class="abre">Escolha o problema que mais pesa hoje e leve a ferramenta no celular. Todas abrem na hora, sem cadastro.</p>
    ${grupos()}
    ${contador}
  </div>
</section>

<section class="faixa gelo" id="inteligencia">
  <div class="area">
    <h2>Seus indicadores precisam trabalhar a favor da sua gestão.</h2>
    <p class="abre">Um número abaixo da meta diz que há um problema. Uma boa leitura diz qual. Toque em uma loja e veja a diferença.</p>
    <div class="demo" id="demo" hidden>
      <div class="demo-topo"><div class="lojas" id="filtro" role="group" aria-label="Escolha a loja"></div><span class="aviso">Exemplo com dados fictícios</span></div>
      <dl class="kpis" id="kpis"></dl>
      <div class="leitura" id="leitura" aria-live="polite"></div>
      <div class="quadros">
        <div class="quadro tracar"><h3>Faturamento acumulado no mês</h3><div id="curva"></div></div>
        <div class="quadro"><h3>Desempenho por loja</h3><div id="porloja"></div><p class="legenda"><span><i class="m"></i>Meta até hoje</span></p></div>
        <div class="quadro"><h3 id="equipe-t">Desempenho da equipe</h3><div id="equipe"></div><p class="legenda"><span><i class="m"></i>Meta individual</span></p></div>
      </div>
      <dl class="operacao" id="operacao"></dl>
    </div>
    <noscript><p class="abre">O painel de exemplo precisa de JavaScript para funcionar.</p></noscript>
    <div class="chamada"><p>Imagine este painel com as suas lojas, as suas metas e os seus critérios.</p><a class="botao cheio" href="#contato">Vamos entender seu desafio</a></div>
  </div>
</section>

<section class="faixa" id="publicos">
  <div class="area">
    <h2>Para quem carrega o resultado da operação.</h2>
    <p class="abre">O desafio muda conforme a cadeira. A ferramenta também precisa mudar.</p>
    <div class="publicos">${PUBLICOS.map(([n, d, a]) => `<article class="publico"><h3>${n}</h3><div><h4>O desafio</h4><p>${d}</p></div><div><h4>Como a ferramenta ajuda</h4><p>${a}</p></div></article>`).join("")}</div>
    <p class="outros"><b>Seu varejo é de outro segmento?</b> Meta, ticket, estoque, escala e padrão de loja existem em perfumarias, pet shops, mercados, lojas de moda e de material de construção. O método é o mesmo, e a ferramenta se adapta. <a class="elo" href="#contato">Conte como é a sua operação</a></p>
  </div>
</section>

<section class="faixa gelo" id="como-funciona">
  <div class="area">
    <h2>Sua operação pode ser mais simples. O caminho tem quatro etapas.</h2>
    <ol class="etapas">${ETAPAS.map(([n, d], i) => `<li><b>0${i + 1}</b><h3>${n}</h3><p>${d}</p></li>`).join("")}</ol>
  </div>
</section>

<section class="faixa" id="sobre">
  <div class="area sobre">
    <div>
      <h2>Experiência de operação. Visão de gestão. Tecnologia aplicada.</h2>
      <div class="texto">
        <p>Sou Robério Barros Cavalcante, profissional com mais de 25 anos de experiência no varejo farmacêutico, atuando em gestão comercial, operações, desenvolvimento de equipes e acompanhamento de resultados.</p>
        <p>Ao longo dessa trajetória, vivenciei os desafios de administrar lojas, acompanhar indicadores, desenvolver equipes, melhorar processos e transformar metas em resultados.</p>
        <p>A RBC Gestão Inteligente nasce da união dessa experiência prática com a tecnologia.</p>
        <p>Meu objetivo é desenvolver ferramentas que resolvam problemas reais, facilitem o trabalho dos profissionais e tornem a gestão mais eficiente.</p>
      </div>
    </div>
    <aside class="cartao-v">${C.foto ? `<img class="foto" src="/site/img/${C.foto}" alt="Robério Barros Cavalcante" loading="lazy">` : `<img class="logo" src="/site/img/logo-completo.webp" width="720" height="342" alt="" loading="lazy">`}<strong>Robério Barros Cavalcante</strong><span>Criador da RBC Gestão Inteligente</span><br>${C.linkedin ? `<a class="elo" href="${C.linkedin}" target="_blank" rel="noopener">Ver a trajetória no LinkedIn</a>` : ""}</aside>
  </div>
</section>

<section class="faixa noite" id="contato" data-sem-atalho>
  <div class="area contato">
    <div>
      <h2>Existe um desafio na sua operação que pode ser resolvido com tecnologia?</h2>
      <p class="abre">Vamos conversar sobre sua necessidade. Podemos avaliar juntos uma solução que simplifique sua rotina e ajude sua operação a evoluir.</p>
      <p class="email">Prefere e-mail? <a class="elo" href="mailto:${C.email}">${C.email}</a></p>
    </div>
    <form class="montar" id="montar" onsubmit="return false">
      <fieldset><legend>O que mais pesa na sua rotina hoje?</legend><div class="opcoes">${DESAFIOS.map(([n, m]) => `<label><input type="radio" name="desafio" data-msg="${esc(m)}"><span>${n}</span></label>`).join("")}</div></fieldset>
      <p class="previa" id="previa" aria-live="polite">Olá, Robério! Vim pelo site da RBC Gestão Inteligente. Tenho um desafio na minha operação e gostaria de conversar.</p>
      <div class="botoes"><a class="botao cheio" id="zap" href="${zap("Olá, Robério! Vim pelo site da RBC Gestão Inteligente. Tenho um desafio na minha operação e gostaria de conversar.")}" target="_blank" rel="noopener">${IC.zap}Conversar pelo WhatsApp</a>${C.linkedin ? `<a class="botao linha-b" href="${C.linkedin}" target="_blank" rel="noopener">Conectar pelo LinkedIn</a>` : ""}</div>
    </form>
  </div>
</section>`
}));

/* ---------- Lista de soluções e página de cada uma ---------- */
const migalhas = (...l) => `<nav aria-label="Você está em"><ol class="migalhas"><li><a href="/">Início</a></li>${l.map(([n, u]) => `<li>${u ? `<a href="${u}">${n}</a>` : `<span aria-current="page">${n}</span>`}</li>`).join("")}</ol></nav>`;
const ldMigalhas = (...l) => ({ "@type": "BreadcrumbList", itemListElement: [["Início", ""], ...l].map(([n, u], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: SITE + u })) });

gravar("solucoes/index.html", pagina({
  url: "solucoes/", titulo: "Soluções e aplicativos para gestão do varejo | RBC Gestão Inteligente", descricao: "Aplicativos para drogarias e varejo: margem e preço, checklist de visita, cálculo de tratamento, projetos, mapas mentais e finanças. Conheça as ferramentas da RBC.",
  ld: { "@context": "https://schema.org", "@graph": [ldMigalhas(["Soluções", "solucoes/"])] },
  corpo: `<section class="noite" data-sem-atalho><div class="area" style="padding-block:56px 64px">${migalhas(["Soluções"])}<h1>Conheça as ferramentas.</h1><p class="abre">Aplicativos prontos para usar e espaço para construir o que a sua operação precisa.</p></div></section>
<section class="faixa" style="padding-top:12px"><div class="area"><h2 class="oculto">Soluções por categoria</h2>${grupos()}${contador}</div></section>`
}));

const duvidas = s => [
  ["É grátis mesmo?", s.pago ? "O plano grátis tem até 60 notas, 3 projetos e 5 desenhos, sem prazo para acabar. Se precisar de mais, o Pro tira os limites e custa R$ 79 por ano." : "Sim. Não há plano pago, anúncio nem período de teste."],
  ["Preciso criar conta?", "Não. Você abre e usa, sem e-mail e sem senha."],
  ["Funciona no meu aparelho?", "Funciona em Android, iPhone, tablet e computador. No Android, a instalação abre com um toque. No iPhone, o app mostra os passos para colocar o ícone na tela de início."],
  ["Onde ficam os meus dados?", s.dados],
  ["Para quem foi feito?", s.publico + ". " + (s.aviso || "Se a sua empresa precisa de regras próprias, a ferramenta pode ser adaptada.")]
];
const fotoOg = s => existsSync(join(RAIZ, `site/img/og-${s.pasta}.jpg`)) ? `site/img/og-${s.pasta}.jpg` : undefined;
for (const s of solucoes) {
  const t = s.telas, larga = deitada(t[0]), cat = categorias.find(c => c.id === s.categoria), outras = solucoes.filter(o => o !== s).sort((a, b) => (b.categoria === s.categoria) - (a.categoria === s.categoria)).slice(0, 3);
  gravar(`solucoes/${s.pasta}/index.html`, pagina({
    url: `solucoes/${s.pasta}/`, titulo: `${s.nome}: ${s.chamada.replace(/\.$/, "")} | RBC`, ogTitulo: `${s.nome}: ${s.chamada.replace(/\.$/, "")}`, descricao: s.seo, og: fotoOg(s),
    ld: { "@context": "https://schema.org", "@graph": [app(s), marca, pessoa, ldMigalhas(["Soluções", "solucoes/"], [s.nome, `solucoes/${s.pasta}/`]), { "@type": "FAQPage", mainEntity: duvidas(s).map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) }] },
    atalho: `<a class="botao atalho baixa" href="${baixar(s)}">${IC.baixa}<span>${rotulo(s)}</span></a>`,
    corpo: `<section class="ficha-topo noite" data-sem-atalho>
  <div class="area">
    <div class="dizer">${migalhas(["Soluções", "/solucoes/"], [esc(s.nome)])}<p class="nome">${esc(s.nome)}</p><h1>${esc(s.chamada)}</h1><p class="abre">${esc(s.descricao)}</p>
      <div class="botoes"><a class="botao cheio" href="${baixar(s)}">${IC.baixa}${rotulo(s)}</a><a class="botao linha-b" href="/${s.pasta}/">Testar no navegador</a></div><p class="garantia">${garantia(s)}</p></div>
    ${larga ? `<div class="telas tela">${img(t[0], 'fetchpriority="high"')}</div>` : `<div class="telas">${t.map(x => `<div class="fone">${img(x, 'fetchpriority="high"')}</div>`).join("")}</div>`}
  </div>
</section>
<section class="faixa"><div class="area">
  <div class="dupla"><h2>O problema</h2><p class="grande">${esc(s.problema)}</p></div>
  <div class="dupla"><h2>Com o app na mão</h2><p class="grande">${esc(s.cena)}</p></div>
  <div class="dupla"><h2>O que você ganha</h2><div><div class="funcoes">${s.funcoes.map(([n, d]) => `<div><h3 style="font-size:1.18rem">${esc(n)}</h3><p>${esc(d)}</p></div>`).join("")}</div>${larga && t[1] ? `<div class="segunda">${img(t[1])}</div>` : ""}</div></div>
  <div class="dupla"><h2>Antes de baixar</h2><div><div class="duvidas">${duvidas(s).map(([q, r], k) => `<details${k ? "" : " open"}><summary>${esc(q)}</summary><p>${esc(r)}</p></details>`).join("")}</div>
    <div class="botoes" style="margin-top:32px"><a class="botao cheio" href="${baixar(s)}">${IC.baixa}${rotulo(s)}</a><a class="botao linha-b" href="${zap(`Olá, Robério! Conheci o ${s.nome} no site da RBC Gestão Inteligente e gostaria de conversar.`)}" target="_blank" rel="noopener">${IC.zap}Tirar uma dúvida</a></div></div></div>
</div></section>
<section class="faixa gelo"><div class="area"><div class="chamada" style="margin:0 0 64px"><p>Quer esta ferramenta com as regras, os indicadores e a marca da sua empresa?</p><a class="botao cheio" href="/#contato">Vamos entender seu desafio</a></div>
  <h2>Outras ferramentas</h2><div class="veja">${outras.map(o => `<a href="/solucoes/${o.pasta}/"><b>${esc(o.chamada)}</b><span>${esc(o.nome)}</span></a>`).join("")}</div></div></section>`
  }));
}

gravar("404.html", pagina({ url: "404.html", titulo: "Página não encontrada | RBC Gestão Inteligente", descricao: DESC, semIndice: true,
  corpo: `<section class="noite"><div class="area" style="padding-block:clamp(80px,14vw,160px)"><h1>Esta página não existe.</h1><p class="abre">O endereço pode ter mudado. Os aplicativos continuam todos aqui.</p><div class="botoes" style="margin-top:32px"><a class="botao cheio" href="/solucoes/">Ver os aplicativos</a><a class="botao linha-b" href="/">Ir para o início</a></div></div></section>` }));

const urls = ["", "solucoes/", ...solucoes.map(s => `solucoes/${s.pasta}/`), ...solucoes.map(s => s.pasta + "/"), ...outrasPaginas];
gravar("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
gravar("robots.txt", `User-agent: *\nAllow: /\nDisallow: /fonte-biblia/\nDisallow: /fonte-calc-farma/\nDisallow: /fonte-mind-flow/\nDisallow: /fonte-site/\n\nSitemap: ${SITE}sitemap.xml\n`);
