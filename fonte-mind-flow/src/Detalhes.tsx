import { useRef, useState } from "react";
import { ImagePlus, ListTree, Plus, Trash2, X } from "lucide-react";
import type { No, Situacao } from "./tipos";
import { CORES, indice, novoId, urlSegura } from "./modelo";
import { guardarImagem } from "./banco";
import { avisar, estrutura, falhou, mudarConteudo, useLoja } from "./loja";
import { Botao, CAMPO, Icone } from "./ui";
import { useImagem } from "./Mapa";
import { TOQUE, usePuxar } from "./toque";

export const ICONES = "🎯 ⭐ 💡 ✅ ⚠️ 🔥 🚀 📌 📅 📈 📊 💰 🛒 🤝 👥 📣 💊 🩺 📦 🏪 ⚙️ 💻 📚 📝 📖 🙏 ❤️ 🏠 🏆 🔁 🔍 ❓".split(" ");
export const SITUACOES: [Situacao, string][] = [["fazer", "A fazer"], ["fazendo", "Fazendo"], ["feito", "Feito"]];
const Rotulo = ({ children }: { children: string }) => <h3 className="mb-2 mt-5 text-sm font-bold text-suave">{children}</h3>;
const Opcao = ({ ativo, children, onClick }: { ativo: boolean; children: string; onClick: () => void }) => (
  <button type="button" aria-pressed={ativo} onClick={onClick} className={`pressao min-h-11 rounded-xl border px-4 text-sm font-semibold ${ativo ? "border-[#2563EB] bg-[#2563EB] text-white" : "border-linha bg-campo"}`}>{children}</button>
);
export const Cores = ({ atual, mudar }: { atual?: string; mudar: (c?: string) => void }) => (
  <div className="flex flex-wrap gap-2">
    {CORES.map(c => <button key={c} type="button" aria-label={"Cor " + c} aria-pressed={atual === c} onClick={() => mudar(c)} className={`pressao size-11 rounded-full border-2 ${atual === c ? "border-tinta ring-2 ring-tinta/30" : "border-transparent"}`} style={{ background: c }} />)}
    <button type="button" onClick={() => mudar(undefined)} className="h-11 rounded-full border border-linha px-4 text-sm font-semibold">Automática</button>
  </div>
);

export default function Detalhes({ no }: { no: No }) {
  const mudar = (p: Partial<No>, campo = "") => mudarConteudo(no.id, p, campo && no.id + campo);
  const [etiqueta, setEtiqueta] = useState(""), [tarefa, setTarefa] = useState(""), [link, setLink] = useState("");
  const arquivo = useRef<HTMLInputElement>(null), img = useImagem(no.imagem);
  const etiquetas = no.etiquetas ?? [], tarefas = no.checklist ?? [], links = no.links ?? [];
  const usadas = [...new Set(useLoja.getState().mapa!.nos.flatMap(n => n.etiquetas ?? []))].filter(e => !etiquetas.includes(e)).slice(0, 8);
  const porEtiqueta = (t: string) => { const v = t.trim().replace(/^#/, "").slice(0, 40); if (v && !etiquetas.includes(v)) mudar({ etiquetas: [...etiquetas, v] }); setEtiqueta(""); };
  const porTarefa = () => { if (tarefa.trim()) mudar({ checklist: [...tarefas, { id: novoId(), texto: tarefa.trim(), feito: false }] }); setTarefa(""); };
  const porLink = () => { const url = urlSegura(link); if (!url) return avisar("Este endereço não parece um link válido.", { erro: true }); mudar({ links: [...links, { url, titulo: "" }] }); setLink(""); };
  const virarRamos = () => estrutura(m => ({ ...m, nos: [...m.nos.map(n => n.id === no.id ? { ...n, checklist: undefined, recolhido: undefined } : n), ...tarefas.map(t => ({ id: novoId(), pai: no.id, titulo: t.texto, situacao: t.feito ? "feito" as const : "fazer" as const }))] }));
  const folha = useRef<HTMLElement>(null), puxar = usePuxar(folha, () => useLoja.setState({ detalhes: false }));
  return (
    <aside ref={folha} aria-label="Detalhes do tópico" className="vidro absolute z-20 flex flex-col bg-painel! max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[72dvh] max-md:rounded-t-3xl md:bottom-3 md:right-3 md:top-[76px] md:w-[340px] md:rounded-2xl">
      <header {...(TOQUE ? puxar : {})} className="folha-topo flex items-center border-b border-linha py-1 pl-4 pr-1"><h2 className="flex-1 truncate font-titulo text-lg font-bold">Detalhes</h2><Icone nome="Fechar detalhes" icone={X} onClick={() => useLoja.setState({ detalhes: false })} /></header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-4">
        <label className="mb-2 block text-sm font-bold text-suave" htmlFor="titulo-no">Título</label>
        <textarea id="titulo-no" className={CAMPO} rows={2} value={no.titulo} maxLength={1000} onChange={e => mudar({ titulo: e.target.value }, "titulo")} />
        <Rotulo>Ícone</Rotulo>
        <div className="grid grid-cols-8 gap-1">
          {ICONES.map(i => <button key={i} type="button" aria-label={"Ícone " + i} aria-pressed={no.icone === i} onClick={() => mudar({ icone: no.icone === i ? undefined : i })} className={`pressao h-11 rounded-lg text-xl ${no.icone === i ? "bg-[#2563EB]/25 ring-2 ring-azul" : "hover:bg-campo"}`}>{i}</button>)}
        </div>
        <Rotulo>Cor do ramo</Rotulo><Cores atual={no.cor} mudar={cor => mudar({ cor })} />
        <Rotulo>Prioridade</Rotulo>
        <div className="flex flex-wrap gap-2">{([[1, "Alta"], [2, "Média"], [3, "Baixa"]] as const).map(([v, t]) => <Opcao key={v} ativo={no.prioridade === v} onClick={() => mudar({ prioridade: no.prioridade === v ? undefined : v })}>{t}</Opcao>)}</div>
        <Rotulo>Situação</Rotulo>
        <div className="flex flex-wrap gap-2">{SITUACOES.map(([v, t]) => <Opcao key={v} ativo={no.situacao === v} onClick={() => mudar({ situacao: no.situacao === v ? undefined : v })}>{t}</Opcao>)}</div>
        <Rotulo>Data</Rotulo><input type="date" aria-label="Data" className={CAMPO} value={no.data ?? ""} onChange={e => mudar({ data: e.target.value || undefined })} />
        <Rotulo>Etiquetas</Rotulo>
        <div className="flex flex-wrap gap-2">{etiquetas.map(e => <button key={e} type="button" aria-label={"Tirar etiqueta " + e} onClick={() => mudar({ etiquetas: etiquetas.filter(x => x !== e) })} className="flex min-h-11 items-center gap-1 rounded-full bg-roxo/20 px-3 text-sm font-semibold">#{e}<X size={14} /></button>)}</div>
        <input aria-label="Nova etiqueta" className={CAMPO + " mt-2"} placeholder="Escreva e tecle Enter" enterKeyHint="done" value={etiqueta} onChange={e => /,$/.test(e.target.value) ? porEtiqueta(e.target.value.slice(0, -1)) : setEtiqueta(e.target.value)} onKeyDown={e => e.key === "Enter" && porEtiqueta(etiqueta)} onBlur={() => etiqueta && porEtiqueta(etiqueta)} />
        {usadas.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{usadas.map(e => <button key={e} type="button" onClick={() => porEtiqueta(e)} className="min-h-11 rounded-full border border-linha px-3 text-sm">+ {e}</button>)}</div>}
        <Rotulo>Anotação</Rotulo><textarea aria-label="Anotação" className={CAMPO} rows={4} value={no.nota ?? ""} maxLength={20000} onChange={e => mudar({ nota: e.target.value || undefined }, "nota")} />
        <Rotulo>Checklist</Rotulo>
        {tarefas.map(t => (
          <div key={t.id} className="flex items-center gap-2">
            <label className="flex min-h-11 flex-1 items-center gap-3"><input type="checkbox" className="size-6 accent-[#2563EB]" checked={t.feito} onChange={() => mudar({ checklist: tarefas.map(x => x === t ? { ...x, feito: !x.feito } : x) })} /><span className={t.feito ? "text-suave line-through" : ""}>{t.texto}</span></label>
            <Icone nome={"Excluir tarefa " + t.texto} icone={X} onClick={() => mudar({ checklist: tarefas.filter(x => x !== t) })} />
          </div>
        ))}
        <div className="flex gap-2"><input aria-label="Nova tarefa" className={CAMPO} placeholder="Nova tarefa" value={tarefa} onChange={e => setTarefa(e.target.value)} onKeyDown={e => e.key === "Enter" && porTarefa()} /><Icone nome="Adicionar tarefa" icone={Plus} onClick={porTarefa} /></div>
        {tarefas.length > 0 && <Botao className="mt-2 w-full" icone={ListTree} onClick={virarRamos}>Transformar em ramos</Botao>}
        <Rotulo>Links</Rotulo>
        {links.map((l, i) => <div key={i} className="flex items-center gap-2"><a href={l.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate py-2 font-semibold text-azul underline">{l.titulo || l.url.replace(/^https?:\/\//, "")}</a><Icone nome="Excluir link" icone={X} onClick={() => mudar({ links: links.filter((_, j) => j !== i) })} /></div>)}
        <div className="flex gap-2"><input aria-label="Novo link" inputMode="url" className={CAMPO} placeholder="exemplo.com" value={link} onChange={e => setLink(e.target.value)} onKeyDown={e => e.key === "Enter" && porLink()} /><Icone nome="Adicionar link" icone={Plus} onClick={porLink} /></div>
        <Rotulo>Imagem</Rotulo>
        {img && <img src={img} alt="Imagem do tópico" className="mb-2 max-h-48 w-full rounded-xl object-contain" />}
        <input ref={arquivo} type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) try { const imagem = await guardarImagem(f); mudar({ imagem }); } catch (x) { falhou(x); } }} />
        <div className="flex gap-2"><Botao icone={ImagePlus} className="flex-1" onClick={() => arquivo.current!.click()}>{no.imagem ? "Trocar" : "Escolher do aparelho"}</Botao>{no.imagem && <Botao tipo="perigo" icone={Trash2} onClick={() => mudar({ imagem: undefined })}>Tirar</Botao>}</div>
        <p className="mt-5 text-sm text-suave">{indice(useLoja.getState().mapa!.nos).total.get(no.id)} subtópicos neste ramo.</p>
      </div>
    </aside>
  );
}
