# Como editar o site da RBC Gestão Inteligente

Tudo o que muda com frequência está em um único arquivo: `fonte-site/dados.json`.
Ao salvar esse arquivo no GitHub, a automação "Publicar site" refaz as páginas sozinha em cerca de dois minutos. Acompanhe na aba **Actions**.

## Trocar WhatsApp, e-mail, LinkedIn ou foto
Edite o bloco `contato`. O número de WhatsApp vai com 55 + DDD, só dígitos.
Para a foto: envie o arquivo para `site/img/` e escreva o nome dele em `"foto"` (exemplo: `"roberio.jpg"`). Vazio, o site mostra o logotipo.

## Adicionar um aplicativo
1. Publique o app em uma pasta própria na raiz (exemplo: `controle-metas/`).
2. Envie uma captura de tela em `.webp` para `site/img/` (exemplo: `controle-metas-1.webp`).
3. Em `dados.json`, copie um bloco inteiro de `solucoes`, cole no fim da lista e troque os textos.
   `categoria` aceita: `comercial`, `operacional`, `indicadores`, `produtividade` ou `personalizados`.

   O que cada texto faz: `chamada` é a promessa (título), `descricao` explica como, `problema` é a dor, `cena` mostra o uso na prática, `funcoes` são os ganhos, `dados` diz onde as informações ficam e `seo` aparece no Google e no WhatsApp.
   Se houver plano pago, acrescente `"pago": true` e revise a resposta "É grátis mesmo?" em `gerar.mjs`.
4. Use no app o mesmo `instalar.js` dos outros. Ele faz o botão "Baixar grátis" (link com `?instalar=1`) funcionar.

O cartão, a página própria, o rodapé e o sitemap são criados sozinhos. Quando entrar o primeiro app de `indicadores`, o espaço reservado some.
Se algo estiver errado (imagem que não existe, categoria trocada), a automação para, avisa o motivo e o site continua como estava.

Opcional: imagem de compartilhamento própria em `site/img/og-PASTA.jpg` (1200 × 630). Sem ela, o site usa a imagem geral.

## Não edite à mão
`index.html`, `404.html`, `solucoes/`, `sitemap.xml` e `robots.txt` são gerados e seriam sobrescritos.
Aparência: `site/site.css`. Interações e painel de exemplo: `site/site.js`. Textos das seções: `fonte-site/gerar.mjs`.

Para gerar no computador: `node fonte-site/gerar.mjs`
