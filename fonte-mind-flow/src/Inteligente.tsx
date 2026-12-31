import { useMemo, useState } from "react";
import { BrainCircuit, GitMerge, Link2, Shapes } from "lucide-react";
import type { Mapa, No } from "./tipos";
import { emOrdem, indice, novoMapa, unir } from "./modelo";
import { agruparPorCategoria, lerTexto, motorAtivo, paraTexto, repetidos, sugerirConexoes } from "./motor";
import { QUADROS } from "./modelos";
import { avisar, conectar, estrutura, falhou, selecionar, useLoja } from "./loja";
import { Botao, CAMPO, Janela } from "./ui";

const EXEMPLO = `# Semana da loja
## Vendas
- Meta do dia #vendas
- Ticket médio urgente
## Equipe
- [ ] Fechar a escala 05/01
- [x] Alinhar o foco`;

export function CriarInteligente({ fechar, criar, inicial = "" }: { inicial?: string; fechar: () => void; criar: (m: Mapa) => void }) {
  const [aba, setAba] = useState<"texto" | "quadro">("texto"), [texto, setTexto] = useState(inicial), [titulo, setTitulo] = useState("");
  const [juntar, setJuntar] = useState(true), [agrupar, setAgrupar] = useState(false), [quadro, setQuadro] = useState(QUADROS[0].id), [tema, setTema] = useState("");
  const pronto = useMemo(() => {
    const montar = (nos: No[]) => {
      if (!nos.length) return null;
      let m = novoMapa(nos[0].titulo.slice(0, 120), nos);
      const rep = repetidos(m.nos.slice(1));
      if (aba === "texto") {
        if (juntar) for (const g of rep) m = unir(m, g.map(n => n.id));
        if (agrupar) m = agruparPorCategoria(m, m.nos[0].id).mapa;
      }
      return { m, rep: aba === "texto" ? rep.length : 0 };
    };
    return montar(aba === "texto" ? lerTexto(texto, titulo) : tema.trim() ? lerTexto(QUADROS.find(q => q.id === quadro)!.texto(tema.trim())) : []);
  }, [aba, texto, titulo, juntar, agrupar, quadro, tema]);
  const { nivel } = pronto ? indice(pronto.m.nos) : { nivel: new Map() };
  const concluir = async () => {
    if (!pronto) return;
    try {
      const motor = await motorAtivo(); // hoje, sempre as regras locais
      if (motor.id !== "regras" && aba === "texto") return criar(novoMapa(titulo || "Mapa inteligente", await motor.criarNos(texto, titulo)));
      criar(pronto.m);
    } catch (e) { falhou(e); }
  };
  return (
    <Janela titulo="🧠 Criar mapa inteligente" fechar={fechar} largura={860} rodape={<><Botao onClick={fechar}>Cancelar</Botao><Botao tipo="principal" icone={BrainCircuit} disabled={!pronto} onClick={concluir}>Criar mapa{pronto ? ` com ${pronto.m.nos.length} tópicos` : ""}</Botao></>}>
      <div role="tablist" className="mb-4 inline-flex rounded-xl bg-campo p-1">{([["texto", "A partir de um texto"], ["quadro", "A partir de um tema"]] as const).map(([v, t]) => <button key={v} role="tab" aria-selected={aba === v} onClick={() => setAba(v)} className={`min-h-11 rounded-lg px-4 text-sm font-semibold ${aba === v ? "bg-painel shadow" : "text-suave"}`}>{t}</button>)}</div>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          {aba === "texto" ? <>
            <label className="mb-1 block text-sm font-bold" htmlFor="tt">Tópico central (opcional)</label><input id="tt" className={CAMPO} value={titulo} maxLength={120} onChange={e => setTitulo(e.target.value)} />
            <div className="mb-1 mt-4 flex items-center justify-between"><label className="text-sm font-bold" htmlFor="tx">Cole ou escreva o texto</label><button className="min-h-9 text-sm font-semibold text-azul" onClick={() => setTexto(EXEMPLO)}>Usar exemplo</button></div>
            <textarea id="tx" rows={9} className={CAMPO + " font-mono text-[15px]!"} value={texto} maxLength={200000} placeholder={"Títulos com #, listas com -, recuos, 1.2, [ ] tarefas…"} onChange={e => setTexto(e.target.value)} />
            <label className="mt-3 flex min-h-10 items-center gap-3"><input type="checkbox" className="size-5 accent-[#2563EB]" checked={juntar} onChange={e => setJuntar(e.target.checked)} />Juntar tópicos repetidos{pronto?.rep ? ` (${pronto.rep} encontrados)` : ""}</label>
            <label className="flex min-h-10 items-center gap-3"><input type="checkbox" className="size-5 accent-[#2563EB]" checked={agrupar} onChange={e => setAgrupar(e.target.checked)} />Agrupar ideias soltas por categoria</label>
          </> : <>
            <label className="mb-1 block text-sm font-bold" htmlFor="tm">Qual é o tema?</label><input id="tm" autoFocus className={CAMPO} value={tema} maxLength={120} placeholder="Ex.: Aumentar o ticket médio" onChange={e => setTema(e.target.value)} />
            <p className="mb-2 mt-4 text-sm font-bold">Estrutura</p>
            <div className="grid grid-cols-2 gap-2">{QUADROS.map(q => <button key={q.id} aria-pressed={quadro === q.id} onClick={() => setQuadro(q.id)} className={`rounded-xl border-2 p-3 text-left ${quadro === q.id ? "border-[#2563EB] bg-[#2563EB]/10" : "border-linha"}`}><b className="block">{q.nome}</b><span className="text-sm text-suave">{q.resumo}</span></button>)}</div>
          </>}
          <p className="mt-4 text-sm text-suave">Funciona com regras de texto no seu aparelho, sem internet. Não é IA generativa: organiza o que você escreve e não inventa conteúdo.</p>
        </div>
        <div className="flex min-h-40 flex-col rounded-2xl bg-campo p-4">
          <h3 className="mb-2 text-sm font-bold text-suave">Como vai ficar</h3>
          <div className="max-h-[46dvh] flex-1 overflow-y-auto">
            {pronto ? emOrdem(pronto.m.nos, true).slice(0, 200).map(n => <p key={n.id} className={`truncate py-0.5 ${nivel.get(n.id) === 0 ? "font-titulo text-lg font-bold" : nivel.get(n.id) === 1 ? "font-semibold" : ""}`} style={{ paddingLeft: nivel.get(n.id) * 18 }}>{n.situacao === "feito" ? "☑ " : n.situacao ? "☐ " : ""}{n.icone} {n.titulo}{n.prioridade === 1 && <b className="text-perigo"> · alta</b>}{n.etiquetas?.map(e => <span key={e} className="text-sm text-suave"> #{e}</span>)}</p>) : <p className="text-suave">{aba === "texto" ? "O mapa aparece aqui enquanto você escreve." : "Escreva o tema para ver a estrutura."}</p>}
          </div>
        </div>
      </div>
    </Janela>
  );
}

export function Analise({ mapa, fechar }: { mapa: Mapa; fechar: () => void }) {
  const { porId } = indice(mapa.nos), rep = useMemo(() => repetidos(mapa.nos.slice(1)), [mapa.nos]), con = useMemo(() => sugerirConexoes(mapa), [mapa]);
  const sel = useLoja(s => s.selecao), alvo = sel.length === 1 && indice(mapa.nos).filhos.has(sel[0]) ? sel[0] : mapa.nos[0].id;
  const cat = useMemo(() => agruparPorCategoria(mapa, alvo).criadas, [mapa, alvo]);
  const Bloco = ({ icone: I, titulo, children }: { icone: typeof Link2; titulo: string; children: React.ReactNode }) => <section className="mb-6"><h3 className="mb-2 flex items-center gap-2 font-titulo text-base font-bold"><I size={18} />{titulo}</h3>{children}</section>;
  return (
    <Janela titulo="🧠 Organizar ideias" fechar={fechar} largura={600}>
      <Bloco icone={GitMerge} titulo="Tópicos repetidos">
        {!rep.length && <p className="text-suave">Nenhum repetido neste mapa.</p>}
        {rep.slice(0, 30).map(g => <div key={g[0].id} className="mb-2 flex items-center gap-2 rounded-xl bg-campo p-2 pl-3"><button className="min-w-0 flex-1 text-left" onClick={() => { selecionar(g.map(n => n.id)); fechar(); }}>{g.map(n => <span key={n.id} className="block truncate"><b>{n.titulo}</b> <span className="text-sm text-suave">em {n.pai ? porId.get(n.pai)?.titulo : "nó flutuante"}</span></span>)}</button><Botao onClick={() => estrutura(m => unir(m, g.map(n => n.id)))}>Juntar</Botao></div>)}
        {rep.length > 1 && <Botao className="mt-1" onClick={() => { estrutura(m => rep.reduce((r, g) => unir(r, g.map(n => n.id)), m)); avisar(`${rep.length} repetições resolvidas.`); }}>Juntar todos</Botao>}
      </Bloco>
      <Bloco icone={Shapes} titulo={`Categorias em “${porId.get(alvo)!.titulo.slice(0, 40)}”`}>
        {cat.length ? <><p className="mb-2 text-suave">Dá para agrupar em: <b className="text-tinta">{cat.join(", ")}</b>.</p><Botao onClick={() => { estrutura(m => agruparPorCategoria(m, alvo).mapa); avisar("Ideias agrupadas por categoria."); fechar(); }}>Agrupar por categoria</Botao></> : <p className="text-suave">Não encontrei duas ideias da mesma categoria neste nível. Selecione outro ramo e abra de novo para testar nele.</p>}
      </Bloco>
      <Bloco icone={Link2} titulo="Conexões sugeridas">
        {!con.length && <p className="text-suave">Nenhum par de assuntos parecidos em ramos diferentes.</p>}
        {con.map(({ a, b }) => <div key={a.id + b.id} className="mb-2 flex items-center gap-2 rounded-xl bg-campo p-2 pl-3"><span className="min-w-0 flex-1"><b>{a.titulo}</b> ↔ <b>{b.titulo}</b></span><Botao onClick={() => conectar(a.id, b.id)}>Conectar</Botao></div>)}
      </Bloco>
      <p className="text-sm text-suave">Sugestões por comparação de palavras, feitas no seu aparelho. Tudo pode ser desfeito.</p>
      <Botao className="mt-3" onClick={() => navigator.clipboard.writeText(paraTexto(mapa.nos)).then(() => avisar("Mapa copiado como texto."), falhou)}>Copiar o mapa como texto</Botao>
    </Janela>
  );
}
