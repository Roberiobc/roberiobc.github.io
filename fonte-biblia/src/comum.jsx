// Peças pequenas usadas em várias telas
import { useEffect, useState } from "react";
import { getBiblia } from "./biblia.js";
const P = {
  mapa: "M9 4L3 6.500v13.500l6-2.500 6 2.500 6-2.500V4l-6 2.500zM9 4v13.500M15 6.500V20", vaso: "M8 3h8M9 3c0 3-4 5-4 10 0 4 3 8 5 8h4c2 0 5-4 5-8 0-5-4-7-4-10M5.500 11h13", dic: "M5 4.500A1.500 1.500 0 0 1 6.500 3H19v18H6.500A1.500 1.500 0 0 1 5 19.500zM5 17.500h14M9.500 13l2.500-6 2.500 6M10.300 11h3.400",
  som: "M4 9.500v5h3.500L13 19V5L7.500 9.500zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11", foco: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M9 12h6", tela: "M3 5h18v11H3zM12 16v4M8 20h8", seguir: "M6 4v13M3 14l3 3 3-3M13 6h8M13 11h8M13 16h8", estudo: "M12 4L2 9l10 5 10-5zM6 11.500V17c3 2.500 9 2.500 12 0v-5.500", pausa: "M8 5v14M16 5v14", tocar: "M7 4.500l12 7.500-12 7.500z", escudo: "M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4",
  casa: "M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z", livro: "M3 5.500C5 4 8.500 4 12 6c3.500-2 7-2 9-.5V19c-2-1.500-5.500-1.500-9 .5-3.500-2-7-2-9-.5zM12 6v13.500",
  lupa: "M17.500 11a6.500 6.500 0 1 1-13 0 6.500 6.500 0 0 1 13 0zM16 16l5 5", harpa: "M6 21V7c0-3 2-4 4-4 4 0 5 5 9 4-1 6-6 11-11 14zM6 21h6M9.500 6v11.500M13 7.500v7.500", bandeira: "M5 21V4M5 4h11l-2 4 2 4H5",
  menu: "M4 6h16M4 12h16M4 18h16", baixar: "M12 3v12M7 11l5 5 5-5M5 20h14", esq: "M15 5l-7 7 7 7", dir: "M9 5l7 7-7 7", colunas: "M4 4h7v16H4zM13 4h7v16h-7z",
  estrela: "M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z", lapis: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3", relogio: "M12 7v5l3.500 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
  engre: "M4 7h10M18 7h2M4 17h2M10 17h10M16 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z", letras: "M4 19L9 5l5 14M6 14h6M17 19V9M14.500 9h5", enviar: "M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2", pessoa: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.500-6 8-6s8 2 8 6"
};
export const Ic = ({ n, cheio = false }) => <svg viewBox="0 0 24 24" aria-hidden="true" style={cheio ? { fill: "currentColor" } : undefined}><path d={P[n]} /></svg>;
export const Carregando = ({ t = "Abrindo a Bíblia…" }) => <div className="carregando">{t}</div>;
export function useBiblia(id) {          // {bib, erro}
  const [s, set] = useState({});
  useEffect(() => { let vivo = true; getBiblia(id).then(bib => vivo && set({ id, bib })).catch(() => vivo && set({ id, erro: true })); return () => { vivo = false; }; }, [id]);
  return s.id === id ? s : {};
}
// Página do projeto (pessoal e gratuito), separada da página comercial
export const PAGINA = "https://roberiobc.github.io/raizes-biblicas/";
export const Convite = () => <a className="convite" href={PAGINA}><b className="rbc-tag">RBC</b><span><b>Raízes Bíblicas Cristãs</b><small>Conheça a página deste projeto gratuito</small></span><Ic n="dir" /></a>;
export const CORES = [["amarelo", "Amarelo"], ["verde", "Verde"], ["azul", "Azul"], ["rosa", "Rosa"], ["laranja", "Laranja"]];
export const Vazio = ({ children }) => <div className="vazio">{children}</div>;
export const quando = t => new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
export const fmt = n => Number(n).toLocaleString("pt-BR");
