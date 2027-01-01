// Notas de mestres clássicos (domínio público): rodapé do capítulo na leitura e seção própria no estudo do versículo.
import { prefs } from "./estado.js";
import { refTxt } from "./biblia.js";
export interface NotaM { a: string; k: "E" | "H" | "P" | "D"; o: string; u: string; t: string; obs?: string }
export interface Mestres { autores: Record<string, { vida: string; bio: string }>; v: Record<string, NotaM[]> }
export const TIPO = { E: "Exegese", H: "Hermenêutica", P: "Profecia", D: "Doutrina" } as const;
const ORDEM = "EHPD";
const porTipo = (l: NotaM[]) => [...l].sort((x, y) => ORDEM.indexOf(x.k) - ORDEM.indexOf(y.k));
// Versículos do capítulo que têm nota, em ordem: a posição na lista é o número da nota
export const versosComNota = (M: Mestres | undefined, b: number, c: number) => !M ? [] : Object.keys(M.v).map(k => k.split(".").map(Number)).filter(([x, y]) => x === b && y === c).map(x => x[2]).sort((x, y) => x - y);
export const mostrarRodape = () => (prefs as { rodape?: boolean }).rodape !== false;
const mover = (sel: string) => { const x = document.querySelector<HTMLElement>(sel); if (!x) return; x.scrollIntoView({ block: "center", behavior: "smooth" }); x.focus({ preventScroll: true }); };
function Item({ n, vida }: { n: NotaM; vida: string }) {
  return <div className="mestre"><p><span className="tipo-m">{TIPO[n.k]}</span> {n.t}</p>{n.obs && <p className="obs-m">{n.obs}</p>}<footer><b>{n.a}</b> ({vida}) · <i>{n.o}</i> · <a href={n.u} target="_blank" rel="noopener">fonte<span className="so-leitor"> de {n.a}</span> ↗</a></footer></div>;
}
export const Chamada = ({ b, c, v, n }: { b: number; c: number; v: number; n: number }) =>
  <button className="chamada" aria-label={`Nota de rodapé ${n}, versículo ${v}`} onKeyDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); mover(`[data-rodape="${b}.${c}.${v}"]`); }}>{n}</button>;
export function Rodape({ M, b, c }: { M?: Mestres; b: number; c: number }) {
  const l = versosComNota(M, b, c); if (!M || !l.length || !mostrarRodape()) return null;
  return <section className="rodape-notas" aria-label={"Notas de rodapé de " + refTxt(b, c)}><h3>Notas de rodapé</h3>
    <ol>{l.map((v, i) => <li key={v} data-rodape={`${b}.${c}.${v}`} tabIndex={-1}><button className="volta" aria-label={`Voltar ao versículo ${v}`} onClick={() => mover(`.v[data-v="${v}"]`)}><b>{i + 1}</b> v. {v}</button>{porTipo(M.v[`${b}.${c}.${v}`]).map((n, j) => <Item key={j} n={n} vida={M.autores[n.a].vida} />)}</li>)}</ol>
    <p className="aviso-m">Interpretação dos autores, não texto bíblico. Tradução livre e resumida do inglês; o texto completo está na fonte.</p></section>;
}
export function SecaoMestres({ M, k }: { M?: Mestres; k: string }) {
  const l = M && M.v[k]; if (!M || !l) return null; const quem = [...new Set(l.map(n => n.a))];
  return <section className="sec s-mestres"><span className="etiqueta">Mestres da Palavra · exegese e hermenêutica</span>
    <p className="aviso-teo">Isto é <b>interpretação</b>, não texto bíblico. Obras em domínio público ou de licença aberta, em tradução <b>livre e resumida</b> do inglês. Confira sempre o texto e a fonte.</p>
    {porTipo(l).map((n, i) => <Item key={i} n={n} vida={M.autores[n.a].vida} />)}
    <details className="suger"><summary>Quem {quem.length > 1 ? "são os autores" : "é o autor"}</summary>{quem.map(a => <p key={a} className="suave"><b>{a}</b> ({M.autores[a].vida}). {M.autores[a].bio}</p>)}</details></section>;
}
// Explicação do capítulo, no fim da leitura. Existe para os 1.189 capítulos.
export function SobreCapitulo({ C, b, c }: { C?: Record<string, string>; b: number; c: number }) {
  const t = C && C[`${b}.${c}`]; if (!t || !mostrarRodape()) return null;
  return <aside className="sobre-cap" aria-label={"Entenda " + refTxt(b, c)}><h3>Entenda o capítulo</h3><p>{t}</p><small>Síntese editorial do app</small></aside>;
}
