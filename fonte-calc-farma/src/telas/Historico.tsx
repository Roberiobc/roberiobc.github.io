import { Download, History, Trash2 } from "lucide-react";
import { useState } from "react";
import { Icone } from "../Icone";
import { useLoja } from "../loja";
import { calcular, dataBR, FORMAS, hoje, num } from "../nucleo";
import { Button, Dialogo } from "../ui/base";

const quando = (t: number) => { const d = new Date(t), h = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); return hoje(d) === hoje() ? `Hoje, ${h}` : `${d.toLocaleDateString("pt-BR")}, ${h}`; };
// Texto que começa com = + - @ viraria fórmula no Excel: recebe um apóstrofo na frente.
const celula = (v: unknown) => { const s = String(v ?? ""); return `"${(/^[=+\-@\t]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };

export default function Historico({ lateral }: { lateral?: boolean }) {
  const lista = useLoja(s => s.calculos), abrir = useLoja(s => s.abrir), apagar = useLoja(s => s.apagar), semBanco = useLoja(s => s.semBanco), [conf, setConf] = useState(false);
  const planilha = () => {
    const l = [["Data", "Produto", "Forma", "Receita", "Resultado", "Total", "Unidade", "Embalagens", "Último dia"], ...lista.map(x => { const r = calcular(x.campos); return [quandoCsv(x.quando), x.campos.produto, FORMAS[x.campos.forma].nome, x.detalhe, x.resumo, r ? num(r.totalBase) : "", FORMAS[x.campos.forma].base[1], r?.embalagens ?? "", r ? dataBR(r.fim) : ""]; })];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + l.map(x => x.map(celula).join(";")).join("\r\n")], { type: "text/csv" })); a.download = `calc-farma-${hoje()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const Titulo = lateral ? "h2" : "h1";
  return <section className="grid content-start gap-3" aria-label="Histórico">
    <div className="flex min-h-11 items-center justify-between gap-2"><Titulo className="text-xl font-extrabold">Histórico</Titulo>
      {lista.length > 0 && <div className="flex gap-1"><Button tam="sm" tipo="limpo" onClick={planilha} aria-label="Baixar o histórico para o Excel"><Download size={18} /> Excel</Button><Button tam="icone" tipo="limpo" aria-label="Apagar todo o histórico" onClick={() => setConf(true)}><Trash2 size={19} /></Button></div>}</div>
    {!lista.length && <div className="grid justify-items-start gap-2 rounded-2xl border border-dashed border-borda p-5"><History className="text-azul" aria-hidden="true" /><p className="font-bold">Nenhum cálculo guardado</p><p className="text-suave">{semBanco ? "Este navegador não deixa guardar dados. Saia da navegação privada para usar o histórico." : "No resultado, toque em Guardar. Depois é só tocar no cálculo para refazer."}</p></div>}
    <ul className="grid gap-2">{lista.map(x => <li key={x.id} className="flex items-center rounded-2xl border border-linha bg-cartao">
      <button type="button" onClick={() => abrir(x.campos)} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3 text-left hover:bg-campo"><Icone forma={x.campos.forma} className="shrink-0 text-azul" />
        <span className="grid min-w-0"><b className="num">{x.resumo}</b><span className="truncate text-[.95rem]">{x.campos.produto || FORMAS[x.campos.forma].nome}</span><span className="text-[.9rem] text-suave">{x.detalhe}</span><span className="num text-[.9rem] text-suave">{quando(x.quando)}</span></span></button>
      <Button tam="icone" tipo="limpo" className="mr-1 shrink-0" aria-label={`Apagar: ${x.resumo}`} onClick={() => apagar(x.id)}><Trash2 size={18} /></Button></li>)}</ul>
    <Dialogo aberto={conf} mudar={setConf} titulo="Apagar todo o histórico?" descricao="Os cálculos guardados neste aparelho somem de vez."><Button tipo="perigo" onClick={async () => { await apagar(); setConf(false); }}>Apagar tudo</Button><Button onClick={() => setConf(false)}>Cancelar</Button></Dialogo>
  </section>;
}
const quandoCsv = (t: number) => new Date(t).toLocaleString("pt-BR").replace(",", "");
