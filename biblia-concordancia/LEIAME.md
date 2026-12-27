# RBC_Bíblia de Estudo e Harpa Cristã
Palavra • Louvor • Estudo • Comunhão. PWA gratuito e offline, publicado no GitHub Pages.

**Endereço:** https://roberiobc.github.io/biblia-concordancia/
A pasta continua se chamando `biblia-concordancia` de propósito: se ela mudar, quem já instalou deixa de receber atualizações e perde o acesso aos próprios dados.

## Onde está cada coisa
- `fonte-biblia/` (na raiz do repositório): código-fonte em React + Vite. É aqui que se edita.
- `biblia-concordancia/`: app publicado. `assets/` é gerado pelo Vite; não edite à mão.
  - `sw.js` (offline), `manifest.json`, `instalar.js`, `conta.js` (conta opcional)
  - `data/canonical/` textos bíblicos · `data/study/` léxico, notas e tradição · `data/harpa/harpa.json` hinos
  - `app.js` e `styles.css` soltos são do app antigo e já não são usados. Podem ser apagados.

## Instalar, alterar e publicar
1. Instale o Node.js 20 ou mais novo.
2. Na pasta `fonte-biblia`: `npm install` e depois `npm run dev` para testar no computador.
3. Troque o número em `VERSAO`, no começo de `biblia-concordancia/sw.js` (ex.: `bc-v34`).
4. Rode os testes: `npm run teste` (unidade e telas) e `npm run e2e` (Chrome). Depois, `npm run build` (confere tipos e integridade). O resultado vai direto para `biblia-concordancia/`.
5. Envie ao GitHub as pastas `biblia-concordancia` e `fonte-biblia`. Em cerca de 1 minuto está no ar, e os aparelhos instalados recebem na próxima abertura com internet.

## Conteúdos
- **Nova versão da Bíblia** (só domínio público ou licença aberta): dois arquivos `SIGLA-1.json` (AT) e `SIGLA-2.json` (NT) em `data/canonical/`, no formato `[livro][capítulo][versículo]`, mais uma linha em `versions.json` com licença e crédito.
- **Corrigiu um texto?** Aumente o número do arquivo em `data/conteudo.json`. Os aparelhos baixam só o que mudou.
- **Equivalências da pesquisa:** lista `GRUPOS` em `fonte-biblia/src/texto.js`.
- **Planos:** `fonte-biblia/src/planos.js`.
- **Letras da Harpa:** só entram com domínio público confirmado ou autorização. Em `harpa.json`, cada hino aceita `e` (estrofes), `r` (coro) e `a` (autor ou autorização). O critério atual está em `fonte-biblia/ferramentas/gerar-harpa.mjs`.

## Dados do usuário
Ficam no aparelho: IndexedDB `rbc-biblia` e cópia em `localStorage` (`bc.prefs.v1`, `bc.estado.v1`, as mesmas chaves do app antigo). Não renomeie essas chaves.

O campo `est.esq` guarda a versão do esquema. Mudanças entram em `src/migrar.ts`, só acrescentando campos. As cópias automáticas ficam em outro banco, `rbc-biblia-copias`.

## Versão 3.1 (27/12/2026)
- **Enciclopédia:** textos em `fonte-biblia/conteudo/*.txt`; gere com `npm run conteudo`, que confere cada referência nas 6 traduções.
- **Referências e mapas:** `fonte-biblia/ferramentas/gerar-referencias.py`. **Integridade:** `data/integridade.json`, gerado no build.
- **Relatório, inventário, licenças e pendências:** `fonte-biblia/RELATORIO-3.1.md`.

## Página do projeto
Desde 27/12/2026 o app é divulgado em `/raizes-biblicas/` (RBC · Raízes Bíblicas Cristãs), projeto pessoal e sem fins lucrativos. Ele saiu da página comercial e não usa mais o `rbc-convite.js`. O endereço do app não mudou, para ninguém perder os dados.
