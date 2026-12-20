# Bíblia e Concordância (PWA offline)

App bíblico 100% estático (HTML, CSS e JavaScript puro) para o GitHub Pages. Funciona sem internet depois do primeiro acesso.

## Estrutura
```
index.html · styles.css · app.js · sw.js · manifest.json · instalar.js
icons/                    ícones do app (192, 512, maskable, apple-touch)
data/canonical/           Bíblias em JSON local
   meta.json              livros, abreviações e nº de versículos por capítulo
   versions.json          catálogo de versões (o app lê esta lista)
   TB, ALM1911, BLIVRE, BDL, ONBV, BPM (.json)
data/study/
   strong.json            léxico no formato Strong (hebraico, aramaico, grego)
   notes.json             dispensações + notas por versículo
tools/                     scripts Python que geram os JSONs
```

## Publicar
Copie a pasta inteira para uma subpasta do repositório `roberiobc.github.io` (ex.: `biblia-concordancia/`). O app usa só caminhos relativos. Endereço final: `https://roberiobc.github.io/biblia-concordancia/`.
Ao alterar qualquer arquivo do app, troque `VERSAO` no começo do `sw.js` (ex.: `bc-v2`) para que os aparelhos recebam a atualização.

## Injetar o JSON completo de outra versão (repositório damarals/biblias)
O app lê o mesmo formato do `damarals/biblias`. Para acrescentar uma versão de domínio público/licença aberta:
1. Baixe o JSON (ex.: `https://github.com/damarals/biblias/releases/latest/download/ALM1911.json`).
2. Rode `python3 tools/build_data.py <pasta_dos_json> data/canonical` (ajuste a lista `vers` do script) ou copie o JSON direto para `data/canonical/`.
   Formato aceito: `[ [ [versículo, ...] (capítulo), ... ] (livro), ... ]`, 66 livros em ordem canônica.
3. Acrescente uma linha em `data/canonical/versions.json` (`id`, `nome`, `sigla`, `ano`, `licenca`, `arquivo`).
4. Troque `VERSAO` no `sw.js`. A nova versão aparece em **Mais → Versão da Bíblia** e é salva para uso offline na primeira escolha.

Não inclua NAA, ARA, NVI nem a ARC moderna: têm direitos autorais.

## Ampliar o estudo
- **Léxico:** edite os dicionários em `tools/build_study.py` (função `add(...)`) e rode `python3 tools/build_study.py data/study`. Campos: código Strong, original, transliteração, fonética em português, classe gramatical, significado literal e palavras-chave em português.
- **Notas dispensacionalistas:** use `note('livro.cap.vers', ['H7225', ...], 'texto', fonte)`. Livro vai de 0 (Gênesis) a 65 (Apocalipse). As notas atuais são **sínteses** na linha de Scofield, Darby e Bullinger, não citações. Se for colar trechos literais de obras antigas, confirme que a edição (e a tradução para o português) está em domínio público e cite a fonte.

## Converter USFX (eBible.org / seven1m/open-bibles)
`python3 tools/usfx_to_json.py por-xxx.usfx.xml data/canonical/XXX.json data/canonical/meta.json` converte arquivos USFX para o formato do app (BDL, ONBV e BPM foram feitas assim). As licenças CC BY e CC BY-SA exigem crédito: preencha o campo `credito` em `versions.json` (o app o mostra em Mais → Sobre).
