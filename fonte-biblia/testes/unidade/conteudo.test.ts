import fs from "node:fs"; import crypto from "node:crypto"; import { beforeAll, describe, expect, it } from "vitest";
import { carregarBase, getBiblia, META, VERS, refDigitada, versoDe } from "../../src/biblia.js";
import { getEnciclopedia, lerRefs } from "../../src/enciclopedia"; import { INDISPONIVEIS, ONLINE } from "../../src/catalogo"; import { slidesHino } from "../../src/Apresentar";
import type { Enciclopedia, Ref } from "../../src/tipos";
const P = "../biblia-concordancia/data/", ler = (f: string) => JSON.parse(fs.readFileSync(P + f, "utf8")); let E: Enciclopedia;
const existe = ([b, c, v, f = v]: Ref) => c <= META[b][2].length && f <= META[b][2][c - 1] && v >= 1 && f >= v;
beforeAll(async () => { await carregarBase(); E = await getEnciclopedia(); });
describe("conteúdo", () => {
  it("as 6 versões têm 66 livros, sigla, licença e fonte", async () => { expect(VERS.map((v: { id: string }) => v.id)).toEqual(["TB", "BDL", "BLIVRE", "ONBV", "BPM", "ALM1911"]); for (const v of VERS as { id: string; licenca: string; sigla: string }[]) { expect((await getBiblia(v.id)).length).toBe(66); expect(v.licenca && v.sigla).toBeTruthy(); } });
  it("versões protegidas não têm texto no app", () => { const a = fs.readdirSync(P + "canonical").join(); [...INDISPONIVEIS, ...ONLINE].forEach(v => { expect(a).not.toContain(v.sigla + "-"); expect(VERS.some((x: { sigla: string }) => x.sigla === v.sigla)).toBe(false); }); });
  it("toda referência da enciclopédia existe", () => { expect(E.livros).toHaveLength(66); [...E.pessoas, ...E.dicionario, ...E.costumes, ...E.cronologia, ...E.lugares, ...E.assuntos, ...E.arqueologia, ...E.rotas].forEach(x => { expect(x.r.length, x.n).toBeGreaterThan(0); x.r.forEach(r => expect(existe(r), x.n + r).toBe(true)); }); });
  it("toda referência cruzada existe", () => { const R = ler("ref/refs.json") as Record<string, string>; let ruim = 0; for (const [k, v] of Object.entries(R)) { if (!existe(k.split(".").map(Number) as Ref)) ruim++; lerRefs(v).forEach(r => { if (!existe(r)) ruim++; }); } expect(ruim).toBe(0); });
  it("Harpa: 640 hinos e crédito em toda letra", () => { const h = ler("harpa/harpa.json").hinos as { e?: string[][]; a?: string }[]; expect(h).toHaveLength(640); expect(h.filter(x => x.e)).toHaveLength(101); expect(h.filter(x => x.e && !x.a)).toHaveLength(0); });
  it("integridade confere com os arquivos", () => { const o = ler("integridade.json").arquivos as Record<string, { sha: string }>; for (const [a, x] of Object.entries(o)) expect(crypto.createHash("sha256").update(fs.readFileSync("../biblia-concordancia/" + a)).digest("hex"), a).toBe(x.sha); });
  it("lê referências digitadas", async () => { expect(refDigitada("Salmos 23:1")).toEqual([18, 23, 1]); expect(refDigitada("salmos 23.1")).toEqual([18, 23, 1]); expect(refDigitada("Salmos 151")).toBeNull(); expect(versoDe(await getBiblia("TB"), 18, 23, 1)).toMatch(/pastor/); });
  it("apresentação repete o coro depois de cada estrofe", () => expect(slidesHino({ n: 1, e: [["a"], ["b"]], r: ["c"] }).map(s => s.linhas[0])).toEqual(["a", "c", "b", "c"]));
});
describe("versão 3.5", () => {
  it("todo versículo tem ao menos a explicação do capítulo", () => { const C = ler("study/capitulos.json"); (META as [string, string, number[]][]).forEach((l, b) => l[2].forEach((_, i) => expect((C[`${b}.${i + 1}`] || "").length, l[0] + (i + 1)).toBeGreaterThan(25))); });
  it("rotas só usam lugares do mapa, e toda foto tem autor e licença livre", () => { const n = new Set(E.lugares.map(l => l.n)); E.rotas.forEach(r => r.p.forEach(p => expect(n.has(p), p).toBe(true))); [...E.lugares, ...E.arqueologia].forEach(x => { if (x.f) { expect(x.f[1], x.n).toBeTruthy(); expect(x.f[2], x.n).toMatch(/^(CC|Domínio)/); } }); });
  it("dicionário sem verbete repetido", () => expect(new Set(E.dicionario.map(x => x.n)).size).toBe(E.dicionario.length));
});
describe("notas de rodapé dos mestres", () => {
  const M = ler("study/mestres.json"), meta = ler("canonical/meta.json") as [string, string, number[]][];
  it("todas têm versículo existente, autor cadastrado, tipo, fonte segura e texto curto", () => {
    const l = Object.entries(M.v) as [string, { a: string; k: string; o: string; u: string; t: string }[]][]; expect(l.length).toBeGreaterThan(60);
    for (const [k, ns] of l) { const [b, c, v] = k.split(".").map(Number); expect(meta[b][2][c - 1], k).toBeGreaterThanOrEqual(v); expect(new Set(ns.map(n => n.a)).size, k).toBe(ns.length); for (const n of ns) { expect(M.autores[n.a]).toBeTruthy(); expect("EHPD").toContain(n.k); expect(n.u).toMatch(/^https:\/\/(biblehub\.com|www\.gutenberg\.org|www\.blueletterbible\.org|tyndaleopenresources\.com)\//); expect(n.o).toBeTruthy(); expect(n.t.length).toBeGreaterThan(50); expect(n.t.length).toBeLessThan(330); } }
  });
});
