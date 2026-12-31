import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AnimatePresence, m } from "motion/react";
import { X, type LucideIcon } from "lucide-react";
import { liveQuery } from "dexie";
import { fecharAviso, useLoja } from "./loja";
import { TOQUE, usePuxar } from "./toque";

export function useVivo<T>(consulta: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const [v, set] = useState<T>();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const s = liveQuery(consulta).subscribe({ next: set, error: console.error }); return () => s.unsubscribe(); }, deps);
  return v;
}
type BProps = ButtonHTMLAttributes<HTMLButtonElement> & { tipo?: "principal" | "comum" | "perigo" | "verde"; icone?: LucideIcon };
const TIPOS = {
  principal: "bg-[#2563EB] text-white hover:bg-[#1D4ED8]",
  verde: "bg-verde text-[#04251B] hover:brightness-95",
  comum: "bg-painel text-tinta border border-linha hover:bg-campo",
  perigo: "bg-painel text-perigo border border-linha hover:bg-campo",
};
export const Botao = ({ tipo = "comum", icone: I, className = "", children, ...p }: BProps) => (
  <button type="button" {...p} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold transition active:scale-[.98] ${TIPOS[tipo]} ${className}`}>{I && <I size={18} aria-hidden className="shrink-0" />}{children}</button>
);
export const Icone = ({ nome, icone: I, ativo, className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { nome: string; icone: LucideIcon; ativo?: boolean }) => (
  <button type="button" title={nome} aria-label={nome} aria-pressed={ativo} {...p} className={`grid size-11 shrink-0 place-items-center rounded-xl transition hover:bg-campo active:scale-95 ${ativo ? "bg-[#2563EB]! text-white" : "text-tinta"} ${className}`}><I size={20} aria-hidden /></button>
);

export function Janela({ titulo, fechar, children, rodape, largura = 520 }: { titulo: string; fechar: () => void; children: ReactNode; rodape?: ReactNode; largura?: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  const puxar = usePuxar(ref, fechar);
  return (
    <dialog ref={ref} className="janela" style={{ "--largura": largura + "px" } as React.CSSProperties} aria-label={titulo} onCancel={e => { e.preventDefault(); fechar(); }} onPointerDown={e => { if (e.target === ref.current) fechar(); }}>
      <header {...(TOQUE ? puxar : {})} className="folha-topo flex items-center gap-2 border-b border-linha py-2 pl-5 pr-2"><h2 className="min-w-0 flex-1 truncate font-titulo text-lg font-bold">{titulo}</h2><Icone nome="Fechar" icone={X} onClick={fechar} /></header>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      {rodape && <footer className="flex flex-wrap justify-end gap-2 border-t border-linha p-4">{rodape}</footer>}
    </dialog>
  );
}
export function Pergunta({ titulo, texto, acao, perigo, inicial, fechar, confirmar }: { titulo: string; texto?: string; acao: string; perigo?: boolean; inicial?: string; fechar: () => void; confirmar: (v: string) => void }) {
  const [v, set] = useState(inicial ?? "");
  const comCampo = inicial !== undefined, ok = () => { if (comCampo && !v.trim()) return; confirmar(v.trim()); fechar(); };
  return (
    <Janela titulo={titulo} fechar={fechar} largura={420} rodape={<><Botao onClick={fechar}>Cancelar</Botao><Botao tipo={perigo ? "perigo" : "principal"} onClick={ok}>{acao}</Botao></>}>
      {texto && <p className="text-suave">{texto}</p>}
      {comCampo && <input autoFocus aria-label={titulo} className={CAMPO} value={v} maxLength={200} onFocus={e => e.target.select()} onChange={e => set(e.target.value)} onKeyDown={e => e.key === "Enter" && ok()} />}
    </Janela>
  );
}
export const CAMPO = "w-full min-h-11 rounded-xl border border-linha bg-campo px-3 py-2 text-tinta placeholder:text-suave";

export function Avisos({ painel }: { painel?: boolean }) {
  const avisos = useLoja(s => s.avisos);
  return (
    <div className={`pointer-events-none fixed inset-x-0 z-50 flex flex-col items-center gap-2 px-3 ${painel ? "bottom-[max(20px,env(safe-area-inset-bottom))]" : "top-[76px]"}`} role="status" aria-live="polite">
      <AnimatePresence>
        {avisos.map(a => (
          <m.div key={a.id} initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl px-4 py-2 text-[15px] shadow-xl ${a.erro ? "bg-[#991B1B] text-white" : "bg-[#0F172A] text-white dark:bg-[#E8EDF7] dark:text-[#0B1120]"}`}>
            <span className="py-1">{a.texto}</span>
            {a.acao && <button className="min-h-11 shrink-0 rounded-lg px-3 font-bold underline underline-offset-4" onClick={() => { a.acao!.fazer(); fecharAviso(a.id); }}>{a.acao.nome}</button>}
          </m.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
