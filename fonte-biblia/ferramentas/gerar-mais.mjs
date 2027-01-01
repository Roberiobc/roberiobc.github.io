// Versão 3.5: comentário de cada capítulo, arqueologia, rotas dos mapas, fotos dos lugares, estante e notas de Clarke e Tyndale.
// Uso (depois de "npm run conteudo"): node ferramentas/gerar-mais.mjs <Bible-Geocoding-Data> <ne_10m_rivers...geojson>
import fs from "node:fs"; import crypto from "node:crypto";
const D = "../biblia-concordancia/data/", ler = f => JSON.parse(fs.readFileSync(f, "utf8")), txt = f => fs.readFileSync(`conteudo/${f}.txt`, "utf8");
const grava = (f, o) => fs.writeFileSync(D + f, JSON.stringify(o)), linhas = f => txt(f).split("\n").filter(l => l.trim()).map(l => l.split("|").map(x => x.trim()));
const META = ler(D + "canonical/meta.json"), iLivro = a => { const i = META.findIndex(l => l[1] === a); if (i < 0) throw Error("livro " + a); return i; };
const refs = s => s.split(";").map(x => { const m = x.trim().match(/^(\S+) (\d+):(\d+)(?:-(\d+))?$/); if (!m) throw Error("ref " + x); const b = iLivro(m[1]), c = +m[2], v = +m[3], f = +(m[4] || v), n = META[b][2][c - 1]; if (!n || f > n || f < v) throw Error("fora do capítulo: " + x); return f > v ? [b, c, v, f] : [b, c, v]; });
// 1. capítulos
const cap = {}; for (const f of ["cap-at1", "cap-at2", "cap-at3", "cap-nt"]) for (const bl of txt(f).split("#").slice(1)) { const [a, ...l] = bl.trim().split("\n"), b = iLivro(a); if (l.length !== META[b][2].length) throw Error(`${a}: ${l.length} de ${META[b][2].length} capítulos`); l.forEach((t, i) => { cap[`${b}.${i + 1}`] = t.trim(); }); }
if (Object.keys(cap).length !== 1189) throw Error("faltam capítulos"); grava("study/capitulos.json", cap);
// 2. notas de Clarke e Tyndale, somadas às que já existem
const M = ler(D + "study/mestres.json"), N = { C: "Adam Clarke", T: "Tyndale Open Study Notes" };
const EN = "genesis exodus leviticus numbers deuteronomy joshua judges ruth 1_samuel 2_samuel 1_kings 2_kings 1_chronicles 2_chronicles ezra nehemiah esther job psalms proverbs ecclesiastes songs isaiah jeremiah lamentations ezekiel daniel hosea joel amos obadiah jonah micah nahum habakkuk zephaniah haggai zechariah malachi matthew mark luke john acts romans 1_corinthians 2_corinthians galatians ephesians philippians colossians 1_thessalonians 2_thessalonians 1_timothy 2_timothy titus philemon hebrews james 1_peter 2_peter 1_john 2_john 3_john jude revelation".split(" ");
M.autores[N.C] = { vida: "c. 1760–1832", bio: "Pregador metodista da Irlanda do Norte, de linha arminiana, estudioso do hebraico, do grego e de línguas orientais. Levou cerca de quarenta anos no seu comentário da Bíblia inteira." };
M.autores[N.T] = { vida: "século 21", bio: "Notas de estudo de uma equipe internacional de estudiosos evangélicos de várias tradições, liberadas pela editora Tyndale House com licença aberta (CC BY-SA 4.0). Estes resumos em português seguem a mesma licença." };
for (const k in M.v) { M.v[k] = M.v[k].filter(n => n.a !== N.C && n.a !== N.T); if (!M.v[k].length) delete M.v[k]; }
for (const l of txt("mestres2").trim().split("\n")) { const [k, q, tipo, t, , obs] = l.split("|"), [b, c, v] = k.split(".").map(Number); if (!(v <= META[b][2][c - 1]) || !N[q] || !"EHPD".includes(tipo)) throw Error(l);
  const n = { a: N[q], k: tipo, o: q === "C" ? "Comentário e notas críticas, 1810–1826" : "Tyndale Open Study Notes, CC BY-SA 4.0", u: q === "C" ? `https://biblehub.com/commentaries/clarke/${EN[b]}/${c}.htm` : "https://tyndaleopenresources.com/", t }; if (obs) n.obs = obs; (M.v[k] ||= []).push(n); }
M.v = Object.fromEntries(Object.entries(M.v).sort(([a], [b]) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; })); grava("study/mestres.json", M);
// 3. arqueologia, rotas, estante e fotos
const E = ler(D + "study/enciclopedia.json"), foto = (f, c, l) => { const n = f.replace(/ /g, "_"), h = crypto.createHash("md5").update(n).digest("hex"); return [`${h[0]}/${h.slice(0, 2)}/${encodeURIComponent(n)}`, c, l]; };
const FA = Object.fromEntries(linhas("fotos-arqueologia").map(([n, f, c, l]) => [n, foto(f, c, l)]));
E.arqueologia = linhas("arqueologia").map(([n, d, a, o, r, t, g]) => ({ n, d, a, o, r: refs(r), t, ...(g === "D" && { deb: 1 }), ...(FA[n] && { f: FA[n] }) })); for (const n in FA) if (!E.arqueologia.some(x => x.n === n)) throw Error("foto sem peça " + n);
E.rotas = linhas("rotas").map(([n, d, z, r, t, p]) => ({ n, d, z, r: refs(r), t, p: p.replace("Sucote, no Egito", "Sucote; no Egito").replace("Mirra, na Lícia", "Mirra; na Lícia").split(",").map(x => x.trim().replace(";", ",")) }));
for (const r of E.rotas) for (const p of r.p) if (!E.lugares.some(l => l.n === p)) throw Error(`rota ${r.n}: ${p}`);
E.estante = linhas("estante").map(([n, o, e, t]) => ({ n, o: o.split(";").map(x => x.trim()), e, t }));
const geo = process.argv[2], J = f => fs.readFileSync(`${geo}/data/${f}.jsonl`, "utf8").trim().split("\n").map(JSON.parse), IM = Object.fromEntries(J("image").map(i => [i.id, i])), AN = Object.fromEntries(J("ancient").map(a => [a.friendly_id, a])), LIV = /^(PD|CC-)/, ruim = new Set((process.env.SEM_FOTO || "").split(";"));
const X = { Beersheba: "Beersheba 1", Jericho: "Jericho 1", Ur: "Ur 1", Babylon: "Babylon 1" };
for (const [n, en] of linhas("lugares")) { const l = E.lugares.find(x => x.n === n), a = AN[X[en] || en]; if (!a || ruim.has(n)) continue;
  const i = (a.identifications || []).slice(0, 1).map(z => z.media?.thumbnail?.image_id).map(z => IM[z]).find(z => z && LIV.test(z.license) && /upload\.wikimedia/.test(z.file_url) && z.width > 500);
  if (i) { l.f = foto(decodeURIComponent(i.file_url.split("/").pop()), i.credit, i.license.replace("CC-Zero", "CC0").replace(/^CC-(BY(?:-SA)?)-/, "CC $1 ").replace(/^PD$/, "Domínio público")); if (process.env.VER) console.log(n, "|", Object.values(i.descriptions)[0].replace(/<[^>]+>/g, "")); } }
grava("study/enciclopedia.json", E);
// 4. mapas: rios (Natural Earth) e novos recortes sobre o mesmo litoral
const mapa = ler(D + "ref/mapa.json"), rios = ler(process.argv[3]).features.filter(f => /^(Jordan|Nile|Euphrates|Tigris|Al Furat|Firat|Dicle|Dijlah|Yarmuk|Shatt)/i.test(f.properties.name_en || f.properties.name || "")); 
const simples = (l, p) => { const o = [l[0]]; for (const q of l) { const u = o.at(-1); if (Math.hypot(q[0] - u[0], q[1] - u[1]) > p) o.push(q); } o.push(l.at(-1)); return o.flatMap(q => q.map(x => +x.toFixed(3))); };
const corta = (cx, p) => rios.flatMap(f => f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates).flatMap(l => { const o = []; let a = []; for (const q of l) { if (q[0] > cx[0] && q[0] < cx[2] && q[1] > cx[1] && q[1] < cx[3]) a.push(q); else { if (a.length > 1) o.push(a); a = []; } } if (a.length > 1) o.push(a); return o; }).map(l => simples(l, p));
mapa.mundo.rios = corta(mapa.mundo.cx, .08); mapa.israel.rios = corta(mapa.israel.cx, .015);
mapa.zonas = { exodo: [30.2, 27.9, 37, 32.6], paulo: [11, 30.6, 38, 42.4], asia: [25.6, 37, 30.4, 39.7] }; grava("ref/mapa.json", mapa);
console.log("capítulos 1189 · notas", Object.values(M.v).flat().length, "em", Object.keys(M.v).length, "versículos · arqueologia", E.arqueologia.length, "· rotas", E.rotas.length, "· lugares com foto", E.lugares.filter(l => l.f).length, "· rios", mapa.mundo.rios.length, mapa.israel.rios.length);
