// Planos próprios, meta diária, lembrete e histórico de conclusões
import { useState } from "react";
import { est as est0, hojeISO, prefs, salvarPrefs, useEstado } from "./estado.js";
import { META, nomeLivro } from "./biblia.js";
import { criarPlano, definirMeta, MAX_DIAS } from "./planos.js";
import { abrirPainel, aviso, fecharPainel } from "./nav.js";
import { criarICS } from "./lembrete";
import type { Estado } from "./tipos";
const est = est0 as unknown as Estado, P = prefs as unknown as { lembrete?: string };
const GRUPOS: [string, number, number][] = [["Pentateuco", 0, 4], ["Históricos", 5, 16], ["Poéticos", 17, 21], ["Profetas", 22, 38], ["Evangelhos e Atos", 39, 43], ["Cartas de Paulo", 44, 56], ["Cartas gerais e Apocalipse", 57, 65]];
export function NovoPlano({ pronto }: { pronto: () => void }) {
  const [nome, setNome] = useState(""), [l, setL] = useState<number[]>([]), [dias, setDias] = useState("30"), total = MAX_DIAS(l) as number, n = Math.round(+dias);
  const troca = (bs: number[]) => { const tem = bs.every(b => l.includes(b)); setL(tem ? l.filter(b => !bs.includes(b)) : [...new Set([...l, ...bs])].sort((a, b) => a - b)); };
  const erro = !l.length ? "Escolha ao menos um livro." : !(n >= 1) ? "Informe a quantidade de dias." : n > total ? `São ${total} capítulos: escolha até ${total} dias.` : "";
  return <><label className="campo">Nome do plano<input type="text" maxLength={60} value={nome} placeholder="Ex.: Cartas de Paulo com a célula" onChange={e => setNome(e.target.value)} /></label>
    <h3 className="sub">Livros</h3>{GRUPOS.map(([g, i, f]) => { const bs = Array.from({ length: f - i + 1 }, (_, k) => i + k); return <details className="grupo-pl" key={g}><summary>{g}<span className="suave">{bs.filter(b => l.includes(b)).length}/{bs.length}</span></summary>
      <div className="chips"><button className="chip" aria-pressed={bs.every(b => l.includes(b))} onClick={() => troca(bs)}>Todos</button>{bs.map(b => <button key={b} className="chip" aria-pressed={l.includes(b)} onClick={() => troca([b])}>{nomeLivro(b)}</button>)}</div></details>; })}
    <label className="campo">Em quantos dias<input type="number" inputMode="numeric" min={1} max={total || 1} value={dias} onChange={e => setDias(e.target.value)} /></label>
    <p className="suave" role="status">{erro || `${total} capítulos em ${n} ${n === 1 ? "dia" : "dias"}: cerca de ${Math.max(1, Math.round(total / n))} por dia, de ${META[l[0]][0]} a ${META[l[l.length - 1]][0]}.`}</p>
    <div className="acoes"><button className="btn ouro" disabled={!!erro} onClick={() => { criarPlano(nome, l, n); pronto(); fecharPainel(() => aviso("Plano criado e iniciado hoje")); }}>Criar e começar hoje</button></div></>;
}
export function MetaDiaria() {
  useEstado(); const m = est.meta.caps || 0, f = est.dias[hojeISO()] || 0;
  return <div className="cartao meta"><div className="meta-t"><b>Meta diária</b><select aria-label="Capítulos por dia" value={m} onChange={e => definirMeta(+e.target.value)}><option value={0}>Sem meta</option>{[1, 2, 3, 4, 5, 6, 8, 10].map(x => <option key={x} value={x}>{x} {x === 1 ? "capítulo" : "capítulos"}</option>)}</select></div>
    {m > 0 && <><div className="barra-prog" role="progressbar" aria-label="Meta de hoje" aria-valuemin={0} aria-valuemax={m} aria-valuenow={Math.min(f, m)}><i style={{ width: Math.min(100, f * 100 / m) + "%" }} /></div><p className="suave">{f >= m ? `Meta de hoje cumprida: ${f} de ${m} 🎉` : `Hoje: ${f} de ${m}`}</p></>}</div>;
}
function Lembrete({ plano }: { plano: string }) {
  const [h, setH] = useState(P.lembrete || "07:00");
  const baixar = () => { P.lembrete = h; salvarPrefs(); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([criarICS(h, plano)], { type: "text/calendar" })); a.download = "lembrete-leitura-biblia.ics"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); aviso("Abra o arquivo e confirme na sua agenda"); };
  return <><p>O lembrete entra na agenda do seu aparelho e toca todo dia, mesmo com o app fechado.</p><label className="campo">Horário<input type="time" value={h} onChange={e => setH(e.target.value)} /></label>
    <div className="acoes"><button className="btn ouro" disabled={!h} onClick={baixar}>Criar lembrete na agenda</button></div><p className="suave peq">Para mudar o horário ou parar, edite ou apague o evento “Leitura da Bíblia” na sua agenda.</p></>;
}
export const abrirLembrete = (plano: string) => abrirPainel("Lembrete diário", <Lembrete plano={plano} />, undefined);
export function Conclusoes() {
  const l = Object.values(est.concl).sort((a, b) => b.t - a.t); if (!l.length) return null;
  return <><h2 className="t" style={{ marginTop: 16 }}>Planos concluídos</h2><div className="cartao">{l.map(x => <div className="hist-d" key={x.n + x.t}><b>{x.d.split("-").reverse().join("/")}</b><span>🏆 {x.n}</span></div>)}</div></>;
}
