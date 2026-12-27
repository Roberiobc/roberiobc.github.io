import { useEffect, useRef, useState } from "react";
import { est, anotar } from "./estado.js";
export default function Nota({ k, texto, simples, ver }) {
  const [t, set] = useState(est.notas[k] || ""), timer = useRef(), atual = useRef(t), mudou = useRef(false);
  const gravar = () => { if (mudou.current) { mudou.current = false; anotar(k, atual.current, ver); } };
  useEffect(() => () => { clearTimeout(timer.current); gravar(); }, []);
  return <>{texto && !simples && <blockquote className="cita">{texto}</blockquote>}
    <textarea className="minha-nota" value={t} placeholder="Escreva aqui seu estudo deste versículo. Salva sozinho neste aparelho." aria-label="Minha anotação" rows={simples ? 4 : 8}
      onChange={e => { set(e.target.value); atual.current = e.target.value; mudou.current = true; clearTimeout(timer.current); timer.current = setTimeout(gravar, 500); }} /></>;
}
