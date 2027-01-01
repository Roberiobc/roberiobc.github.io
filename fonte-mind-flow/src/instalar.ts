// Botão BAIXAR APP: abre a instalação do navegador quando ela existe; nos demais casos, mostra o passo certo para o aparelho.
import { create } from "zustand";
const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
const ios = /iPhone|iPad|iPod/.test(ua) || (typeof navigator !== "undefined" && navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const embutido = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/.test(ua) || (ios && !/Safari\//.test(ua));
type Convite = Event & { prompt(): Promise<unknown>; userChoice: Promise<{ outcome: string }> };
export interface Guia { titulo: string; nota?: string; passos: string[]; copiar?: boolean; acao?: boolean }

const jaInstalado = () => matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;
export const useInstalar = create<{ instalado: boolean; guia: Guia | null }>(() => ({ instalado: typeof matchMedia !== "undefined" && jaInstalado(), guia: null }));
// Lido na carga do módulo: o Painel limpa o endereço logo depois.
const pediu = typeof location !== "undefined" && new URLSearchParams(location.search).has("instalar");
let convite: Convite | null = null, chegou: (() => void) | null = null;

// Contador da página RBC: soma 1 por aparelho na instalação. Não envia nenhum dado do usuário nem dos mapas.
function contar() {
  if (location.hostname !== "roberiobc.github.io") return;
  try {
    if (localStorage.getItem("rbc-inst-mind-flow-pro")) return;
    fetch("https://abacus.jasoncameron.dev/hit/roberiobc-github-io/mind-flow-pro", { cache: "no-store" }).then(r => { if (r.ok) localStorage.setItem("rbc-inst-mind-flow-pro", "1"); }).catch(() => {});
  } catch { /* sem armazenamento */ }
}
export function prepararInstalacao() {
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); convite = e as Convite; chegou?.(); });
  addEventListener("appinstalled", () => { convite = null; contar(); useInstalar.setState({ instalado: true, guia: { titulo: "App instalado", passos: ["Procure o ícone do Mind Flow Pro na tela inicial ou na lista de aplicativos."] } }); });
  if (jaInstalado()) contar();
  // Veio do "Baixar grátis" da página: o navegador só abre a instalação depois de um clique, então mostra o convite antes.
  if (pediu && !jaInstalado()) setTimeout(() => useInstalar.setState({ guia: ios || embutido ? guia() : { titulo: "Instalar o Mind Flow Pro", nota: document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content, passos: [], acao: true } }), 600);
}

function guia(): Guia {
  if (embutido) return { titulo: "Abra no navegador", nota: "Dentro deste aplicativo a instalação não funciona.", passos: [`Toque no menu e escolha “Abrir no ${ios ? "Safari" : "Chrome"}”.`, "Lá, toque de novo em Baixar app."], copiar: true };
  if (ios) return {
    titulo: "Instalar no iPhone ou iPad", nota: "A Apple não permite que um site instale sozinho. São três toques:",
    passos: [/EdgiOS|FxiOS/.test(ua) ? "Toque no menu ☰ e em Compartilhar." : /CriOS/.test(ua) ? "Toque em Compartilhar, na barra do endereço." : "Toque em Compartilhar (quadrado com seta para cima). Se não aparecer, toque antes em •••.", "Role a lista e toque em “Adicionar à Tela de Início”.", "Toque em Adicionar."],
  };
  if (/Android/.test(ua)) return { titulo: "Instalar pelo menu", nota: "Este navegador não abriu a instalação automática. Se o app já está instalado, abra pelo ícone.", passos: ["Abra o menu do navegador (⋮ ou ☰).", "Escolha “Instalar app” ou “Adicionar à tela inicial”.", "Confirme."] };
  if (/Macintosh/.test(ua) && !/Chrome|Edg\/|Firefox/.test(ua)) return { titulo: "Instalar no Mac", passos: ["No menu do Safari, abra Arquivo.", "Escolha “Adicionar ao Dock”."] };
  if (/Firefox\//.test(ua)) return { titulo: "Use o Chrome ou o Edge", nota: "O Firefox no computador nem sempre instala sites como aplicativo.", passos: ["Copie o link.", "Abra no Chrome ou no Edge e clique em Baixar app."], copiar: true };
  return { titulo: "Instalar no computador", nota: "Se o app já está instalado, abra pelo menu Iniciar.", passos: ["Clique no ícone de instalar, no fim da barra de endereço, ou abra o menu do navegador.", "Confirme a instalação."] };
}
export async function instalar() {
  if (!convite && !ios && !embutido && "onbeforeinstallprompt" in window) await new Promise<void>(ok => { chegou = ok; setTimeout(ok, 2000); });
  chegou = null;
  if (convite) { const c = convite; convite = null; try { await c.prompt(); return; } catch { /* cai no guia */ } }
  useInstalar.setState({ guia: guia() });
}
