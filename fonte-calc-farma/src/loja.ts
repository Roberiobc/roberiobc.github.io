import { create } from "zustand";
import { banco, type Calculo, type Produto } from "./banco";
import { calcular, hoje, manchete, posologia, type Campos, type Forma } from "./nucleo";

export type Tela = "calcular" | "historico" | "produtos" | "mais";
export type Tema = "sistema" | "claro" | "escuro";
const TELAS: Tela[] = ["calcular", "historico", "produtos", "mais"];

const VAZIO: Campos = { modo: "levar", forma: "cp", produto: "", dose: "", vezes: "", periodo: "dia", dias: "", continuo: false, emb: "", gotasMl: "", qtdEmb: "", validade: "", sobra: "", inicio: hoje() };
// Estes campos mudam de unidade quando a forma muda, então não podem ser reaproveitados.
const DA_FORMA = { dose: "", emb: "", gotasMl: "", qtdEmb: "", validade: "", sobra: "" };

const guardado = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* navegação privada */ } };
const doEndereco = (): Tela => { const t = location.hash.replace("#/", "") as Tela; return TELAS.includes(t) ? t : "calcular"; };

interface Loja {
  c: Campos; calculos: Calculo[]; produtos: Produto[]; tela: Tela; tema: Tema; menu: boolean; aviso: string; semBanco: boolean;
  por: (p: Partial<Campos>) => void; forma: (f: Forma) => void; limpar: () => void; abrir: (c: Campos) => void;
  ir: (t: Tela) => void; porTema: (t: Tema) => void; porMenu: (v: boolean) => void; avisar: (t: string) => void;
  carregar: () => Promise<void>; salvar: () => Promise<void>; apagar: (id?: number) => Promise<void>;
  salvarProduto: (p: Omit<Produto, "id">) => Promise<void>; apagarProduto: (id: number) => Promise<void>; usarProduto: (p: Produto) => void;
}
let relogio = 0;
export const useLoja = create<Loja>((set, get) => {
  const tentar = async (f: () => Promise<unknown>) => { try { await f(); await get().carregar(); return true; } catch { get().avisar("Não consegui guardar neste aparelho"); return false; } };
  return {
    c: VAZIO, calculos: [], produtos: [], tela: doEndereco(), tema: (guardado("cf.tema") as Tema) ?? "sistema", menu: guardado("cf.menu") !== "0", aviso: "", semBanco: false,
    por: p => set(s => ({ c: { ...s.c, ...p } })),
    forma: forma => set(s => (s.c.forma === forma ? s : { c: { ...s.c, ...DA_FORMA, produto: "", forma } })),
    limpar: () => set(s => ({ c: { ...VAZIO, modo: s.c.modo, forma: s.c.forma, inicio: hoje() } })),
    abrir: c => { set({ c: { ...c, inicio: hoje() } }); get().ir("calcular"); },
    ir: tela => { if (location.hash !== `#/${tela}`) location.hash = `#/${tela}`; set({ tela }); scrollTo(0, 0); },
    porTema: tema => { guardar("cf.tema", tema); set({ tema }); },
    porMenu: menu => { guardar("cf.menu", menu ? "1" : "0"); set({ menu }); },
    avisar: aviso => { clearTimeout(relogio); set({ aviso }); relogio = window.setTimeout(() => set({ aviso: "" }), 2600); },
    carregar: async () => {
      try { const [calculos, produtos] = await Promise.all([banco.calculos.orderBy("quando").reverse().limit(300).toArray(), banco.produtos.toArray()]); produtos.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")); set({ calculos, produtos, semBanco: false }); }
      catch { set({ semBanco: true }); }
    },
    salvar: async () => {
      const c = get().c, r = calcular(c); if (!r) return;
      const m = manchete(r);
      if (await tentar(() => banco.calculos.add({ quando: Date.now(), campos: c, resumo: `${m.antes} ${r.embalagens === 0 ? "nada" : `${m.numero} ${m.depois}`}`, detalhe: posologia(c) }))) get().avisar("Cálculo guardado no histórico");
    },
    apagar: async id => { await tentar(() => (id ? banco.calculos.delete(id) : banco.calculos.clear())); },
    salvarProduto: async p => { const igual = get().produtos.find(x => x.nome.toLowerCase() === p.nome.toLowerCase() && x.forma === p.forma); if (await tentar(() => (igual ? banco.produtos.put({ ...p, id: igual.id }) : banco.produtos.add(p)))) get().avisar(igual ? "Produto atualizado" : "Produto guardado"); },
    apagarProduto: async id => { await tentar(() => banco.produtos.delete(id)); },
    usarProduto: p => { set(s => ({ c: { ...s.c, ...(s.c.forma === p.forma ? {} : DA_FORMA), forma: p.forma, produto: p.nome, emb: p.emb, gotasMl: p.gotasMl, validade: p.validade } })); get().ir("calcular"); },
  };
});
addEventListener("hashchange", () => useLoja.setState({ tela: doEndereco() }));
