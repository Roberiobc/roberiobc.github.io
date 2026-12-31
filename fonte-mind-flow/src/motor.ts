// Motor inteligente local: regras de texto, sem internet e sem IA generativa.
// Para ligar no futuro um modelo que rode no aparelho, basta implementar `MotorInteligente` e registrá-lo em MOTORES.
import type { Mapa, No } from "./tipos";
import { emOrdem, indice, inserir, mover, novoId, urlSegura } from "./modelo";

export interface MotorInteligente {
  id: string;
  nome: string;
  /** Diz se este aparelho consegue usar o motor (memória, WebGPU etc.). */
  disponivel(): Promise<boolean>;
  criarNos(texto: string, titulo?: string): Promise<No[]>;
}
export const MOTORES: MotorInteligente[] = [
  { id: "regras", nome: "Regras locais", disponivel: async () => true, criarNos: async (t, n) => lerTexto(t, n) },
];
export async function motorAtivo(): Promise<MotorInteligente> {
  for (const m of [...MOTORES].reverse()) if (await m.disponivel()) return m;
  return MOTORES[0];
}

const EMOJI = /^(\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*)\s*/u;

/** Tira do texto o que tem lugar próprio no tópico: ícone, etiquetas, links, data e prioridade. */
export function lerLinha(bruto: string, hoje = new Date()): Omit<No, "id" | "pai"> {
  let t = bruto.replace(/\*\*|__|`/g, "").trim();
  const n: Omit<No, "id" | "pai"> = { titulo: "" };
  const e = EMOJI.exec(t);
  if (e && t.length > e[0].length) { n.icone = e[1]; t = t.slice(e[0].length); }
  const links: No["links"] = [];
  t = t.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (_, titulo, u) => { const url = urlSegura(u); if (url) links.push({ url, titulo }); return titulo; })
    .replace(/https?:\/\/[^\s)]+/g, u => { const url = urlSegura(u); if (url) links.push({ url, titulo: "" }); return ""; });
  if (links.length) n.links = links;
  const etiquetas: string[] = [];
  t = t.replace(/(^|\s)#([\p{L}][\p{L}\p{N}_-]*)/gu, (_, a, tag) => { etiquetas.push(tag); return a; });
  if (etiquetas.length) n.etiquetas = etiquetas;
  const d = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\b/.exec(t);
  if (d) {
    let ano = d[3] ? (d[3].length === 2 ? 2000 + +d[3] : +d[3]) : hoje.getFullYear();
    if (!d[3] && hoje.getTime() - new Date(ano, +d[2] - 1, +d[1]).getTime() > 60 * 864e5) ano++; // sem ano e já distante: é o próximo
    const x = new Date(ano, +d[2] - 1, +d[1]);
    if (x.getMonth() === +d[2] - 1 && x.getDate() === +d[1]) n.data = `${ano}-${d[2].padStart(2, "0")}-${d[1].padStart(2, "0")}`;
  }
  if (/\burgente|\bprioridade alta|!!/i.test(t)) n.prioridade = 1;
  t = t.replace(/!!+/g, "").replace(/\s{2,}/g, " ").replace(/\s*:\s*$/, "").trim();
  if (t.length > 140) {
    const corte = t.slice(0, 90).replace(/\s+\S*$/, "");
    n.nota = t;
    t = corte + "…";
  }
  n.titulo = t || (links[0] ? new URL(links[0].url).hostname : n.icone ?? "Tópico");
  return n;
}

/** Texto estruturado → tópicos. Entende títulos (#), numeração, listas, recuos, caixas de tarefa e "Assunto:". */
function lerBruto(texto: string): { nos: No[]; topo: string[] } {
  const linhas = texto.replace(/\r/g, "").replace(/\u00A0/g, " ").split("\n");
  const nos: No[] = [], pilha: { peso: number; id: string }[] = [], topo: string[] = [];
  let branco = false;
  const filhosDe = new Map<string, number>();
  const por = (peso: number, no: Omit<No, "id" | "pai">) => {
    while (pilha.length && pilha[pilha.length - 1].peso >= peso) pilha.pop();
    const pai = pilha.length ? pilha[pilha.length - 1].id : null, id = novoId();
    nos.push({ id, pai, ...no });
    if (pai) filhosDe.set(pai, (filhosDe.get(pai) ?? 0) + 1); else topo.push(id);
    pilha.push({ peso, id });
  };
  for (const linha of linhas) {
    if (!linha.trim() || /^\s*([-=*_])\1{2,}\s*$/.test(linha)) { branco = true; continue; }
    const col = /^\s*/.exec(linha)![0].replace(/\t/g, "    ").length;
    let t = linha.trim(), m: RegExpExecArray | null, peso: number;
    let situacao: No["situacao"];
    if ((m = /^(#{1,6})\s+(.+)$/.exec(t))) { peso = m[1].length; t = m[2]; }
    else if ((m = /^[-*•–▪◦+·]\s+(.+)$/.exec(t)) || (m = /^(\[[ xX]?\].+|[☐☑✅✔].+)$/.exec(t))) { peso = 500 + col; t = m[1]; }
    else if ((m = /^(\d+(?:\.\d+)*)[.)]?\s+(.+)$/.exec(t)) && (/^\d+(\.\d+)*[.)]/.test(t) || m[1].includes("."))) { peso = (col ? 500 + col : 200) + m[1].split(".").length; t = m[2]; }
    else if (!col && ((/:\s*$/.test(t) && t.length < 90) || (t.length < 60 && t.length > 3 && t === t.toUpperCase() && /\p{Lu}{3}/u.test(t)))) peso = 100;
    else {
      peso = 300 + col;
      if (branco && !col) { // linha solta depois de um bloco "Assunto:" já preenchido volta ao nível de cima
        const i = pilha.findIndex(p => p.peso === 100);
        if (i >= 0 && filhosDe.get(pilha[i].id)) pilha.length = i;
      }
      if (t.length > 160) { // parágrafo: uma ideia por frase
        const frases = t.match(/[^.!?]+[.!?]*/g)!.map(f => f.trim()).filter(f => f.length > 2);
        if (frases.length > 1) { frases.forEach(f => por(peso, lerLinha(f.replace(/\.$/, "")))); branco = false; continue; }
      }
    }
    const c = /^\[([ xX]?)\]\s*|^([☐☑✅✔])\s*/.exec(t);
    if (c) { situacao = /[xX☑✅✔]/.test(c[1] ?? c[2] ?? "") ? "feito" : "fazer"; t = t.slice(c[0].length); }
    if (!t.trim()) continue;
    por(peso, { ...lerLinha(t), ...(situacao ? { situacao } : {}) });
    branco = false;
  }
  return { nos, topo };
}
export function lerTexto(texto: string, titulo?: string): No[] {
  const { nos, topo } = lerBruto(texto);
  if (!nos.length) return [];
  if (topo.length === 1 && (nos.length > 1 || !titulo)) {
    if (titulo?.trim()) nos[0].titulo = titulo.trim();
    return nos;
  }
  const raiz: No = { id: novoId(), pai: null, titulo: titulo?.trim() || "Mapa inteligente" };
  return [raiz, ...nos.map(n => n.pai ? n : { ...n, pai: raiz.id })];
}

/** Transforma uma lista em ramos de um tópico que já existe. */
export const ramosDoTexto = (texto: string, pai: string): No[] => lerBruto(texto).nos.map(n => n.pai ? n : { ...n, pai });

// ---------- comparação de textos ----------
export const normalizar = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const VAZIAS = new Set("a o as os um uma de da do das dos e em no na nos nas para por com sem que ao aos mais como sobre se ou the of".split(" "));
export const palavras = (t: string) => new Set(normalizar(t).split(" ").filter(p => p && !VAZIAS.has(p)).map(p => p.length > 4 ? p.replace(/(oes|aes)$/, "ao").replace(/s$/, "") : p));
export function semelhanca(a: Set<string>, b: Set<string>): number {
  let c = 0;
  for (const p of a) if (b.has(p)) c++;
  return a.size + b.size ? 2 * c / (a.size + b.size) : 0;
}

/** Compara só tópicos que dividem alguma palavra. */
function pares(nos: No[]): { a: No; b: No; s: number }[] {
  const t = nos.map(n => palavras(n.titulo)), onde = new Map<string, number[]>(), vistos = new Set<number>(), r: { a: No; b: No; s: number }[] = [];
  t.forEach((p, i) => p.forEach(x => (onde.get(x) ?? onde.set(x, []).get(x)!).push(i)));
  for (const l of onde.values()) {
    if (l.length > 80) continue; // palavra comum demais para indicar semelhança
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const k = l[i] * nos.length + l[j];
      if (vistos.has(k)) continue;
      vistos.add(k);
      const s = semelhanca(t[l[i]], t[l[j]]);
      if (s >= 0.5) r.push({ a: nos[l[i]], b: nos[l[j]], s });
    }
  }
  return r;
}

export function repetidos(nos: No[]): No[][] {
  const grupo = new Map<string, No[]>();
  for (const n of nos) { const k = [...palavras(n.titulo)].sort().join(" ") || normalizar(n.titulo); if (k) (grupo.get(k) ?? grupo.set(k, []).get(k)!).push(n); }
  const r = [...grupo.values()].filter(g => g.length > 1), usados = new Set(r.flat().map(n => n.id));
  for (const { a, b, s } of pares(nos)) if (s >= 0.8 && !usados.has(a.id) && !usados.has(b.id)) { r.push([a, b]); usados.add(a.id); usados.add(b.id); }
  return r;
}

export function sugerirConexoes(m: Mapa): { a: No; b: No }[] {
  const { porId } = indice(m.nos);
  const ramo = (n: No) => { let a = n; while (a.pai && porId.get(a.pai)!.pai) a = porId.get(a.pai)!; return a.id; };
  const ligados = new Set(m.ligacoes.flatMap(l => [l.de + l.para, l.para + l.de]));
  return pares(m.nos.filter(n => n.pai)).filter(({ a, b, s }) => s < 0.99 && ramo(a) !== ramo(b) && !ligados.has(a.id + b.id)).sort((x, y) => y.s - x.s).slice(0, 12).map(({ a, b }) => ({ a, b }));
}

// ---------- categorias por palavras-chave ----------
const CATEGORIAS: [string, string, string[]][] = [
  ["Vendas", "🛒", "vend meta ticket balcao convers oferta promo desconto cupom fatur pdv cross".split(" ")],
  ["Clientes", "🤝", "client atend fideli pos-venda reclam satisf nps cadastro".split(" ")],
  ["Finanças", "💰", "financ custo despes receit orcament pagament pagar fluxo caixa imposto lucro margem divid invest boleto conta banco".split(" ")],
  ["Estoque e compras", "📦", "estoqu compra fornec ruptur valid vencid pedido inventari entrega logist reposi".split(" ")],
  ["Pessoas", "👥", "equip time contrat treinament escala folga feria colaborador gestor gerent rh salario lider reuniao feedback".split(" ")],
  ["Marketing", "📣", "market divulg campanh rede instagram anunci marca conteudo video post publicid site".split(" ")],
  ["Operação", "⚙️", "process operac limpez layout loja checklist rotina manutenc equipament abertur fechament seguran".split(" ")],
  ["Estudos", "📚", "estud curso aula livro leitura prova revis pesquis aprend idioma".split(" ")],
  ["Saúde", "🩺", "saude medic remed exame consult academ treino dieta sono vacina farmac".split(" ")],
  ["Tecnologia", "💻", "sistem software app aplicativ planilh excel dashboard painel automa dados backup internet".split(" ")],
  ["Casa e família", "🏠", "casa famil filh mercado cozinh reforma viagem carro".split(" ")],
  ["Fé", "✝️", "igreja oracao biblia culto devocion sermao escola-dominical celula versicul".split(" ")],
];
export function categoria(titulo: string): { nome: string; icone: string } | null {
  let melhor: (typeof CATEGORIAS)[number] | null = null, pontos = 0;
  const ps = normalizar(titulo).split(" ");
  for (const c of CATEGORIAS) {
    const p = ps.filter(x => c[2].some(k => k.length < 5 ? x === k || x === k + "s" || (k.length === 4 && x.startsWith(k)) : x.startsWith(k))).length;
    if (p > pontos) { pontos = p; melhor = c; }
  }
  return melhor && { nome: melhor[0], icone: melhor[1] };
}

/** Junta os subtópicos diretos de um tópico em categorias. Só cria categoria com 2 ou mais itens. */
export function agruparPorCategoria(m: Mapa, pai: string): { mapa: Mapa; criadas: string[] } {
  const filhos = indice(m.nos).filhos.get(pai) ?? [], por = new Map<string, { icone: string; nos: No[] }>();
  for (const f of filhos) {
    const c = categoria(f.titulo);
    if (c && normalizar(c.nome) !== normalizar(f.titulo)) (por.get(c.nome) ?? por.set(c.nome, { icone: c.icone, nos: [] }).get(c.nome)!).nos.push(f);
  }
  let r = m;
  const criadas: string[] = [];
  for (const [nome, { icone, nos }] of por) {
    if (nos.length < 2) continue;
    let alvo = filhos.find(f => normalizar(f.titulo) === normalizar(nome));
    if (!alvo) { alvo = { id: novoId(), pai, titulo: nome, icone }; r = inserir(r, alvo); }
    for (const n of nos) r = mover(r, n.id, alvo.id);
    criadas.push(nome);
  }
  return { mapa: r, criadas };
}

/** Mapa → texto recuado, para reaproveitar o mapa como texto. */
export const paraTexto = (nos: No[]) => { const { nivel } = indice(nos); return emOrdem(nos, true).map(n => "  ".repeat(nivel.get(n.id)!) + "- " + n.titulo).join("\n"); };
