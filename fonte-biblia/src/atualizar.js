// Atualização de conteúdos: compara data/conteudo.json com o que está salvo e baixa de novo só o que mudou.
const CHAVE = "bc.conteudo";
export async function atualizarConteudos() {
  if (!navigator.onLine || !window.caches) return;
  try {
    const r = await fetch("data/conteudo.json?agora=" + Date.now(), { cache: "no-store" }); if (!r.ok) return;
    const novo = (await r.json()).arquivos, velho = JSON.parse(localStorage.getItem(CHAVE) || "{}");
    for (const [arq, rev] of Object.entries(novo)) {
      if ((velho[arq] || 1) !== rev && await caches.match(arq)) { const x = await fetch(arq + "?rev=" + rev, { cache: "reload" }); if (!x.ok) continue; }
      velho[arq] = rev;
    }
    localStorage.setItem(CHAVE, JSON.stringify(velho));
  } catch (_) {}
}
