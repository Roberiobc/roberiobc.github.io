# RBC_Bíblia de Estudo e Harpa Cristã — relatório da versão 3.1 (Prompt Mestre 2.0)
27/12/2026 · app 3.1.0 · service worker bc-v33 · esquema de dados 4

## Preservado
Endereço, escopo, chaves `bc.prefs.v1` e `bc.estado.v1`, banco `rbc-biblia` (mesma versão), 6 traduções, léxico (130 termos), notas, vozes da tradição, 640 hinos (101 com letra), 7 planos, medalhas, pesquisa em 3 categorias, troca pontual de versão, 5 cores, 4 temas, conta opcional, instalador e convite RBC.

## Novo
| Seção do prompt | Entregue |
|---|---|
| 2 Acessibilidade | Concentração, apresentação (Bíblia e Harpa), leitura em voz alta com 5 velocidades |
| 3 Traduções | Tamanho, situação e conferência SHA-256 por pacote; 7 versões protegidas listadas como indisponíveis; ONBV conferida no eBible.org (CC BY-SA 4.0) |
| 4 Leitura | Leitura contínua; comparação em cartões no celular; versão de origem em favoritos, cores e notas |
| 5 Pesquisa | 42 assuntos selecionados, separados dos resultados textuais |
| 6 Estudo | 143.204 referências cruzadas em 26.192 versículos; contexto dos 66 livros; 56 verbetes, 57 personagens, 49 lugares em 2 mapas, 32 marcos, 20 costumes; aplicação pessoal |
| 7 Harpa | Hinos recentes e apresentação com coro após cada estrofe |
| 8 Planos | Planos próprios, meta, lembrete por agenda (.ics), ajuste de atrasos, conclusões |
| 9 Dados | Backup versão 3 com senha (AES-GCM) e verificação; até 6 cópias automáticas; política de privacidade |
| 11–13 | TypeScript nos módulos novos, Vitest, React Testing Library e Playwright |

Corrigido: a tela inicial passava da largura em celulares de até 390 px, e o backup só levava as letras próprias se a Harpa já tivesse sido aberta.

## Testes
**Executados e aprovados:** verificação de tipos; 31 testes de unidade e tela; 13 de ponta a ponta no Chrome (navegação em 320, 390 e 1280 px, leitura, troca pontual, voz simulada, pesquisa, comparação, Harpa, planos, mapa, backup, temas, uso sem internet e atualização real da bc-v32 com dados preservados).

**Não testado:** aparelhos físicos (Android e iPhone), voz real, leitor de tela, auditoria de contraste, criação de conta, sincronização entre aparelhos e acesso cruzado entre duas contas no Firestore (o emulador não pôde ser baixado).

## Parcial
- TypeScript: os módulos antigos continuam em JavaScript e serão convertidos aos poucos.
- Léxico: 130 termos. A concordância por lemas depende dessa cobertura.
- Dicionário e enciclopédia: seleção inicial, escrita com apoio de IA a partir das passagens. Precisa de revisão teológica.

## Pendente ou bloqueado
- ARC, ARA, NAA, ACF, NVI, NVT e KJA: dependem de autorização dos titulares.
- 539 letras da Harpa: aguardam autorização ou prova de domínio público (pedido enviado à CPAD em 26/12/2026).
- Áudio e melodia dos hinos: sem gravações com direitos liberados.
- Comentários por capítulo: falta escolher fonte livre e fora da linha reformada.

## Fontes e licenças
| Conteúdo | Fonte | Licença |
|---|---|---|
| Referências cruzadas | OpenBible.info, via scrollmapper/bible_databases | CC BY |
| Lugares | Bible Geocoding Data (OpenBible.info) | CC BY 4.0 |
| Litoral e lagos | Natural Earth | Domínio público |
| Traduções | ver `data/canonical/versions.json` | por versão |
