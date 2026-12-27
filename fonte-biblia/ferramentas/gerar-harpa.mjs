// Gera data/harpa/harpa.json: índice dos 640 hinos + letras SOMENTE dos hinos com domínio público confirmado.
// Uso: node ferramentas/gerar-harpa.mjs <harpa_crista_640_hinos.json> (repositório DanielLiberato/Harpa-Crista-JSON-640-Hinos-Completa)
// Critério: letra em português de autor/tradutor falecido há mais de 70 anos (Lei 9.610/98, art. 41), conforme os créditos do
// próprio hinário (iniciais) conferidos com hymnary.org, hinologia.org, letrasonora.com.br e doctypemusic.com.br.
// Fora, por falta de confirmação da data de publicação ou da vida do autor: Frida e Gunnar Vingren, Ernesto Wootton e outros.
import fs from "node:fs";
const bruto = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const W = "Henry Maxwell Wright (1849–1931)", N = "Justus H. Nelson (n. 1850)", R = "João Gomes da Rocha (1861–1947)", LIVRES = {};
const por = (a, ...ns) => ns.forEach(n => { LIVRES[n] = a; });
por(W, 6, 15, 19, 27, 29, 30, 31, 32, 33, 34, 35, 37, 38, 39, 40, 41, 43, 44, 45, 46, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 60, 63, 64, 65, 66, 93, 99, 189, 216, 452, 462, 464, 522, 530, 536, 542, 598, 606);
por("Almeida Sobrinho (1875–1936)", 12, 18, 24, 98, 102, 103, 129, 155, 174, 188, 225, 232, 240, 300, 358, 372, 423, 463, 482, 509, 521);
por("Adriano Nobre (1883–1938)", 2, 3, 10, 413);
por("Kalley (Salmos e Hinos, séc. XIX)", 190, 195, 201); por("Sarah Poulton Kalley (1825–1907)", 557, 592);
por("Richard Holden (1828–1886)", 562, 590, 618); por("Robert Hawkey Moreton (1844–1917)", 200, 566);
por("James Theodore Houston (séc. XIX)", 181); por("Antônio José dos Santos Neves (séc. XIX)", 555);
por(R, 187, 573, 591, 636); por("William Edwin Entzminger (1859–1930)", 584, 634); por(N, 36, 198, 594);
por(N + " ou " + W + " (as fontes divergem)", 42); por(W + " ou " + R + " (as fontes divergem)", 47);
por("Olavo Bilac (1865–1918)", 637); por("Joaquim Osório Duque-Estrada (1870–1927)", 638); por("Evaristo da Veiga (1799–1837)", 639); por("Medeiros e Albuquerque (1867–1934)", 640);
// erros de digitação do arquivo de origem
const CORRIGIR = { 216: [["De Cristo. as", "De Cristo as"]], 6: [["Tu. na", "Tu, na"]], 413: [["quEro", "quero"]], 225: [["poder,sê", "poder, sê"]], 240: [["alegreI", "alegre!"]], 636: [["só. doutrinas", "só doutrinas"]],
  637: [["Salve lindo", "Salve, lindo"], ["Brasil. por", "Brasil, por"]], 638: [["peito á", "peito à"], ["O Pátria amada, idolatrada", "Ó Pátria amada, idolatrada"], ["passado\"", "passado”"]], 640: [["pertos valentes", "peitos valentes"], ["nobre pais", "nobre país"], ["nosso pais", "nosso país"]] };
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
const limpar = t => t.split(/\s*<br\s*\/?>\s*/).map(x => x.replace(/\\/g, "").replace(/([a-zà-ú])\. (?=[a-zà-ú])/g, "$1, ").replace(/\s+/g, " ").trim()).filter(Boolean);
const hinos = [];
for (let n = 1; n <= 640; n++) {
  const h = bruto[n], t = TITULO[n] || h.hino.replace(/^\d+\s*-\s*/, "").trim().replace(/(?<=\S) (De|Da|Do|Das|Dos|Em|Com|O)(?= )/g, x => x.toLowerCase()), o = { n, t: t[0].toUpperCase() + t.slice(1), c: FORCAR[n] || cat(t) };
  if (LIVRES[n]) {
    (CORRIGIR[n] || []).forEach(([de, para]) => { let ok = 0; for (const k in h.verses) if (h.verses[k].includes(de)) { ok = 1; h.verses[k] = h.verses[k].replace(de, para); } if (!ok) throw new Error("correção sem efeito no hino " + n + ": " + de); });
    o.a = LIVRES[n]; o.e = Object.keys(h.verses).sort((a, b) => a - b).map(k => limpar(h.verses[k])); if (h.coro) o.r = limpar(h.coro); }
  hinos.push(o);
}
fs.mkdirSync("../biblia-concordancia/data/harpa", { recursive: true });
fs.writeFileSync("../biblia-concordancia/data/harpa/harpa.json", JSON.stringify({ categorias: [...CATS.map(c => c[0]), "Vida cristã"], hinos }));
const ct = {}; hinos.forEach(h => { ct[h.c] = (ct[h.c] || 0) + 1; });
console.log(hinos.length, "hinos;", hinos.filter(h => h.e).length, "com letra;", ct);
if (process.argv[3]) for (const c in ct) console.log(c, "→", hinos.filter(h => h.c === c).slice(0, 60).map(h => h.t).join(" | "));
