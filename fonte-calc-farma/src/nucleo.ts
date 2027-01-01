// Regras de cálculo. Sem tela e sem banco: tudo aqui é testado em testes/nucleo.test.ts
import Decimal from "decimal.js";

export type Forma = "cp" | "gts" | "liq" | "sup" | "inj" | "jato";
export type Modo = "levar" | "dura";
export type Periodo = "dia" | "semana";

export interface InfoForma {
  nome: string; un: [string, string]; dose: string;
  base: [string, string]; emb: [string, string]; medida: string;
  doses: string[]; embs: string[]; liquido: boolean;
}

export const FORMAS: Record<Forma, InfoForma> = {
  cp: { nome: "Comprimido", un: ["comprimido", "comprimidos"], dose: "Comprimidos ou cápsulas por vez", base: ["comprimido", "comprimidos"], emb: ["caixa", "caixas"], medida: "Comprimidos na caixa", doses: ["0,5", "1", "2"], embs: ["10", "20", "30", "60"], liquido: false },
  gts: { nome: "Gotas", un: ["gota", "gotas"], dose: "Gotas por vez", base: ["mL", "mL"], emb: ["frasco", "frascos"], medida: "mL no frasco", doses: ["5", "10", "20", "30"], embs: ["5", "10", "15", "20"], liquido: true },
  liq: { nome: "Líquido", un: ["mL", "mL"], dose: "mL por vez", base: ["mL", "mL"], emb: ["frasco", "frascos"], medida: "mL no frasco", doses: ["2,5", "5", "10", "15"], embs: ["60", "100", "120", "150"], liquido: true },
  sup: { nome: "Supositório", un: ["supositório", "supositórios"], dose: "Supositórios por vez", base: ["supositório", "supositórios"], emb: ["caixa", "caixas"], medida: "Supositórios na caixa", doses: ["1", "2"], embs: ["5", "6", "10"], liquido: false },
  inj: { nome: "Injetável", un: ["ampola", "ampolas"], dose: "Ampolas por aplicação", base: ["ampola", "ampolas"], emb: ["caixa", "caixas"], medida: "Ampolas na caixa", doses: ["1", "2"], embs: ["1", "3", "5"], liquido: false },
  jato: { nome: "Jatos", un: ["jato", "jatos"], dose: "Jatos por vez", base: ["jato", "jatos"], emb: ["frasco", "frascos"], medida: "Jatos no frasco", doses: ["1", "2", "4"], embs: ["60", "120", "200"], liquido: false },
};
export const ORDEM = Object.keys(FORMAS) as Forma[];

/** Campos como a pessoa digitou. */
export interface Campos {
  modo: Modo; forma: Forma; produto: string;
  dose: string; vezes: string; periodo: Periodo; dias: string; continuo: boolean;
  emb: string; gotasMl: string; qtdEmb: string;
  validade: string; sobra: string; inicio: string;
}
export type CampoNum = "dose" | "vezes" | "dias" | "emb" | "gotasMl" | "qtdEmb" | "validade" | "sobra";

/** Aceita "2,5", "2.5", "1/2", "½" e "1 ½". Devolve null se não for número. */
export function ler(txt: string): Decimal | null {
  let t = txt.trim().replace(/½/g, " 1/2").replace(/¼/g, " 1/4").replace(/¾/g, " 3/4").trim();
  const f = /^(?:(\d+)\s+)?(\d+)\/(\d+)$/.exec(t);
  if (f) return +f[3] === 0 ? null : new Decimal(f[2]).div(f[3]).plus(f[1] ?? 0);
  t = t.replace(",", ".");
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? new Decimal(t) : null;
}

const LIM: Record<CampoNum, { min: number; max: number; inteiro: boolean }> = {
  dose: { min: 0, max: 1000, inteiro: false }, vezes: { min: 1, max: 24, inteiro: true },
  dias: { min: 1, max: 730, inteiro: true }, emb: { min: 0, max: 5000, inteiro: false },
  gotasMl: { min: 5, max: 80, inteiro: false }, qtdEmb: { min: 1, max: 200, inteiro: true },
  validade: { min: 1, max: 730, inteiro: true }, sobra: { min: 0, max: 5000, inteiro: false },
};

/** Mensagem de erro do campo, ou null. Campo vazio não é erro. */
export function erro(campo: CampoNum, txt: string): string | null {
  if (!txt.trim()) return null;
  const v = ler(txt), l = LIM[campo];
  if (!v) return "Digite só o número. Exemplo: 2,5";
  if (l.inteiro && !v.isInteger()) return "Use um número inteiro";
  if (v.lt(l.min) || (l.min === 0 && campo !== "sobra" && v.isZero())) return l.min ? `O mínimo é ${l.min}` : "Precisa ser maior que zero";
  if (v.gt(l.max)) return `O máximo é ${l.max}. Confira o número`;
  return null;
}
const valor = (campo: CampoNum, c: Campos) => (erro(campo, c[campo]) ? null : ler(c[campo]));

export interface Resultado {
  modo: Modo; forma: Forma;
  /** total na unidade da dose (gotas, comprimidos...) e na unidade da embalagem (mL, comprimidos...) */
  total: Decimal; totalBase: Decimal; doses: number;
  embalagens: number | null; tamanho: Decimal | null;
  /** quanto de cada embalagem é usado, de 0 a 1 */
  niveis: number[];
  sobra: Decimal | null; cobre: number | null; fim: string; acaba: string | null; avisar: string | null;
  conta: string[]; avisos: string[];
}

export const plural = (n: Decimal | number, p: [string, string]) => (new Decimal(n).lt(2) ? p[0] : p[1]);
export const num = (n: Decimal | number, casas = 2) => new Decimal(n).toDecimalPlaces(casas).toNumber().toLocaleString("pt-BR", { maximumFractionDigits: casas });
export const qtd = (n: Decimal | number, p: [string, string]) => `${num(n)} ${plural(n, p)}`;

export function hoje(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function somarDias(iso: string, n: number) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}
export const dataBR = (iso: string) => iso.split("-").reverse().join("/");

/** Campos que ainda faltam para o cálculo sair. */
export function faltam(c: Campos): CampoNum[] {
  const p: CampoNum[] = ["dose", "vezes"];
  if (c.modo === "levar") p.push("dias");
  if (c.forma === "gts") p.push("gotasMl");
  if (c.modo === "dura") p.push("emb", "qtdEmb");
  return p.filter(k => !valor(k, c));
}

export function calcular(c: Campos): Resultado | null {
  const opcionais: CampoNum[] = ["emb", "sobra", "validade"];
  if (faltam(c).length || opcionais.some(k => erro(k, c[k])) || !/^\d{4}-\d\d-\d\d$/.test(c.inicio)) return null;
  const f = FORMAS[c.forma], avisos: string[] = [], conta: string[] = [];
  const digitada = valor("dose", c)!, vezes = valor("vezes", c)!;
  const dose = c.forma === "inj" ? digitada.ceil() : digitada;
  if (!dose.eq(digitada)) avisos.push("Cada aplicação conta ampolas inteiras, porque a sobra de uma ampola aberta não é reaproveitada.");

  const gotas = c.forma === "gts" ? valor("gotasMl", c)! : new Decimal(1);
  const doseBase = dose.div(gotas);
  const emb = valor("emb", c), sobraCasa = valor("sobra", c) ?? new Decimal(0);
  const validade = f.liquido ? valor("validade", c) : null;
  const ritmo = c.periodo === "dia" ? "por dia" : "por semana";
  const porDia = doseBase.times(vezes).div(c.periodo === "dia" ? 1 : 7);

  // Dias que uma quantidade cobre, contando só doses completas.
  const cobertura = (disp: Decimal) => {
    const n = disp.times(gotas).div(dose).toDecimalPlaces(9).floor();
    return (c.periodo === "dia" ? n.div(vezes) : n.times(7).div(vezes)).floor().toNumber();
  };
  const fecha = (dias: number) => (dias > 0 ? somarDias(c.inicio, dias - 1) : null);

  if (c.modo === "dura") {
    const n = valor("qtdEmb", c)!.toNumber(), disp = emb!.times(n).plus(sobraCasa);
    let dias = cobertura(disp);
    conta.push(`${n} × ${num(emb!)}${sobraCasa.gt(0) ? ` + ${num(sobraCasa)} que já tem` : ""} = ${qtd(disp, f.base)}`);
    if (c.forma === "gts") conta.push(`${num(disp)} mL × ${num(gotas)} gotas por mL = ${num(disp.times(gotas))} gotas`);
    conta.push(`${num(dose)} × ${num(vezes)} ${ritmo} = ${qtd(dose.times(vezes), f.un)} ${ritmo}`);
    if (validade) {
      const max = validade.times(n).plus(sobraCasa.div(porDia).floor()).toNumber();
      if (dias > max) { dias = max; avisos.push(`O frasco vence ${num(validade)} dias depois de aberto, antes de acabar. O prazo já considera isso.`); }
    }
    const doses = disp.times(gotas).div(dose).toDecimalPlaces(9).floor().toNumber();
    if (dias === 0) avisos.push("Essa quantidade não completa um dia de uso.");
    const acaba = fecha(dias);
    return { modo: "dura", forma: c.forma, total: disp.times(gotas), totalBase: disp, doses, embalagens: n, tamanho: emb, niveis: Array(n).fill(1), sobra: null, cobre: dias, fim: acaba ?? c.inicio, acaba, avisar: acaba && dias > 7 ? somarDias(acaba, -5) : null, conta, avisos };
  }

  const dias = valor("dias", c)!.toNumber();
  const doses = c.periodo === "dia" ? vezes.times(dias) : vezes.times(dias).div(7).ceil();
  const total = dose.times(doses), totalBase = total.div(gotas);
  conta.push(c.periodo === "dia"
    ? `${num(dose)} × ${num(vezes)} por dia × ${dias} ${dias === 1 ? "dia" : "dias"} = ${qtd(total, f.un)}`
    : `${num(vezes)} por semana em ${dias} dias = ${num(doses)} doses × ${num(dose)} = ${qtd(total, f.un)}`);
  if (c.forma === "gts") conta.push(`${num(total)} gotas ÷ ${num(gotas)} gotas por mL = ${num(totalBase)} mL`);
  const falta = Decimal.max(0, totalBase.minus(sobraCasa));
  if (sobraCasa.gt(0)) conta.push(`${num(totalBase)} − ${num(sobraCasa)} que já tem = ${qtd(falta, f.base)}`);

  let n: number | null = null, sobra: Decimal | null = null, cobre: number | null = null, niveis: number[] = [];
  if (emb) {
    const exato = falta.div(emb).toDecimalPlaces(9);
    n = exato.ceil().toNumber();
    if (n > 0) conta.push(`${num(falta)} ÷ ${num(emb)} por ${f.emb[0]} = ${num(exato)}${exato.isInteger() ? "" : `, arredondado para ${n}`}`);
    let usoMax = emb;
    if (validade && n > 0) {
      const porValidade = Decimal.min(dias, falta.div(porDia)).div(validade).toDecimalPlaces(9).ceil().toNumber();
      if (porValidade > n) {
        n = porValidade; usoMax = porDia.times(validade);
        avisos.push(`O frasco vence ${num(validade)} dias depois de aberto, antes de acabar. Por isso são ${n} ${plural(n, f.emb)}.`);
      }
    }
    niveis = Array.from({ length: n }, (_, i) => Decimal.max(0, Decimal.min(usoMax, falta.minus(usoMax.times(i)))).div(emb).toNumber());
    const disp = emb.times(n).plus(sobraCasa);
    sobra = disp.minus(totalBase);
    cobre = usoMax.eq(emb) ? cobertura(disp) : dias;
    if (f.liquido && n > 0 && sobra.lt(totalBase.times("0.05"))) avisos.push("A conta ficou justa. Perdas na medida da dose podem fazer faltar no fim.");
  }
  const fim = somarDias(c.inicio, dias - 1), acaba = cobre === null ? null : fecha(cobre);
  return { modo: "levar", forma: c.forma, total, totalBase, doses: doses.toNumber(), embalagens: n, tamanho: emb, niveis, sobra, cobre, fim, acaba, avisar: c.continuo && acaba && cobre! > 7 ? somarDias(acaba, -5) : null, conta, avisos };
}

/** Frase principal do resultado. */
export function manchete(r: Resultado): { antes: string; numero: string; depois: string } {
  const f = FORMAS[r.forma];
  if (r.modo === "dura") return { antes: "Dura", numero: num(r.cobre!), depois: r.cobre === 1 ? "dia" : "dias" };
  if (r.embalagens === 0) return { antes: "Não precisa levar", numero: "0", depois: f.emb[1] };
  if (r.embalagens) return { antes: "Levar", numero: num(r.embalagens), depois: plural(r.embalagens, f.emb) };
  return { antes: "Total", numero: num(r.totalBase), depois: plural(r.totalBase, f.base) };
}

export function posologia(c: Campos) {
  const f = FORMAS[c.forma], d = ler(c.dose), v = ler(c.vezes);
  if (!d || !v) return "";
  return `${qtd(d, f.un)}, ${num(v)} ${v.eq(1) ? "vez" : "vezes"} por ${c.periodo}${c.modo === "levar" && ler(c.dias) ? `, por ${c.dias} ${c.dias.trim() === "1" ? "dia" : "dias"}` : ""}`;
}

/** Texto para enviar ao cliente. */
export function mensagem(c: Campos, r: Resultado) {
  const f = FORMAS[c.forma], m = manchete(r), l: string[] = [];
  l.push(`💊 *${c.produto.trim() || "Seu tratamento"}*`, `📋 ${posologia(c)}`);
  if (r.modo === "levar") {
    l.push(`📦 *${m.antes}: ${m.numero} ${m.depois}*${r.embalagens && r.tamanho ? ` de ${qtd(r.tamanho, f.base)}` : ""}`);
    l.push(c.continuo && r.acaba ? `📅 Dura até *${dataBR(r.acaba)}*` : `📅 Último dia do tratamento: *${dataBR(r.fim)}*`);
  } else if (r.acaba) l.push(`📅 Dura ${m.numero} ${m.depois}, até *${dataBR(r.acaba)}*`);
  if (r.avisar) l.push(`🔔 Volte para repor em *${dataBR(r.avisar)}*`);
  l.push("", "Siga sempre a receita e a orientação do farmacêutico.");
  return l.join("\n");
}
