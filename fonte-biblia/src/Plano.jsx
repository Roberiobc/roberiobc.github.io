import { useState } from "react";
import { est, hojeISO, salvarEst, useEstado } from "./estado.js";
import { refTxt } from "./biblia.js";
import { aviso, avisarMedalhas, lerEm } from "./nav.js";
import { fmt, Ic } from "./comum.jsx";
import { abrirPainel } from "./nav.js";
import { Conclusoes, MetaDiaria, abrirLembrete, NovoPlano } from "./PlanoExtras";
import { atrasados, removerPlano, reorganizar, todosPlanos, ativarPlano, capFeito, diaFeito, diasDe, inicioDe, marcarNoPlano, MEDALHAS, nLidos, planoInfo, resumoPlano, streaks, textoDia, totalCaps } from "./planos.js";

function Calendario({ id, inicio }) {
  const [m, setM] = useState(() => { const d = new Date(); return [d.getFullYear(), d.getMonth()]; }), [a, mes] = m, hoje = hojeISO();
  const n = diasDe(id).length, ini = Date.parse(inicio + "T12:00:00"), d1 = new Date(a, mes, 1), vazios = d1.getDay(), total = new Date(a, mes + 1, 0).getDate();
  const muda = d => { const x = new Date(a, mes + d, 1); setM([x.getFullYear(), x.getMonth()]); };
  return <div className="cartao cal"><div className="cal-topo"><button aria-label="Mês anterior" onClick={() => muda(-1)}><Ic n="esq" /></button><b>{d1.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</b><button aria-label="Próximo mês" onClick={() => muda(1)}><Ic n="dir" /></button></div>
    <div className="cal-g">{["D", "S", "T", "Q", "Q", "S", "S"].map((x, i) => <i key={i}>{x}</i>)}{Array.from({ length: vazios }, (_, i) => <span key={"v" + i} />)}
      {Array.from({ length: total }, (_, i) => { const iso = hojeISO(new Date(a, mes, i + 1)), leu = est.dias[iso], nd = Math.round((Date.parse(iso + "T12:00:00") - ini) / 864e5), no = nd >= 0 && nd < n;
        return <span key={i} className={(leu ? "leu " : "") + (iso === hoje ? "hj " : "") + (no ? "no" : "")} title={no ? `Dia ${nd + 1}: ${textoDia(diasDe(id)[nd])}` : undefined} aria-label={`${i + 1}${leu ? ", leitura feita" : ""}${no ? ", dia " + (nd + 1) + " do plano" : ""}`}>{i + 1}{no && <small>{nd + 1}</small>}</span>; })}</div>
    <p className="suave peq"><span className="leg leu" /> dia com leitura · o número pequeno é o dia do plano</p></div>;
}
function HistoricoLeitura() {
  const g = {}; Object.entries(est.lidos).forEach(([k, d]) => { (g[d] = g[d] || []).push(k.split(".").map(Number)); });
  const ds = Object.keys(g).sort().reverse(); if (!ds.length) return <p className="suave">Os capítulos marcados como lidos aparecem aqui, por data.</p>;
  return ds.slice(0, 30).map(d => <div className="hist-d" key={d}><b>{d.split("-").reverse().join("/")}</b><span>{textoDia({ caps: g[d].sort((x, y) => x[0] - y[0] || x[1] - y[1]) })}</span></div>);
}
export default function Plano() {
  useEstado();
  const id = est.plano.modo, P = planoInfo(id), D = diasDe(id), R = resumoPlano(id), ini = inicioDe(id), st = streaks(), [todos, setTodos] = useState(!ini);
  const atras = atrasados(id), lidos = nLidos(), total = totalCaps(), dia = R.hoje >= 0 ? D[R.hoje] : null, temas = !!P.temas;
  const ritmo = R.hoje < 0 ? "Plano concluído! Glória a Deus 🎉" : !ini ? "Toque em Começar para iniciar hoje." : R.saldo > 0 ? `Você está ${R.saldo} dia${R.saldo > 1 ? "s" : ""} à frente do plano 🚀` : R.saldo === 0 ? "Você está em dia com o plano 👏" : `${-R.saldo} dia${-R.saldo > 1 ? "s" : ""} para recuperar. Sem pressa: continue de onde parou 🙂`;
  const tocar = (d, caps, on) => { avisarMedalhas(marcarNoPlano(id, d, caps, on)); if (!ini) ativarPlano(id); };
  const dias = d => { const ok = diaFeito(id, d); tocar(d, D[d].caps, !ok); if (!ok) aviso(`🎉 Dia ${d + 1} concluído!`); };
  const blocos = []; for (let i = 0; i < D.length; i += 30) blocos.push(i);
  return <section className="vista" aria-label="Planos de leitura">
    <div className="heroi"><div className="linha"><div className="anel" style={{ "--p": R.pct }}><div>{R.pct}%</div></div><div><h3>{P.nome}</h3><p>{R.feitos} de {R.n} dias concluídos</p><p>{ritmo}</p></div></div>
      <div className="barra-prog" role="progressbar" aria-valuenow={R.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso do plano"><i style={{ width: R.pct + "%" }} /></div>
      <div className="acoes">{!ini && <button className="btn ouro" onClick={() => { ativarPlano(id); setTodos(false); aviso("Plano iniciado hoje"); }}>Começar</button>}<button className="btn claro" aria-expanded={todos} onClick={() => setTodos(!todos)}>{todos ? "Fechar lista de planos" : "Trocar de plano"}</button></div></div>
    {todos && <div className="planos-l">{todosPlanos().map(p => { const r = resumoPlano(p.id); return <button key={p.id} aria-pressed={p.id === id} onClick={() => { ativarPlano(p.id); setTodos(false); scrollTo(0, 0); }}><span className="ic" aria-hidden="true">{p.ic}</span><span className="t"><b>{p.nome}</b><small>{r.feitos ? `${r.feitos} de ${r.n} dias · ${r.pct}%` : inicioDe(p.id) ? "Iniciado" : "Ainda não iniciado"}</small></span>{p.id === id && <span className="selo ok">atual</span>}</button>; })}
      <div className="acoes"><button className="btn ghost peq" onClick={() => abrirPainel("Criar meu plano", <NovoPlano pronto={() => setTodos(false)} />)}>+ Criar meu plano</button>{P.meu && <button className="btn ghost peq" onClick={() => { if (confirm("Remover o plano “" + P.nome + "” da lista? O que você já leu continua marcado.")) removerPlano(id); }}>Remover o plano atual</button>}</div></div>}
    <div className="mini-stats"><div><b>🔥 {st.atual}</b><span>{st.atual === 1 ? "dia seguido" : "dias seguidos"}</span></div><div><b>{fmt(lidos)}</b><span>de {fmt(total)} capítulos</span></div><div><b>🏅 {Object.keys(est.medalhas).length}</b><span>medalhas</span></div></div>
    {dia ? <div className="cartao hoje"><h3>📖 Leitura de hoje · Dia {R.hoje + 1} de {R.n}</h3>{dia.tema && <p className="tema-dia"><b>{dia.tema}</b> <span className="suave">Destaque: {dia.foco}</span></p>}
      {dia.caps.map(([b, c]) => { const ok = capFeito(id, R.hoje, b, c); return <div className="item-cap" key={b + "." + c}><button className="check" role="checkbox" aria-checked={ok} aria-label={refTxt(b, c) + " lido"} onClick={() => tocar(R.hoje, [[b, c]], !ok)}>✓</button><span className="nome">{refTxt(b, c)}</span><button className="link" onClick={() => lerEm(b, c)}>Ler ›</button></div>; })}
      <div className="acoes"><button className="btn ouro" onClick={() => dias(R.hoje)}>Concluir o dia ✓</button><button className="btn ghost" onClick={() => lerEm(...dia.caps[0])}>Começar a ler</button></div></div>
      : <div className="cartao"><h3>🏆 Você concluiu este plano!</h3><p className="suave">Que tal escolher outro? Toque em Trocar de plano.</p></div>}
    {ini && atras.length > 0 && R.hoje >= 0 && <div className="cartao atraso"><b>{atras.length === 1 ? "1 dia ficou para trás" : `${fmt(atras.length)} dias ficaram para trás`}</b><p className="suave">Você pode ler os dias pendentes aos poucos ou mover o calendário para o próximo pendente cair hoje.</p>
      <div className="acoes"><button className="btn" onClick={() => { reorganizar(id); aviso("Calendário ajustado: o próximo dia pendente é hoje"); }}>Ajustar o calendário</button><button className="btn ghost" onClick={() => lerEm(...D[atras[0]].caps[0])}>Ler o dia {atras[0] + 1}</button></div></div>}
    <MetaDiaria /><div className="acoes" style={{ marginBottom: 12 }}><button className="btn ghost peq" onClick={() => abrirLembrete(P.nome)}><Ic n="relogio" />Lembrete diário</button></div>
    <h2 className="t">Calendário</h2><Calendario key={id} id={id} inicio={ini || hojeISO()} />
    <h2 className="t">Todos os dias</h2>{blocos.map(i => { const fim = Math.min(i + 30, D.length); let f = 0; for (let d = i; d < fim; d++) if (diaFeito(id, d)) f++;
      return <details className="mes" key={id + i} open={D.length <= 30 || undefined}><summary><span>Dias {i + 1}–{fim}</span><span className="suave">{f}/{fim - i} ✓</span></summary>{D.slice(i, fim).map((d, k) => { const x = i + k, ok = diaFeito(id, x); return <div className={"dia" + (ok ? " feito" : "")} key={x}><button className="check" role="checkbox" aria-checked={ok} aria-label={`Dia ${x + 1} concluído`} onClick={() => dias(x)}>✓</button><span className="d">Dia {x + 1}</span><span className="cs">{temas && <b>{d.tema}<br /></b>}{textoDia(d)}</span><button className="link" onClick={() => lerEm(...d.caps[0])}>Ler ›</button></div>; })}</details>; })}
    <h2 className="t" style={{ marginTop: 16 }}>Conquistas</h2><div className="medalhas">{MEDALHAS.map(m => <div key={m.id} className={"medalha" + (est.medalhas[m.id] ? " ok" : "")}><span className="ic" aria-hidden="true">{m.ic}</span>{m.n}<small>{m.d}</small></div>)}</div>
    <Conclusoes /><h2 className="t" style={{ marginTop: 16 }}>Histórico de leituras</h2><div className="cartao"><HistoricoLeitura /></div>
    {ini && <div className="acoes" style={{ margin: "14px 0" }}><button className="btn ghost peq" onClick={() => { if (confirm("Recomeçar a contagem do plano a partir de hoje? Seus capítulos já lidos continuam marcados.")) { est.plano.inicio[id] = hojeISO(); salvarEst(); } }}>Recomeçar a contagem a partir de hoje</button></div>}
    <p className="suave peq">Seu progresso fica salvo neste aparelho, sem login. Para levar a outro, use Menu → Configurações → Backup.</p>
  </section>;
}
