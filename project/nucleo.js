// RBC_Project · núcleo: regras e cálculos puros (sem tela), testáveis em Node.
"use strict";
const DIA = 864e5;
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join("") + Date.now().toString(36);
const dn = s => Math.round(Date.parse(s + "T00:00:00Z") / DIA);           // data -> nº do dia
const ds = n => new Date(n * DIA).toISOString().slice(0, 10);             // nº do dia -> data
const hojeStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const ehData = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(dn(s)) && ds(dn(s)) === s;
const semAcento = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const fimDe = t => dn(t.ini) + Math.max(1, t.dur) - 1;

/* ---------- 1. Captura inteligente ---------- */
const SEMANA = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
const NUM = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, quinze: 15 };
const nNum = s => NUM[semAcento(s).toLowerCase()] || parseInt(s, 10) || 0;
const QT = "(\\d{1,3}|uma?|dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|quinze)";
const INI = "(?<![\\p{L}\\d/])", FIM = "(?![\\p{L}\\d/])";

function interpretar(texto, hoje = hojeStr()) {
  const r = { texto: "", ini: null, dur: null, quem: "", tags: [], custo: 0, urgente: false };
  let s = " " + texto + " ";
  const h = dn(hoje);
  const tira = (re, fn) => { let ok = false; s = s.replace(re, (...a) => { if (ok && !re.global) return a[0]; const v = fn(...a); if (v === false) return a[0]; ok = true; return " "; }); return ok; };
  tira(/(?<=\s)#([\p{L}\d_-]+)/gu, (_, t) => { r.tags.push(t.toLowerCase()); });
  tira(/(?<=\s)@([\p{L}][\p{L}\d_.-]*)/u, (_, q) => { r.quem = q.replace(/[_.]+$/, "").replace(/_/g, " "); r.quem = r.quem[0].toUpperCase() + r.quem.slice(1); });
  tira(/R\$\s*((?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?)(?:\s*(mil))?/iu, (_, v, m) => { r.custo = parseFloat(v.replace(/\./g, "").replace(",", ".")) * (m ? 1000 : 1); });
  tira(/(?<=\s)(!alta|!!+|!urgente)(?=\s)/iu, () => { r.urgente = true; });
  if (new RegExp(INI + "urgente" + FIM, "iu").test(s)) r.urgente = true;
  tira(new RegExp(INI + "(?:por|durante)\\s+" + QT + "\\s+(dias?|semanas?|m[eê]s|meses)" + FIM, "iu"), (_, n, u) => { r.dur = nNum(n) * (/^s/i.test(u) ? 7 : /^m/i.test(u) ? 30 : 1); });
  const P = "(?:(?:para|at[eé]|em|no|na|dia)\\s+)*";
  const datas = [
    [P + "(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?", (_, d, m, a) => {
      let ano = a ? (a.length === 2 ? 2000 + +a : +a) : +hoje.slice(0, 4);
      const f = y => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      if (!ehData(f(ano))) return false;
      if (!a && dn(f(ano)) < h - 30) ano++;
      if (!ehData(f(ano))) return false;
      r.ini = f(ano); }],
    ["(?:para\\s+)?depois\\s+de\\s+amanh[aã]", () => { r.ini = ds(h + 2); }],
    ["(?:para\\s+|at[eé]\\s+)?amanh[aã]", () => { r.ini = ds(h + 1); }],
    ["(?:para\\s+|at[eé]\\s+)?hoje", () => { r.ini = hoje; }],
    ["(?:daqui\\s+a|em)\\s+" + QT + "\\s+(dias?|semanas?|m[eê]s|meses)", (_, n, u) => { r.ini = ds(h + nNum(n) * (/^s/i.test(u) ? 7 : /^m/i.test(u) ? 30 : 1)); }],
    ["(?:para\\s+|at[eé]\\s+|na\\s+)?(?:semana\\s+que\\s+vem|pr[oó]xima\\s+semana)", () => { const w = new Date(h * DIA).getUTCDay(); r.ini = ds(h + ((8 - w) % 7 || 7)); }],
    ["(?:(?:para|at[eé]|n?[ao]|pr[oó]xim[ao])\\s+)*(domingo|segunda|ter[cç]a|quarta|quinta|sexta|s[aá]bado)(?:-feira)?", (_, d) => {
      const w = new Date(h * DIA).getUTCDay(), alvo = SEMANA.indexOf(semAcento(d).toLowerCase()); r.ini = ds(h + ((alvo - w + 7) % 7 || 7)); }],
    ["(?:no\\s+|at[eé]\\s+|para\\s+)?(?:o\\s+)?dia\\s+(\\d{1,2})", (_, d) => {
      let [a, m] = hoje.split("-").map(Number); d = +d; if (d < 1 || d > 31) return false;
      for (let i = 0; i < 13; i++) { const x = `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`; if (ehData(x) && dn(x) >= h) { r.ini = x; return; } if (++m > 12) { m = 1; a++; } }
      return false; }]
  ];
  for (const [re, fn] of datas) if (tira(new RegExp(INI + re + FIM, "iu"), fn)) break;
  r.texto = s.replace(/\s+([,.;:!?])/g, "$1").replace(/\s{2,}/g, " ").trim().replace(/[\s,;:–-]+$/, "").replace(/(\s+(com|para|na|no|em|de|do|da|at[eé]|por|a|o))+$/iu, "").trim();
  return r;
}

/* ---------- 1b. Maiúsculas automáticas ---------- */
const ABREV = /(^|[\s(])(sr|sra|srs|dr|dra|prof|profa|av|ex|obs|etc|pág|pag|vol|art|tel|cel|no|nº|un|cx|min|máx|máx|aprox|ltda|cia|jr|v|vs|p)\.\s+$/iu;
function deveMaiuscula(antes) {            // o texto da linha até o cursor pede letra maiúscula?
  antes = antes.replace(/[\p{So}\p{Extended_Pictographic}\u{1f3fb}-\u{1f3ff}\u200d\ufe0e\ufe0f→←⇒⇐✓•▸►①-⑳❶-❿━─═┈▬]/gu, "");
  if (/^[\s\-*•–"“'(\[\]]*$/.test(antes) || /^\s*\d{1,2}[.)]\s+$/.test(antes)) return true;
  return /[.!?…]["”')\]]*\s+$/.test(antes) && !ABREV.test(antes);
}
function frases(s) {                       // arruma as maiúsculas de um texto pronto
  return String(s).split("\n").map(l => { let o = ""; for (const c of l) o += /\p{Ll}/u.test(c) && deveMaiuscula(o) ? c.toUpperCase() : c; return o; }).join("\n");
}

/* ---------- 2. Texto vira projeto ---------- */
const NAO_VERBO = new Set("lugar celular par mar ar bar lar familiar hospitalar escolar similar particular regular popular militar auxiliar mulher qualquer poder prazer dever caráter carater líder lider ser ter ir vir elixir".split(" "));
function pareceAcao(l) {
  const ps = l.toLowerCase().match(/[\p{L}]+/gu) || [];
  return ps.slice(0, 6).some(p => p.length > 3 && /(ar|er|ir|or)$/.test(p) && !/or$/.test(p) && !NAO_VERBO.has(p));
}
function textoEmProjeto(titulo, texto, hoje = hojeStr()) {
  let linhas = String(texto).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const listado = l => /^([-*•–☐☑✓]|\d{1,2}[.)]|\[.?\])\s*/.test(l);
  let nome = (titulo || "").trim();
  if (!nome && linhas.length > 1 && !listado(linhas[0])) nome = linhas.shift().replace(/:$/, "");
  if (linhas.length === 1) linhas = linhas[0].split(/(?<=[.;!?])\s+|;\s*/).map(x => x.trim()).filter(Boolean);
  if (linhas.length === 1 && (linhas[0].match(/,/g) || []).length > 1) linhas = linhas[0].split(/,\s*|\s+e\s+(?=[\p{L}]+(?:ar|er|ir)\s)/u).filter(Boolean);
  if (!nome) nome = (linhas[0] || "Novo projeto").slice(0, 60);
  let fase = "", cursor = dn(hoje), ant = null;
  const tarefas = [];
  for (const l of linhas) {
    if (/:$/.test(l) && l.length < 60) { fase = l.replace(/^([-*•–]|\d{1,2}[.)])\s*/, "").replace(/:$/, ""); continue; }
    const lst = listado(l), p = interpretar(l.replace(/^([-*•–☐☑✓]|\d{1,2}[.)]|\[.?\])\s*/, ""), hoje);
    if (!p.texto) continue;
    const t = novaTarefa(frases(p.texto.replace(/[.;]$/, "")), p.ini || ds(cursor));
    t.dur = p.dur || 2; t.quem = p.quem; t.custo = p.custo; t.fase = fase; t.usar = lst || pareceAcao(p.texto) || !!p.ini || !!p.quem;
    if (p.urgente) t.g = t.u = 5;
    if (!p.ini && ant && t.usar) t.dep = [ant.id];
    if (t.usar) { cursor = fimDe(t) + 1; ant = t; }
    tarefas.push(t);
  }
  return { nome: nome.slice(0, 80), tarefas };
}
function novaTarefa(t = "", ini = hojeStr()) {
  return { id: uid(), t, col: "fazer", ini, dur: 1, dep: [], quem: "", onde: "", porque: "", como: "", custo: 0, g: 3, u: 3, te: 3, fase: "", li: "", cor: "", emo: "", desc: "", etq: [], ck: [] };
}
const COLUNAS = () => [{ id: "fazer", n: "A fazer", cor: "#0b4fb3", tipo: "fazer", lim: 0 }, { id: "fazendo", n: "Fazendo", cor: "#f58a2c", tipo: "fazendo", lim: 0 }, { id: "feito", n: "Feito", cor: "#166b38", tipo: "feito", lim: 0 }];
const ETIQUETAS = () => [["urgente", "Urgente", "#b3261e"], ["importante", "Importante", "#f58a2c"], ["aguardando", "Aguardando", "#5b2bb5"], ["cliente", "Cliente", "#0b4fb3"], ["equipe", "Equipe", "#166b38"], ["ideia", "Ideia", "#ffdc52"]].map(([id, n, cor]) => ({ id, n, cor }));
function arrumaProjeto(p) { if (!Array.isArray(p.cols) || !p.cols.length) p.cols = COLUNAS(); for (const c of COLUNAS()) if (!p.cols.some(x => x.tipo === c.tipo)) p.cols.push({ ...c, id: p.cols.some(x => x.id === c.id) ? uid() : c.id }); p.etq ||= ETIQUETAS(); p.fundo ||= ""; return p; }
function novoProjeto(nome, tarefas = []) {
  return { id: uid(), nome, objetivo: "", cor: "#0b4fb3", fundo: "", cols: COLUNAS(), etq: ETIQUETAS(), criado: Date.now(), mod: Date.now(), tarefas,
    espinha: { efeito: "", c: { "Método": [], "Máquina": [], "Mão de obra": [], "Material": [], "Medida": [], "Meio ambiente": [] } },
    porques: { problema: "", p: ["", "", "", "", ""] }, swot: { f: [], q: [], o: [], a: [] }, pdca: { p: [], d: [], c: [], a: [] } };
}

/* ---------- 3. Cronograma ---------- */
function ordem(ts) {                       // ordem lógica; null se houver círculo
  const m = new Map(ts.map(t => [t.id, t])), est = {}, out = [];
  const v = t => { if (est[t.id] === 1) return false; if (est[t.id] === 2) return true; est[t.id] = 1;
    for (const d of t.dep) if (m.has(d) && !v(m.get(d))) return false; est[t.id] = 2; out.push(t); return true; };
  for (const t of ts) if (!v(t)) return null;
  return out;
}
const criaCirculo = (ts, id, dep) => ordem(ts.map(t => t.id === id ? { ...t, dep } : t)) === null;
function cascata(ts) {                     // empurra quem depende; devolve quantas datas mudaram
  const o = ordem(ts); if (!o) return 0; const m = new Map(ts.map(t => [t.id, t])); let n = 0;
  for (const t of o) { let min = -Infinity; for (const d of t.dep) if (m.has(d)) min = Math.max(min, fimDe(m.get(d)) + 1);
    if (dn(t.ini) < min && t.col !== "feito") { t.ini = ds(min); n++; } }
  return n;
}
function critico(ts) {                     // tarefas sem folga até o fim do projeto
  const o = ordem(ts), c = new Set(); if (!o || !o.length) return c;
  const fimP = Math.max(...ts.map(fimDe)), tarde = new Map();
  for (const t of [...o].reverse()) { let lim = fimP;
    for (const s of ts) if (s.dep.includes(t.id)) lim = Math.min(lim, tarde.get(s.id) - s.dur);
    tarde.set(t.id, lim); if (lim - fimDe(t) <= 0) c.add(t.id); }
  return c;
}
function resumo(p, hoje = hojeStr()) {
  const ts = p.tarefas, h = dn(hoje), tot = ts.reduce((a, t) => a + t.dur, 0), feito = ts.filter(t => t.col === "feito");
  return { n: ts.length, feitas: feito.length, pct: tot ? Math.round(100 * feito.reduce((a, t) => a + t.dur, 0) / tot) : 0,
    atrasadas: ts.filter(t => t.col !== "feito" && fimDe(t) < h), custo: ts.reduce((a, t) => a + (+t.custo || 0), 0),
    ini: ts.length ? ds(Math.min(...ts.map(t => dn(t.ini)))) : null, fim: ts.length ? ds(Math.max(...ts.map(fimDe))) : null };
}

/* ---------- 4. Previsão (simulação de Monte Carlo) ---------- */
function prever(p, hoje = hojeStr(), n = 3000, rnd = Math.random) {
  const ab = p.tarefas.filter(t => t.col !== "feito"), o = ordem(p.tarefas);
  if (!ab.length || !o) return null;
  const h = dn(hoje), fimPlano = Math.max(...p.tarefas.map(fimDe)), fins = [], culpa = {};
  const tri = (a, m, b) => { const u = rnd(), c = (m - a) / (b - a); return u < c ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m)); };
  for (let i = 0; i < n; i++) {
    const f = {}, por = {}; let max = -Infinity, ult = null;
    for (const t of o) {
      if (t.col === "feito") { f[t.id] = Math.min(fimDe(t), h - 1); continue; }
      let s = Math.max(dn(t.ini), h), q = null;
      for (const d of t.dep) if (d in f && f[d] + 1 > s) { s = f[d] + 1; q = d; }
      f[t.id] = s + Math.max(1, Math.round(t.dur * tri(.75, 1, 1.6))) - 1; por[t.id] = q;
      if (f[t.id] > max) { max = f[t.id]; ult = t.id; }
    }
    fins.push(Math.ceil(max - 1e-9)); for (let x = ult; x; x = por[x]) culpa[x] = (culpa[x] || 0) + 1;
  }
  fins.sort((a, b) => a - b); const q = k => ds(fins[Math.min(n - 1, Math.floor(k * n))]);
  const hist = {}; fins.forEach(f => hist[f] = (hist[f] || 0) + 1);
  return { plano: ds(fimPlano), p50: q(.5), p80: q(.8), chance: Math.round(100 * fins.filter(f => f <= fimPlano).length / n),
    hist: Object.entries(hist).map(([d, c]) => [ds(+d), c / n]),
    pesam: Object.entries(culpa).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, c]) => ({ id, t: p.tarefas.find(t => t.id === id).t, pct: Math.round(100 * c / n) })) };
}

/* ---------- 5. Leitura do projeto ---------- */
function alertas(p, hoje = hojeStr()) {
  const a = [], ab = p.tarefas.filter(t => t.col !== "feito"), r = resumo(p, hoje), h = dn(hoje);
  if (!p.tarefas.length) return [{ n: "info", t: "Ainda não há tarefas. Escreva a primeira ou traga ideias da espinha de peixe e da SWOT." }];
  if (r.atrasadas.length) a.push({ n: "ruim", t: `${r.atrasadas.length === 1 ? "1 tarefa passou" : r.atrasadas.length + " tarefas passaram"} do prazo. Comece por “${[...r.atrasadas].sort((x, y) => y.g * y.u * y.te - x.g * x.u * x.te)[0].t}”.` });
  const semDono = ab.filter(t => !t.quem); if (semDono.length) a.push({ n: "meio", t: `${semDono.length === 1 ? "1 tarefa está" : semDono.length + " tarefas estão"} sem responsável.` });
  const por = {}; ab.filter(t => t.quem).forEach(t => (por[t.quem.toLowerCase()] ||= []).push(t));
  for (const k in por) { const ev = []; por[k].forEach(t => ev.push([dn(t.ini), 1], [fimDe(t) + 1, -1])); ev.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    let c = 0, m = 0, q = 0; for (const [d, v] of ev) { c += v; if (c > m) { m = c; q = d; } }
    if (m >= 3) a.push({ n: "meio", t: `${por[k][0].quem} tem ${m} tarefas ao mesmo tempo em ${ds(q).slice(8)}/${ds(q).slice(5, 7)}.` }); }
  const fz = ab.filter(t => t.col === "fazendo"); if (fz.length > 4) a.push({ n: "meio", t: `${fz.length} tarefas em andamento juntas. Terminar algumas antes de abrir outras costuma ser mais rápido.` });
  if (!ab.length) a.push({ n: "bom", t: "Todas as tarefas foram concluídas." });
  else if (!a.length) a.push({ n: "bom", t: `Tudo em dia. Próximo passo: “${[...ab].sort((x, y) => dn(x.ini) - dn(y.ini))[0].t}”.` });
  return a;
}
const LETRA = { f: "força", q: "fraqueza", o: "oportunidade", a: "ameaça" };
function cruzarSwot(s) {
  const c = (x, y, f) => s[x].length && s[y].length ? [{ par: `${LETRA[x]} × ${LETRA[y]}`, t: f(s[x][0].t, s[y][0].t) }] : [];
  return [...c("f", "o", (a, b) => `Usar “${a}” para aproveitar “${b}”`), ...c("q", "o", (a, b) => `Corrigir “${a}” para não perder “${b}”`),
    ...c("f", "a", (a, b) => `Usar “${a}” para se proteger de “${b}”`), ...c("q", "a", (a, b) => `Reduzir “${a}” antes que “${b}” aconteça`)];
}

/* ---------- 6. Notas parecidas (TF-IDF) ---------- */
const PARADAS = new Set("para com uma por que nao mais como mas dos das seu sua sao esta este isso essa foi ser ter tem aos pela pelo nos nas ate entre sobre quando muito ja tambem sem cada fazer".split(" "));
const palavras = s => (semAcento(s).toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter(w => !PARADAS.has(w)).map(w => w.length > 4 ? w.replace(/(oes|ao|es|s)$/, "") : w);
function parecidas(alvo, docs, max = 3) {
  const todos = [alvo, ...docs.filter(d => d.id !== alvo.id)], tf = todos.map(d => { const m = {}; palavras(d.txt).forEach(w => m[w] = (m[w] || 0) + 1); return m; }), df = {};
  tf.forEach(m => Object.keys(m).forEach(w => df[w] = (df[w] || 0) + 1));
  const vet = tf.map(m => { const v = {}; let q = 0; for (const w in m) { v[w] = m[w] * Math.log(1 + todos.length / df[w]); q += v[w] ** 2; } return [v, Math.sqrt(q) || 1]; });
  return todos.slice(1).map((d, i) => { let s = 0; const [a, na] = vet[0], [b, nb] = vet[i + 1]; for (const w in a) if (b[w]) s += a[w] * b[w]; return { id: d.id, s: s / na / nb }; })
    .filter(x => x.s > .12).sort((a, b) => b.s - a.s).slice(0, max);
}

/* ---------- 7. Desenho: ajusta o traço à mão ---------- */
function ajustarForma(p) {                 // p = [x,y,x,y...] -> {f,p} ou null
  const n = p.length / 2; if (n < 5) return null;
  let per = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, area = 0;
  for (let i = 0; i < n; i++) { const x = p[2 * i], y = p[2 * i + 1], j = (i + 1) % n; if (i) per += Math.hypot(x - p[2 * i - 2], y - p[2 * i - 1]);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); area += x * p[2 * j + 1] - p[2 * j] * y; }
  const ax = p[0], ay = p[1], bx = p[2 * n - 2], by = p[2 * n - 1], corda = Math.hypot(bx - ax, by - ay), w = x1 - x0, h = y1 - y0;
  if (per < 30) return null;
  if (corda / per > .9) { let dev = 0; for (let i = 0; i < n; i++) dev = Math.max(dev, Math.abs((bx - ax) * (ay - p[2 * i + 1]) - (ax - p[2 * i]) * (by - ay)) / corda); return dev / corda < .08 ? { f: "linha", p: [ax, ay, bx, by] } : null; }
  if (corda / per > .15 || w < 20 || h < 20) return null;
  const k = Math.abs(area) / 2 / (w * h);
  if (k > .87) return { f: "ret", p: [x0, y0, x1, y1] };
  if (k > .7) return { f: "elipse", p: [x0, y0, x1, y1] };
  return null;
}

/* ---------- 7b. Cores: letra que combina com o fundo ---------- */
const hexDe = c => { c = String(c).trim(); if (/^#[0-9a-f]{6}$/i.test(c)) return c.toLowerCase(); if (/^#[0-9a-f]{3}$/i.test(c)) return "#" + [...c.slice(1)].map(x => x + x).join("").toLowerCase(); const m = c.match(/^rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/i); return m ? "#" + m.slice(1, 4).map(v => (+v).toString(16).padStart(2, "0")).join("") : ""; };
const luz = h => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const letraPara = fundo => contraste(fundo, "#ffffff") >= contraste(fundo, "#14203f") ? "#ffffff" : "#14203f";

/* ---------- 8. Validação do que vem de fora ---------- */
const tx = (v, m = 500) => typeof v === "string" ? v.slice(0, m) : "";
const nu = (v, a, b, p) => { const n = Number(v); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : p; };
const idOk = v => typeof v === "string" && /^[a-z0-9]{4,40}$/.test(v) ? v : uid();
const corOk = (v, p) => /^#[0-9a-f]{6}$/i.test(v) ? v : p;
const arr = (v, m) => Array.isArray(v) ? v.slice(0, m) : [];
const itens = v => arr(v, 100).map(i => ({ id: idOk(i && i.id), t: tx(i && i.t, 200) })).filter(i => i.t);
function validarProjeto(o, novoId = false) {
  if (!o || typeof o !== "object") return null; const p = novoProjeto(tx(o.nome, 80) || "Projeto importado");
  if (!novoId) p.id = idOk(o.id); p.objetivo = tx(o.objetivo, 500); p.cor = corOk(o.cor, p.cor); p.criado = nu(o.criado, 0, 9e15, Date.now()); p.mod = nu(o.mod, 0, 9e15, Date.now());
  p.tarefas = arr(o.tarefas, 1000).filter(t => t && typeof t === "object").map(t => { const n = novaTarefa(tx(t.t, 200) || "Tarefa", ehData(t.ini) ? t.ini : hojeStr()); n.id = idOk(t.id);
    n.col = ["fazer", "fazendo", "feito"].includes(t.col) ? t.col : "fazer"; n.dur = Math.round(nu(t.dur, 1, 999, 1)); n.dep = arr(t.dep, 50).filter(d => typeof d === "string"); n.custo = nu(t.custo, 0, 1e12, 0);
    for (const k of ["quem", "onde", "porque", "como", "fase"]) n[k] = tx(t[k], 300); for (const k of ["g", "u", "te"]) n[k] = Math.round(nu(t[k], 1, 5, 3));
    n.li = typeof t.li === "string" ? t.li.slice(0, 40) : ""; n.cor = corOk(t.cor, ""); n.emo = /^[\p{Extended_Pictographic}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]{1,12}$/u.test(t.emo) ? t.emo : ""; n.desc = tx(t.desc, 5e6); n.etq = arr(t.etq, 30).filter(x => typeof x === "string"); n.ck = arr(t.ck, 200).filter(x => x && tx(x.t)).map(x => ({ id: idOk(x.id), t: tx(x.t, 200), ok: !!x.ok })); return n; });
  p.fundo = corOk(o.fundo, "") || (/^g:[a-z]{2,12}$/.test(o.fundo) ? o.fundo : ""); p.cols = arr(o.cols, 12).filter(c => c && typeof c === "object").map(c => ({ id: idOk(c.id), n: tx(c.n, 40) || "Lista", cor: corOk(c.cor, "#0b4fb3"), tipo: ["fazer", "fazendo", "feito"].includes(c.tipo) ? c.tipo : "fazer", lim: Math.round(nu(c.lim, 0, 99, 0)) }));
  p.etq = Array.isArray(o.etq) ? arr(o.etq, 40).filter(e => e && tx(e.n)).map(e => ({ id: idOk(e.id), n: tx(e.n, 24), cor: corOk(e.cor, "#5f6980") })) : ETIQUETAS(); arrumaProjeto(p);
  const ids = new Set(p.tarefas.map(t => t.id)); p.tarefas.forEach(t => t.dep = t.dep.filter(d => ids.has(d) && d !== t.id)); if (!ordem(p.tarefas)) p.tarefas.forEach(t => t.dep = []);
  const e = o.espinha || {}; p.espinha.efeito = tx(e.efeito, 200); for (const k in p.espinha.c) p.espinha.c[k] = itens(e.c && e.c[k]);
  const q = o.porques || {}; p.porques.problema = tx(q.problema, 300); p.porques.p = p.porques.p.map((_, i) => tx(arr(q.p, 5)[i], 300));
  for (const k in p.swot) p.swot[k] = itens(o.swot && o.swot[k]); for (const k in p.pdca) p.pdca[k] = itens(o.pdca && o.pdca[k]);
  return p;
}
function validarDesenho(o) {
  if (!o || typeof o !== "object") return null;
  return { id: idOk(o.id), titulo: tx(o.titulo, 80), projeto: tx(o.projeto, 40), w: nu(o.w, 300, 4000, 1200), h: nu(o.h, 300, 4000, 800), mod: nu(o.mod, 0, 9e15, Date.now()),
    tracos: arr(o.tracos, 5000).filter(t => t && Array.isArray(t.p) && t.p.every(Number.isFinite)).map(t => ({ f: ["livre", "marca", "linha", "seta", "ret", "elipse", "texto"].includes(t.f) ? t.f : "livre", c: corOk(t.c, "#04163f"), e: nu(t.e, 1, 60, 4), p: t.p.slice(0, 20000), ...(t.f === "texto" ? { t: tx(t.t, 200) } : {}) })) };
}
const csv = p => "\ufeff" + [["O quê", "Por quê", "Onde", "Início", "Fim", "Quem", "Como", "Quanto (R$)", "Situação", "GUT"], ...p.tarefas.map(t => [t.t, t.porque, t.onde, t.ini.split("-").reverse().join("/"), ds(fimDe(t)).split("-").reverse().join("/"), t.quem, t.como, String(t.custo || 0).replace(".", ","), { fazer: "A fazer", fazendo: "Fazendo", feito: "Feito" }[t.col], t.g * t.u * t.te])]
  .map(l => l.map(c => `"${String(c).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`).join(";")).join("\r\n");
if (typeof module !== "undefined") module.exports = { dn, ds, hojeStr, interpretar, textoEmProjeto, novaTarefa, novoProjeto, ordem, criaCirculo, cascata, critico, resumo, prever, alertas, cruzarSwot, parecidas, ajustarForma, validarProjeto, validarDesenho, csv, fimDe, deveMaiuscula, frases, hexDe, contraste, letraPara, arrumaProjeto };
