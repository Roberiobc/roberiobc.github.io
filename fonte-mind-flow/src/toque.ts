// Tudo o que depende de dedo na tela: preferências, vibração, teclado virtual, botão voltar e gestos de arrastar para fechar.
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { create } from "zustand";

/** Verdadeiro quando o apontador principal é o dedo (celular e tablet). Notebook com tela de toque continua no modo mouse. */
export const TOQUE = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

interface Prefs { vibrar: boolean; aproximar: boolean; dica: boolean }
const lidas = (): Prefs => {
  const padrao = { vibrar: true, aproximar: true, dica: true };
  try { return { ...padrao, ...JSON.parse(localStorage.getItem("mfp-toque") ?? "{}") }; } catch { return padrao; }
};
export const usePrefs = create<Prefs>(lidas);
export function mudarPrefs(p: Partial<Prefs>) {
  usePrefs.setState(p);
  try { localStorage.setItem("mfp-toque", JSON.stringify(usePrefs.getState())); } catch { /* só não lembra */ }
}
/** Resposta física ao toque. O iPhone não oferece vibração para sites; lá, nada acontece. */
export function vibrar(ms = 10) { if (TOQUE && usePrefs.getState().vibrar) try { navigator.vibrate?.(ms); } catch { /* sem suporte */ } }

/** Altura, em pixels, que o teclado virtual cobre na parte de baixo da tela. */
export function useTeclado() {
  const [h, set] = useState(0);
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const medir = () => { const c = v.scale > 1.05 ? 0 : Math.round(innerHeight - v.height - v.offsetTop); set(c > 60 ? c : 0); };
    medir();
    v.addEventListener("resize", medir); v.addEventListener("scroll", medir);
    return () => { v.removeEventListener("resize", medir); v.removeEventListener("scroll", medir); };
  }, []);
  return h;
}

/** O botão voltar do Android fecha o que está aberto antes de sair do mapa. */
export function useVoltar(ativo: boolean, fechar: () => void) {
  const f = useRef(fechar);
  f.current = fechar;
  useEffect(() => {
    const CW = (window as any).CloseWatcher;
    if (!ativo || !CW || !TOQUE) return;
    const c = new CW();
    c.onclose = () => f.current();
    return () => { c.onclose = null; c.destroy(); };
  }, [ativo]);
}

/** Puxar o cabeçalho para baixo fecha a folha. Devolve os eventos para colocar no cabeçalho. */
export function usePuxar(folha: RefObject<HTMLElement | null>, fechar: () => void) {
  const g = useRef<{ y: number; t: number } | null>(null), dy = useRef(0);
  const soltar = () => {
    const el = folha.current, i = g.current;
    g.current = null;
    if (!el || !i) return;
    const rapido = dy.current > 30 && dy.current / Math.max(1, Date.now() - i.t) > 0.5;
    if (dy.current > 110 || rapido) { vibrar(); fechar(); }
    else { el.style.transition = "transform .2s"; el.style.transform = ""; }
    dy.current = 0;
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse" || (e.target as HTMLElement).closest("button")) return;
      g.current = { y: e.clientY, t: Date.now() };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const el = folha.current;
      if (!g.current || !el) return;
      dy.current = Math.max(0, e.clientY - g.current.y);
      el.style.transition = "none"; el.style.transform = `translateY(${dy.current}px)`;
    },
    onPointerUp: soltar, onPointerCancel: soltar,
  };
}

// ---------- voz ----------
const Voz = typeof window === "undefined" ? undefined : (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
export const TEM_VOZ = !!Voz;
/** Ouve uma fala curta em português. Usa o serviço de voz do navegador, que costuma precisar de internet. */
export function ouvir(ao: { texto: (t: string) => void; fim: (erro?: string) => void }): () => void {
  const v = new Voz();
  let erro: string | undefined;
  v.lang = "pt-BR"; v.interimResults = true; v.continuous = false;
  v.onresult = (e: any) => ao.texto(Array.from(e.results as ArrayLike<any>).map(r => r[0].transcript).join(" ").trim());
  v.onerror = (e: any) => {
    if (e.error === "aborted") return;
    erro = e.error === "not-allowed" || e.error === "service-not-allowed" ? "O microfone está bloqueado. Libere nas permissões do navegador." : e.error === "no-speech" ? "Não ouvi nada. Toque em Ditar e fale." : e.error === "network" ? "Ditar por voz precisa de internet neste navegador." : "Não consegui ouvir. Tente de novo ou use o microfone do teclado.";
  };
  v.onend = () => ao.fim(erro);
  v.start();
  return () => v.abort();
}
