// Versões e pacotes: escolher a principal, baixar, remover, conferir. Também lista as versões que dependem de autorização.
import { useEffect, useState } from "react";
import { prefs, salvarPrefs, useEstado } from "./estado.js";
import { getBiblia, removerVersao, VERS } from "./biblia.js";
import { aviso } from "./nav.js";
import { INDISPONIVEIS, ONLINE } from "./catalogo";
import { baixar, conferir, daVersao, EXTRAS, integridade, mb, pronto, tamanho, todos, type Pacote } from "./conteudos";
interface V { id: string; nome: string; sigla: string; ano: string; licenca: string }
const P = prefs as unknown as { padrao: string; versao: string };
export default function Pacotes() {
  useEstado(); const vs = VERS as V[], [st, setSt] = useState<Record<string, boolean>>({}), [tam, setTam] = useState<Record<string, string>>({}), [baix, setB] = useState("");
  const ver = async () => { const l = todos(); setSt(Object.fromEntries(await Promise.all(l.map(async p => [p.id, await pronto(p)] as const)))); };
  useEffect(() => { ver(); integridade().then(i => setTam(Object.fromEntries(todos().map(p => [p.id, mb(tamanho(p, i))])))).catch(() => {}); }, []);
  const pegar = async (p: Pacote, nome: string) => { setB(p.id); try { await baixar(p); if (vs.some(v => v.id === p.id)) await getBiblia(p.id); await new Promise(r => setTimeout(r, 400)); await ver(); aviso(nome + " pronto para uso sem internet"); } catch { aviso("Não foi possível baixar agora. Confira a internet."); } setB(""); };
  const checar = async () => { setB("conferir"); try { const r = await conferir(todos()); aviso(r.falhas.length ? `${r.falhas.length} arquivo(s) com problema. Conecte-se e tente de novo.` : r.refeitos ? `${r.refeitos} arquivo(s) baixado(s) de novo. Agora está tudo certo.` : `${r.ok} arquivos conferidos: tudo certo`, 5000); } catch { aviso("Conecte-se à internet uma vez para conferir."); } setB(""); ver(); };
  const info = (id: string) => (tam[id] ? " · " + tam[id] : "") + (st[id] ? " · pronta sem internet ✓" : " · ainda não baixada");
  return <><label className="campo">Versão principal ao abrir o app<select value={P.padrao} onChange={e => { P.padrao = e.target.value; if (P.padrao) P.versao = P.padrao; salvarPrefs(); }}><option value="">A última que eu usei</option>{vs.map(v => <option key={v.id} value={v.id}>{v.nome} ({v.sigla})</option>)}</select></label>
    <div className="lista-op">{vs.map(v => <div className="op" key={v.id}><span className="t"><b>{v.nome} ({v.sigla})</b><small>{v.ano} · {v.licenca}{info(v.id)}</small></span>
      {st[v.id] ? (v.id !== "TB" && v.id !== P.versao && <button className="btn ghost peq" onClick={async () => { await removerVersao(v.id); aviso(v.sigla + " removida do aparelho"); ver(); }}>Remover</button>) : <button className="btn peq" disabled={!!baix} onClick={() => pegar(daVersao(v.id), v.sigla)}>{baix === v.id ? "Baixando…" : "Baixar"}</button>}</div>)}</div>
    <h3 className="sub">Conteúdos de estudo</h3><div className="lista-op">{EXTRAS.map(p => <div className="op" key={p.id}><span className="t"><b>{p.nome}</b><small>{info(p.id).replace(/^ · /, "").replace("pronta", "pronto").replace("não baixada", "não baixado")}</small></span>{!st[p.id] && <button className="btn peq" disabled={!!baix} onClick={() => pegar(p, p.nome)}>{baix === p.id ? "Baixando…" : "Baixar"}</button>}</div>)}</div>
    <div className="acoes"><button className="btn ghost peq" disabled={!!baix} onClick={checar}>{baix === "conferir" ? "Conferindo…" : "Conferir os arquivos baixados"}</button></div>
    <h3 className="sub">Versões online</h3><p className="suave">Têm direitos autorais e são usadas com autorização, pela API.Bible. Precisam de internet e não ficam gravadas no aparelho. A pesquisa por palavra usa as versões baixadas.</p><div className="lista-op">{ONLINE.map(v => <div className="op" key={v.id}><span className="t"><b>{v.nome} ({v.sigla})</b><small>{v.licenca}</small></span><span className="selo">online</span></div>)}</div>
    <details className="indisp"><summary>Versões que dependem de autorização ({INDISPONIVEIS.length})</summary><p className="suave">Estas traduções têm direitos autorais. O texto delas não está no app e só entra com autorização por escrito do titular.</p>
      {INDISPONIVEIS.map(v => <div className="op" key={v.sigla}><span className="t"><b>{v.nome} ({v.sigla})</b><small>{v.titular}. {v.motivo}</small></span><span className="selo">indisponível</span></div>)}</details></>;
}
