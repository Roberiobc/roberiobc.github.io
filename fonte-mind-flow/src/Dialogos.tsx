import { useState } from "react";
import { MessageCircle, Share2, Copy, FileCode2, FileImage, FileJson, FileText, FileType, LoaderCircle, Trash2 } from "lucide-react";
import type { Mapa } from "./tipos";
import { aplicar, avisar, falhou, garantirVista, useLoja } from "./loja";
import { banco, guardarVersao } from "./banco";
import { compartilharImagem, exportar, gerarTextoZap, podeCompartilharImagem, type Formato } from "./exportar";
import { TOQUE, mudarPrefs, usePrefs, vibrar } from "./toque";
import { instalar, useInstalar } from "./instalar";
import { Botao, CAMPO, Janela, useVivo } from "./ui";
import { Cores } from "./Detalhes";

const FORMATOS: [Formato, string, string, typeof FileText][] = [
  ["png", "PNG", "Imagem para WhatsApp e apresentações", FileImage], ["pdf", "PDF", "Uma página com o mapa inteiro", FileText], ["svg", "SVG", "Imagem que amplia sem perder qualidade", FileType],
  ["md", "Markdown", "Texto com títulos e listas", FileCode2], ["json", "JSON", "Cópia do mapa para abrir em outro aparelho", FileJson],
];
export function Exportar({ mapa, fechar }: { mapa: Mapa; fechar: () => void }) {
  const [indo, setIndo] = useState<Formato | null>(null), tema = useLoja(s => s.tema), [fundo, setFundo] = useState(tema);
  const ir = async (f: Formato) => { setIndo(f); try { const a = await exportar(mapa, f, fundo); if (a) avisar(a, { erro: true }); fechar(); } catch (e) { falhou(e); } finally { setIndo(null); } };
  const [enviando, setEnviando] = useState(false);
  const imagem = async () => { setEnviando(true); try { await compartilharImagem(mapa, fundo); fechar(); } catch (e) { falhou(e); } finally { setEnviando(false); } };
  const texto = async () => {
    const t = gerarTextoZap(mapa);
    try {
      if (TOQUE && navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); avisar("Texto copiado. É só colar no WhatsApp."); }
      fechar();
    } catch (e) { if ((e as Error).name !== "AbortError") falhou(e); }
  };
  const G = "pressao flex min-h-20 flex-1 flex-col items-center justify-center gap-1.5 rounded-2xl px-3 text-center font-semibold leading-tight";
  return (
    <Janela titulo="Compartilhar e exportar" fechar={fechar}>
      <div className="mb-5 flex gap-2">
        {podeCompartilharImagem() && <button disabled={enviando} onClick={imagem} className={G + " bg-[#2563EB] text-white"}>{enviando ? <LoaderCircle className="animate-spin" /> : <Share2 aria-hidden />}Compartilhar imagem</button>}
        <button onClick={texto} className={G + " bg-verde text-[#04251B]"}><MessageCircle aria-hidden />Texto para WhatsApp</button>
      </div>
      <div className="mb-4 flex items-center gap-3"><label htmlFor="fd" className="font-semibold">Fundo da imagem</label><select id="fd" className={CAMPO + " w-auto!"} value={fundo} onChange={e => setFundo(e.target.value as typeof fundo)}><option value="claro">Claro</option><option value="escuro">Escuro</option></select></div>
      <div className="grid gap-2">{FORMATOS.map(([f, n, t, I]) => <button key={f} disabled={!!indo} onClick={() => ir(f)} className="flex min-h-16 items-center gap-4 rounded-2xl border border-linha px-4 text-left hover:bg-campo">{indo === f ? <LoaderCircle className="animate-spin" /> : <I className="text-azul" />}<span><b className="block">{n}</b><span className="text-sm text-suave">{t}</span></span></button>)}</div>
      <p className="mt-4 text-sm text-suave">PNG, PDF e SVG mostram o mapa como está na tela: ramos recolhidos continuam recolhidos.</p>
    </Janela>
  );
}
export function Versoes({ mapa, fechar }: { mapa: Mapa; fechar: () => void }) {
  const lista = useVivo(() => banco.versoes.where("mapaId").equals(mapa.id).reverse().sortBy("quando"), [mapa.id]);
  return (
    <Janela titulo="Histórico de versões" fechar={fechar} rodape={<Botao tipo="principal" onClick={() => guardarVersao(mapa, "Salva por você").then(() => avisar("Versão guardada."), falhou)}>Guardar versão agora</Botao>}>
      <p className="mb-4 text-suave">O app guarda uma versão a cada 5 minutos de edição e mantém as 20 mais recentes, só neste aparelho.</p>
      {lista?.length === 0 && <p className="font-semibold">Ainda não há versões deste mapa.</p>}
      <ul>{lista?.map(v => <li key={v.id} className="flex items-center gap-3 border-b border-linha py-2"><span className="flex-1"><b className="block">{new Date(v.quando).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</b><span className="text-sm text-suave">{v.motivo} · {v.mapa.nos.length} tópicos</span></span>
        <Botao onClick={async () => { try { await guardarVersao(mapa, "Antes de restaurar"); aplicar(m => ({ ...v.mapa, id: m.id, nome: m.nome, pasta: m.pasta, favorito: m.favorito, criado: m.criado, aberto: m.aberto, visao: m.visao })); garantirVista(); avisar("Versão restaurada."); fechar(); } catch (e) { falhou(e); } }}>Restaurar</Botao></li>)}</ul>
    </Janela>
  );
}
export function ConfirmarGrupo({ mapa, id, fechar }: { mapa: Mapa; id: string; fechar: () => void }) {
  const g = mapa.grupos.find(x => x.id === id);
  if (!g) return null;
  const mudar = (p: Partial<typeof g>, chave = "") => aplicar(m => ({ ...m, grupos: m.grupos.map(x => x.id === id ? { ...x, ...p } : x) }), { chave });
  return (
    <Janela titulo="Grupo" fechar={fechar} largura={420} rodape={<><Botao tipo="perigo" icone={Trash2} onClick={() => { aplicar(m => ({ ...m, grupos: m.grupos.filter(x => x.id !== id) })); fechar(); }}>Desfazer grupo</Botao><Botao tipo="principal" onClick={fechar}>Concluir</Botao></>}>
      <label className="mb-1 block text-sm font-bold" htmlFor="ng">Nome do grupo</label><input id="ng" autoFocus className={CAMPO} value={g.titulo} maxLength={100} onFocus={e => e.target.select()} onChange={e => mudar({ titulo: e.target.value }, "grupo" + id)} onKeyDown={e => e.key === "Enter" && fechar()} />
      <p className="mb-2 mt-4 text-sm font-bold">Cor</p><Cores atual={g.cor} mudar={c => mudar({ cor: c ?? "#2563EB" })} /><p className="mt-4 text-sm text-suave">{g.nos.length} tópicos. Desfazer o grupo não apaga nenhum deles.</p>
    </Janela>
  );
}
export function JanelaLigacao({ mapa, id, fechar }: { mapa: Mapa; id: string; fechar: () => void }) {
  const l = mapa.ligacoes.find(x => x.id === id);
  if (!l) return null;
  const nome = (i: string) => mapa.nos.find(n => n.id === i)?.titulo;
  return (
    <Janela titulo="Conexão" fechar={fechar} largura={420} rodape={<><Botao tipo="perigo" icone={Trash2} onClick={() => { aplicar(m => ({ ...m, ligacoes: m.ligacoes.filter(x => x.id !== id) })); fechar(); }}>Excluir conexão</Botao><Botao tipo="principal" onClick={fechar}>Concluir</Botao></>}>
      <p className="mb-4"><b>{nome(l.de)}</b> → <b>{nome(l.para)}</b></p>
      <label className="mb-1 block text-sm font-bold" htmlFor="rl">Texto na linha (opcional)</label><input id="rl" autoFocus className={CAMPO} value={l.rotulo ?? ""} maxLength={100} placeholder="Ex.: depende de" onChange={e => aplicar(m => ({ ...m, ligacoes: m.ligacoes.map(x => x.id === id ? { ...x, rotulo: e.target.value || undefined } : x) }), { chave: "lig" + id })} onKeyDown={e => e.key === "Enter" && fechar()} />
    </Janela>
  );
}
export function Ajuda({ fechar }: { fechar: () => void }) {
  const prefs = usePrefs();
  const Tab = ({ l }: { l: [string, string][] }) => <dl className="mb-6">{l.map(([a, b]) => <div key={a} className="flex gap-4 border-b border-linha py-2"><dt className="w-36 shrink-0 font-semibold">{a}</dt><dd className="text-suave">{b}</dd></div>)}</dl>;
  return (
    <Janela titulo="Gestos e atalhos" fechar={fechar}>
      {TOQUE && <><h3 className="mb-1 font-titulo font-bold">Ajustes do toque</h3>
      <div className="mb-6">{([["aproximar", "Aproximar ao tocar em texto pequeno"], ["vibrar", "Vibrar ao tocar (Android)"]] as const).map(([k, t]) => <label key={k} className="flex min-h-12 items-center gap-3 border-b border-linha"><span className="flex-1">{t}</span><input type="checkbox" className="size-6 accent-[#2563EB]" checked={prefs[k]} onChange={e => { mudarPrefs({ [k]: e.target.checked }); vibrar(); }} /></label>)}</div></>}
      <h3 className="mb-1 font-titulo font-bold">No toque e no mouse</h3>
      <Tab l={[["Um toque", "Seleciona e mostra as ações"], ["Segurar o dedo", "Abre todas as ações do tópico. No mouse, use o botão direito"], ["Dois toques", "Edita o texto do tópico"], ["Dois toques no fundo", "Cria um nó flutuante"], ["Arrastar", "Move o ramo. No celular, selecione antes. Solte sobre outro tópico para fazer parte dele"], ["Botões + e −", "Ao lado do tópico selecionado: criam, abrem e fecham subtópicos"], ["Puxar para baixo", "Fecha as janelas pelo cabeçalho"], ["Dois dedos", "Aproxima e afasta"], ["Número no tópico", "Quantos estão recolhidos. Toque no número para abrir"]]} />
      <h3 className="mb-1 font-titulo font-bold">No teclado</h3>
      <Tab l={[["Tab", "Novo subtópico"], ["Enter", "Novo tópico ao lado"], ["F2 ou digitar", "Edita o texto"], ["Setas", "Vai ao tópico vizinho"], ["Espaço", "Recolhe ou expande"], ["Delete", "Exclui o ramo"], ["Ctrl+D", "Duplica"], ["Ctrl+Z / Ctrl+Y", "Desfaz e refaz"], ["Ctrl+F", "Pesquisa no mapa"]]} />
    </Janela>
  );
}
export function JanelaInstalar() {
  const g = useInstalar(s => s.guia), fechar = () => useInstalar.setState({ guia: null });
  if (!g) return null;
  return (
    <Janela titulo={g.titulo} fechar={fechar} largura={420} rodape={<>{g.copiar && <Botao icone={Copy} onClick={() => navigator.clipboard.writeText(location.href.split("#")[0].split("?")[0]).then(() => avisar("Link copiado."), falhou)}>Copiar o link</Botao>}{g.acao ? <><Botao onClick={fechar}>Usar no navegador</Botao><Botao tipo="principal" onClick={() => { fechar(); instalar(); }}>Baixar grátis</Botao></> : <Botao tipo="principal" onClick={fechar}>Entendi</Botao>}</>}>
      {g.nota && <p className="mb-4 text-suave">{g.nota}</p>}
      <ol className="space-y-3">{g.passos.map((p, i) => <li key={i} className="flex gap-3">{g.passos.length > 1 && <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#2563EB] font-bold text-white">{i + 1}</span>}<span className="pt-1">{p}</span></li>)}</ol>
    </Janela>
  );
}
