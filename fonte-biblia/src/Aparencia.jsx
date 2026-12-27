import { useEstado, prefs, salvarPrefs } from "./estado.js";
const FONTES = [["Pequeno", 16], ["Médio", 19], ["Grande", 22], ["Extra-grande", 27], ["Máximo", 33]];
const LINHAS = [["Compacto", 1.45], ["Normal", 1.75], ["Amplo", 2.05], ["Extra-amplo", 2.4]];
const TEMAS = [["claro", "Claro", "Branco"], ["sepia", "Sépia", "Leitura papel"], ["escuro", "Escuro", "Cinza grafite"], ["contraste", "Alto contraste", "Preto OLED + amarelo"]];
export function aplicarAparencia() {
  const r = document.documentElement;
  prefs.fonte = Math.min(Math.max(+prefs.fonte || 0, 0), 4); prefs.linha = Math.min(Math.max(+prefs.linha || 0, 0), 3);
  r.style.setProperty("--fs", FONTES[prefs.fonte][1] + "px"); r.style.setProperty("--lh", LINHAS[prefs.linha][1]);
  r.style.setProperty("--fam", prefs.fam === "serif" ? "var(--serif)" : "var(--sans)");
  r.dataset.theme = prefs.tema;
  document.getElementById("metaTema").content = prefs.tema === "contraste" ? "#000000" : "#04163f";
}
const mudar = o => { Object.assign(prefs, o); aplicarAparencia(); salvarPrefs(); };
export default function Aparencia() {
  useEstado();
  return <>
    <div className="ctl"><span className="rot">Tamanho da letra</span>
      <button className="pm" aria-label="Diminuir letra" disabled={prefs.fonte === 0} onClick={() => mudar({ fonte: prefs.fonte - 1 })}>A−</button><span className="val">{FONTES[prefs.fonte][0]}</span>
      <button className="pm" aria-label="Aumentar letra" disabled={prefs.fonte === 4} onClick={() => mudar({ fonte: prefs.fonte + 1 })}>A+</button></div>
    <div className="ctl"><span className="rot">Espaço entre linhas</span>
      <button className="pm" aria-label="Diminuir espaçamento" disabled={prefs.linha === 0} onClick={() => mudar({ linha: prefs.linha - 1 })}>−</button><span className="val">{LINHAS[prefs.linha][0]}</span>
      <button className="pm" aria-label="Aumentar espaçamento" disabled={prefs.linha === 3} onClick={() => mudar({ linha: prefs.linha + 1 })}>+</button></div>
    <div className="ctl"><span className="rot">Tipo de letra</span>
      <button className="chip" aria-pressed={prefs.fam === "serif"} onClick={() => mudar({ fam: "serif" })}>Com serifa</button>
      <button className="chip" aria-pressed={prefs.fam === "sans"} onClick={() => mudar({ fam: "sans" })}>Sem serifa</button></div>
    <h3 className="sub">Tema / tela de fundo</h3>
    <div className="temas">{TEMAS.map(t => <button key={t[0]} className={"tema-op t-" + t[0]} aria-pressed={prefs.tema === t[0]} onClick={() => mudar({ tema: t[0] })}>{t[1]}<small>{t[2]}</small></button>)}</div>
    <h3 className="sub">Pré-visualização</h3>
    <p className="previa">No princípio, criou Deus o céu e a terra.</p>
  </>;
}
