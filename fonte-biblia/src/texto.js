// Normalização textual e dicionário de equivalências. Nada aqui altera as Escrituras: são só cópias internas para a busca.
export function semAcento(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
export function palavras(s) {            // [{w: normalizada, i: início, f: fim}] sobre o texto original
  const r = [], re = /[\p{L}\p{N}]+/gu; let m;
  while ((m = re.exec(s))) r.push({ w: semAcento(m[0]), i: m.index, f: m.index + m[0].length });
  return r;
}
// Grafia antiga → forma comum (a Almeida 1911 traz "creou", "abysmo", "Christo", "Pae", "vasia"...)
const ANTIGAS = { egreja: "igreja", egrejas: "igrejas", jehovah: "jeova", edade: "idade", edades: "idades", poude: "pode", quasi: "quase", sinao: "senao", deante: "diante" };
const memo = new Map();
export function grafia(w) {
  let x = memo.get(w); if (x !== undefined) return x;
  x = ANTIGAS[w] || w;
  x = x.replace(/ph/g, "f").replace(/th/g, "t").replace(/chr/g, "cr").replace(/rh/g, "r").replace(/y/g, "i").replace(/^sc(?=[ei])/, "c")
    .replace(/ct/g, "t").replace(/pt/g, "t").replace(/([bcdfglmnptz])\1/g, "$1").replace(/([aeiou])s(?=[aeiou])/g, "$1z")
    .replace(/ae(s?)$/, "ai$1").replace(/([^d])eo(s?)$/, "$1eu$2").replace(/eou$/, "iou");
  memo.set(w, x); return x;
}
// Palavras que as traduções alternam para o mesmo termo. Para ampliar, acrescente um grupo entre barras.
// "~" na frente = variante rara: entra na busca, mas não aparece na lista mostrada ao usuário.
const GRUPOS = `Senhor Jeová Yahweh ~iahweh ~iahveh ~javé ~yhwh | amor caridade | Messias Cristo | aliança pacto concerto | Consolador Paracleto | Verbo Palavra | servo escravo | servos escravos
gentios nações pagãos | perdão remissão | propiciação expiação | misericórdia benignidade | longanimidade paciência | regozijo alegria júbilo gozo | tribulação aflição | tribulações aflições | temor medo
iniquidade maldade perversidade | iniquidades maldades | ímpio perverso | ímpios perversos | Sheol Seol Hades inferno | templo santuário | rocha penha rochedo | caminho vereda senda | caminhos veredas
esposa mulher | esposo marido | virgem donzela | jovem moço mancebo | cobiça concupiscência | vaidade ilusão | oferta oblação | ofertas oblações | deserto ermo | Davi David | Jacó Jacob | Isaque Isaac | José Joseph
retidão justiça | trombeta buzina | presbíteros anciãos`;
const EQUIVALENCIAS = GRUPOS.split(/[|\n]/).map(l => l.trim().split(" ").map(x => ({ rara: x[0] === "~", nome: x.replace("~", ""), g: grafia(semAcento(x.replace("~", ""))) })));
const MAPA = new Map();
EQUIVALENCIAS.forEach(l => l.forEach(x => MAPA.set(x.g, l[0].g)));
export const conceito = w => { const g = grafia(w); return MAPA.get(g) || g; };
export const equivalentesDe = w => { const g = grafia(w), l = EQUIVALENCIAS.find(e => e.some(x => x.g === g)); return l ? l.filter(x => x.g !== g && !x.rara).map(x => x.nome) : []; };
export const ARTIGOS = new Set(["o", "a", "os", "as"]);
export const LIGACAO = new Set("o a os as um uma uns umas de do da dos das e em no na nos nas que se por para com ao aos me te lhe ha".split(" "));
