// Mapas bíblicos: lugares, rios, zoom e viagens. Mais a foto com crédito, usada também na arqueologia.
import { useEffect, useMemo, useRef, useState } from "react";
import { Carregando } from "./comum.jsx";
import { lerRef, textoRef } from "./EstudoExtras";
import { getMapa, type Caixa, type Mapas } from "./enciclopedia";
import type { FotoW, Rota, Verbete } from "./tipos";
export function Foto({ f, alt }: { f: FotoW; alt: string }) {
  const [erro, set] = useState(false), nome = f[0].split("/").pop()!, png = /\.(svg|pdf|tiff?)$/i.test(nome);
  if (erro) return <p className="suave peq">Foto disponível com internet.</p>;
  return <figure className="foto"><img src={`https://upload.wikimedia.org/wikipedia/commons/thumb/${f[0]}/500px-${nome}${png ? ".png" : ""}`} alt={"Foto: " + alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => set(true)} />
    <figcaption>Foto: {f[1]} · {f[2]} · <a href={"https://commons.wikimedia.org/wiki/File:" + nome} target="_blank" rel="noopener">Wikimedia Commons ↗</a></figcaption></figure>;
}
const PRINCIPAIS = ["Jerusalém", "Belém", "Nazaré", "Mar da Galileia", "Cafarnaum", "Mar Morto", "Éfeso", "Antioquia da Síria", "Ur dos caldeus", "Roma", "Babilônia", "Jericó", "Hebrom", "Atenas", "Corinto"], peso = (n: string) => { const i = PRINCIPAIS.indexOf(n); return i < 0 ? 99 : i; };
const caminho = (l: number[], fim = "Z") => { let d = ""; for (let i = 0; i < l.length; i += 2) d += (i ? "L" : "M") + l[i] + " " + -l[i + 1]; return d + fim; };
const dentroDe = (g: [number, number] | undefined, z: Caixa) => !!g && g[0] > z[0] && g[0] < z[2] && g[1] > z[1] && g[1] < z[3];
export default function MapaBiblico({ ls, rotas, rota, setRota, sel, tocar }: { ls: Verbete[]; rotas: Rota[]; rota: string; setRota: (r: string) => void; sel: string; tocar: (n: string) => void }) {
  const [M, set] = useState<Mapas | null | false>(null), [zona, setZona] = useState<"israel" | "mundo">("israel"), [zoom, setZoom] = useState(1), [centro, setCentro] = useState<[number, number] | null>(null);
  const svg = useRef<SVGSVGElement>(null), arr = useRef<{ x: number; y: number; c: [number, number]; foi: boolean } | null>(null);
  useEffect(() => { getMapa().then(set).catch(() => set(false)); }, []);
  const R = rotas.find(r => r.n === rota), base = R ? (R.z === "israel" ? "israel" : "mundo") : zona, m = M ? M[base] : null;
  const cheia = useMemo<Caixa | null>(() => !M || !m ? null : R && M.zonas?.[R.z] || m.cx, [M, m, R]);
  useEffect(() => { setZoom(1); setCentro(null); }, [rota, zona]);
  useEffect(() => { const l = ls.find(x => x.n === sel); if (l && M && !R) { setZona(dentroDe(l.g, M.israel.cx) ? "israel" : "mundo"); if (zoom > 1) setCentro(l.g!); } }, [sel, !!M]);
  const vista = useMemo<Caixa | null>(() => {       // recorte visível, sempre dentro do mapa
    if (!cheia) return null; const [x0, y0, x1, y1] = cheia, w = (x1 - x0) / zoom, h = (y1 - y0) / zoom, c = centro || [(x0 + x1) / 2, (y0 + y1) / 2];
    const x = Math.min(Math.max(c[0] - w / 2, x0), x1 - w), y = Math.min(Math.max(c[1] - h / 2, y0), y1 - h); return [x, y, x + w, y + h];
  }, [cheia, zoom, centro]);
  const pts = useMemo(() => {       // rótulos: só entram os que não se sobrepõem; o selecionado sempre aparece
    if (!m || !vista || !M) return []; const e = (vista[2] - vista[0]) / 100, usados: number[][] = [], pontos: number[][] = [];
    const v = R ? [...new Set(R.p)].map(n => ls.find(l => l.n === n)!).filter(Boolean) : ls.filter(l => dentroDe(l.g, vista) && (zona === "israel" || zoom > 2 || l.n === "Jerusalém" || l.n === sel || !dentroDe(l.g, M.israel.cx)));
    v.forEach(l => pontos.push([l.g![0] - .7 * e, -l.g![1] - .7 * e, l.g![0] + .7 * e, -l.g![1] + .7 * e]));
    return [...v].sort((a, b) => +(b.n === sel) - +(a.n === sel) || peso(a.n) - peso(b.n)).map(l => {
      const num = R ? R.p.indexOf(l.n) + 1 + "" : "", [x, y] = [l.g![0], -l.g![1]], h = 3.3 * e; let nome = R ? num + ". " + l.n : l.n, w = nome.length * 1.65 * e;
      const posicoes = () => [[x + 1.6 * e, y + 1.1 * e, 0], [x - 1.6 * e - w, y + 1.1 * e, 1], [x - w / 2, y - 1.8 * e, 2], [x - w / 2, y + 4 * e, 2]]; let lados = posicoes();
      const livre = (obst: number[][]) => lados.find(([a, b]) => a > vista[0] && a + w < vista[2] && !obst.some(u => a < u[2] && a + w > u[0] && b - h < u[3] && b > u[1]));
      let c = livre([...usados, ...pontos]) || (R || l.n === sel || peso(l.n) < 99 ? livre(usados) : undefined);
      if (!c && R) { nome = num; w = nome.length * 2 * e; lados = posicoes(); c = livre(usados); }   // sem espaço para o nome: só o número da parada
      if (c) usados.push([c[0], c[1] - h, c[0] + w, c[1]]); return { l, nome, x, y, e, c };
    });
  }, [m, vista, sel, ls, R]);
  if (M === false) return <p className="suave">O mapa ainda não foi baixado. Conecte-se à internet uma vez.</p>;
  if (!m || !vista || !cheia) return <Carregando t="Abrindo o mapa…" />;
  const [x0, y0, x1, y1] = vista, e = (x1 - x0) / 100, linha = R ? R.p.map(n => ls.find(l => l.n === n)!.g!).flat() : [];
  const nome = R ? R.n : base === "israel" ? "terra de Israel" : "mundo bíblico";
  const aproxima = (k: number) => { const z = Math.min(8, Math.max(1, zoom * k)); if (!centro && z > 1) { const l = ls.find(x => x.n === sel && dentroDe(x.g, cheia)); if (l) setCentro(l.g!); } if (z === 1) setCentro(null); setZoom(z); };
  return <><h3 className="sub">Mapas</h3><div className="seg"><button aria-pressed={!R && zona === "israel"} onClick={() => { setRota(""); setZona("israel"); }}>Terra de Israel</button><button aria-pressed={!R && zona === "mundo"} onClick={() => { setRota(""); setZona("mundo"); }}>Mundo bíblico</button></div>
    <h3 className="sub">Viagens e caminhos</h3><div className="chips rotas" role="group" aria-label="Viagens e caminhos">{rotas.map(r => <button key={r.n} className="chip" aria-pressed={rota === r.n} onClick={() => setRota(rota === r.n ? "" : r.n)}>{r.n}</button>)}</div>
    <div className="caixa-mapa" style={{ maxWidth: `calc(78vh * ${(cheia[2] - cheia[0]) / (cheia[3] - cheia[1])})` }}>
      <svg ref={svg} className={"mapa" + (zoom > 1 ? " solto" : "")} viewBox={`${x0} ${-y1} ${x1 - x0} ${y1 - y0}`} role="group" aria-label={"Mapa: " + nome} style={{ "--e1": e * .15, "--e2": e * .25, "--e3": e * .7 } as React.CSSProperties}
        onPointerDown={ev => { if (zoom > 1) arr.current = { x: ev.clientX, y: ev.clientY, c: [(x0 + x1) / 2, (y0 + y1) / 2], foi: false }; }}
        onPointerMove={ev => { const a = arr.current; if (!a || !svg.current) return; const k = (x1 - x0) / svg.current.clientWidth, dx = ev.clientX - a.x, dy = ev.clientY - a.y; if (!a.foi && Math.hypot(dx, dy) < 6) return; a.foi = true; setCentro([a.c[0] - dx * k, a.c[1] + dy * k]); }}
        onPointerUp={() => setTimeout(() => { arr.current = null; })} onPointerLeave={() => { arr.current = null; }}>
        <rect className="mar" x={m.cx[0] - 5} y={-m.cx[3] - 5} width={m.cx[2] - m.cx[0] + 10} height={m.cx[3] - m.cx[1] + 10} />{m.terra.map((p, i) => <path key={i} className="terra" d={caminho(p)} />)}{m.lagos.map((p, i) => <path key={i} className="mar" d={caminho(p)} />)}{(m.rios || []).map((p, i) => <path key={"r" + i} className="rio" d={caminho(p, "")} style={{ strokeWidth: e * .45 }} />)}
        {R && <path className="rota" d={caminho(linha, "")} style={{ strokeWidth: e * .75, strokeDasharray: `${e * 2} ${e * 1.1}` }} />}
        {pts.map(({ l, x, y }) => <g key={l.n} className={"pt" + (l.n === sel ? " sel" : "")} role="button" tabIndex={0} aria-label={l.n} onClick={() => { if (!arr.current?.foi) tocar(l.n); }} onKeyDown={ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); tocar(l.n); } }}>
          <circle cx={x} cy={y} r={e * 2.4} fill="transparent" /><circle className="bol" cx={x} cy={y} r={e * (l.n === sel || R ? 1.2 : .8)} /></g>)}
        {pts.map(({ l, nome, x, c, e }) => <g key={"t" + l.n} className={"pt" + (l.n === sel ? " sel" : "")} aria-hidden="true" onClick={() => { if (!arr.current?.foi) tocar(l.n); }}>{c && <text x={c[2] === 0 ? c[0] : c[2] === 1 ? x - 1.6 * e : x} y={c[1]} textAnchor={c[2] === 0 ? "start" : c[2] === 1 ? "end" : "middle"} fontSize={e * 2.75}>{nome}</text>}</g>)}
      </svg>
      <div className="zoom"><span className="suave peq">{R ? R.n : "Toque num lugar para ler"}</span><button aria-label="Aproximar o mapa" disabled={zoom >= 8} onClick={() => aproxima(1.6)}>+</button><button aria-label="Afastar o mapa" disabled={zoom <= 1} onClick={() => aproxima(1 / 1.6)}>−</button></div></div>
    {R && <article className="verb rota-txt"><span className="data">{R.d}</span><h3>{R.n}</h3><p>{R.t}</p><ol>{R.p.map((p, i) => <li key={i}><button className="link" onClick={() => tocar(p)}>{p}</button></li>)}</ol><div className="chips">{R.r.map(x => <button key={x.join()} className="chip" onClick={() => lerRef(x)}>{textoRef(x)}</button>)}</div></article>}
    <p className="suave peq">Use + para aproximar e arraste o mapa. Contorno atual do litoral. Alguns locais e trajetos são debatidos entre os estudiosos. Fontes em Configurações → Sobre e licenças.</p></>;
}
