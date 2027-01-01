import { describe, expect, it } from "vitest";
import { calcular, erro, faltam, ler, manchete, mensagem, somarDias, type Campos } from "../src/nucleo";

const c = (x: Partial<Campos>): Campos => ({ modo: "levar", forma: "cp", produto: "", dose: "1", vezes: "3", periodo: "dia", dias: "7", continuo: false, emb: "", gotasMl: "", qtdEmb: "", validade: "", sobra: "", inicio: "2027-01-01", ...x });
const r = (x: Partial<Campos>) => calcular(c(x))!;

describe("leitura de números", () => {
  it("aceita vírgula, ponto e fração", () => {
    expect(ler("2,5")!.toNumber()).toBe(2.5); expect(ler("2.5")!.toNumber()).toBe(2.5);
    expect(ler("½")!.toNumber()).toBe(0.5); expect(ler("1 ½")!.toNumber()).toBe(1.5); expect(ler("1/2")!.toNumber()).toBe(0.5);
  });
  it("recusa letra, negativo e divisão por zero", () => { for (const t of ["abc", "-1", "1/0", "1,2,3", ""]) expect(ler(t)).toBeNull(); });
  it("explica o erro", () => {
    expect(erro("dose", "0")).toMatch(/maior que zero/); expect(erro("vezes", "1,5")).toMatch(/inteiro/);
    expect(erro("dias", "9999")).toMatch(/máximo/); expect(erro("dose", "")).toBeNull(); expect(erro("sobra", "0")).toBeNull();
  });
});

describe("quanto levar", () => {
  it("comprimidos", () => {
    const x = r({ emb: "10" });
    expect(x.total.toNumber()).toBe(21); expect(x.embalagens).toBe(3); expect(x.sobra!.toNumber()).toBe(9); expect(x.fim).toBe("2027-01-07");
  });
  it("meio comprimido", () => { const x = r({ dose: "0,5", emb: "10" }); expect(x.total.toNumber()).toBe(10.5); expect(x.embalagens).toBe(2); });
  it("líquido: 105 mL em frascos de 100 mL são 2", () => {
    const x = r({ forma: "liq", dose: "5", emb: "100" }); expect(x.embalagens).toBe(2); expect(x.sobra!.toNumber()).toBe(95);
    expect(x.niveis).toEqual([1, 0.05]);
  });
  it("conta exata não arredonda para cima", () => { expect(r({ dias: "10", emb: "30" }).embalagens).toBe(1); expect(r({ forma: "liq", dose: "0,1", vezes: "3", dias: "1", emb: "0,3" }).embalagens).toBe(1); });
  it("gotas dependem das gotas por mL", () => {
    const g = { forma: "gts" as const, dose: "30", vezes: "4", dias: "5", emb: "20" };
    expect(r({ ...g, gotasMl: "20" }).totalBase.toNumber()).toBe(30); expect(r({ ...g, gotasMl: "20" }).embalagens).toBe(2);
    expect(r({ ...g, gotasMl: "10" }).embalagens).toBe(3);
    expect(calcular(c(g))).toBeNull(); expect(faltam(c(g))).toEqual(["gotasMl"]);
  });
  it("gotas com divisão não exata", () => { expect(r({ forma: "gts", dose: "10", vezes: "3", dias: "10", gotasMl: "30", emb: "10" }).embalagens).toBe(1); });
  it("validade depois de aberto aumenta os frascos", () => {
    const x = r({ forma: "liq", dose: "5", vezes: "2", dias: "28", emb: "300", validade: "14" });
    expect(x.embalagens).toBe(2); expect(x.avisos.join()).toMatch(/vence 14 dias/);
    expect(x.niveis[0]).toBeCloseTo(140 / 300);
  });
  it("desconta o que já tem em casa", () => { expect(r({ emb: "10", sobra: "5" }).embalagens).toBe(2); expect(r({ emb: "10", sobra: "30" }).embalagens).toBe(0); });
  it("uso semanal: 30 dias são 5 doses", () => { const x = r({ vezes: "1", periodo: "semana", dias: "30", emb: "4" }); expect(x.doses).toBe(5); expect(x.embalagens).toBe(2); });
  it("ampola aberta não é reaproveitada", () => { const x = r({ forma: "inj", dose: "0,5", vezes: "1", dias: "3", emb: "1" }); expect(x.embalagens).toBe(3); expect(x.avisos.length).toBe(1); });
  it("sem embalagem mostra só o total", () => { expect(r({}).embalagens).toBeNull(); expect(manchete(r({}))).toEqual({ antes: "Total", numero: "21", depois: "comprimidos" }); });
  it("uso contínuo avisa a recompra 5 dias antes", () => { const x = r({ vezes: "1", dias: "30", emb: "30", continuo: true }); expect(x.acaba).toBe("2027-01-30"); expect(x.avisar).toBe("2027-01-25"); });
});

describe("quanto dura", () => {
  it("comprimidos", () => { const x = r({ modo: "dura", vezes: "2", emb: "30", qtdEmb: "2" }); expect(x.cobre).toBe(30); expect(x.acaba).toBe("2027-01-30"); });
  it("gotas", () => { expect(r({ modo: "dura", forma: "gts", dose: "10", vezes: "2", gotasMl: "20", emb: "20", qtdEmb: "1" }).cobre).toBe(20); });
  it("validade limita", () => { expect(r({ modo: "dura", forma: "liq", dose: "1", vezes: "1", emb: "100", qtdEmb: "1", validade: "30" }).cobre).toBe(30); });
  it("menos de um dia", () => { const x = r({ modo: "dura", vezes: "4", emb: "2", qtdEmb: "1" }); expect(x.cobre).toBe(0); expect(x.acaba).toBeNull(); });
});

it("datas atravessam mês e ano bissexto", () => { expect(somarDias("2028-02-28", 1)).toBe("2028-02-29"); expect(somarDias("2026-12-31", 1)).toBe("2027-01-01"); });
it("mensagem ao cliente", () => { const x = c({ forma: "liq", dose: "5", emb: "100", produto: "Xarope" }); const t = mensagem(x, calcular(x)!); expect(t).toContain("*Levar: 2 frascos* de 100 mL"); expect(t).toContain("5 mL, 3 vezes por dia, por 7 dias"); expect(t).toContain("07/01/2027"); });
it("embalagem de 100 comprova quantidade exata acima de 1000", () => { expect(r({ dose: "1", vezes: "4", dias: "365", emb: "20" }).embalagens).toBe(73); });
