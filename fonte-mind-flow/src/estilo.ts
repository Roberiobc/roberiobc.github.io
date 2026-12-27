import { textoSobre } from "./medida";
export type Tema = "claro" | "escuro";
export const TEMAS = {
  claro: { fundo: "#F8FAFC", painel: "#FFFFFF", tinta: "#0F172A", suave: "#526077", ponto: "#CBD5E1" },
  escuro: { fundo: "#0B1120", painel: "#141D33", tinta: "#E8EDF7", suave: "#9FB0CC", ponto: "#26324D" },
};
/** Cores de um tópico. Usadas na tela e na exportação. */
export function coresNo(nivel: number, cor: string, tema: Tema, propria: boolean) {
  if (nivel === 0) return { fundo: propria ? cor : "url(#raiz)", css: propria ? cor : "linear-gradient(120deg,#2563EB,#7C3AED)", borda: "transparent", texto: propria ? textoSobre(cor) : "#FFFFFF" };
  if (nivel === 1) return { fundo: cor, css: cor, borda: "transparent", texto: textoSobre(cor) };
  return { fundo: TEMAS[tema].painel, css: TEMAS[tema].painel, borda: cor, texto: TEMAS[tema].tinta };
}
export const CHIP: Record<string, Record<Tema, [string, string]>> = {
  alta: { claro: ["#FEE2E2", "#991B1B"], escuro: ["#7F1D1D", "#FEE2E2"] },
  media: { claro: ["#FEF3C7", "#854D0E"], escuro: ["#713F12", "#FEF3C7"] },
  baixa: { claro: ["#DBEAFE", "#1E40AF"], escuro: ["#1E3A8A", "#DBEAFE"] },
  feito: { claro: ["#D1FAE5", "#065F46"], escuro: ["#065F46", "#D1FAE5"] },
  info: { claro: ["#E9EEF6", "#3B4A63"], escuro: ["#26324D", "#D5DEEE"] },
  etiqueta: { claro: ["#EDE9FE", "#5B21B6"], escuro: ["#4C1D95", "#EDE9FE"] },
};
