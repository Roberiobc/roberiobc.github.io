import { Minus, Plus } from "lucide-react";
import { useId } from "react";
import { erro, ler, num, type CampoNum } from "./nucleo";
import { Button, cn, Input } from "./ui/base";
import { useLoja } from "./loja";

/** Campo numérico com menos/mais, atalhos de um toque e aviso de erro. */
export function Campo({ campo, rotulo, chips = [], dica, passo = 1, opcional, texto }: { campo: CampoNum; rotulo: string; chips?: string[]; dica?: string; passo?: number; opcional?: boolean; texto?: (v: string) => string }) {
  const id = useId(), v = useLoja(s => s.c[campo]), por = useLoja(s => s.por);
  const e = erro(campo, v), n = ler(v);
  const mudar = (x: string) => por({ [campo]: x });
  const andar = (d: number) => { const x = Math.max(0, (n?.toNumber() ?? 0) + d * passo); mudar(x ? num(x).replace(/\./g, "") : ""); };
  return <div className="grid gap-2">
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="font-bold leading-snug">{rotulo}{opcional && <span className="font-normal text-suave"> (opcional)</span>}</label>
      <div className="flex shrink-0 items-center rounded-xl border border-borda bg-campo has-[input[aria-invalid=true]]:border-erro has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-azul">
        <Button tam="icone" tipo="limpo" aria-label={`Diminuir: ${rotulo}`} disabled={!n} onClick={() => andar(-1)}><Minus size={19} /></Button>
        <Input id={id} value={v} onChange={x => mudar(x.target.value)} onFocus={x => x.target.select()} inputMode="decimal" enterKeyHint="next" autoComplete="off" placeholder="–" aria-invalid={!!e} aria-describedby={e || dica ? id + "d" : undefined}
          className="num min-h-11 w-16 border-0! bg-transparent px-0 text-center text-xl font-extrabold focus-visible:outline-none" />
        <Button tam="icone" tipo="limpo" aria-label={`Aumentar: ${rotulo}`} onClick={() => andar(1)}><Plus size={19} /></Button>
      </div>
    </div>
    {chips.length > 0 && <div className="flex flex-wrap gap-2" role="group" aria-label={`Atalhos: ${rotulo}`}>
      {chips.map(x => { const on = !!n && n.eq(ler(x)!); return <button key={x} type="button" aria-pressed={on} onClick={() => mudar(x)} className={cn("num min-h-11 min-w-12 rounded-full border px-3.5 font-bold transition-colors", on ? "border-azul bg-azul text-white dark:text-[#04163f]" : "border-linha bg-azulclaro text-azul hover:border-azul")}>{texto ? texto(x) : x}</button>; })}
    </div>}
    {(e || dica) && <p id={id + "d"} className={cn("text-[.92rem] leading-snug", e ? "font-bold text-erro" : "text-suave")}>{e ?? dica}</p>}
  </div>;
}
