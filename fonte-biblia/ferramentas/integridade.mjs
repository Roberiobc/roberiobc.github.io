// Gera data/integridade.json (SHA-256 e tamanho de cada pacote) e acusa arquivo alterado sem subir o número em conteudo.json.
import fs from "node:fs"; import crypto from "node:crypto";
const R = "../biblia-concordancia/", saida = R + "data/integridade.json", velho = fs.existsSync(saida) ? JSON.parse(fs.readFileSync(saida)).arquivos : {}, rev = JSON.parse(fs.readFileSync(R + "data/conteudo.json")).arquivos, o = {};
for (const d of ["canonical", "harpa", "ref", "study"]) for (const f of fs.readdirSync(R + "data/" + d).sort()) {
  const a = `data/${d}/${f}`, b = fs.readFileSync(R + a); o[a] = { sha: crypto.createHash("sha256").update(b).digest("hex"), bytes: b.length, rev: rev[a] || 1 };
  if (velho[a] && velho[a].sha !== o[a].sha && velho[a].rev === o[a].rev && /canonical|ref/.test(d)) { console.error(`ERRO: ${a} mudou. Aumente o número dele em data/conteudo.json para os aparelhos baixarem de novo.`); process.exit(1); }
}
fs.writeFileSync(saida, JSON.stringify({ arquivos: o }, null, 1)); console.log("integridade:", Object.keys(o).length, "arquivos");
