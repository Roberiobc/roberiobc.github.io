// Navegação entre telas, painel inferior e avisos. O botão Voltar do celular fecha o painel ou volta à tela anterior.
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { prefs, salvarPrefs } from "./estado.js";
export const ui = { vista: "inicio", op: {}, painel: null, aviso: "", novaVersao: false, seq: 0 };
const ouv = new Set(); let n = 0;
const emitir = () => { n++; ouv.forEach(f => f()); };
export const useUI = () => (useSyncExternalStore(f => (ouv.add(f), () => ouv.delete(f)), () => n), ui);
let foco = null, depois = null;
export function ir(vista, op = {}) {
  const st = { vista, op };
  if (ui.painel) { ui.painel = null; history.replaceState(st, "", "#" + vista); }
  else if (vista !== ui.vista || JSON.stringify(op) !== JSON.stringify(ui.op)) history.pushState(st, "", "#" + vista);
  ui.vista = vista; ui.op = op; ui.seq++; emitir();
  if (!op.v) window.scrollTo(0, 0);
}
export function lerEm(b, c, v) { prefs.b = b; prefs.c = c; salvarPrefs(); ir("ler", v ? { b, c, v, t: Date.now() } : { b, c }); }
export function iniciarNav(vista, op) {
  ui.vista = vista; ui.op = op || {}; history.replaceState({ vista, op: ui.op }, "", "#" + vista); emitir();
}
export function abrirPainel(titulo, corpo, largo) {        // corpo: elemento React ou texto HTML (usado pela conta)
  if (!ui.painel) { foco = document.activeElement; history.pushState({ vista: ui.vista, op: ui.op, painel: 1 }, ""); }
  flushSync(() => { ui.painel = { titulo, corpo, largo, k: Date.now() + Math.random() }; emitir(); });
}
export function fecharPainel(fn) { if (!ui.painel) { fn && fn(); return; } depois = fn || null; history.back(); }
addEventListener("popstate", e => {
  const tinha = !!ui.painel, s = e.state; ui.painel = null;
  if (!tinha && s && s.vista) {
    ui.vista = s.vista; ui.op = s.op || {}; ui.seq++;
    if (s.vista === "ler" && s.op && s.op.c) { prefs.b = s.op.b; prefs.c = s.op.c; salvarPrefs(); }
  }
  emitir();
  if (tinha && foco) { try { foco.focus({ preventScroll: true }); } catch (_) {} }
  if (depois) { const f = depois; depois = null; f(); }
});
let tA;
export function aviso(msg, ms = 2800) { ui.aviso = msg; emitir(); clearTimeout(tA); tA = setTimeout(() => { ui.aviso = ""; emitir(); }, ms); }
export function avisarMedalhas(l) { if (l && l.length) aviso("🏅 Nova medalha: " + l.map(m => m.n).join(", "), 4200); }
export function marcarNovaVersao() { ui.novaVersao = true; emitir(); }
export async function copiar(t, ok = "Copiado") { try { await navigator.clipboard.writeText(t); aviso(ok); } catch (_) { aviso("Não foi possível copiar"); } }
// Todo compartilhamento leva o link de download: /biblia/ abre o app já na tela de instalação.
export const LINK_APP = "https://roberiobc.github.io/biblia";
export const comConvite = texto => `${texto}\n\n📖 Baixe grátis a RBC_Bíblia de Estudo:\n${LINK_APP}`;
export async function compartilhar(titulo, texto) {
  texto = comConvite(texto);
  if (navigator.share) { try { await navigator.share({ title: titulo, text: texto }); } catch (_) {} } else copiar(texto, "Copiado para você colar onde quiser");
}
