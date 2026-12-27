import { beforeEach, describe, expect, it } from "vitest";
import { abrirBackup, criarBackup } from "../../src/arquivoBackup";
import { ESQUEMA, migrar } from "../../src/migrar";
import { guardarCopia, listarCopias } from "../../src/copias";
import { criarICS } from "../../src/lembrete";
import { est as est0, estVazio, prefs, hojeISO, zerarTudo, anotar, alternarFav } from "../../src/estado.js";
import { carregarBase } from "../../src/biblia.js";
import { ativarPlano, atrasados, criarPlano, diaAtual, diasDe, marcarNoPlano, planoInfo, PLANOS, removerPlano, reorganizar, todosPlanos } from "../../src/planos.js";
import { juntar } from "../../src/Backup";
import type { Estado } from "../../src/tipos";
const est = est0 as unknown as Estado, vazio = () => estVazio() as unknown as Estado;
beforeEach(async () => { await carregarBase(); for (const k of Object.keys(est)) delete (est as unknown as Record<string, unknown>)[k]; Object.assign(est, estVazio()); migrar(est as unknown as Record<string, unknown>); });
const antigo = () => ({ lidos: { "0.1": "2026-12-01" }, dias: { "2026-12-01": 1 }, plano: { modo: "365", inicio: { "365": "2026-12-01" } }, notas: { "42.3.16": "minha nota" }, medalhas: { p1: "2026-12-01" }, cores: { "42.3.16": { cor: "azul", t: 5 } }, favs: { "18.23.1": { on: true, t: 5 } } });

describe("migração", () => {
  it("só acrescenta campos aos dados do app 3.0", () => { const a = antigo(), d = migrar(structuredClone(a)); expect(d).toMatchObject(a); expect(d).toMatchObject({ esq: ESQUEMA, aplic: {}, plp: {}, histH: [] }); });
  it("não rebaixa dados de um app mais novo", () => expect(migrar({ esq: 99, x: 1 })).toEqual({ esq: 99, x: 1 }));
});
describe("mesclagem", () => {
  const m = (a: object, b: object) => window.RBCConta!.mesclar({ ...estVazio(), ...a }, { ...estVazio(), ...b });
  it("mantém os dados dos dois lados e os campos novos", () => {
    const r = m({ ...antigo(), aplic: { "0.1.1": { x: "local", t: 9 } } }, { lidos: { "1.1": "2026-12-02" }, notas: { "0.1.1": "outra" }, aplic: { "0.1.1": { x: "velha", t: 1 } }, plp: { p1: { id: "p1", nome: "A", livros: [0], dias: 5, t: 1, on: true } } });
    expect(Object.keys(r.lidos).sort()).toEqual(["0.1", "1.1"]); expect(r.notas).toEqual({ "42.3.16": "minha nota", "0.1.1": "outra" }); expect(r.aplic["0.1.1"].x).toBe("local"); expect(r.plp.p1.nome).toBe("A");
  });
  it("duas anotações diferentes sem data viram uma só, sem perda", () => expect(m({ notas: { "0.1.1": "aaa" } }, { notas: { "0.1.1": "bbb" } }).notas["0.1.1"]).toMatch(/aaa[\s\S]*bbb/));
  it("não duplica o histórico", () => { const h = [{ b: 1, c: 1, t: 1e12 }]; expect(m({ hist: h }, { hist: h }).hist).toHaveLength(1); });
});
describe("backup", () => {
  const c = () => ({ prefs: { tema: "sepia" }, est: { ...vazio(), ...antigo() } as Estado, hinos: [{ n: 5, e: [["a"]] }] });
  it("vai e volta sem senha", async () => { const r = await abrirBackup(await criarBackup(c())); expect(r.est.notas["42.3.16"]).toBe("minha nota"); expect(r.hinos).toHaveLength(1); });
  it("com senha: não expõe o texto, recusa senha errada e abre com a certa", async () => {
    const t = await criarBackup(c(), "senha-forte"); expect(t).not.toContain("minha nota");
    await expect(abrirBackup(t)).rejects.toMatchObject({ tipo: "faltaSenha" }); await expect(abrirBackup(t, "errada")).rejects.toMatchObject({ tipo: "senha" }); expect((await abrirBackup(t, "senha-forte")).est.notas["42.3.16"]).toBe("minha nota");
  });
  it("recusa arquivo alterado, estranho ou mais novo", async () => {
    await expect(abrirBackup((await criarBackup(c())).replace("minha nota", "outra nota"))).rejects.toMatchObject({ tipo: "corrompido" });
    await expect(abrirBackup("{}")).rejects.toMatchObject({ tipo: "arquivo" }); await expect(abrirBackup("x")).rejects.toMatchObject({ tipo: "arquivo" }); await expect(abrirBackup('{"app":"biblia-concordancia","versao":9}')).rejects.toMatchObject({ tipo: "novo" });
  });
  it("lê backup da versão 2 e ignora campos malformados", async () => { const r = await abrirBackup(JSON.stringify({ app: "biblia-concordancia", versao: 2, est: { ...antigo(), favs: { "18.23.1": { on: true, t: 5 }, lixo: 3 }, hist: "x" } })); expect(r.est.favs).toEqual({ "18.23.1": { on: true, t: 5 } }); expect(r.est.hist).toEqual([]); });
  it("importar junta e guarda uma cópia antes", async () => { anotar("0.1.1", "local"); const n = (await listarCopias()).length; await juntar(await abrirBackup(await criarBackup(c())), "teste"); expect(est.notas).toMatchObject({ "0.1.1": "local", "42.3.16": "minha nota" }); expect((await listarCopias()).length).toBe(Math.min(6, n + 1)); });
});
describe("cópias automáticas", () => {
  it("guarda no máximo 6 e apagar tudo deixa uma cópia recuperável", async () => {
    for (let i = 0; i < 8; i++) { await guardarCopia("t" + i, vazio(), {}, []); await new Promise(r => setTimeout(r, 2)); } expect((await listarCopias()).length).toBe(6);
    anotar("0.1.1", "importante"); await zerarTudo(); expect(est.notas).toEqual({}); const x = (await listarCopias())[0]; expect(x.est.notas["0.1.1"]).toBe("importante");
    await juntar({ est: x.est, hinos: [] }, "volta"); expect(est.notas["0.1.1"]).toBe("importante");
  });
});
describe("planos", () => {
  it("preserva os sete planos, com todos os capítulos", () => {
    expect(PLANOS.map(p => p.id)).toEqual(["365", "183", "nt90", "ev30", "sp60", "fund30", "jesus30"]); PLANOS.forEach(p => expect(diasDe(p.id)).toHaveLength(p.dias));
    expect(diasDe("365").reduce((a: number, d: { caps: unknown[] }) => a + d.caps.length, 0)).toBe(1189);
  });
  it("cria plano com livros separados, limita os dias e remove sem perder progresso", () => {
    const id = criarPlano("Meu", [31, 64], 999) as string; expect(planoInfo(id).dias).toBe(5); expect(diasDe(id).flatMap((d: { caps: number[][] }) => d.caps)).toEqual([[31, 1], [31, 2], [31, 3], [31, 4], [64, 1]]);
    marcarNoPlano(id, 0, [[31, 1]], true); removerPlano(id); expect(todosPlanos().some((p: { id: string }) => p.id === id)).toBe(false); expect(est.pl[id]).toBeTruthy(); expect(est.lidos["31.1"]).toBeTruthy(); expect(est.plano.modo).toBe("365");
  });
  it("reorganiza dias atrasados sem apagar leitura", () => {
    ativarPlano("ev30"); const d = new Date(); d.setDate(d.getDate() - 5); est.plano.inicio.ev30 = hojeISO(d); marcarNoPlano("ev30", 0, diasDe("ev30")[0].caps, true);
    expect(atrasados("ev30")).toEqual([1, 2, 3, 4]); reorganizar("ev30"); expect(atrasados("ev30")).toEqual([]); expect(diaAtual("ev30")).toBe(1);
  });
  it("registra a conclusão", () => { const id = criarPlano("Curto", [64], 1); marcarNoPlano(id, 0, [[64, 1]], true); expect(est.concl[id].n).toBe("Curto"); });
});
it("favorito guarda a versão de origem", () => { prefs.versao = "BDL"; alternarFav("0.1.1"); expect(est.favs["0.1.1"].ver).toBe("BDL"); });
it("lembrete: evento diário no próximo horário", () => { const t = criarICS("07:30", "Plano; x", new Date(2026, 11, 27, 9, 0)); expect(t).toContain("DTSTART:20261228T073000"); expect(t).toContain("RRULE:FREQ=DAILY"); expect(t).toContain("Plano\\; x"); });
