import { describe, expect, it } from "vitest";
import ELK from "elkjs/lib/elk.bundled.js";
import { calcular, type Caixa } from "../src/layout";
import { duplicar, emOrdem, indice, mover, novoMapa, remover, unir, validarMapa } from "../src/modelo";
import { agruparPorCategoria, lerLinha, lerTexto, ramosDoTexto, repetidos } from "../src/motor";
import { MODELOS, nosDoModelo } from "../src/modelos";
import { gerarTextoZap } from "../src/exportar";
import { medir } from "../src/medida";
import type { Layout, No } from "../src/tipos";

const elk = new ELK();
export function gerar(n: number): No[] {
  const nos: No[] = [{ id: "n0", pai: null, titulo: "Mapa de teste" }];
  for (let i = 1; i < n; i++) nos.push({ id: "n" + i, pai: "n" + (i <= 8 ? 0 : Math.floor((i - 1) / 5)), titulo: `Tópico ${i} ` + "com texto ".repeat(i % 4) });
  return nos;
}
const caixas = (nos: No[]): Caixa[] => { const { nivel } = indice(nos); return emOrdem(nos).map(n => { const m = medir(n, nivel.get(n.id)!); return { id: n.id, pai: n.pai, w: m.w, h: m.h }; }); };
function cobertos(c: Caixa[], p: Record<string, [number, number]>) {
  let k = 0;
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
    const [ax, ay] = p[c[i].id], [bx, by] = p[c[j].id];
    if (ax < bx + c[j].w - 1 && bx < ax + c[i].w - 1 && ay < by + c[j].h - 1 && by < ay + c[i].h - 1) k++;
  }
  return k;
}
const LAYOUTS: Layout[] = ["radial", "hierarquico", "horizontal", "vertical", "arvore", "organico", "fluxograma"];

describe("autoajuste", () => {
  for (const estreito of [false, true]) for (const n of [1, 2, 30, 100, 500, 1000]) for (const l of LAYOUTS) it(`${l} com ${n} tópicos${estreito ? " em tela estreita" : ""} não deixa nada coberto`, async () => {
    const nos = gerar(n);
    if (n > 20) nos.push({ id: "solto", pai: null, titulo: "Nó flutuante" }, { id: "solto2", pai: "solto", titulo: "Filho" });
    const c = caixas(nos), t = performance.now(), p = await calcular(l, c, n > 20 ? [["n3", "n17"], ["n5", "n9"]] : [], g => elk.layout(g), estreito);
    if (n === 1000) console.log(l, Math.round(performance.now() - t) + " ms");
    expect(Object.keys(p)).toHaveLength(c.length);
    expect(cobertos(c, p)).toBe(0);
  }, 60000);
});

describe("texto em mapa", () => {
  const titulos = (nos: No[]) => { const { nivel } = indice(nos); return emOrdem(nos, true).map(n => nivel.get(n.id) + ":" + n.titulo); };
  it("lê títulos, listas e recuos", () => expect(titulos(lerTexto("# Loja\n## Vendas\n- Meta\n  - Diária\n- Ticket\n## Equipe\n1. Escala\n2. Folga"))).toEqual(["0:Loja", "1:Vendas", "2:Meta", "3:Diária", "2:Ticket", "1:Equipe", "2:Escala", "2:Folga"]));
  it("lê blocos com dois-pontos", () => expect(titulos(lerTexto("Compras:\nleite\npão\n\nTrabalho:\nligar para o João", "Hoje"))).toEqual(["0:Hoje", "1:Compras", "2:leite", "2:pão", "1:Trabalho", "2:ligar para o João"]));
  it("lê numeração com níveis", () => expect(titulos(lerTexto("1. A\n1.1 B\n1.1.1 C\n1.2 D\n2. E", "X"))).toEqual(["0:X", "1:A", "2:B", "3:C", "2:D", "1:E"]));
  it("não confunde quantidade com numeração", () => expect(titulos(lerTexto("Lista\n  10 caixas de luva\n  5 canetas"))).toEqual(["0:Lista", "1:10 caixas de luva", "1:5 canetas"]));
  it("checklist, etiqueta, data, link e prioridade", () => {
    const n = lerTexto("- [x] Pagar luz 15/03/2027 #casa urgente https://exemplo.com/a", "T").at(-1)!;
    expect(n).toMatchObject({ situacao: "feito", etiquetas: ["casa"], data: "2027-03-15", prioridade: 1, links: [{ url: "https://exemplo.com/a" }] });
  });
  it("data sem ano: usa a mais próxima", () => { const h = new Date(2026, 11, 27); expect(lerLinha("Escala 05/01", h).data).toBe("2027-01-05"); expect(lerLinha("Balanço 20/12", h).data).toBe("2026-12-20"); expect(lerLinha("dia 45/13", h).data).toBeUndefined(); });
  it("acha repetidos ignorando acento, plural e maiúscula", () => {
    const nos = lerTexto("- Reunião\n- Vendas\n- reuniao\n- Venda de vitaminas", "T");
    expect(repetidos(nos).map(g => g.map(n => n.titulo))).toEqual([["Reunião", "reuniao"]]);
  });
  it("agrupa por categoria", () => {
    const m = novoMapa("T", lerTexto("- Meta de vendas\n- Pagar boleto\n- Oferta da semana\n- Fluxo de caixa\n- Xyz", "T"));
    const r = agruparPorCategoria(m, m.nos[0].id);
    expect(r.criadas).toEqual(["Vendas", "Finanças"]);
    expect(indice(r.mapa.nos).filhos.get(m.nos[0].id)!.map(n => n.titulo)).toEqual(["Xyz", "Vendas", "Finanças"]);
  });
  it("os 10 modelos viram mapas completos", () => { expect(MODELOS).toHaveLength(10); for (const m of MODELOS) { const n = nosDoModelo(m); expect(n.length).toBeGreaterThan(12); expect(n.filter(x => !x.pai)).toHaveLength(1); } });
});

describe("operações", () => {
  it("não deixa um ramo entrar em si mesmo", () => { const m = novoMapa("T", gerar(60)); expect(mover(m, "n2", "n11")).toBe(m); expect(mover(m, "n0", "n1")).toBe(m); });
  it("remove o ramo inteiro e protege o central", () => { const m = novoMapa("T", gerar(60)); const r = remover(m, ["n2"]); expect(r.nos.length).toBe(60 - 1 - indice(m.nos).total.get("n2")!); expect(remover(m, ["n0"])).toBe(m); });
  it("duplica com ids novos", () => { const m = novoMapa("T", gerar(60)); const r = duplicar(m, "n2").mapa; expect(new Set(r.nos.map(n => n.id)).size).toBe(r.nos.length); expect(r.nos.length).toBe(61 + indice(m.nos).total.get("n2")!); });
  it("une repetidos mantendo os filhos", () => { const m = novoMapa("T", [{ id: "r", pai: null, titulo: "r" }, { id: "a", pai: "r", titulo: "x" }, { id: "b", pai: "r", titulo: "x", nota: "oi" }, { id: "c", pai: "b", titulo: "f" }]); const r = unir(m, ["a", "b"]); expect(r.nos.map(n => [n.id, n.pai, n.nota])).toEqual([["r", null, undefined], ["a", "r", "oi"], ["c", "a", undefined]]); });
});

describe("importação", () => {
  it("recusa arquivo estranho", () => expect(() => validarMapa({ a: 1 })).toThrow());
  it("corrige círculos, pais perdidos e links perigosos", () => {
    const m = validarMapa({ nome: "x", nos: [{ id: "a", pai: "zz", titulo: "a" }, { id: "b", pai: "c", titulo: "b" }, { id: "c", pai: "b", titulo: "c", links: [{ url: "javascript:alert(1)" }, { url: "exemplo.com" }] }], ligacoes: [{ de: "a", para: "nada" }] });
    expect(emOrdem(m.nos, true)).toHaveLength(3);
    expect(m.nos[2].links).toEqual([{ url: "https://exemplo.com/", titulo: "" }]);
    expect(m.ligacoes).toHaveLength(0);
  });
});

describe("vários de uma vez e WhatsApp", () => {
  it("pendura a lista no tópico escolhido e respeita os níveis", () => {
    const r = ramosDoTexto("Compras\n- Leite\n- Pão", "p");
    expect(r.map(n => n.titulo)).toEqual(["Compras", "Leite", "Pão"]);
    expect(r[0].pai).toBe("p"); expect(r[1].pai).toBe(r[0].id);
    expect(ramosDoTexto("primeira ideia\nsegunda ideia", "p").every(n => n.pai === "p")).toBe(true);
    expect(ramosDoTexto("  \n", "p")).toEqual([]);
  });
  it("texto do WhatsApp tem negrito, marcadores e situação", () => {
    const t = gerarTextoZap(novoMapa("T", lerTexto("# Semana\n## Vendas\n- [x] Meta\n- [ ] Ligar\n- Solto\n## Equipe", "")));
    expect(t).toBe("🧠 *Semana*\n\n🔹 *Vendas*\n✅ Meta\n⬜ Ligar\n• Solto\n\n🔹 *Equipe*");
  });
});
