import { useEffect, useRef } from "react";
declare global { interface Window { RBCConvite?: { montar: () => void }; RBCInstalar?: { instalado: () => boolean; instalar: () => void; rotulo: string } } }

/** Cartão "Conheça mais trabalhos", compartilhado por todos os apps do site. */
export function Convite() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.RBCConvite) return window.RBCConvite.montar();
    if (document.getElementById("rbc-js")) return;
    const s = document.createElement("script"); s.id = "rbc-js"; s.src = "/rbc-convite.js"; document.head.appendChild(s);
  }, []);
  return <div ref={el} data-rbc-convite="" className="[&_.rbc-convite]:my-0! [&_.rbc-convite]:w-full! [&_.rbc-convite]:max-w-none!" />;
}
