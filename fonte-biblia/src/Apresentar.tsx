// Modo apresentação para cultos: tela cheia, um versículo ou uma estrofe por vez. Setas, espaço, toque e deslize.
import { useEffect, useRef, useState } from "react";
import { refTxt, sigla, versaoInfo } from "./biblia.js";
import { getCap } from "./online";
import { getHarpa, hino } from "./harpa.js";
import { Carregando, Vazio } from "./comum.jsx";
import type { HinoMeu } from "./tipos";
interface Slide { rot: string; linhas: string[] }
interface Op { tipo: "b" | "h"; b: number; c: number; v?: number; ver: string; n: number }
export function slidesHino(h: HinoMeu): Slide[] {
  const coro = h.r && h.r.length ? { rot: "Coro", linhas: h.r } : null;
  return (h.e || []).flatMap((e, i) => { const s = [{ rot: `${i + 1}ª estrofe`, linhas: e }]; return coro ? [...s, coro] : s; }).concat(!h.e?.length && coro ? [coro] : []);
}
const TAMANHOS = [.6, .8, 1, 1.25, 1.55];
export default function Apresentar({ op }: { op: Op }) {
  const [s, set] = useState<{ titulo: string; cred: string; l: Slide[] } | null | false>(null), [i, setI] = useState(0), [z, setZ] = useState(2), caixa = useRef<HTMLDivElement>(null), x0 = useRef(0), arrastou = useRef(false);
  useEffect(() => {
    (async () => {
      if (op.tipo === "h") { await getHarpa(); const h = hino(op.n) as HinoMeu & { t: string; meu?: boolean }; set({ titulo: `Harpa Cristã ${op.n} · ${h.t}`, cred: h.meu ? "Letra acrescentada neste aparelho" : `Letra em português: ${h.a}`, l: slidesHino(h) }); }
      else { const bib = await getCap(op.ver, op.b, op.c), l = (bib[op.b][op.c - 1] || []).map((t, k) => ({ rot: refTxt(op.b, op.c, k + 1), linhas: [t] })).filter(y => y.linhas[0]); set({ titulo: refTxt(op.b, op.c), cred: `${versaoInfo(op.ver).nome} (${sigla(op.ver)})` + (bib.cred ? ` · ${versaoInfo(op.ver).licenca.replace(", uso autorizado", "")} · API.Bible` : ""), l }); setI(Math.max(0, l.findIndex(y => y.rot === refTxt(op.b, op.c, op.v || 1)))); }
    })().catch(() => set(false));
    caixa.current?.focus();
  }, []);
  const n = s ? s.l.length : 0, vai = (d: number) => setI(k => Math.min(Math.max(k + d, 0), Math.max(n - 1, 0))), sair = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); history.back(); };
  useEffect(() => {
    const t = (e: KeyboardEvent) => {
      if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key) || (e.key === " " && (e.target as HTMLElement).tagName !== "BUTTON")) { e.preventDefault(); vai(1); }
      else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); vai(-1); }
      else if (e.key === "Escape" && !document.fullscreenElement) sair();
      else if (e.key === "+" || e.key === "=") setZ(k => Math.min(k + 1, 4)); else if (e.key === "-") setZ(k => Math.max(k - 1, 0));
    };
    addEventListener("keydown", t); return () => removeEventListener("keydown", t);
  }, [n]);
  useEffect(() => {        // mantém a tela acesa durante o culto
    let trava: WakeLockSentinel | null = null, vivo = true;
    const pedir = () => { if (!document.hidden) navigator.wakeLock?.request("screen").then(w => { if (vivo) trava = w; else w.release(); }).catch(() => {}); };
    pedir(); document.addEventListener("visibilitychange", pedir); return () => { vivo = false; document.removeEventListener("visibilitychange", pedir); trava?.release().catch(() => {}); };
  }, []);
  const at = s ? s.l[i] : null, letras = at ? Math.max(at.linhas.join(" ").length, at.linhas.length * 34) : 0, base = letras < 90 ? 8 : letras < 170 ? 6.6 : letras < 300 ? 5.2 : letras < 480 ? 4.2 : 3.4;
  return <div className="apres" ref={caixa} tabIndex={-1} role="region" aria-label="Modo apresentação" onTouchStart={e => { x0.current = e.touches[0].clientX; arrastou.current = false; }} onTouchEnd={e => { const d = e.changedTouches[0].clientX - x0.current; if (Math.abs(d) > 60) { arrastou.current = true; vai(d < 0 ? 1 : -1); } }}>
    <div className="ap-topo"><span>{s ? s.titulo : ""}</span><button aria-label="Diminuir letra" disabled={z === 0} onClick={() => setZ(z - 1)}>A−</button><button aria-label="Aumentar letra" disabled={z === 4} onClick={() => setZ(z + 1)}>A+</button>
      {document.fullscreenEnabled && <button onClick={() => { if (document.fullscreenElement) document.exitFullscreen(); else caixa.current?.requestFullscreen().catch(() => {}); }}>Tela cheia</button>}<button onClick={sair}>Sair</button></div>
    <div className="ap-meio" onClick={e => { if (arrastou.current) { arrastou.current = false; return; } vai(e.clientX < innerWidth / 3 ? -1 : 1); }}>
      {s === null ? <Carregando t="Preparando…" /> : s === false ? <Vazio>Conteúdo não baixado. Conecte-se à internet e tente de novo.</Vazio> : !at ? <Vazio>Este hino ainda não tem letra disponível.</Vazio>
        : <div className="ap-txt" aria-live="polite" style={{ "--t": base * TAMANHOS[z] } as React.CSSProperties}>{at.linhas.map((l, k) => <p key={k}>{l}</p>)}<small>{at.rot}</small></div>}</div>
    <div className="ap-pe"><button disabled={i === 0} onClick={() => vai(-1)}>← Anterior</button><span>{n ? `${i + 1} de ${n}` : ""}<small>{s ? s.cred : ""}</small></span><button disabled={i >= n - 1} onClick={() => vai(1)}>Próximo →</button></div></div>;
}
