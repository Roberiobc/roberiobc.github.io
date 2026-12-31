import { useEffect, useMemo, useRef, useState } from "react";
import { BrainCircuit, CopyPlus, Download, Ellipsis, FolderInput, FolderPlus, HardDriveDownload, Import, Moon, Pencil, Plus, Search, Star, Sun, Trash2 } from "lucide-react";
import type { Mapa, Pasta } from "./tipos";
import { emOrdem, indice, novoId, novoMapa } from "./modelo";
import { medir } from "./medida";
import { apagarMapa, banco, gerarArquivo, importarArquivo } from "./banco";
import { MODELOS, nosDoModelo } from "./modelos";
import { avisar, falhou, trocarTema, useLoja } from "./loja";
import { normalizar } from "./motor";
import { entregar, exportar } from "./exportar";
import { instalar, useInstalar } from "./instalar";
import { CriarInteligente } from "./Inteligente";
import { Botao, CAMPO, Icone, Janela, Pergunta, useVivo } from "./ui";

function Miniatura({ mapa }: { mapa: Mapa }) {
  const d = useMemo(() => {
    const pos = (mapa.vistas.mental ?? Object.values(mapa.vistas)[0])?.pos;
    if (!pos) return null;
    const { nivel, cor } = indice(mapa.nos), nos = emOrdem(mapa.nos).filter(n => pos[n.id]).slice(0, 160).map(n => { const m = medir(n, nivel.get(n.id)!); return { n, x: pos[n.id][0], y: pos[n.id][1], w: m.w, h: m.h, c: cor.get(n.id)! }; });
    if (!nos.length) return null;
    const x = Math.min(...nos.map(i => i.x)), y = Math.min(...nos.map(i => i.y)), X = Math.max(...nos.map(i => i.x + i.w)), Y = Math.max(...nos.map(i => i.y + i.h)), por = new Map(nos.map(i => [i.n.id, i]));
    return { nos, por, caixa: `${x - 20} ${y - 20} ${X - x + 40} ${Y - y + 40}`, e: Math.max((X - x) / 280, (Y - y) / 120) };
  }, [mapa]);
  if (!d) return <div className="grid h-full place-items-center text-4xl">{mapa.nos[0].icone ?? "🧠"}</div>;
  return <svg viewBox={d.caixa} className="h-full w-full" aria-hidden>{d.nos.map(i => { const p = i.n.pai && d.por.get(i.n.pai); return p ? <path key={"l" + i.n.id} d={`M${p.x + p.w / 2} ${p.y + p.h / 2}L${i.x + i.w / 2} ${i.y + i.h / 2}`} stroke={i.c} strokeWidth={1.3 * d.e} opacity=".45" /> : null; })}{d.nos.map(i => <rect key={i.n.id} x={i.x} y={i.y} width={i.w} height={i.h} rx={10} fill={i.c} />)}</svg>;
}
const quando = (t: number) => { const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? "hoje, " + new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : d === 1 ? "ontem" : new Date(t).toLocaleDateString("pt-BR"); };
/** O que veio de fora: atalho do ícone (?novo) ou texto compartilhado por outro app (?texto). Lido uma vez só. */
const chegada = (() => {
  const q = new URLSearchParams(location.search), texto = [q.get("titulo"), q.get("texto"), q.get("link")].filter(Boolean).join("\n").slice(0, 200000);
  const r = { novo: q.has("novo"), colar: q.has("colar") || !!texto, texto };
  if (location.search) history.replaceState(null, "", location.pathname + location.hash);
  return r;
})();
type Dialogo = null | "inteligente" | "pasta" | { renomear: Mapa } | { excluir: Mapa } | { mover: Mapa } | { apagarPasta: Pasta } | { renomearPasta: Pasta };

export default function Painel({ abrir }: { abrir: (id: string) => void }) {
  const tema = useLoja(s => s.tema), instalado = useInstalar(s => s.instalado);
  const mapas = useVivo(() => banco.mapas.toArray()), pastas = useVivo(() => banco.pastas.toArray()) ?? [];
  const [busca, setBusca] = useState(""), [filtro, setFiltro] = useState("recentes"), [dialogo, setDialogo] = useState<Dialogo>(() => chegada.colar ? "inteligente" : null), [recebido] = useState(() => { const t = chegada.texto; chegada.colar = false; chegada.texto = ""; return t; }), [menu, setMenu] = useState<string | null>(null), [espaco, setEspaco] = useState<{ uso: number; total: number } | null>(null);
  const arquivo = useRef<HTMLInputElement>(null), convite = useRef<HTMLDivElement>(null);
  useEffect(() => { navigator.storage?.estimate?.().then(e => setEspaco({ uso: e.usage ?? 0, total: e.quota ?? 0 }), () => {}); }, [mapas]);
  useEffect(() => { // convite compartilhado da página RBC; fora dela o arquivo não existe e nada aparece
    const w = window as any;
    if (w.RBCConvite) return w.RBCConvite.montar();
    const s = document.createElement("script"); s.src = "/rbc-convite.js"; s.async = true; document.head.appendChild(s);
  }, []);
  const lista = useMemo(() => {
    const q = normalizar(busca);
    const l = (mapas ?? []).filter(m => q ? normalizar(m.nome + " " + m.nos.map(n => n.titulo).join(" ")).includes(q) : filtro === "favoritos" ? m.favorito : filtro.startsWith("p:") ? m.pasta === filtro.slice(2) : true);
    return filtro === "todos" && !q ? l.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")) : l.sort((a, b) => Math.max(b.aberto, b.atualizado) - Math.max(a.aberto, a.atualizado));
  }, [mapas, busca, filtro]);
  const criar = async (m: Mapa) => {
    try {
      await banco.mapas.put(filtro.startsWith("p:") ? { ...m, pasta: filtro.slice(2) } : m);
      navigator.storage?.persist?.().catch(() => {}); // pede ao navegador para não apagar os mapas quando faltar espaço
      abrir(m.id);
    } catch (e) { falhou(e); }
  };
  useEffect(() => { if (chegada.novo) { chegada.novo = false; void criar(novoMapa("Novo mapa")); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const importar = async (f?: File) => { if (!f) return; try { const r = await importarArquivo(await f.text()); avisar(r.length > 1 ? `${r.length} mapas importados.` : `“${r[0].nome}” importado.`); if (r.length === 1) abrir(r[0].id); } catch (e) { falhou(e); } };
  const backup = async () => { try { const t = await banco.mapas.toArray(); if (!t.length) return avisar("Ainda não há mapas para guardar."); await entregar(new Blob([JSON.stringify(await gerarArquivo(t, "backup"))], { type: "application/json" }), `mind-flow-backup-${new Date().toLocaleDateString("sv")}.json`); } catch (e) { falhou(e); } };
  const mudar = (id: string, p: Partial<Mapa>) => banco.mapas.update(id, p).catch(falhou);
  const pastaAtual = filtro.startsWith("p:") ? pastas.find(p => p.id === filtro.slice(2)) : undefined;
  const cheio = espaco && espaco.total > 0 && espaco.uso / espaco.total > 0.8;
  const chips: [string, string][] = [["recentes", "Recentes"], ["favoritos", "Favoritos"], ["todos", "Todos (A–Z)"], ...pastas.map(p => ["p:" + p.id, p.nome] as [string, string])];

  const modelos = <><h2 className="mb-3 mt-8 font-titulo text-xl font-bold">Modelos prontos</h2>
        <div className="sem-barra -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-5 lg:px-0">
          {MODELOS.map(m => <button key={m.nome} onClick={() => criar(novoMapa(m.nome, nosDoModelo(m)))} className="flex min-h-16 w-44 shrink-0 items-center gap-3 rounded-2xl border border-linha bg-painel p-3 text-left font-semibold hover:bg-campo lg:w-auto"><span className="grid size-10 shrink-0 place-items-center rounded-xl text-xl" style={{ background: m.cor + "26" }}>{m.icone}</span><span className="leading-tight">{m.nome}</span></button>)}
        </div></>;

  return (
    <div className="h-dvh overflow-y-auto">
      {menu && <div className="fixed inset-0 z-20" onPointerDown={() => setMenu(null)} />}
      <header className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
        <img src="icon-192.png" alt="" width={44} height={44} className="rounded-xl" />
        <h1 className="min-w-0 flex-1 font-titulo text-lg font-extrabold leading-tight max-sm:text-[15px] sm:text-xl"><span className="block text-xs font-bold tracking-wide text-suave">RBC Gestão Inteligente</span>RBC_MIND FLOW PRO</h1>
        <Icone nome={tema === "escuro" ? "Modo claro" : "Modo escuro"} icone={tema === "escuro" ? Sun : Moon} onClick={trocarTema} />
        {!instalado && <Botao tipo="verde" onClick={instalar} className="px-3! font-bold!"><span aria-hidden className="max-sm:hidden">⬇️</span> Baixar app</Botao>}
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-10">
        <div className="mt-3 grid gap-3 md:grid-cols-[1.3fr_1fr]">
          <button onClick={() => setDialogo("inteligente")} className="flex min-h-24 items-center gap-4 rounded-3xl bg-gradient-to-r from-[#2563EB] to-[#7C3AED] p-5 text-left text-white shadow-lg shadow-[#2563EB]/20 transition active:scale-[.99]"><span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15"><BrainCircuit size={30} /></span><span><b className="block font-titulo text-xl">🧠 Criar mapa inteligente</b><span className="text-white/90">Cole um texto ou escolha um tema e receba o mapa montado</span></span></button>
          <button onClick={() => criar(novoMapa("Novo mapa"))} className="flex min-h-20 items-center gap-4 rounded-3xl border-2 max-md:py-3 md:min-h-24 border-dashed border-linha bg-painel p-5 text-left transition hover:border-azul active:scale-[.99]"><span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-campo"><Plus size={30} /></span><span><b className="block font-titulo text-xl">Novo mapa</b><span className="text-suave">Comece do zero</span></span></button>
        </div>

        {mapas && !mapas.length && modelos}
        <div className="mb-3 mt-8 flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-titulo text-xl font-bold">Meus mapas</h2>
          <Botao icone={Import} onClick={() => arquivo.current!.click()}>Importar</Botao><Botao icone={HardDriveDownload} onClick={backup}>Backup</Botao>
          <input ref={arquivo} type="file" accept=".json,application/json" hidden onChange={e => { void importar(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
        <label className="relative block"><Search size={18} className="absolute left-3 top-3.5 text-suave" aria-hidden /><input type="search" aria-label="Pesquisar mapas" className={CAMPO + " pl-10! bg-painel!"} placeholder="Pesquisar em nomes e tópicos" value={busca} onChange={e => setBusca(e.target.value)} /></label>
        <div className="sem-barra -mx-4 mt-3 flex items-center gap-2 overflow-x-auto px-4">
          {chips.map(([v, t]) => <button key={v} aria-pressed={filtro === v} onClick={() => setFiltro(v)} className={`pressao min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${filtro === v ? "border-transparent bg-tinta text-fundo" : "border-linha bg-painel"}`}>{v.startsWith("p:") ? "📁 " : ""}{t}</button>)}
          <button onClick={() => setDialogo("pasta")} className="flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-semibold text-azul"><FolderPlus size={16} />Nova pasta</button>
        </div>
        {pastaAtual && <div className="mt-2 flex gap-2"><Botao icone={Pencil} onClick={() => setDialogo({ renomearPasta: pastaAtual })}>Renomear pasta</Botao><Botao tipo="perigo" icone={Trash2} onClick={() => setDialogo({ apagarPasta: pastaAtual })}>Excluir pasta</Botao></div>}

        {mapas && !lista.length && <p className="mt-6 rounded-2xl border border-dashed border-linha p-8 text-center text-suave">{busca ? "Nenhum mapa com esse texto." : filtro === "favoritos" ? "Toque na estrela de um mapa para ele aparecer aqui." : pastaAtual ? "Pasta vazia. Crie um mapa aqui ou mova um pelo menu dele." : "Seus mapas aparecem aqui. Comece por um modelo pronto ou por um texto seu."}</p>}
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map(m => (
            <li key={m.id} className={`relative rounded-3xl border border-linha bg-painel ${menu === m.id ? "z-30" : ""}`}>
              <button onClick={() => abrir(m.id)} className="block w-full rounded-3xl text-left" aria-label={"Abrir " + m.nome}><span className="block h-36 overflow-hidden rounded-t-3xl bg-campo p-3"><Miniatura mapa={m} /></span><span className="block py-3 pl-4 pr-24"><b className="block truncate font-titulo text-[17px]">{m.nome}</b><span className="block truncate text-sm text-suave">{m.nos.length} {m.nos.length === 1 ? "tópico" : "tópicos"} · {quando(m.atualizado)}</span></span></button>
              <div className="absolute bottom-2 right-2 flex">
                <Icone nome={m.favorito ? "Tirar dos favoritos" : "Favoritar"} icone={Star} className={m.favorito ? "[&>svg]:fill-ouro text-[#A16207]! dark:text-ouro!" : "text-suave!"} onClick={() => mudar(m.id, { favorito: !m.favorito })} />
                <Icone nome={"Opções de " + m.nome} icone={Ellipsis} aria-haspopup="menu" aria-expanded={menu === m.id} onClick={() => setMenu(menu === m.id ? null : m.id)} />
              </div>
              {menu === m.id && <div role="menu" onClick={() => setMenu(null)} className="vidro absolute bottom-14 right-2 z-30 w-56 rounded-2xl bg-painel! p-1">
                {([[Pencil, "Renomear", () => setDialogo({ renomear: m })], [CopyPlus, "Duplicar", () => { const t = Date.now(); banco.mapas.put({ ...m, id: novoId(), nome: m.nome + " (cópia)", criado: t, atualizado: t, aberto: t, favorito: false }).catch(falhou); }], [FolderInput, "Mover para pasta", () => setDialogo({ mover: m })], [Download, "Exportar cópia (JSON)", () => exportar(m, "json", tema).catch(falhou)], [Trash2, "Excluir", () => setDialogo({ excluir: m })]] as const).map(([I, t, f]) => <button key={t} role="menuitem" onClick={f} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-campo ${t === "Excluir" ? "text-perigo" : ""}`}><I size={18} />{t}</button>)}
              </div>}
            </li>
          ))}
        </ul>
        {!!mapas?.length && modelos}
        <p className={`mt-8 text-sm ${cheio ? "rounded-2xl bg-[#FEF3C7] p-4 text-[#713F12]" : "text-suave"}`}>{cheio ? "O espaço deste navegador está quase no fim. Faça um backup e apague mapas ou imagens antigas. " : ""}Seus mapas ficam só neste navegador.{espaco && espaco.uso > 0 ? ` Espaço usado por este site, somando os outros apps RBC: ${(espaco.uso / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB.` : ""} Limpar os dados do navegador apaga os mapas: guarde um backup de vez em quando.</p>
        <div ref={convite} data-rbc-convite="" />
      </main>

      {dialogo === "inteligente" && <CriarInteligente inicial={recebido} fechar={() => setDialogo(null)} criar={criar} />}
      {dialogo === "pasta" && <Pergunta titulo="Nova pasta" acao="Criar" inicial="" fechar={() => setDialogo(null)} confirmar={nome => { const id = novoId(); banco.pastas.put({ id, nome: nome.slice(0, 60) }).then(() => setFiltro("p:" + id), falhou); }} />}
      {dialogo && typeof dialogo === "object" && "renomear" in dialogo && <Pergunta titulo="Renomear mapa" acao="Salvar" inicial={dialogo.renomear.nome} fechar={() => setDialogo(null)} confirmar={nome => mudar(dialogo.renomear.id, { nome })} />}
      {dialogo && typeof dialogo === "object" && "renomearPasta" in dialogo && <Pergunta titulo="Renomear pasta" acao="Salvar" inicial={dialogo.renomearPasta.nome} fechar={() => setDialogo(null)} confirmar={nome => banco.pastas.update(dialogo.renomearPasta.id, { nome: nome.slice(0, 60) }).catch(falhou)} />}
      {dialogo && typeof dialogo === "object" && "excluir" in dialogo && <Pergunta titulo={`Excluir “${dialogo.excluir.nome}”?`} texto="O mapa e o histórico dele saem deste aparelho. Não dá para desfazer." acao="Excluir mapa" perigo fechar={() => setDialogo(null)} confirmar={() => apagarMapa(dialogo.excluir.id).then(() => avisar("Mapa excluído."), falhou)} />}
      {dialogo && typeof dialogo === "object" && "apagarPasta" in dialogo && <Pergunta titulo={`Excluir a pasta “${dialogo.apagarPasta.nome}”?`} texto="Os mapas dela continuam em Todos." acao="Excluir pasta" perigo fechar={() => setDialogo(null)} confirmar={() => { const id = dialogo.apagarPasta.id; setFiltro("recentes"); banco.transaction("rw", banco.pastas, banco.mapas, async () => { await banco.pastas.delete(id); await banco.mapas.filter(m => m.pasta === id).modify({ pasta: null }); }).catch(falhou); }} />}
      {dialogo && typeof dialogo === "object" && "mover" in dialogo && <Janela titulo="Mover para pasta" fechar={() => setDialogo(null)} largura={420}>
        <div className="grid gap-2">{[{ id: "", nome: "Sem pasta" }, ...pastas].map(p => <Botao key={p.id} className="justify-start!" onClick={() => { mudar(dialogo.mover.id, { pasta: p.id || null }); setDialogo(null); }}>{p.id ? "📁 " : ""}{p.nome}</Botao>)}</div>
        {!pastas.length && <p className="mt-3 text-suave">Crie uma pasta em “Nova pasta” para organizar os mapas.</p>}
      </Janela>}
    </div>
  );
}
