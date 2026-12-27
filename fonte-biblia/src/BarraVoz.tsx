import { useEffect } from "react";
import { alternarPausa, parar, pular, useVoz, velocidade, VELOCIDADES, voz } from "./voz";
import { prefs, salvarPrefs } from "./estado.js";
import { Ic } from "./comum.jsx";
const P = prefs as unknown as { vozVel?: number };
export default function BarraVoz() {
  const v = useVoz();
  useEffect(() => { if (P.vozVel) voz.vel = P.vozVel; return () => parar(); }, []);
  useEffect(() => { document.body.classList.toggle("com-voz", v.ligada); }, [v.ligada]);
  if (!v.ligada) return null;
  return <div className="barra-voz" role="region" aria-label="Leitura em voz alta"><span className="bv-t"><b>{v.titulo}</b><small>Versículo {v.fila[v.i]?.id.split(".")[2]}{v.pausada ? " · pausado" : ""}</small></span>
    <button aria-label="Versículo anterior" disabled={v.i === 0} onClick={() => pular(-1)}><Ic n="esq" /></button><button className="bv-p" aria-label={v.pausada ? "Continuar" : "Pausar"} onClick={alternarPausa}><Ic n={v.pausada ? "tocar" : "pausa"} /></button><button aria-label="Próximo versículo" disabled={v.i >= v.fila.length - 1} onClick={() => pular(1)}><Ic n="dir" /></button>
    <select aria-label="Velocidade da leitura" value={v.vel} onChange={e => { P.vozVel = +e.target.value; salvarPrefs(); velocidade(+e.target.value); }}>{VELOCIDADES.map(x => <option key={x} value={x}>{String(x).replace(".", ",")}×</option>)}</select><button aria-label="Parar a leitura" onClick={parar}>✕</button></div>;
}
