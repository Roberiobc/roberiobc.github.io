import { Bell, BookmarkPlus, CalendarDays, ChevronDown, Copy, PackageOpen, RotateCcw, Save, Share2, TriangleAlert } from "lucide-react";
import { Collapsible } from "radix-ui";
import { m } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Campo } from "../Campo";
import { Embalagens } from "../Embalagens";
import { Icone } from "../Icone";
import { useLoja } from "../loja";
import { calcular, dataBR, faltam, FORMAS, hoje, manchete, mensagem, ORDEM, qtd, type Resultado } from "../nucleo";
import { Button, Card, cn, Dialogo, Input, Segmento } from "../ui/base";
import { Convite } from "../Convite";

const NOME = { dose: "a dose", vezes: "quantas vezes", dias: "os dias", gotasMl: "as gotas por mL", emb: "o tamanho da embalagem", qtdEmb: "quantas embalagens", validade: "", sobra: "" };

export default function Calcular() {
  const c = useLoja(s => s.c), por = useLoja(s => s.por), porForma = useLoja(s => s.forma), limpar = useLoja(s => s.limpar), produtos = useLoja(s => s.produtos), usar = useLoja(s => s.usarProduto);
  const f = FORMAS[c.forma], r = useMemo(() => calcular(c), [c]), falta = faltam(c);
  const [prod, setProd] = useState(false), [mais, setMais] = useState(false);
  const painel = useRef<HTMLDivElement>(null), [visivel, setVisivel] = useState(true);
  useEffect(() => { const o = new IntersectionObserver(([e]) => setVisivel(e.isIntersecting), { threshold: .25 }); if (painel.current) o.observe(painel.current); return () => o.disconnect(); }, []);
  const maisUsado = !!(c.sobra || c.validade || c.inicio !== hoje());
  const t = r && manchete(r);
  const achados = c.produto.trim().length > 1 ? produtos.filter(p => p.nome.toLowerCase().includes(c.produto.trim().toLowerCase()) && !(p.nome === c.produto && p.forma === c.forma && p.emb === c.emb)).slice(0, 4) : [];

  return <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] @2xl:gap-5">
    <div className="grid gap-4">
      <div className="flex items-center gap-2">
        <Segmento className="flex-1" rotulo="O que calcular" valor={c.modo} mudar={modo => por({ modo })} opcoes={[{ v: "levar", t: "Quanto levar" }, { v: "dura", t: "Quanto dura" }]} />
        <Button tam="sm" tipo="limpo" onClick={limpar} aria-label="Limpar e começar de novo"><RotateCcw size={18} /> Limpar</Button>
      </div>

      <div role="group" aria-label="Forma do medicamento" className="grid grid-cols-3 gap-2">
        {ORDEM.map(k => <button key={k} type="button" aria-pressed={c.forma === k} onClick={() => porForma(k)} className={cn("grid min-h-[4.75rem] min-w-0 place-content-center justify-items-center gap-1.5 rounded-2xl border-2 px-1 text-[.9rem] font-bold transition-colors", c.forma === k ? "border-azul bg-azul text-white dark:text-[#04163f]" : "border-linha bg-cartao text-tinta hover:border-azul")}>
          <Icone forma={k} /><span>{FORMAS[k].nome}</span></button>)}
      </div>

      <Card className="grid gap-5" aria-label="Receita">
        <Campo campo="dose" rotulo={f.dose} chips={f.doses} passo={c.forma === "cp" ? 0.5 : c.forma === "liq" ? 0.5 : 1} texto={x => (x === "0,5" ? "½" : x)} />
        <div className="grid gap-2.5">
          <Campo campo="vezes" rotulo={c.periodo === "dia" ? "Vezes por dia" : "Vezes por semana"} chips={c.periodo === "dia" ? ["1", "2", "3", "4", "6"] : ["1", "2", "3"]} texto={c.periodo === "dia" ? x => (x === "1" ? "1×" : `${24 / +x}/${24 / +x} h`) : x => x + "×"} />
          <Segmento rotulo="Frequência" valor={c.periodo} mudar={periodo => por({ periodo })} opcoes={[{ v: "dia", t: "Por dia" }, { v: "semana", t: "Por semana" }]} />
        </div>
        {c.modo === "levar" && <div className="grid gap-2.5">
          <Campo campo="dias" rotulo={c.continuo ? "Levar para quantos dias" : "Dias de tratamento"} chips={c.continuo ? ["30", "60", "90"] : ["3", "5", "7", "10", "14"]} />
          <label className="flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" className="size-5 accent-(--azul)" checked={c.continuo} onChange={e => por({ continuo: e.target.checked })} />Uso contínuo, com data para repor</label>
        </div>}
      </Card>

      <Card className="grid gap-5" aria-label="Embalagem">
        {c.forma === "gts" && <Campo campo="gotasMl" rotulo="Gotas em 1 mL" chips={["10", "20", "25", "30"]} dica="Muda de um produto para outro. Confira na bula." />}
        <Campo campo="emb" rotulo={f.medida} chips={f.embs} opcional={c.modo === "levar"} dica={c.modo === "levar" && !c.emb ? `Preencha para saber quantas ${f.emb[1]} levar.`.replace("quantas frascos", "quantos frascos") : undefined} />
        {c.modo === "dura" && <Campo campo="qtdEmb" rotulo={f.emb[0] === "caixa" ? "Quantas caixas tem" : "Quantos frascos tem"} chips={["1", "2", "3"]} />}
        <Collapsible.Root open={mais} onOpenChange={setMais}>
          <Collapsible.Trigger className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg text-left font-bold text-azul">Mais opções{maisUsado && !mais ? " (em uso)" : ""}<ChevronDown size={20} className={cn("transition-transform", mais && "rotate-180")} /></Collapsible.Trigger>
          <Collapsible.Content className="grid gap-5 pt-3">
            <Campo campo="sobra" rotulo={`Já tem em casa (${f.base[1]})`} opcional />
            {f.liquido && <Campo campo="validade" rotulo="Validade depois de aberto (dias)" chips={["7", "14", "28", "30"]} opcional dica="Está na bula. Comum em antibiótico líquido e colírio." />}
            <div className="flex items-center justify-between gap-3"><label htmlFor="ini" className="font-bold">Começa em</label><Input id="ini" type="date" value={c.inicio} onChange={e => por({ inicio: e.target.value })} className="w-44" /></div>
          </Collapsible.Content>
        </Collapsible.Root>
      </Card>

      <Card className="grid gap-2" aria-label="Produto">
        <label htmlFor="prod" className="font-bold">Nome do produto <span className="font-normal text-suave">(opcional)</span></label>
        <div className="flex gap-2"><Input id="prod" value={c.produto} maxLength={80} autoComplete="off" onChange={e => por({ produto: e.target.value })} placeholder="Ex.: xarope 100 mL" />
          <Button tam="icone" className="size-12 shrink-0" aria-label="Guardar em Meus produtos" onClick={() => setProd(true)}><BookmarkPlus size={21} /></Button></div>
        {achados.map(p => <Button key={p.id} tipo="limpo" tam="sm" className="justify-start text-left" onClick={() => usar(p)}><Icone forma={p.forma} size={19} /><span>Usar {p.nome}</span></Button>)}
        <p className="text-[.92rem] text-suave">Não escreva o nome do cliente.</p>
      </Card>
    </div>

    <div ref={painel} id="resultado" className="grid scroll-mt-20 gap-4 @2xl:sticky @2xl:top-20">
      <section className="painel rounded-3xl bg-painel p-5 text-white @2xl:p-6" aria-label="Resultado">
        {r && t ? <Conteudo r={r} /> : <div className="grid min-h-44 content-center gap-3">
          <Icone forma={c.forma} size={36} className="text-ouro" />
          <p className="text-2xl font-extrabold leading-tight">O resultado aparece aqui</p>
          <p className="text-[#cdd8f0]">{falta.length ? `Falta preencher ${falta.map(k => NOME[k]).join(", ").replace(/, ([^,]*)$/, " e $1")}.` : "Corrija o campo marcado em vermelho."}</p>
        </div>}
      </section>
      <Convite />
    </div>

    {r && t && !visivel && <m.button type="button" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={() => painel.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" })}
      className="painel fixed inset-x-3 bottom-[calc(4.6rem+env(safe-area-inset-bottom))] z-20 flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-ouro bg-painel px-4 text-left text-white shadow-xl md:hidden">
      <span className="text-lg font-extrabold">{t.antes} {r.embalagens !== 0 && <span className="num text-ouro">{t.numero} {t.depois}</span>}</span><span className="text-sm font-bold">Ver conta</span></m.button>}
    <GuardarProduto aberto={prod} mudar={setProd} />
  </div>;
}

function Linha({ i: I, rot, val }: { i: typeof Bell; rot: string; val: string }) {
  return <div className="flex items-center gap-3 py-2.5"><I size={20} className="shrink-0 text-ouro" aria-hidden="true" /><dt className="flex-1 text-[#cdd8f0]">{rot}</dt><dd className="num text-right font-bold">{val}</dd></div>;
}

function Conteudo({ r }: { r: Resultado }) {
  const c = useLoja(s => s.c), salvar = useLoja(s => s.salvar), avisar = useLoja(s => s.avisar), t = manchete(r), f = FORMAS[r.forma];
  const copiar = async () => { try { await navigator.clipboard.writeText(mensagem(c, r)); avisar("Texto copiado"); } catch { avisar("Este navegador não deixou copiar"); } };
  const enviar = async () => { if (!navigator.share) return copiar(); try { await navigator.share({ text: mensagem(c, r) }); } catch (e) { if ((e as Error).name !== "AbortError") copiar(); } };
  return <div className="grid gap-4">
    <div aria-live="polite" aria-atomic="true">
      <p className="text-lg font-bold text-[#cdd8f0]">{t.antes}</p>
      {r.embalagens === 0 ? <p className="text-2xl font-extrabold">O que já tem em casa basta.</p> : <p className="flex flex-wrap items-baseline gap-x-3">
        <m.span key={t.numero} initial={{ y: 12, opacity: .2 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: .22 }} className="num text-7xl font-black leading-none tracking-tight text-ouro">{t.numero}</m.span>
        <span className="text-3xl font-extrabold">{t.depois}</span></p>}
      {r.modo === "levar" && r.tamanho && !!r.embalagens && <p className="mt-1.5 text-[#cdd8f0]">de {qtd(r.tamanho, f.base)}. O tratamento usa {qtd(r.totalBase, f.base)}.</p>}
    </div>
    <Embalagens r={r} />
    <dl className="divide-y divide-white/15 border-y border-white/15">
      {r.sobra && <Linha i={PackageOpen} rot="Sobra no fim" val={r.sobra.isZero() ? "nada" : qtd(r.sobra, f.base)} />}
      {r.modo === "levar" && !c.continuo && <Linha i={CalendarDays} rot="Último dia do tratamento" val={dataBR(r.fim)} />}
      {r.acaba && (r.modo === "dura" || c.continuo) && <Linha i={CalendarDays} rot="Dura até" val={dataBR(r.acaba)} />}
      {r.avisar && <Linha i={Bell} rot="Repor a partir de" val={dataBR(r.avisar)} />}
    </dl>
    {r.avisos.map(a => <p key={a} className="flex gap-2.5 rounded-xl bg-[#fff3d3] p-3 font-medium leading-snug text-[#5c4100]"><TriangleAlert size={20} className="shrink-0" aria-hidden="true" />{a}</p>)}
    <div><h2 className="font-bold">Como a conta foi feita</h2><ol className="num mt-1 grid gap-1 text-[#cdd8f0]">{r.conta.map(l => <li key={l}>{l}</li>)}</ol></div>
    <div className="grid grid-cols-2 gap-2">
      <Button tipo="ouro" className="col-span-2" onClick={enviar}><Share2 size={20} /> Enviar ao cliente</Button>
      <Button tipo="claro" className="px-2" onClick={salvar}><Save size={19} /> Guardar</Button>
      <Button tipo="claro" className="px-2" onClick={copiar}><Copy size={19} /> Copiar</Button>
    </div>
    <p className="text-sm text-[#cdd8f0]">Confira com a receita. A conferência final é do farmacêutico.</p>
  </div>;
}

function GuardarProduto({ aberto, mudar }: { aberto: boolean; mudar: (v: boolean) => void }) {
  const c = useLoja(s => s.c), salvar = useLoja(s => s.salvarProduto), f = FORMAS[c.forma], nome = c.produto.trim();
  const [n, setN] = useState(""); useEffect(() => { if (aberto) setN(nome); }, [aberto]); // eslint-disable-line
  return <Dialogo aberto={aberto} mudar={mudar} titulo="Guardar produto" descricao="Da próxima vez, a embalagem já vem preenchida.">
    <form className="grid gap-3" onSubmit={async e => { e.preventDefault(); if (!n.trim()) return; await salvar({ nome: n.trim(), forma: c.forma, emb: c.emb, gotasMl: c.forma === "gts" ? c.gotasMl : "", validade: f.liquido ? c.validade : "" }); mudar(false); }}>
      <label className="grid gap-1.5 font-bold">Nome<Input value={n} onChange={e => setN(e.target.value)} maxLength={80} required /></label>
      <p className="text-suave">{f.nome}{c.emb && `, ${f.medida.toLowerCase().replace("ml", "mL")}: ${c.emb}`}{c.forma === "gts" && c.gotasMl && `, ${c.gotasMl} gotas por mL`}{f.liquido && c.validade && `, vale ${c.validade} dias aberto`}</p>
      <Button type="submit" tipo="ouro" disabled={!n.trim()}>Guardar produto</Button></form>
  </Dialogo>;
}
