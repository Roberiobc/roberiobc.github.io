// Planos de leitura. Os dois antigos ("365" e "183") seguem usando os capítulos lidos, para ninguém perder progresso.
// Os novos guardam o próprio progresso em est.pl[id], e marcar neles também marca o capítulo como lido na Bíblia.
import { META, nCaps, nomeLivro } from "./biblia.js";
import { est, salvarEst, hojeISO } from "./estado.js";

const T = (tema, foco, ...caps) => ({ tema, foco, caps });
const FUNDAMENTOS = [
  T("A Palavra de Deus", "2 Tm 3:14-17", [54, 3], [18, 19]), T("Deus, o Criador", "Gn 1:26-31", [0, 1]), T("Quem é Deus", "Is 40:25-31", [22, 40]), T("A queda do homem", "Gn 3:6-15", [0, 3]),
  T("A promessa a Abraão", "Gn 12:1-3", [0, 12]), T("A Lei de Deus", "Êx 20:1-17", [1, 20]), T("A santidade de Deus", "Is 6:1-8", [22, 6]), T("O pecado de todos", "Rm 3:21-26", [44, 3]),
  T("O Servo sofredor", "Is 53:4-6", [22, 53]), T("O Verbo se fez carne", "Jo 1:1-14", [42, 1]), T("O novo nascimento", "Jo 3:1-17", [42, 3]), T("A cruz", "Mt 27:45-54", [39, 27]),
  T("A ressurreição", "1 Co 15:1-8", [45, 15]), T("Salvos pela graça", "Ef 2:8-10", [48, 2]), T("Justificados pela fé", "Rm 5:1-8", [44, 5]), T("O arrependimento", "Lc 15:17-24", [41, 15]),
  T("Uma nova vida", "Rm 6:4-11", [44, 6]), T("A vida no Espírito", "Rm 8:1-17", [44, 8]), T("O Consolador prometido", "Jo 14:15-27", [42, 14]), T("O derramar do Espírito", "At 2:1-21", [43, 2]),
  T("O fruto do Espírito", "Gl 5:16-25", [47, 5]), T("A oração", "Mt 6:5-15", [39, 6]), T("A fé", "Hb 11:1-6", [57, 11]), T("O amor", "1 Co 13:4-8", [45, 13]), T("A Igreja, corpo de Cristo", "Ef 4:1-16", [48, 4]),
  T("O batismo e a Ceia", "At 8:35-39 e 1 Co 11:23-29", [43, 8], [45, 11]), T("A armadura de Deus", "Ef 6:10-18", [48, 6]), T("A missão da Igreja", "Mt 28:18-20", [39, 28]), T("A volta de Cristo", "1 Ts 4:13-18", [51, 4], [51, 5]), T("Novos céus e nova terra", "Ap 21:1-7", [65, 21], [65, 22])
];
const JESUS = [
  T("O Verbo eterno", "Jo 1:1-18", [42, 1]), T("O Messias prometido", "Is 9:6-7 e Mq 5:2", [22, 9], [32, 5]), T("O anúncio do anjo", "Lc 1:26-38", [41, 1]), T("O nascimento", "Lc 2:1-20", [41, 2]), T("O batismo", "Mt 3:13-17", [39, 3]), T("A tentação", "Mt 4:1-11", [39, 4]),
  T("O primeiro sinal", "Jo 2:1-11", [42, 2]), T("Jesus e Nicodemos", "Jo 3:1-21", [42, 3]), T("Jesus e a samaritana", "Jo 4:5-26", [42, 4]), T("O Sermão do Monte", "Mt 5:1-16", [39, 5]), T("A casa sobre a rocha", "Mt 7:24-29", [39, 7]), T("Ele perdoa pecados", "Mc 2:1-12", [40, 2]),
  T("Senhor da tempestade", "Mc 4:35-41", [40, 4]), T("Poder sobre o mal, a doença e a morte", "Mc 5:21-43", [40, 5]), T("O Pão da vida", "Jo 6:35-51", [42, 6]), T("Quem dizeis que eu sou?", "Mt 16:13-20", [39, 16]), T("A transfiguração", "Mt 17:1-8", [39, 17]), T("O bom samaritano", "Lc 10:25-37", [41, 10]),
  T("O amor do Pai", "Lc 15:11-32", [41, 15]), T("A Luz do mundo", "Jo 8:12", [42, 8]), T("O bom Pastor", "Jo 10:11-18", [42, 10]), T("A ressurreição e a vida", "Jo 11:17-44", [42, 11]), T("Zaqueu e a entrada em Jerusalém", "Lc 19:1-10", [41, 19]), T("O Senhor que serve", "Jo 13:1-17", [42, 13]),
  T("O caminho, a verdade e a vida", "Jo 14:1-14", [42, 14]), T("A oração de Jesus", "Jo 17", [42, 17]), T("Getsêmani", "Mt 26:36-46", [39, 26]), T("A cruz", "Jo 19:16-30", [42, 19]), T("O túmulo vazio", "Jo 20:1-18", [42, 20]), T("Ele vive e voltará", "At 1:9-11 e Ap 1:12-18", [43, 1], [65, 1])
];
export const PLANOS = [
  { id: "365", nome: "Bíblia completa em 365 dias", curto: "Bíblia em 1 ano", dias: 365, livros: [[0, 65]], ic: "📖" },
  { id: "183", nome: "Bíblia completa em 6 meses", curto: "Bíblia em 6 meses", dias: 183, livros: [[0, 65]], ic: "⚡" },
  { id: "nt90", nome: "Novo Testamento em 90 dias", curto: "Novo Testamento", dias: 90, livros: [[39, 65]], ic: "✉️" },
  { id: "ev30", nome: "Evangelhos em 30 dias", curto: "Evangelhos", dias: 30, livros: [[39, 42]], ic: "✝️" },
  { id: "sp60", nome: "Salmos e Provérbios em 60 dias", curto: "Salmos e Provérbios", dias: 60, livros: [[18, 19]], ic: "🎵" },
  { id: "fund30", nome: "Fundamentos da fé cristã em 30 dias", curto: "Fundamentos da fé", dias: 30, temas: FUNDAMENTOS, ic: "🪨" },
  { id: "jesus30", nome: "Conhecendo Jesus em 30 dias", curto: "Conhecendo Jesus", dias: 30, temas: JESUS, ic: "👑" }
];
const cache = {};
// Divide os capítulos em N dias equilibrando a quantidade de versículos (todo dia tem ao menos 1 capítulo)
function gerar(N, faixas) {
  const caps = []; faixas.forEach(([i, f]) => { for (let b = i; b <= f; b++) META[b][2].forEach((nv, k) => caps.push([b, k + 1, nv])); });
  let resto = caps.reduce((a, x) => a + x[2], 0), idx = 0; const dias = [];
  for (let d = 0; d < N; d++) {
    const faltam = N - d, alvo = resto / faltam, dia = []; let soma = 0;
    while (idx < caps.length) {
      if (dia.length > 0) {
        if (caps.length - idx <= faltam - 1) break;
        if (d < N - 1 && soma + caps[idx][2] / 2 > alvo) break;
      }
      dia.push([caps[idx][0], caps[idx][1]]); soma += caps[idx][2]; idx++;
    }
    resto -= soma; dias.push({ caps: dia });
  }
  return dias;
}
// Planos criados pela pessoa: ficam em est.plp e usam o mesmo motor dos demais
export const MAX_DIAS = livros => livros.reduce((a, b) => a + nCaps(b), 0);
export const planosPessoais = () => Object.values(est.plp).filter(p => p.on).map(deInfo);
function deInfo(p) { const livros = [...new Set(p.livros)].filter(b => META[b]).sort((a, b) => a - b); return { id: p.id, nome: p.nome, curto: p.nome, dias: Math.min(Math.max(1, Math.round(p.dias)), MAX_DIAS(livros) || 1), livros: (livros.length ? livros : [0]).map(b => [b, b]), ic: "🗓️", meu: true, chave: p.id + "|" + p.dias + "|" + livros.join() }; }
export const todosPlanos = () => [...PLANOS, ...planosPessoais()];
export function criarPlano(nome, livros, dias) {
  const id = "p" + Date.now().toString(36); est.plp[id] = { id, nome: nome.trim() || "Meu plano", livros, dias, t: Date.now(), on: true }; ativarPlano(id); return id;
}
export function removerPlano(id) {      // some da lista, mas o progresso continua guardado
  if (!est.plp[id]) return; est.plp[id] = { ...est.plp[id], on: false, t: Date.now() }; if (est.plano.modo === id) est.plano.modo = "365"; salvarEst();
}
export const planoInfo = id => PLANOS.find(p => p.id === id) || (est.plp[id] && deInfo(est.plp[id])) || PLANOS[0];
// Dias do plano que já passaram e ainda não foram lidos
export function atrasados(id) {
  const ini = inicioDe(id); if (!ini) return [];
  const passados = Math.round((Date.parse(hojeISO() + "T12:00:00") - Date.parse(ini + "T12:00:00")) / 864e5), l = [];
  for (let d = 0; d < Math.min(passados, diasDe(id).length); d++) if (!diaFeito(id, d)) l.push(d);
  return l;
}
// Move o calendário para o próximo dia pendente cair hoje. Nada do que foi lido se perde.
export function reorganizar(id) { const d = diaAtual(id); if (d < 0) return; const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - d); est.plano.inicio[id] = hojeISO(x); salvarEst(); }
export function definirMeta(caps) { est.meta = { caps, t: Date.now() }; salvarEst(); }
export function diasDe(id) { const p = planoInfo(id); const k = p.chave || p.id; return cache[k] || (cache[k] = p.temas || gerar(p.dias, p.livros)); }
export const lido = (b, c) => !!est.lidos[b + "." + c];
const antigo = id => id === "365" || id === "183";
// nos planos por tema o mesmo capítulo pode aparecer mais de uma vez: por isso a marca leva o dia junto
const marca = (id, d, b, c) => planoInfo(id).temas ? `${d}:${b}.${c}` : `${b}.${c}`;
export const capFeito = (id, d, b, c) => antigo(id) ? lido(b, c) : !!(est.pl[id] || {})[marca(id, d, b, c)];
export const diaFeito = (id, d) => diasDe(id)[d].caps.every(([b, c]) => capFeito(id, d, b, c));
export function textoDia(dia) {
  const g = [];
  for (const [b, c] of dia.caps) { const u = g[g.length - 1]; if (u && u.b === b && u.f === c - 1) u.f = c; else g.push({ b, i: c, f: c }); }
  return g.map(x => x.i === x.f ? `${nomeLivro(x.b)} ${x.i}` : `${nomeLivro(x.b)} ${x.i}–${x.f}`).join("; ");
}
function marcarLido(b, c, on) {
  if (on) { if (!lido(b, c)) est.lidos[b + "." + c] = hojeISO(); est.dias[hojeISO()] = (est.dias[hojeISO()] || 0) + 1; } else delete est.lidos[b + "." + c];
}
export function marcarNoPlano(id, d, caps, on) {
  caps.forEach(([b, c]) => {
    if (antigo(id)) { if (lido(b, c) !== on) marcarLido(b, c, on); return; }
    const m = est.pl[id] = est.pl[id] || {}, k = marca(id, d, b, c);
    if (on) { m[k] = hojeISO(); marcarLido(b, c, true); } else delete m[k];   // desmarcar no plano não apaga a leitura da Bíblia
  });
  salvarEst(); return verificarMedalhas();
}
// "Marcar capítulo como lido" na leitura: vale para a Bíblia e para o dia atual do plano ativo
export function marcarCapitulo(b, c, on) {
  marcarLido(b, c, on);
  const id = est.plano.modo;
  if (!antigo(id)) {
    const ds = diasDe(id), tem = d => ds[d].caps.some(x => x[0] === b && x[1] === c);
    let d = diaAtual(id); if (d < 0 || !tem(d)) d = planoInfo(id).temas ? -1 : ds.findIndex((_, i) => tem(i));
    if (d >= 0 && on) (est.pl[id] = est.pl[id] || {})[marca(id, d, b, c)] = hojeISO();
  }
  salvarEst(); return verificarMedalhas();
}
export const diaAtual = id => { const n = diasDe(id).length; for (let d = 0; d < n; d++) if (!diaFeito(id, d)) return d; return -1; };
export const inicioDe = id => est.plano.inicio[id] || "";
export function ativarPlano(id) { est.plano.modo = id; if (!est.plano.inicio[id]) est.plano.inicio[id] = hojeISO(); salvarEst(); }
export function resumoPlano(id) {
  const n = diasDe(id).length; let feitos = 0; for (let d = 0; d < n; d++) if (diaFeito(id, d)) feitos++;
  const ini = inicioDe(id) || hojeISO(), corrido = Math.round((Date.parse(hojeISO() + "T12:00:00") - Date.parse(ini + "T12:00:00")) / 864e5) + 1;
  return { n, feitos, hoje: diaAtual(id), pct: Math.floor(feitos * 100 / n), saldo: feitos - Math.max(corrido, 1), ini };
}
export const totalCaps = () => META.reduce((a, m) => a + m[2].length, 0);
export const nLidos = () => Object.keys(est.lidos).length;
export function streaks() {
  const ds = Object.keys(est.dias).sort(); let melhor = 0, run = 0, prev = null;
  for (const k of ds) { const t = Date.parse(k + "T12:00:00"); run = (prev !== null && Math.round((t - prev) / 864e5) === 1) ? run + 1 : 1; melhor = Math.max(melhor, run); prev = t; }
  let atual = 0; const d = new Date(); d.setHours(12, 0, 0, 0);
  if (!est.dias[hojeISO(d)]) d.setDate(d.getDate() - 1);
  while (est.dias[hojeISO(d)]) { atual++; d.setDate(d.getDate() - 1); }
  return { atual, melhor };
}
const grupo = (b0, b1) => () => { for (let b = b0; b <= b1; b++) for (let c = 1; c <= nCaps(b); c++) if (!lido(b, c)) return false; return true; };
const plano = id => () => diaAtual(id) < 0;
export const MEDALHAS = [
  { id: "p1", ic: "🌱", n: "Primeiro passo", d: "1º capítulo lido", ok: () => nLidos() >= 1 },
  { id: "s3", ic: "🔥", n: "3 dias seguidos", d: "Sequência de 3 dias", ok: () => streaks().melhor >= 3 },
  { id: "s7", ic: "🔥", n: "7 dias seguidos", d: "Uma semana de leitura", ok: () => streaks().melhor >= 7 },
  { id: "s30", ic: "🌟", n: "30 dias seguidos", d: "Um mês sem parar", ok: () => streaks().melhor >= 30 },
  { id: "fund", ic: "🪨", n: "Fundamentos da fé", d: "Plano de 30 dias", ok: plano("fund30") },
  { id: "jesus", ic: "💛", n: "Conhecendo Jesus", d: "Plano de 30 dias", ok: plano("jesus30") },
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
export function verificarMedalhas() {
  const id = est.plano.modo;
  if (!est.concl[id] && diaAtual(id) < 0) { est.concl[id] = { n: planoInfo(id).nome, d: hojeISO(), t: Date.now() }; salvarEst(); }
  const novas = MEDALHAS.filter(m => !est.medalhas[m.id] && m.ok());
  if (novas.length) { novas.forEach(m => { est.medalhas[m.id] = hojeISO(); }); salvarEst(); }
  return novas;
}
