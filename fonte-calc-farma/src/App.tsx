import { Bookmark, Calculator, Download, History, PanelLeftClose, PanelLeftOpen, Settings2 } from "lucide-react";
import { AnimatePresence, domAnimation, LazyMotion, m, MotionConfig } from "motion/react";
import { lazy, Suspense, useEffect, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { useLoja, type Tela } from "./loja";
import Calcular from "./telas/Calcular";
import { Button, cn } from "./ui/base";

const B = import.meta.env.BASE_URL;
const Historico = lazy(() => import("./telas/Historico")), Produtos = lazy(() => import("./telas/Produtos")), Mais = lazy(() => import("./telas/Mais"));
const NAV: { t: Tela; n: string; i: typeof History }[] = [{ t: "calcular", n: "Calcular", i: Calculator }, { t: "historico", n: "Histórico", i: History }, { t: "produtos", n: "Produtos", i: Bookmark }, { t: "mais", n: "Ajustes", i: Settings2 }];

function useLargo(q: string) { const [v, set] = useState(() => matchMedia(q).matches); useEffect(() => { const x = matchMedia(q), f = () => set(x.matches); x.addEventListener("change", f); return () => x.removeEventListener("change", f); }, [q]); return v; }

export default function App() {
  const { tela, ir, tema, menu, porMenu, aviso, carregar } = useLoja();
  const largo = useLargo("(min-width: 1280px)");
  const [inst, setInst] = useState(() => !!window.RBCInstalar && !window.RBCInstalar.instalado());
  const { needRefresh: [nova, setNova], updateServiceWorker } = useRegisterSW();
  useEffect(() => { carregar(); const f = () => setInst(false); addEventListener("appinstalled", f); return () => removeEventListener("appinstalled", f); }, []);
  useEffect(() => { const q = matchMedia("(prefers-color-scheme: dark)"), f = () => document.documentElement.classList.toggle("escuro", tema === "escuro" || (tema === "sistema" && q.matches)); f(); q.addEventListener("change", f); return () => q.removeEventListener("change", f); }, [tema]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const s = useLoja.getState();
      if (e.altKey && /^[1-4]$/.test(e.key)) { e.preventDefault(); s.ir(NAV[+e.key - 1].t); }
      else if (e.altKey && e.key.toLowerCase() === "n") { e.preventDefault(); s.limpar(); s.ir("calcular"); }
      else if (e.ctrlKey && e.key === "Enter" && s.tela === "calcular") { e.preventDefault(); s.salvar(); }
    };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, []);

  return <LazyMotion features={domAnimation} strict><MotionConfig reducedMotion="user">
    <div className="min-h-dvh md:grid md:grid-cols-[auto_minmax(0,1fr)]">
      <nav aria-label="Principal" className={cn("fixed inset-x-0 bottom-0 z-30 border-t border-linha bg-cartao pb-[env(safe-area-inset-bottom)] md:sticky md:top-0 md:h-dvh md:border-r md:border-t-0 md:pb-4 md:pl-[env(safe-area-inset-left)]", menu ? "md:w-24 lg:w-60" : "md:w-24")}>
        <div className="hidden min-h-16 items-center justify-center px-3 md:flex">
          <span className="rounded-lg dark:bg-white dark:px-2 dark:py-1"><img src={B + "marca.png"} alt="RBC" width={72} height={27} className="h-auto w-16" /></span>
        </div>
        <ul className="grid grid-cols-4 md:grid-cols-1 md:gap-1 md:px-2">{NAV.map(({ t, n, i: I }) => { const on = tela === t; return <li key={t}><button type="button" aria-current={on ? "page" : undefined} onClick={() => ir(t)} className={cn("grid min-h-16 w-full place-content-center justify-items-center gap-1 rounded-xl text-[.82rem] font-bold", on ? "text-azul md:bg-azulclaro" : "text-suave hover:text-tinta", menu && "lg:flex lg:min-h-12 lg:items-center lg:justify-start lg:gap-3 lg:px-4 lg:text-base")}><I size={23} strokeWidth={on ? 2.6 : 2} aria-hidden="true" />{n}</button></li>; })}</ul>
        <div className="absolute inset-x-2 bottom-3 hidden lg:block"><Button tipo="limpo" tam="sm" className="w-full" onClick={() => porMenu(!menu)} aria-expanded={menu} aria-label={menu ? "Recolher o menu" : "Expandir o menu"}>{menu ? <><PanelLeftClose size={20} /> Recolher</> : <PanelLeftOpen size={20} />}</Button></div>
      </nav>

      <div className="min-w-0 pb-[calc(9.5rem+env(safe-area-inset-bottom))] md:pb-8">
        <header className="sticky top-0 z-20 border-b border-linha bg-cartao pt-[env(safe-area-inset-top)]">
          <div className="flex min-h-16 items-center justify-between gap-3 px-4 md:px-6">
            <div className="flex items-center gap-2.5"><img src={B + "icon-192.png"} alt="" width={36} height={36} className="rounded-lg md:hidden" /><p className="text-lg font-extrabold leading-tight">RBC_Calc Farma</p></div>
            {inst && <Button tipo="ouro" tam="sm" data-baixar="" onClick={() => window.RBCInstalar!.instalar()} aria-label={window.RBCInstalar!.rotulo}><Download size={18} /> <span>Baixar<span className="max-[400px]:hidden"> o app</span></span></Button>}
          </div></header>
        <main className={cn("p-4 md:p-6", largo && tela === "calcular" && "grid grid-cols-[minmax(0,1fr)_20rem] items-start gap-6")}>
          <div className="@container min-w-0"><div className="mx-auto max-w-6xl">
            <Suspense fallback={<p className="p-6 text-suave">Abrindo…</p>}>
              {tela === "calcular" ? <Calcular /> : tela === "historico" ? <Historico /> : tela === "produtos" ? <Produtos /> : <Mais />}
            </Suspense></div></div>
          {largo && tela === "calcular" && <aside className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto"><Suspense><Historico lateral /></Suspense></aside>}
        </main>
      </div>
    </div>
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-[calc(9rem+env(safe-area-inset-bottom))] z-50 grid justify-items-center md:bottom-8">
      <AnimatePresence>{aviso && <m.p key={aviso} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-full bg-tinta px-5 py-3 font-bold text-fundo shadow-lg">{aviso}</m.p>}</AnimatePresence></div>
    {nova && <div role="alert" className="fixed inset-x-3 top-[calc(4.5rem+env(safe-area-inset-top))] z-50 mx-auto flex max-w-md flex-wrap items-center justify-between gap-2 rounded-2xl border border-azul bg-cartao p-3 shadow-xl"><p className="font-bold">Há uma versão nova</p><div className="flex gap-1"><Button tam="sm" tipo="limpo" onClick={() => setNova(false)}>Depois</Button><Button tam="sm" tipo="ouro" onClick={() => updateServiceWorker(true)}>Atualizar</Button></div></div>}
  </MotionConfig></LazyMotion>;
}
