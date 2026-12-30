// Compartilhar um versículo como imagem: cartão colorido com a marca d'água do app, para Instagram, Facebook, TikTok e WhatsApp.
// O desenho é feito no próprio aparelho (canvas) e funciona sem internet.
import { useEffect, useRef, useState } from "react";
import { prefs, salvarPrefs } from "./estado.js";
import { refTxt, sigla, versaoInfo } from "./biblia.js";
import { abrirPainel, aviso, compartilhar, copiar } from "./nav.js";
import { doOnline } from "./catalogo";
import { Credito } from "./Credito";
import { Ic } from "./comum.jsx";

export const MARCA = "RBC_Bíblia de Estudo";
// [id, nome, fundo, letra, destaque]
export const CORES_CARTAO = [
  ["marinho", "Azul-marinho", "#04163f", "#ffffff", "#f5b417"], ["azul", "Azul", "#0a5bc4", "#ffffff", "#ffd966"], ["verde", "Verde", "#1b6e42", "#ffffff", "#ffe08a"],
  ["amarelo", "Amarelo", "#ffd43b", "#1f1a05", "#6b4a00"], ["laranja", "Laranja", "#ff9b3d", "#241203", "#6b2a00"], ["vermelho", "Vermelho", "#b3202c", "#ffffff", "#ffd9a0"],
  ["rosa", "Rosa", "#ffb3cd", "#3a0a1e", "#9c1450"], ["roxo", "Roxo", "#5b2f91", "#ffffff", "#ffd966"], ["branco", "Branco", "#ffffff", "#14203c", "#0a4a9e"], ["preto", "Preto", "#111111", "#ffffff", "#f5b417"]
];
const FORMATOS = [["post", "Publicação", 1350], ["story", "Story e TikTok", 1920]], L = 1080, M = 96;
const SERIF = 'Georgia,"Noto Serif","Iowan Old Style","Times New Roman",serif', SANS = 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';

export function quebrar(x, txt, larg) {
  const l = []; let a = "";
  for (const p of txt.split(/\s+/)) { const n = a ? a + " " + p : p; if (a && x.measureText(n).width > larg) { l.push(a); a = p; } else a = n; }
  if (a) l.push(a); return l;
}
function desenhar(cv, { texto, ref, versao, credito, cor, formato }) {
  const [, , fundo, letra, ouro] = CORES_CARTAO.find(c => c[0] === cor) || CORES_CARTAO[0], A = (FORMATOS.find(f => f[0] === formato) || FORMATOS[0])[2];
  cv.width = L; cv.height = A; const x = cv.getContext("2d"); if (!x) return;
  x.fillStyle = fundo; x.fillRect(0, 0, L, A);
  // marca d'água repetida em todo o cartão
  x.save(); x.translate(L / 2, A / 2); x.rotate(-Math.PI / 7); x.globalAlpha = .075; x.fillStyle = letra; x.textAlign = "left"; x.textBaseline = "middle"; x.font = `700 40px ${SANS}`;
  const passo = x.measureText(MARCA).width + 90;
  for (let y = -1200, i = 0; y <= 1200; y += 150, i++) for (let c = -1300 - (i % 2) * passo / 2; c < 1300; c += passo) x.fillText(MARCA, c, y);
  x.restore();
  // no story, o topo e o pé ficam livres: as redes põem botões ali
  const topo = formato === "story" ? 250 : 90, pe = A - (formato === "story" ? 330 : 80);
  x.textBaseline = "alphabetic"; x.textAlign = "center";
  // rodapé: assinatura e, nas versões autorizadas, o crédito da editora
  x.font = `500 22px ${SANS}`; const cred = credito ? quebrar(x, credito, L - 2 * M) : [];
  x.fillStyle = letra; cred.forEach((t, i) => x.fillText(t, L / 2, pe - (cred.length - 1 - i) * 30));
  const yAss = pe - (cred.length ? cred.length * 30 + 18 : 0);
  x.font = `800 34px ${SANS}`; x.fillStyle = ouro; x.fillText(MARCA, L / 2, yAss);
  x.fillRect(L / 2 - 60, yAss - 62, 120, 5);
  // versículo: a maior letra que couber
  const cima = topo + 130, baixo = yAss - 100, REF = 170, larg = L - 2 * M; let tam = 86, linhas, alt;
  for (; ; tam -= 2) { x.font = `400 ${tam}px ${SERIF}`; linhas = quebrar(x, texto, larg); alt = linhas.length * tam * 1.38; if (tam <= 24 || (alt + REF <= baixo - cima && linhas.every(t => x.measureText(t).width <= larg))) break; }
  let y = cima + (baixo - cima - alt - REF) / 2;
  x.fillStyle = ouro; x.font = `700 200px ${SERIF}`; x.fillText("“", L / 2, y + 40);
  x.fillStyle = letra; x.font = `400 ${tam}px ${SERIF}`; linhas.forEach((t, i) => x.fillText(t, L / 2, y + tam + i * tam * 1.38)); y += alt;
  x.fillStyle = ouro; x.font = `800 52px ${SANS}`; x.fillText(ref, L / 2, y + 96);
  x.fillStyle = letra; x.font = `500 30px ${SANS}`; x.fillText(versao, L / 2, y + 146);
}

// Um site não consegue abrir o Instagram ou o TikTok já com a imagem. No celular, a lista de apps do aparelho faz isso; no computador, a imagem é copiada ou baixada.
const REDES = [["whatsapp", "WhatsApp", "https://web.whatsapp.com/", true], ["instagram", "Instagram", "https://www.instagram.com/", false], ["facebook", "Facebook", "https://www.facebook.com/", true], ["tiktok", "TikTok", "https://www.tiktok.com/upload", false]];
const noCelular = arq => { try { return matchMedia("(pointer:coarse)").matches && !!navigator.canShare && navigator.canShare({ files: [arq] }); } catch (_) { return false; } };

function CartaoVerso({ b, c, v, texto, ver }) {
  const [cor, setCor] = useState(prefs.cartaoCor || "marinho"), [formato, setFormato] = useState(prefs.cartaoFormato || "post"), [arq, setArq] = useState(null), tela = useRef();
  const ref = refTxt(b, c, v), on = doOnline(ver), nome = `${versaoInfo(ver).nome} (${sigla(ver)})`, celular = !!arq && noCelular(arq);
  useEffect(() => {      // o arquivo fica pronto antes do toque: o iPhone só compartilha logo depois do toque
    let vivo = true; setArq(null);
    desenhar(tela.current, { texto: texto.trim(), ref, versao: nome, credito: on ? on.licenca.replace(", uso autorizado", "") + ". Usado com permissão. API.Bible" : "", cor, formato });
    tela.current.toBlob(bl => { if (vivo && bl) setArq(new File([bl], `${ref.replace(/[^\p{L}\d]+/gu, "-")}-${sigla(ver)}.png`, { type: "image/png" })); }, "image/png");
    return () => { vivo = false; };
  }, [cor, formato, texto, ver, ref]);
  const guardar = (k, x, set) => { set(x); prefs[k] = x; salvarPrefs(); };
  const baixar = () => { const u = URL.createObjectURL(arq), a = document.createElement("a"); a.href = u; a.download = arq.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); };
  const enviar = async ([, rede, url, cola]) => {
    if (celular) { try { await navigator.share({ files: [arq] }); } catch (e) { if (e.name !== "AbortError") { baixar(); aviso(`Imagem baixada. Abra o ${rede} e escolha a imagem.`, 5000); } } return; }
    let copiou = false;
    if (cola) try { await navigator.clipboard.write([new ClipboardItem({ "image/png": arq })]); copiou = true; } catch (_) {}
    if (!copiou) baixar();
    aviso(copiou ? `Imagem copiada. No ${rede}, cole com Ctrl+V.` : `Imagem baixada. No ${rede}, escolha esse arquivo.`, 7000);
    window.open(url, "_blank", "noopener");
  };
  return <div className="cartao-v">
    <canvas ref={tela} className={formato} role="img" aria-label={`Cartão com ${ref}: ${texto}`} />
    <div className="cv-op">
      <h3 className="sub">Cor do cartão</h3>
      <div className="cv-cores" role="group" aria-label="Cor do cartão">{CORES_CARTAO.map(([id, n, f]) => <button key={id} style={{ background: f }} aria-label={n} title={n} aria-pressed={cor === id} onClick={() => guardar("cartaoCor", id, setCor)} />)}</div>
      <h3 className="sub">Formato</h3>
      <div className="chips" role="group" aria-label="Formato">{FORMATOS.map(([id, n]) => <button key={id} className="chip" aria-pressed={formato === id} onClick={() => guardar("cartaoFormato", id, setFormato)}>{n}</button>)}</div>
      <h3 className="sub">Compartilhar em</h3>
      <div className="cv-redes">{REDES.map(r => <button key={r[0]} className={"btn rede-" + r[0]} disabled={!arq} onClick={() => enviar(r)}>{r[1]}</button>)}</div>
      <p className="suave cv-dica">{celular ? "Ao tocar, o celular mostra a lista de aplicativos. Escolha a rede para enviar a imagem." : "WhatsApp e Facebook: a imagem é copiada, é só colar. Instagram e TikTok: a imagem é baixada para você escolher."}</p>
      <div className="acoes"><button className="btn ghost peq" disabled={!arq} onClick={() => { baixar(); aviso("Imagem baixada"); }}><Ic n="baixar" />Baixar imagem</button>
        <button className="btn ghost peq" onClick={() => { const t = `${ref} (${sigla(ver)}) — ${texto}`; navigator.share ? compartilhar(ref, t) : copiar(t, "Versículo copiado"); }}>Enviar só o texto</button></div>
      <Credito ids={[ver]} />
    </div></div>;
}
export const abrirCartao = (b, c, v, texto, ver) => abrirPainel("Compartilhar · " + refTxt(b, c, v), <CartaoVerso {...{ b, c, v, texto, ver }} />, true);
