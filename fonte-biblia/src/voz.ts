// Leitura em voz alta com a voz do próprio aparelho (Web Speech). Lê versículo por versículo.
import { useSyncExternalStore } from "react";
export interface Fala { id: string; t: string }
export const voz = { ligada: false, pausada: false, i: 0, fila: [] as Fala[], titulo: "", vel: 1, local: false };
const ouv = new Set<() => void>(); let n = 0, vez = 0, aoFim: (() => boolean) | null = null;
const emitir = () => { n++; ouv.forEach(f => f()); };
export const useVoz = () => (useSyncExternalStore(f => (ouv.add(f), () => { ouv.delete(f); }), () => n), voz);
export const temVoz = () => typeof speechSynthesis !== "undefined" && typeof SpeechSynthesisUtterance !== "undefined";
export const VELOCIDADES = [0.7, 0.85, 1, 1.2, 1.5];
const portugues = (local = voz.local) => { const l = speechSynthesis.getVoices().filter(v => /^pt/i.test(v.lang) && (!local || v.localService)); return l.find(v => /BR/i.test(v.lang)) || l[0]; };
if (temVoz()) speechSynthesis.getVoices();      // alguns navegadores só carregam a lista depois do primeiro pedido
function dizer() {
  const x = voz.fila[voz.i], eu = ++vez;
  if (!x) { if (aoFim && aoFim()) return; parar(); return; }
  const u = new SpeechSynthesisUtterance(x.t), v = portugues(); u.lang = "pt-BR"; if (v) u.voice = v; u.rate = voz.vel;
  u.onend = () => { if (eu === vez && voz.ligada && !voz.pausada) { voz.i++; dizer(); } };
  u.onerror = e => { if (eu === vez && e.error !== "interrupted" && e.error !== "canceled") parar(); };
  speechSynthesis.cancel(); speechSynthesis.speak(u); emitir();
}
// local: só usa voz instalada no aparelho, para o texto protegido não ser enviado ao fabricante do navegador
// fim: chamado no último item; devolve true se já começou outra fila (leitura contínua)
export function falar(titulo: string, fila: Fala[], i = 0, fim: (() => boolean) | null = null, local = false) {
  if (!temVoz() || !fila.length || (local && !portugues(true))) return false;
  Object.assign(voz, { local, titulo, fila, i, ligada: true, pausada: false }); aoFim = fim; dizer(); return true;
}
// pausar/continuar recomeça o versículo atual: a pausa nativa falha em vários Androids
export function alternarPausa() { voz.pausada = !voz.pausada; if (voz.pausada) { vez++; speechSynthesis.cancel(); emitir(); } else dizer(); }
export function pular(d: number) { voz.i = Math.min(Math.max(voz.i + d, 0), voz.fila.length - 1); voz.pausada = false; dizer(); }
export function velocidade(v: number) { voz.vel = v; if (voz.ligada && !voz.pausada) dizer(); else emitir(); }
export function parar() { vez++; aoFim = null; if (temVoz()) speechSynthesis.cancel(); Object.assign(voz, { ligada: false, pausada: false, fila: [], i: 0 }); emitir(); }
