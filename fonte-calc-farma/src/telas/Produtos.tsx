import { Bookmark, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { Icone } from "../Icone";
import { useLoja } from "../loja";
import { FORMAS } from "../nucleo";
import { Button, Input } from "../ui/base";

const limpo = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export default function Produtos() {
  const lista = useLoja(s => s.produtos), usar = useLoja(s => s.usarProduto), apagar = useLoja(s => s.apagarProduto), ir = useLoja(s => s.ir), [q, setQ] = useState("");
  const vis = lista.filter(p => limpo(q).split(/\s+/).every(t => limpo(p.nome).includes(t)));
  return <section className="mx-auto grid max-w-3xl content-start gap-3" aria-label="Meus produtos">
    <h1 className="flex min-h-11 items-center text-xl font-extrabold">Meus produtos</h1>
    {lista.length ? <><div className="relative"><Search size={20} className="absolute left-3.5 top-3.5 text-suave" aria-hidden="true" /><Input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar pelo nome" aria-label="Buscar produto" className="bg-cartao pl-11" /></div>
      <ul className="grid gap-2">{vis.map(p => <li key={p.id} className="flex items-center rounded-2xl border border-linha bg-cartao"><button type="button" onClick={() => usar(p)} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3.5 text-left hover:bg-campo"><Icone forma={p.forma} className="shrink-0 text-azul" /><span className="grid min-w-0"><b className="truncate">{p.nome}</b><span className="text-[.95rem] text-suave">{[FORMAS[p.forma].nome, p.emb && `${FORMAS[p.forma].emb[0]} com ${p.emb}${FORMAS[p.forma].liquido ? " mL" : ""}`, p.gotasMl && `${p.gotasMl} gotas por mL`, p.validade && `${p.validade} dias aberto`].filter(Boolean).join(", ")}</span></span></button>
        <Button tam="icone" tipo="limpo" className="mr-1 shrink-0" aria-label={`Apagar ${p.nome}`} onClick={() => apagar(p.id)}><Trash2 size={18} /></Button></li>)}</ul>
      {!vis.length && <p className="text-suave">Nenhum produto com esse nome.</p>}</>
      : <div className="grid justify-items-start gap-2 rounded-2xl border border-dashed border-borda p-5"><Bookmark className="text-azul" aria-hidden="true" /><p className="font-bold">Guarde os produtos que mais saem</p><p className="text-suave">O tamanho da embalagem e as gotas por mL ficam prontos para o próximo atendimento.</p><Button tipo="azul" tam="sm" className="mt-1" onClick={() => ir("calcular")}>Ir para a calculadora</Button></div>}
  </section>;
}
