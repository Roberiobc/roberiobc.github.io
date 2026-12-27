import { useEffect, useRef, useState } from "react";
import { est as est0, estVazio, hojeISO, prefs, salvarEst, salvarPrefs, zerarTudo } from "./estado.js";
import { versaoInfo } from "./biblia.js";
import { abrirPainel, aviso, fecharPainel } from "./nav.js";
import { hinosDoUsuario } from "./db.js";
import { getHarpa, importarPacote } from "./harpa.js";
import { aplicarAparencia } from "./Aparencia.jsx";
import { Ic } from "./comum.jsx";
import { abrirBackup, criarBackup, ErroBackup, resumoBackup, type Conteudo } from "./arquivoBackup";
import { guardarCopia, listarCopias, type Copia } from "./copias";
import type { Estado, HinoMeu } from "./tipos";
const est = est0 as unknown as Estado, P = prefs as unknown as Record<string, unknown>, meus = () => (hinosDoUsuario() as Promise<HinoMeu[]>).catch(() => [] as HinoMeu[]);
const APARENCIA = ["b", "c", "fonte", "linha", "tema", "fam", "versao", "padrao", "comparar", "compModo", "continua", "vozVel"];
// Junta sem apagar: guarda uma cópia antes; em conflito vale o mais recente, e nenhuma anotação some.
export async function juntar(c: Conteudo, motivo: string): Promise<number> {
  const locais = await meus(); await guardarCopia(motivo, est, prefs, locais);
  const veio = Object.assign(estVazio(), c.est); if (window.RBCConta) Object.assign(est, window.RBCConta.mesclar(est, veio)); else throw new Error("mesclagem indisponível");
  if (c.prefs) { for (const k of APARENCIA) if (c.prefs[k] !== undefined) P[k] = c.prefs[k]; P.versao = versaoInfo(P.versao as string).id; }
  const tem = new Set(locais.map(h => h.n)), novos = c.hinos.filter(h => !tem.has(h.n)), iguais = new Map(locais.map(h => [h.n, JSON.stringify([h.e, h.r])]));
  if (novos.length) { await getHarpa(); await importarPacote({ hinos: novos }).catch(() => {}); }
  salvarEst(); salvarPrefs(); aplicarAparencia();
  return c.hinos.filter(h => iguais.has(h.n) && iguais.get(h.n) !== JSON.stringify([h.e, h.r])).length;     // letras diferentes: fica a deste aparelho
}
const contas = (c: Conteudo) => { const r = resumoBackup(c); return `${r.capitulos} capítulos lidos, ${r.anotacoes} anotações, ${r.favoritos} favoritos, ${r.marcacoes} marcações e ${r.hinos} letras de hinos`; };
function Exportar() {
  const [s, setS] = useState(""), [s2, setS2] = useState(""), [oc, setOc] = useState(false), ruim = s && s.length < 8 ? "Use pelo menos 8 caracteres." : s !== s2 ? "As duas senhas estão diferentes." : "";
  const ir = async () => {
    setOc(true);
    try { const t = await criarBackup({ prefs: P, est, hinos: await meus() }, s), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "application/json" })); a.download = `RBC-biblia-harpa-backup-${hojeISO()}${s ? "-com-senha" : ""}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); fecharPainel(() => aviso("Backup gerado")); }
    catch { aviso("Não foi possível gerar o backup"); setOc(false); }
  };
  return <><p>O arquivo leva seus favoritos, marcações, anotações, planos, progresso e letras. Guarde num lugar seguro, como o seu Drive ou e-mail.</p>
    <label className="campo">Senha do arquivo (opcional)<input type="password" autoComplete="new-password" value={s} onChange={e => setS(e.target.value)} /></label>{s && <label className="campo">Repita a senha<input type="password" autoComplete="new-password" value={s2} onChange={e => setS2(e.target.value)} /></label>}
    {s && <p className="aviso-teo">Sem a senha, ninguém consegue abrir o arquivo, nem você. Não há como recuperar.</p>}{ruim && <p className="conta-msg erro" role="status">{ruim}</p>}
    <div className="acoes"><button className="btn ouro" disabled={!!ruim || oc} onClick={ir}>{oc ? "Gerando…" : "Gerar backup"}</button></div></>;
}
const ERROS = { arquivo: "Este arquivo não é um backup do app.", senha: "Senha incorreta ou arquivo danificado.", faltaSenha: "", corrompido: "O arquivo foi alterado ou está danificado. Nada foi mudado.", novo: "Este backup é de uma versão mais nova do app. Atualize o app e tente de novo." };
function Importar({ txt }: { txt: string }) {
  const [c, setC] = useState<Awaited<ReturnType<typeof abrirBackup>> | null>(null), [s, setS] = useState(""), [pede, setPede] = useState(false), [msg, setMsg] = useState(""), [oc, setOc] = useState(false);
  const abrir = async (senha = "") => { setMsg(""); setOc(true); try { setC(await abrirBackup(txt, senha)); setPede(false); } catch (e) { const t = e instanceof ErroBackup ? e.tipo : "arquivo"; setPede(t === "faltaSenha" || t === "senha"); setMsg(ERROS[t]); } setOc(false); };
  useEffect(() => { abrir(); }, []);
  if (c) return <><p>{c.data ? `Backup de ${new Date(c.data).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}. ` : ""}Contém {contas(c)}.</p><p className="suave">Ele será juntado ao que já está aqui, sem apagar nada. Antes, o app guarda uma cópia de como está agora.</p>
    <div className="acoes"><button className="btn ouro" disabled={oc} onClick={async () => { setOc(true); try { const n = await juntar(c, "Antes de importar um backup"); fecharPainel(() => aviso(n ? `Backup restaurado. Em ${n} hino(s) ficou a letra deste aparelho.` : "Backup restaurado", 4500)); } catch { setMsg("Não foi possível restaurar. Nada foi apagado."); setC(null); setOc(false); } }}>Restaurar</button><button className="btn ghost" onClick={() => fecharPainel()}>Cancelar</button></div></>;
  if (pede) return <form onSubmit={e => { e.preventDefault(); abrir(s); }}><label className="campo">Senha do backup<input type="password" autoComplete="off" value={s} onChange={e => setS(e.target.value)} /></label>{msg && <p className="conta-msg erro" role="status">{msg}</p>}<div className="acoes"><button className="btn ouro" disabled={!s || oc}>{oc ? "Abrindo…" : "Abrir"}</button></div></form>;
  return <p role="status">{msg || "Lendo o arquivo…"}</p>;
}
function Copias() {
  const [l, set] = useState<Copia[] | null>(null); useEffect(() => { listarCopias().then(set).catch(() => set([])); }, []);
  if (!l) return <p>Abrindo…</p>;
  return <><p>O app guarda até 6 cópias sozinho: antes de cada atualização, de importar um backup e de apagar dados. Elas ficam só neste aparelho e somem se o app for removido.</p>{!l.length && <p className="suave">Ainda não há cópias.</p>}
    {l.map(x => <div className="op" key={x.t}><span className="t"><b>{new Date(x.t).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</b><small>{x.motivo}: {contas(x)}</small></span><button className="btn ghost peq" onClick={async () => { try { await juntar({ est: x.est, prefs: undefined, hinos: x.hinos || [] }, "Antes de recuperar uma cópia"); fecharPainel(() => aviso("Dados recuperados")); } catch { aviso("Não foi possível recuperar"); } }}>Recuperar</button></div>)}</>;
}
export default function Backup() {
  const arq = useRef<HTMLInputElement>(null);
  const Op = ({ ic, t, d, fn }: { ic: string; t: string; d: string; fn: () => void }) => <button className="op" onClick={fn}><span className="ic"><Ic n={ic} /></span><span className="t"><b>{t}</b><small>{d}</small></span><Ic n="dir" /></button>;
  return <><div className="lista-op"><Op ic="baixar" t="Exportar backup" d="Um arquivo com todos os seus dados, com senha se você quiser" fn={() => abrirPainel("Exportar backup", <Exportar />, undefined)} /><Op ic="enviar" t="Importar backup" d="Junta o arquivo com o que já está aqui, sem apagar nada" fn={() => arq.current?.click()} />
    <Op ic="escudo" t="Cópias automáticas" d="Recupere os dados de antes de uma atualização ou exclusão" fn={() => abrirPainel("Cópias automáticas", <Copias />, undefined)} />
    <button className="op perigo" onClick={async () => { if (confirm("Apagar TODO o progresso, favoritos, marcações, medalhas e anotações deste aparelho?\n\nSe quiser guardar fora do aparelho, cancele e exporte um backup antes.")) { try { await zerarTudo(); aviso("Dados apagados. Uma cópia ficou em Cópias automáticas.", 5000); } catch { aviso("Não consegui guardar a cópia, então nada foi apagado.", 5000); } } }}><span className="t"><b>Apagar meus dados</b><small>Leitura, medalhas, favoritos, marcações e anotações deste aparelho</small></span></button></div>
    <input type="file" ref={arq} accept="application/json,.json" hidden aria-label="Arquivo de backup" onChange={async e => { const f = e.target.files?.[0]; if (f) { const t = await f.text(); abrirPainel("Importar backup", <Importar txt={t} />, undefined); } e.target.value = ""; }} /></>;
}
