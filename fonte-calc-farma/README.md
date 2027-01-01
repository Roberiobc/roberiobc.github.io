# RBC_Calc Farma

Calcula quantas caixas ou frascos o tratamento precisa, ou quanto tempo a embalagem dura.

**Aplicativo:** https://roberiobc.github.io/calc-farma/

TypeScript, React, Vite, Tailwind CSS, componentes no padrão shadcn/ui (Radix), Motion, Zustand, Dexie (IndexedDB) e decimal.js. Fonte Hanken Grotesk (OFL).

## Rodar
Precisa do Node.js 22 ou mais novo.
```
npm install
npm run dev
npm test                               # contas
SAIDA=../calc-farma npm run build      # gera o app publicado
```

## Onde está cada coisa (`src/`)
| Arquivo | Função |
|---|---|
| `nucleo.ts` | Todas as regras de cálculo e os textos do resultado |
| `loja.ts`, `banco.ts` | Estado da tela, histórico e produtos |
| `telas/` | Calcular, Histórico, Produtos e Ajustes |
| `Embalagens.tsx` | Desenho das caixas e frascos |

## Android e iOS no futuro
`capacitor.config.json` já está pronto. Gere com `BASE=./ npm run build` e siga a instalação do Capacitor.

## Limites
- O app não indica dose, não verifica limite de receita de controlados e não traz dados de bula.
- Histórico e produtos ficam só no aparelho.
