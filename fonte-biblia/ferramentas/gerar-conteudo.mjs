// Gera data/study/enciclopedia.json a partir de conteudo/*.txt e confere cada referência nas 6 traduções.
// Uso: npm run conteudo -- [pasta do Bible-Geocoding-Data]   (sem a pasta, reaproveita as coordenadas já geradas)
import fs from "node:fs";
const D = "../biblia-concordancia/data/", ler = f => JSON.parse(fs.readFileSync(f, "utf8"));
const META = ler(D + "canonical/meta.json"), VERS = ler(D + "canonical/versions.json");
const BIB = VERS.map(v => ler(`../biblia-concordancia/${v.arquivo.replace(".json", "-1.json")}`).concat(ler(`../biblia-concordancia/${v.arquivo.replace(".json", "-2.json")}`)));
const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const erros = [], avisos = [];
function refs(txt, onde) {
  return txt.split(";").map(x => x.trim()).filter(Boolean).map(x => {
    const m = x.match(/^(\S+) (\d+):(\d+)(?:-(\d+))?$/), b = m ? META.findIndex(l => l[1] === m[1]) : -1;
    if (b < 0) { erros.push(`${onde}: referência não reconhecida "${x}"`); return [0, 1, 1, 1]; }
    const c = +m[2], v = +m[3], f = +(m[4] || v), n = META[b][2][c - 1];
    if (!n || v > n || f > n || f < v) erros.push(`${onde}: "${x}" fora do capítulo (${n} versículos)`);
    return f > v ? [b, c, v, f] : [b, c, v];
  });
}
function confere(rs, chaves, onde) {
  const ks = chaves.split(",").map(k => norm(k.trim())).filter(Boolean);
  rs.forEach(([b, c, v, f = v]) => {
    const t = BIB.map(x => norm(((x[b] || [])[c - 1] || []).slice(v - 1, f).join(" "))).join(" ");
    if (!ks.some(k => t.includes(k))) avisos.push(`${onde} — ${META[b][1]} ${c}:${v}${f > v ? "-" + f : ""}: nenhuma tradução traz [${ks}]`);
  });
}
const linhas = f => fs.readFileSync(`conteudo/${f}.txt`, "utf8").split("\n").filter(l => l.trim()).map(l => l.split("|").map(x => x.trim()));
const verbetes = f => linhas(f).map(([n, r, t, k]) => { const rs = refs(r, `${f}/${n}`); confere(rs, k || n, `${f}/${n}`); return { n, r: rs, t }; });
const livros = linhas("livros").map(([a, autor, data, t, tema], i) => { if (a !== META[i][1]) erros.push(`livros: esperado ${META[i][1]}, veio ${a}`); return { a: autor, d: data, t, m: tema }; });
const cronologia = linhas("cronologia").map(([d, n, r, t, k]) => { const rs = refs(r, `cronologia/${n}`); confere(rs, k || n, `cronologia/${n}`); return { d, n, r: rs, t }; });
const assuntos = linhas("assuntos").map(([n, r, k]) => { const rs = refs(r, `assuntos/${n}`); confere(rs, k, `assuntos/${n}`); return { n, r: rs }; });
const geo = process.argv[2], saida = D + "study/enciclopedia.json", velho = fs.existsSync(saida) ? ler(saida).lugares : [], coord = {};
velho.forEach(l => { coord[l.n] = l.g; });
const NOMES = { Beersheba: "Beersheba 1", Jericho: "Jericho 1", Ur: "Ur 1", Babylon: "Babylon 1" };
const antigos = geo ? Object.fromEntries(fs.readFileSync(geo + "/data/ancient.jsonl", "utf8").trim().split("\n").map(l => { const x = JSON.parse(l); return [x.friendly_id, x]; })) : {};
const lugares = linhas("lugares").map(([n, en, r, t, k]) => {
  const rs = refs(r, `lugares/${n}`); confere(rs, k || n.replace(/^(Monte|Mar) (das |da )?/, ""), `lugares/${n}`);
  const x = antigos[NOMES[en] || en], ll = x && x.identifications.flatMap(i => i.resolutions || []).map(z => z.lonlat).find(Boolean);
  const g = ll ? ll.split(",").map(z => +(+z).toFixed(3)) : coord[n]; if (!g) erros.push(`lugares/${n}: sem coordenada`);
  return { n, r: rs, t, g };
});
const o = { versao: 1, livros, pessoas: verbetes("pessoas"), dicionario: verbetes("dicionario").sort((a, b) => a.n.localeCompare(b.n, "pt")), costumes: verbetes("costumes"), cronologia, assuntos, lugares };
avisos.forEach(a => console.log("CONFERIR", a)); erros.forEach(e => console.log("ERRO", e));
if (erros.length) process.exit(1);
fs.writeFileSync(saida, JSON.stringify(o));
if (process.argv[3]) console.log(lugares.map(l => l.n + " " + l.g).join(" | "));
console.log("ok", Object.entries(o).filter(x => Array.isArray(x[1])).map(([k, v]) => k + ":" + v.length).join(" "), avisos.length, "avisos");
