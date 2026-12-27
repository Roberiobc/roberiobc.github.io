/* Conta opcional (e-mail + senha) para sincronizar progresso e anotações entre aparelhos.
   Usa Firebase Authentication + Firestore, carregados só quando necessário. O app funciona normalmente sem conta e sem internet.
   As chaves abaixo são PÚBLICAS por desenho (identificam o projeto); a proteção está nas regras do banco (cada pessoa só acessa o próprio documento). */
(function () {
  "use strict";
  const CFG = {
    apiKey: "AIzaSyBPJ6HByz1TmXgt5yktf_k9RDpySj11Mh8",
    authDomain: "biblia-concordancia-rbc.firebaseapp.com",
    projectId: "biblia-concordancia-rbc",
    storageBucket: "biblia-concordancia-rbc.firebasestorage.app",
    messagingSenderId: "185412572854",
    appId: "1:185412572854:web:0672cfe9a3206aeac63817"
  };
  const V = "10.14.1", BASE = "https://www.gstatic.com/firebasejs/" + V + "/";
  const FLAG = "bc-conta-ativa", ULT = "bc-conta-ultima";
  let api = null, F = null, auth = null, db = null, user = null, ocupado = false, timer = null, pronto = null;

  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} },
    del: k => { try { localStorage.removeItem(k); } catch (_) {} }
  };

  async function carregar() {
    if (pronto) return pronto;
    pronto = (async () => {
      const [A, B, C] = await Promise.all([import(BASE + "firebase-app.js"), import(BASE + "firebase-auth.js"), import(BASE + "firebase-firestore.js")]);
      F = Object.assign({}, A, B, C);
      const app = F.initializeApp(CFG);
      auth = F.getAuth(app); auth.languageCode = "pt-BR";
      db = F.getFirestore(app);
      await new Promise(res => { let ok = false; F.onAuthStateChanged(auth, u => { user = u; if (!ok) { ok = true; res(); } else atualizarTela(); }); });
      return true;
    })().catch(e => { pronto = null; throw e; });
    return pronto;
  }

  const ERROS = {
    "auth/invalid-email": "E-mail inválido. Confira se digitou certo.",
    "auth/missing-password": "Digite a senha.",
    "auth/weak-password": "Senha fraca: use pelo menos 6 caracteres.",
    "auth/email-already-in-use": "Este e-mail já tem conta. Use “Entrar” ou “Esqueci minha senha”.",
    "auth/user-not-found": "Não achamos conta com este e-mail.",
    "auth/wrong-password": "Senha incorreta.",
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
    "auth/network-request-failed": "Sem internet no momento. Tente de novo quando conectar.",
    "auth/requires-recent-login": "Por segurança, saia, entre de novo e repita esta ação.",
    "permission-denied": "Sem permissão para sincronizar. Tente sair e entrar de novo."
  };
  const msgErro = e => ERROS[e && e.code] || "Não foi possível concluir (" + ((e && (e.code || e.message)) || "erro") + ").";

  // ---- mesclagem: nunca perde dados de nenhum dos lados ----
  function mesclar(loc, rem) {
    rem = rem || {};
    const o = {};
    o.lidos = Object.assign({}, rem.lidos);
    for (const [k, v] of Object.entries(loc.lidos || {})) o.lidos[k] = (o.lidos[k] && o.lidos[k] < v) ? o.lidos[k] : v;
    o.dias = Object.assign({}, rem.dias);
    for (const [k, v] of Object.entries(loc.dias || {})) o.dias[k] = Math.max(+o.dias[k] || 0, +v || 0);
    o.medalhas = Object.assign({}, rem.medalhas, loc.medalhas);
    // anotações: a mais recente vale (inclusive se foi apagada); sem data, junta as duas para não perder nada
    const tl = loc.notasT || {}, tr = rem.notasT || {};
    o.notasT = porHora(tl, tr, x => x);
    o.notas = Object.assign({}, rem.notas);
    for (const k of Object.keys(o.notas)) if (!(loc.notas || {})[k] && tl[k] && tl[k] > (tr[k] || 0)) delete o.notas[k];
    for (const [k, v] of Object.entries(loc.notas || {})) {
      const r = o.notas[k];
      if (!r && tr[k] && tr[k] > (tl[k] || 0)) continue;
      if (tl[k] && tr[k]) { o.notas[k] = tl[k] >= tr[k] ? v : r; continue; }
      o.notas[k] = (!r || r === v) ? v : (r.includes(v) ? r : v.includes(r) ? v : v + "\n— (outro aparelho) —\n" + r);
    }
    const pl = loc.plano || {}, pr = rem.plano || {};
    const base = Object.keys(pr.inicio || {}).length > Object.keys(pl.inicio || {}).length ? pr : pl;
    o.plano = { modo: base.modo || "365", inicio: Object.assign({}, pr.inicio, pl.inicio) };
    // novidades da versão 3: favoritos, cores e hinos (vale o mais recente), planos por tema e histórico
    ["favs", "cores", "favHinos"].forEach(c => { o[c] = porHora(loc[c], rem[c], x => (x && x.t) || 0); });
    // versão 3.1: versão de origem das notas, aplicação pessoal, planos próprios, conclusões, meta e hinos vistos
    o.notasV = Object.assign({}, rem.notasV, loc.notasV);
    Object.keys(o.notasV).forEach(k => { if (!o.notas[k]) delete o.notasV[k]; });
    ["aplic", "plp", "concl"].forEach(c => { o[c] = porHora(loc[c], rem[c], x => (x && x.t) || 0); });
    const ml = loc.meta || {}, mr = rem.meta || {}; o.meta = (mr.t || 0) > (ml.t || 0) ? mr : ml;
    const hs = new Set();
    o.histH = [].concat(loc.histH || [], rem.histH || []).sort((a, b) => b.t - a.t).filter(h => !hs.has(h.n) && hs.add(h.n)).slice(0, 60);
    o.esq = Math.max(loc.esq || 0, rem.esq || 0) || undefined;
    o.pl = {};
    [rem.pl, loc.pl].forEach(p => Object.entries(p || {}).forEach(([id, m]) => { o.pl[id] = Object.assign(o.pl[id] || {}, m); }));
    const vistos = new Set();
    o.hist = [].concat(loc.hist || [], rem.hist || []).sort((a, b) => b.t - a.t).filter(h => { const k = h.b + "." + h.c + "." + new Date(h.t).toDateString(); return !vistos.has(k) && vistos.add(k); }).slice(0, 200);
    return o;
  }
  function porHora(a, b, hora) {
    const o = Object.assign({}, b);
    for (const [k, v] of Object.entries(a || {})) if (!(k in o) || hora(v) >= hora(o[k])) o[k] = v;
    return o;
  }
  const dados = () => ({ esq: api.est.esq, notasV: api.est.notasV, aplic: api.est.aplic, plp: api.est.plp, concl: api.est.concl, meta: api.est.meta, histH: api.est.histH, favs: api.est.favs, cores: api.est.cores, favHinos: api.est.favHinos, pl: api.est.pl, hist: api.est.hist, notasT: api.est.notasT, lidos: api.est.lidos, dias: api.est.dias, medalhas: api.est.medalhas, notas: api.est.notas, plano: api.est.plano });
  const ref = () => F.doc(db, "usuarios", user.uid);

  async function sincronizar(forcarLocal) {
    if (!user || ocupado) return false;
    ocupado = true; atualizarTela();
    try {
      let final = dados();
      if (!forcarLocal) {
        const snap = await F.getDoc(ref());
        if (snap.exists()) {
          let rem = null; try { rem = JSON.parse(snap.data().est); } catch (_) {}
          final = mesclar(final, rem);
          Object.assign(api.est, final);
          api.salvarLocal(); api.atualizar();
        }
      }
      await F.setDoc(ref(), { est: JSON.stringify(final), t: Date.now(), email: user.email || "" });
      ls.set(ULT, String(Date.now()));
      return true;
    } catch (e) { api.aviso(msgErro(e), 4500); return false; }
    finally { ocupado = false; atualizarTela(); }
  }
  function agendar(forcarLocal) {
    if (!user) return;
    clearTimeout(timer); timer = setTimeout(() => sincronizar(!!forcarLocal), 4000);
  }

  // ---- interface ----
  const hora = () => { const t = +ls.get(ULT); return t ? new Date(t).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "ainda não"; };
  let modo = "entrar", msg = "", tipoMsg = "";
  function telaHTML() {
    const e = api.esc;
    if (user) return `
      <div class="conta-ok" data-conta-raiz><p><b>✓ Conectado</b><br><span class="suave">${e(user.email)}</span></p>
        <p class="suave" style="font-size:.84rem">Seu progresso de leitura, medalhas, planos, favoritos, marcações e anotações são sincronizados entre os seus aparelhos. Última sincronização: <b>${e(hora())}</b>.</p>
        ${msg ? `<p class="conta-msg ${tipoMsg}">${e(msg)}</p>` : ""}
        <div class="acoes"><button class="btn ouro" data-ct="sync" ${ocupado ? "disabled" : ""}>${ocupado ? "Sincronizando…" : "Sincronizar agora"}</button><button class="btn ghost" data-ct="sair">Sair</button></div>
        <details class="suger" style="margin-top:14px"><summary>Privacidade e exclusão</summary>
          <p class="suave" style="font-size:.82rem">Guardamos apenas o seu e-mail e os dados de leitura acima, no Firebase (Google), e o acesso é liberado só para a sua conta. Não há anúncios nem venda de dados. Você pode apagar tudo a qualquer momento:</p>
          <div class="acoes"><button class="btn ghost peq" data-ct="excluir">Excluir minha conta e meus dados da nuvem</button></div></details></div>`;
    return `<div data-conta-raiz>
      <p class="suave" style="font-size:.88rem">Opcional. Crie uma conta para <b>não perder o progresso</b> e usar a Bíblia em mais de um aparelho. Sem conta, tudo continua funcionando normalmente neste aparelho.</p>
      <div class="conta-abas" role="tablist"><button class="${modo === "entrar" ? "on" : ""}" data-ct="m-entrar" role="tab">Entrar</button><button class="${modo === "criar" ? "on" : ""}" data-ct="m-criar" role="tab">Criar conta</button></div>
      <form id="formConta" novalidate>
        <label class="conta-l">E-mail<input id="cEmail" type="email" inputmode="email" autocomplete="email" placeholder="seu@email.com" required></label>
        <label class="conta-l">Senha ${modo === "criar" ? "(crie a sua, mínimo 6 caracteres)" : ""}<input id="cSenha" type="password" autocomplete="${modo === "criar" ? "new-password" : "current-password"}" minlength="6" required></label>
        <label class="conta-v"><input type="checkbox" id="cVer"> Mostrar senha</label>
        ${msg ? `<p class="conta-msg ${tipoMsg}" role="status">${e(msg)}</p>` : ""}
        <div class="acoes"><button class="btn ouro" type="submit" ${ocupado ? "disabled" : ""}>${ocupado ? "Aguarde…" : modo === "criar" ? "Criar conta" : "Entrar"}</button></div>
        ${modo === "entrar" ? '<p style="margin-top:10px"><button type="button" class="link-btn" data-ct="esqueci">Esqueci minha senha</button></p>' : ""}
      </form>
      <p class="suave" style="font-size:.76rem;margin-top:12px">Qualquer e-mail serve (Gmail, Hotmail, Outlook, Yahoo, UOL…). Guardamos só o e-mail e os dados de leitura, para sincronizar. Você pode excluir a conta quando quiser.</p></div>`;
  }
  function atualizarTela() {
    const c = document.getElementById("painelCorpo");
    if (c && c.querySelector("[data-conta-raiz]")) {
      const em = c.querySelector("#cEmail"), v = em ? em.value : "";
      c.innerHTML = telaHTML(); const n = c.querySelector("#cEmail"); if (n && v) n.value = v;
    }
    const r = document.getElementById("resumoConta"); if (r) r.innerHTML = resumo();
  }
  function resumo() {
    if (!api) return "";
    return ls.get(FLAG) ? (user ? `✓ ${api.esc(user.email)}` : "Conta conectada") : "Sincronize entre aparelhos";
  }
  function definir(m, t) { msg = m || ""; tipoMsg = t || ""; atualizarTela(); }

  async function enviarForm() {
    const c = document.getElementById("painelCorpo");
    const email = (c.querySelector("#cEmail").value || "").trim(), senha = c.querySelector("#cSenha").value || "";
    if (!email) return definir("Digite o seu e-mail.", "erro");
    if (!senha) return definir("Digite a senha.", "erro");
    ocupado = true; definir("", "");
    try {
      if (modo === "criar") {
        const r = await F.createUserWithEmailAndPassword(auth, email, senha);
        try { await F.sendEmailVerification(r.user); } catch (_) {}
        api.aviso("Conta criada! Enviamos um e-mail de confirmação.", 4500);
      } else await F.signInWithEmailAndPassword(auth, email, senha);
      ls.set(FLAG, "1"); user = auth.currentUser; ocupado = false;
      await sincronizar(false);
      definir("Pronto! Progresso sincronizado.", "ok");
    } catch (e) { ocupado = false; definir(msgErro(e), "erro"); }
  }
  async function esqueci() {
    const c = document.getElementById("painelCorpo"), email = (c.querySelector("#cEmail").value || "").trim();
    if (!email) return definir("Digite seu e-mail acima e toque de novo em “Esqueci minha senha”.", "erro");
    try {
      await F.sendPasswordResetEmail(auth, email);
      definir("Enviamos um link para criar uma nova senha. Se não chegar em alguns minutos, olhe a caixa de spam.", "ok");
    } catch (e) { definir(msgErro(e), "erro"); }
  }
  async function excluir() {
    if (!user || !confirm("Excluir sua conta e apagar da nuvem o seu progresso e anotações? Os dados deste aparelho continuam. Esta ação não tem volta.")) return;
    try {
      try { await F.deleteDoc(ref()); } catch (_) {}
      await F.deleteUser(user);
      ls.del(FLAG); ls.del(ULT); user = null; definir("Conta excluída.", "ok"); api.aviso("Conta excluída");
    } catch (e) { definir(msgErro(e), "erro"); }
  }

  async function abrir() {
    msg = ""; tipoMsg = "";
    api.abrirPainel("Minha conta", '<div class="carregando">Carregando…</div>');
    try { await carregar(); }
    catch (e) { document.getElementById("painelCorpo").innerHTML = '<p class="vazio">Sem internet agora. A conta precisa de conexão para entrar ou sincronizar. Seu progresso continua salvo neste aparelho.</p>'; return; }
    const c = document.getElementById("painelCorpo");
    c.innerHTML = telaHTML();
    if (!c.dataset.ligadoConta) {
      c.dataset.ligadoConta = "1";
      c.addEventListener("click", e => {
        const b = e.target.closest("[data-ct]"); if (!b) return;
        const a = b.dataset.ct;
        if (a === "m-entrar" || a === "m-criar") { modo = a === "m-criar" ? "criar" : "entrar"; definir("", ""); }
        else if (a === "sync") sincronizar(false).then(ok => ok && definir("Sincronizado.", "ok"));
        else if (a === "sair") F.signOut(auth).then(() => { ls.del(FLAG); user = null; definir("", ""); api.aviso("Você saiu da conta"); });
        else if (a === "esqueci") esqueci();
        else if (a === "excluir") excluir();
      });
      c.addEventListener("submit", e => { if (e.target.id === "formConta") { e.preventDefault(); enviarForm(); } });
      c.addEventListener("change", e => { if (e.target.id === "cVer") c.querySelector("#cSenha").type = e.target.checked ? "text" : "password"; });
    }
  }

  window.RBCConta = {
    init(a) {
      api = a;
      // quem já entrou antes: reconecta em segundo plano (se houver internet) e sincroniza ao abrir o app
      if (ls.get(FLAG) && navigator.onLine) carregar().then(() => { if (user) sincronizar(false); }).catch(() => {});
    },
    abrir, agendar, resumo, mesclar,
    conectada: () => !!ls.get(FLAG)
  };
})();
