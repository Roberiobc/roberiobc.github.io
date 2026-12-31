# RBC_MIND FLOW PRO

Mapas mentais no navegador, gratuitos, sem anúncios, sem login e sem internet depois da primeira abertura.

**Aplicativo:** https://roberiobc.github.io/mind-flow-pro/

## Instalar
| Aparelho | Como |
|---|---|
| Android (Chrome, Edge, Samsung Internet) | Botão **Baixar app** → Instalar. Se nada abrir: menu ⋮ → Instalar app |
| iPhone e iPad | Safari → Compartilhar → **Adicionar à Tela de Início** |
| Windows, Linux, macOS | Chrome ou Edge: botão **Baixar app**. No Safari do Mac: Arquivo → Adicionar ao Dock |

## Rodar no computador
Precisa do Node.js 22 ou mais novo.
```
npm install
npm run dev        # desenvolvimento
npm run build      # gera a pasta dist
npm run preview    # abre a versão gerada
npm test           # testes do núcleo
npx playwright install chromium && npm run test:e2e   # testes de tela (rode o build antes)
```

## Publicação
O arquivo `.github/workflows/publicar-mind-flow.yml`, na raiz do repositório, testa, compila e grava o resultado em `/mind-flow-pro/` sempre que algo muda em `fonte-mind-flow/` na branch `main`. O GitHub Pages publica em seguida.
Para usar em outro repositório: `BASE=/nome-do-repositorio/ npm run build` e publique a pasta `dist`.

## Onde está cada coisa (`src/`)
| Arquivo | Função |
|---|---|
| `tipos.ts`, `modelo.ts` | Dados do mapa e operações (inserir, mover, duplicar, unir, validar importação) |
| `medida.ts`, `estilo.ts` | Tamanho e cores dos tópicos, iguais na tela e na exportação |
| `layout.ts`, `elk.ts` | Os sete layouts. ELK.js roda em Web Worker |
| `motor.ts`, `modelos.ts` | Texto → mapa, repetidos, categorias, conexões, modelos prontos |
| `banco.ts`, `loja.ts` | IndexedDB (Dexie), salvamento automático, versões, desfazer/refazer |
| `exportar.ts` | PNG, SVG, PDF, JSON e Markdown |
| `toque.ts`, `Toques.tsx` | Gestos, vibração, teclado virtual, botão voltar, ditado, folha de ações, apresentação |
| `Painel.tsx`, `Editor.tsx`, `Mapa.tsx`, `Visoes.tsx`, `Detalhes.tsx` | Telas |

As funções "inteligentes" são regras de texto, não IA generativa. Um modelo local pode ser ligado no futuro implementando `MotorInteligente` em `motor.ts`.

## Uso no celular
Toque seleciona (vale até 24 px ao lado) · segurar abre as ações · dois toques editam · deslizar e pinçar funcionam sobre os tópicos · só o tópico selecionado é arrastado · Enter cria a próxima ideia · puxar o cabeçalho para baixo fecha a janela.

## Limitações
- Ditar usa o serviço de voz do navegador, que costuma enviar o áudio ao fabricante (Google, Apple) e precisar de internet. O botão só aparece onde existe suporte. O resto do app continua sem internet.
- A vibração não existe no iPhone. Receber texto de outros apps e os atalhos do ícone funcionam no app instalado no Android.
- Os mapas ficam no navegador de cada aparelho. Não há sincronização: use Backup e Importar para levar de um para outro.
- Limpar os dados do navegador apaga os mapas. No iPhone, o Safari pode apagar dados de sites não instalados após 7 dias sem uso: instale o app e guarde backups.
- É um PWA, não um APK nem um app da App Store.
- O iPhone não permite instalação por botão; o app mostra o passo a passo.
- O PDF contém o mapa como imagem: o texto não pode ser selecionado.
- PNG e PDF de mapas muito grandes saem com definição reduzida; o SVG não tem esse limite.
- Acima de 150 tópicos, os layouts Hierárquico e Fluxograma usam o modo árvore do ELK, que ignora as conexões livres no cálculo.
- Editar o mesmo mapa em duas abas ao mesmo tempo: vale o último salvamento.
- O modo de instalação avisa o contador público da página RBC (1 por aparelho). Nenhum dado do usuário ou dos mapas é enviado.

## Licenças
React, React Flow (atribuição mantida no canto do mapa), Motion, Zustand, Tailwind CSS, Vite e vite-plugin-pwa: MIT. Lucide: ISC. Dexie: Apache 2.0. ELK.js: EPL 2.0. Bricolage Grotesque: OFL.
