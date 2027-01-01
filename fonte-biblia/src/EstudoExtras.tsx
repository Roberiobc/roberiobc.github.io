// Partes do estudo do versículo acrescentadas na versão 3.1. Cada uma fica separada do texto bíblico.
import { useEffect, useRef, useState } from "react";
import { aplicar, est as est0 } from "./estado.js";
import { getBiblia, refTxt, versoDe, nomeLivro } from "./biblia.js";
import { ir, lerEm } from "./nav.js";
import { dentro, getEnciclopedia, referenciasDe, verbetesNoTexto } from "./enciclopedia";
import type { Enciclopedia, Estado, Ref } from "./tipos";
const est = est0 as unknown as Estado;
export const textoRef = ([b, c, v, f]: Ref) => refTxt(b, c, v) + (f ? "–" + f : "");
export const lerRef = ([b, c, v]: Ref) => lerEm(b, c, v);
export function Referencias({ b, c, v, ver }: { b: number; c: number; v: number; ver: string }) {
  const [l, set] = useState<{ r: Ref; t: string }[] | null | false>(null);
  useEffect(() => {
    let vivo = true;
    Promise.all([referenciasDe(b, c, v), getBiblia(ver)]).then(([rs, bib]) => { if (vivo) set(rs.map((r: Ref) => ({ r, t: Array.from({ length: Math.min((r[3] || r[2]) - r[2] + 1, 3) }, (_, i) => versoDe(bib, r[0], r[1], r[2] + i)).join(" ") + ((r[3] || 0) - r[2] > 2 ? " […]" : "") }))); }).catch(() => { if (vivo) set(false); });
    return () => { vivo = false; };
  }, [b, c, v, ver]);
  return <section className="sec s-ref"><span className="etiqueta">Referências cruzadas</span>
    {l === null ? <p className="suave">Procurando…</p> : l === false ? <p className="suave">As referências ainda não foram baixadas. Conecte-se à internet uma vez.</p> : !l.length ? <p className="suave"><b>Estudo ainda não disponível</b>: não há referências cadastradas para este versículo.</p>
      : <ul className="refs">{l.map(({ r, t }) => <li key={r.join()}><button className="link" onClick={() => lerRef(r)}>{textoRef(r)}</button><p>{t}</p></li>)}</ul>}
    <p className="fonte">OpenBible.info (CC BY). As mais votadas pelos leitores do site; a ligação é temática e deve ser conferida no contexto.</p></section>;
}
export function ComentarioCapitulo({ C, b, c }: { C?: Record<string, string>; b: number; c: number }) {
  const t = C && C[`${b}.${c}`]; if (!t) return null;
  return <section className="sec s-cap"><span className="etiqueta">Entenda o capítulo</span><h3 className="sub">{refTxt(b, c)}</h3><p>{t}</p><p className="fonte">Síntese editorial do app, escrita com apoio de IA a partir do texto bíblico. Não é citação de autor.</p></section>;
}
export function ContextoHistorico({ b, c, v, texto = "" }: { b: number; c: number; v: number; texto?: string }) {
  const [E, set] = useState<Enciclopedia | null>(null);
  useEffect(() => { getEnciclopedia().then(set).catch(() => {}); }, []);
  if (!E) return <section className="sec s-ctx"><span className="etiqueta">Contexto histórico</span><p className="suave"><b>Estudo ainda não disponível</b> sem internet.</p></section>;
  const L = E.livros[b], grupos = ([["cronologia", "Cronologia"], ["pessoas", "Personagens"], ["lugares", "Lugares"], ["costumes", "Costumes"], ["arqueologia", "Arqueologia"]] as const).flatMap(([k, t]) => (E[k] || []).filter(x => k === "arqueologia" ? x.r.some(r => r[0] === b && r[1] === c) : dentro(x.r, b, c, v)).map(x => ({ k, t, x })));
  const dic = [...new Set([...E.dicionario.filter(x => dentro(x.r, b, c, v)), ...verbetesNoTexto(E.dicionario, texto)])];
  return <section className="sec s-ctx"><span className="etiqueta">Contexto histórico</span>
    <dl className="ctx"><dt>Livro</dt><dd>{nomeLivro(b)}: {L.m}</dd><dt>Autor</dt><dd>{L.a}</dd><dt>Época</dt><dd>{L.d}</dd><dt>Cenário</dt><dd>{L.t}</dd></dl>
    {grupos.length > 0 && <><h3 className="sub">Ligado a este versículo</h3><div className="chips">{grupos.map(({ k, t, x }) => <button key={k + x.n} className="chip" onClick={() => ir("estudos", { aba: k, q: x.n })}><small>{t}</small>{x.n}</button>)}</div></>}
    {dic.length > 0 && <><h3 className="sub">Dicionário neste versículo</h3>{dic.slice(0, 8).map(x => <details className="suger dic-v" key={x.n}><summary>{x.n}</summary><p>{x.t}</p><button className="link" onClick={() => ir("estudos", { aba: "dicionario", q: x.n })}>Abrir no dicionário</button></details>)}</>}
    <p className="fonte">Síntese editorial do app. Autoria e datas seguem a tradição e são aproximadas.</p></section>;
}
const PERGUNTAS = ["O que o texto diz? Quem fala, a quem e em que situação?", "O que ele revela sobre Deus?", "Há um exemplo a seguir, uma ordem, uma promessa ou um pecado a evitar?", "O que muda hoje na minha vida, na minha casa ou na igreja?"];
export function AplicacaoPratica({ k }: { k: string }) {
  const [t, set] = useState(est.aplic[k]?.x || ""), atual = useRef(t), mudou = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const gravar = () => { if (mudou.current) { mudou.current = false; aplicar(k, atual.current); } };
  useEffect(() => () => { clearTimeout(timer.current); gravar(); }, []);
  return <section className="sec s-apl"><span className="etiqueta">Aplicação prática</span>
    <p className="suave">Perguntas para você refletir. São um roteiro de estudo, não um comentário sobre o versículo.</p><ol className="perg">{PERGUNTAS.map(p => <li key={p}>{p}</li>)}</ol>
    <textarea className="minha-nota" rows={3} value={t} aria-label="Minha aplicação" placeholder="Escreva como você vai viver este texto. Salva sozinho neste aparelho."
      onChange={e => { set(e.target.value); atual.current = e.target.value; mudou.current = true; clearTimeout(timer.current); timer.current = setTimeout(gravar, 500); }} /></section>;
}
