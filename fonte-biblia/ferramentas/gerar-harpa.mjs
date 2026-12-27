// Gera data/harpa/harpa.json: índice dos 640 hinos + letras SOMENTE dos hinos com domínio público confirmado.
// Uso: node ferramentas/gerar-harpa.mjs <harpa_crista_640_hinos.json> (repositório DanielLiberato/Harpa-Crista-JSON-640-Hinos-Completa)
// Critério: autor/tradutor em português falecido há mais de 70 anos (Lei 9.610/98, art. 41) e atribuição confirmada em duas fontes.
import fs from "node:fs";
const bruto = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const W = "Henry Maxwell Wright (1849–1931)", N = "Justus H. Nelson (n. 1850)", R = "João Gomes da Rocha (1861–1947)";
const LIVRES = { 36: N, 198: N, 42: N + " ou " + W + " (as fontes divergem)", 47: W + " ou " + R + " (as fontes divergem)", 187: R };
[15, 19, 27, 29, 30, 31, 32, 33, 34, 35, 37, 38, 39, 40, 43, 44, 45, 46, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 60, 63, 64, 65, 66, 93, 99, 189, 216].forEach(n => { LIVRES[n] = W; });
const TITULO = { 26: "A Formosa Jerusalém", 558: "Dai-me a Bíblia", 5: "Ó Desce, Fogo Santo", 7: "Cristo Cura, Sim!", 25: "Jesus, Tu És Bom", 57: "Vivifica-nos, Senhor", 88: "Revela a Nós, Senhor", 151: "Fala, Jesus Querido", 164: "Paz, Luz e Amor", 187: "Mais Perto, Meu Deus, de Ti!", 174: "Glória, Aleluia, Glória", 368: "Jesus, Tudo pra Mim", 433: "Sois Bem-vindos", 232: "Os Bem-aventurados", 543: "Cristo, Meu Redentor" };
// Categorias temáticas: classificação do app, feita a partir do título
const CATS = [
  ["Pátria", /brasil|p[áa]tria|hino (à|nacional|da)/i], ["Natal", /nascimento|noite de paz|bel[ée]m/i],
  ["Ceia e batismo", /ceia|p[ãa]o da vida|batismo/i], ["Ocasiões especiais", /casament|\bano\b|bem-?vind|templo|am[ée]m|doxologia|abrir o culto|fim do culto|findar do dia|dia a declinar|momento solene|neste lugar|culto n[ãa]o faltar/i],
  ["Espírito Santo", /esp[íi]rito|consolador|pentecos|fogo|un[çc][ãa]o|chuva|poder pent|manda teu poder|teu poder|vivifica|contacto|transborda/i],
  ["Volta de Cristo", /voltar|cristo vir[áa]|vem!$|em breve|breve (ele|jesus|vem|verei)|vinda de|noiva|trombeta|aparecer|tarda vir|vem jesus|jesus vem|rei est[áa] volt|virá|ora vem|dia do triunfo|quem dera hoje|est[áa] o dia|vigiando|preparado|última hora|fim vem/i],
  ["Céu e eternidade", /c[ée]u|jerusal[ée]m|\blar(?=\s|$)|canaã|gl[óo]ria (eu|esplendente|indiz)|celeste$|\bcidade|jord[ãa]o|mansão|si[ãa]o|peregrin|ali quero|desejamos ir|terra (feliz|celeste|de jesus)|face a face|ver-nos|del[íi]cias|ressurrei[çc][ãa]o$|nos encontr|separa[çc]|lugar de amor|anelo|almejo|exilado|estrela da/i],
  ["Cruz e sangue", /cruz|sangue|calv[áa]rio|g[óo]lgota|cordeiro|lenho|morreu|morri|sofreu|getsêmane|humilha|em meu lugar|v[ée]u|pre[çc]o|\bouro|alvo mais|ressuscit/i],
  ["Convite à salvação", /^vem|^ó vem|vinde|pecador|pr[óo]digo|chama|convite|entrega|\bouve|aceita|decis[ãa]o|porta|\bbate\b|quem ir[áa] com|quer ir|ainda h[áa] lugar|ilus[õo]es|que far[áa]s|queres|escuta|voltai|abandona|larga o|rende|sem tardar|manso e suave|olhai|deixa entrar|abre o cora|buscas|passando est[áa]|salvo est[áa]s|ovelha|nascer de novo/i],
  ["Missões e serviço", /trabalh|obreir|ceifa|segar|seara|arado|ide |semea|soldad|mil[íi]cia|guerreir|pelejar|avan[çc]|avante|marcha|campe[õo]|pend[ãa]o|estandarte|mission|evangelho|servir|servos|mensageir|testemunhas|quem ir[áa]\?|m[ãa]os ao|m[ée]todo|levantai vossos|combates|comandante|armadura|clarim|pescador|salva-vidas|sede fortes|valente|sempre fi[ée]is|fala do amor|todo mundo/i],
  ["Palavra de Deus", /b[íi]blia|escrituras|palavra|promessas/i],
  ["Oração e consagração", /\bora[çc][ãa]o|orando|orai|fala, |consagra|mais perto|te suplico|s[óo] a ti|preciso|quero|teus p[ée]s|p[ée]s de cristo|aspira|guia|lava-me|abre os meus|opera em|tua m[ãa]o|eis-me|em mim|imploramos|desperta|acorda|inspira|teu querer|seu querer|minha alma quer|mais pura|revela a|recorrerei|somente a ti/i],
  ["Louvor e adoração", /gl[óo]ria|louv|aleluia|\badora|\bsanto|hosana|bendi|canta|canto|grandioso|rei\b|coroai|saudai|nome|exulta|maravilh|jubil|formoso|grat|digno|honras|dominador|glorioso|trindade|trino|senhor é rei|autor da vida|criador|gra[çc]as?\b.*dou|alegr/i],
  ["Salvação e testemunho", /salv|remid|redentor|livre|liberto|convers|testemunho|mudan[çc]a|perd[ãa]o|gra[çc]a|achei|achou|resgat|comprou|gozo|fonte|lavou|grilh|cego|evangelho|creio|rol do|amor|levantou|tirou|pecados|sou feliz|meu cristo|cristo é|cristo pra|tu és|[ée] meu|sou meu|maravilh/i],
  ["Confiança e consolo", /velar|deus|confi|paz|temas|guard|cuid|abatida|segur|seguran|descanso|amigo|rocha|firme|asas|sombra|pastor|sustento|f[ée]\b|f[ée]$|contenta|murmures|fardo|tomar[áa]|esperan|ref[úu]gio|piloto|barca|nau|ondas|sossegai|aflig|salmo|castelo|vencer|vit[óo]ria|triunfo|jesus|cristo|pensa|satisf|bastante|firmado/i]
];
const FORCAR = { 127: "Missões e serviço", 117: "Salvação e testemunho", 171: "Salvação e testemunho", 249: "Oração e consagração", 283: "Confiança e consolo", 437: "Salvação e testemunho", 461: "Vida cristã" };
const cat = t => (CATS.find(([, r]) => r.test(t)) || ["Vida cristã"])[0];
const limpar = t => t.split(/\s*<br\s*\/?>\s*/).map(x => x.replace(/\\/g, "").replace(/\s+/g, " ").trim()).filter(Boolean);
const hinos = [];
for (let n = 1; n <= 640; n++) {
  const h = bruto[n], t = TITULO[n] || h.hino.replace(/^\d+\s*-\s*/, "").trim().replace(/(?<=\S) (De|Da|Do|Das|Dos|Em|Com|O)(?= )/g, x => x.toLowerCase()), o = { n, t: t[0].toUpperCase() + t.slice(1), c: FORCAR[n] || cat(t) };
  if (LIVRES[n]) { o.a = LIVRES[n]; o.e = Object.keys(h.verses).sort((a, b) => a - b).map(k => limpar(h.verses[k])); if (h.coro) o.r = limpar(h.coro); }
  hinos.push(o);
}
fs.mkdirSync("../biblia-concordancia/data/harpa", { recursive: true });
fs.writeFileSync("../biblia-concordancia/data/harpa/harpa.json", JSON.stringify({ categorias: [...CATS.map(c => c[0]), "Vida cristã"], hinos }));
const ct = {}; hinos.forEach(h => { ct[h.c] = (ct[h.c] || 0) + 1; });
console.log(hinos.length, "hinos;", hinos.filter(h => h.e).length, "com letra;", ct);
if (process.argv[3]) for (const c in ct) console.log(c, "→", hinos.filter(h => h.c === c).slice(0, 60).map(h => h.t).join(" | "));
