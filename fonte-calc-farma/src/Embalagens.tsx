import { AnimatePresence, m } from "motion/react";
import { num, type Resultado } from "./nucleo";

const MAX = 8;
/** Desenho das embalagens: o dourado é o que o paciente usa, o vazio é o que sobra. */
export function Embalagens({ r }: { r: Resultado }) {
  if (!r.niveis.length) return null;
  const caixa = r.forma === "cp" || r.forma === "sup" || r.forma === "inj", vis = r.niveis.slice(0, MAX), resto = r.niveis.length - vis.length;
  const pontos = caixa && r.tamanho && r.tamanho.lte(30) && r.tamanho.isInteger() && vis.length <= 4 ? r.tamanho.toNumber() : 0;
  return <div className="flex flex-wrap items-end gap-3" role="img" aria-label={r.modo === "levar" ? `Uso da última embalagem: ${num(r.niveis[r.niveis.length - 1] * 100, 0)}%` : `${r.niveis.length} embalagens`}>
    <AnimatePresence mode="popLayout">
      {vis.map((n, i) => <m.div key={`${r.forma}${pontos}-${i}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: .9 }} transition={{ delay: i * .04, duration: .25 }}>
        {pontos ? <Cartela n={pontos} usados={n * pontos} /> : caixa ? <div className="relative h-14 w-12 overflow-hidden rounded-lg border-2 border-white/70"><Nivel n={n} /></div>
          : <div className="grid justify-items-center"><div className="h-2.5 w-5 rounded-t bg-white/70" /><div className="relative h-16 w-11 overflow-hidden rounded-xl border-2 border-white/70"><Nivel n={n} /></div></div>}
      </m.div>)}
    </AnimatePresence>
    {resto > 0 && <span className="num self-center text-lg font-bold text-white">+{resto}</span>}
  </div>;
}
const Nivel = ({ n }: { n: number }) => <m.div className="absolute inset-x-0 bottom-0 h-full origin-bottom bg-ouro" initial={{ scaleY: 0 }} animate={{ scaleY: n }} transition={{ type: "spring", stiffness: 90, damping: 18 }} />;
function Cartela({ n, usados }: { n: number; usados: number }) {
  return <div className="grid gap-1 rounded-lg border-2 border-white/40 p-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(n, n > 12 ? 6 : 5)}, 10px)` }}>
    {Array.from({ length: n }, (_, i) => { const u = Math.max(0, Math.min(1, usados - i)); return <span key={i} className="size-2.5 rounded-full border border-white/70" style={u ? { background: `linear-gradient(90deg,var(--ouro) ${u * 100}%,transparent ${u * 100}%)`, borderColor: "var(--ouro)" } : undefined} />; })}
  </div>;
}
