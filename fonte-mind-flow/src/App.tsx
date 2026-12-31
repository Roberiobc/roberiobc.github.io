import { Suspense, lazy, useEffect, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { WifiOff } from "lucide-react";
import Painel from "./Painel";
import { JanelaInstalar } from "./Dialogos";
import { abrir, avisar, falhou, fechar, salvarAgora, useLoja } from "./loja";
import { Avisos } from "./ui";

const Editor = lazy(() => import("./Editor"));
const idDaRota = () => /^#\/m\/([\w-]+)$/.exec(location.hash)?.[1] ?? null;

export default function App() {
  const [rota, setRota] = useState(idDaRota), mapa = useLoja(s => s.mapa), tema = useLoja(s => s.tema), [on, setOn] = useState(navigator.onLine);
  const { needRefresh: [temNova], updateServiceWorker } = useRegisterSW({ onRegisteredSW: (_, r) => { if (r) setInterval(() => navigator.onLine && r.update().catch(() => {}), 3_600_000); }, onOfflineReady: () => avisar("Pronto para usar sem internet.") });
  useEffect(() => { document.documentElement.dataset.tema = tema; document.querySelector('meta[name="theme-color"]')?.setAttribute("content", tema === "escuro" ? "#0B1120" : "#F8FAFC"); }, [tema]);
  useEffect(() => {
    const r = () => setRota(idDaRota()), c = () => setOn(navigator.onLine);
    addEventListener("hashchange", r); addEventListener("online", c); addEventListener("offline", c);
    return () => { removeEventListener("hashchange", r); removeEventListener("online", c); removeEventListener("offline", c); };
  }, []);
  useEffect(() => {
    let vivo = true;
    (async () => {
      await fechar();
      if (!rota || !vivo) return;
      try { if (!await abrir(rota)) { avisar("Este mapa não está neste aparelho.", { erro: true }); location.hash = "#/"; } } catch (e) { falhou(e); location.hash = "#/"; }
    })();
    return () => { vivo = false; };
  }, [rota]);
  useEffect(() => { if (temNova) avisar("Há uma versão nova do app.", { acao: { nome: "Atualizar", fazer: () => void salvarAgora().then(() => updateServiceWorker(true)) } }); }, [temNova, rota, updateServiceWorker]);
  return (
    <LazyMotion features={domAnimation}><MotionConfig reducedMotion="user">
      {rota ? mapa?.id === rota ? <Suspense fallback={null}><Editor key={rota} sair={() => { location.hash = "#/"; }} /></Suspense> : <p className="grid h-dvh place-items-center text-suave">Abrindo o mapa…</p> : <Painel abrir={id => { location.hash = "#/m/" + id; }} />}
      {!on && <p className="pointer-events-none fixed left-1/2 top-[68px] z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#0F172A] px-3 py-1 text-sm text-white shadow-lg" role="status"><WifiOff size={14} />Sem internet. Tudo continua salvando.</p>}
      <Avisos painel={!rota} /><JanelaInstalar />
    </MotionConfig></LazyMotion>
  );
}
