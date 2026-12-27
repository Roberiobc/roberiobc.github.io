import { lerTexto } from "./motor";
import type { No } from "./tipos";

export interface Modelo { nome: string; icone: string; cor: string; texto: string }
export const MODELOS: Modelo[] = [
  { nome: "Estudos", icone: "📚", cor: "#2563EB", texto: `# Plano de estudos
- 🎯 Objetivo
  - Matéria principal
  - Nota ou prazo desejado
- 📖 Conteúdos
  - Capítulo 1
  - Capítulo 2
  - Exercícios
- 🗓️ Rotina
  - Segunda a sexta: 1 hora
  - Sábado: revisão
- 🔁 Revisão
  - Resumo em mapa
  - Perguntas e respostas
- ✅ Tarefas
  - [ ] Separar o material
  - [ ] Fazer o primeiro simulado` },
  { nome: "Empresas", icone: "🏢", cor: "#7C3AED", texto: `# Minha empresa
- 🧭 Direção
  - Missão
  - Visão
  - Valores
- 👥 Pessoas
  - Organograma
  - Contratações
  - Treinamento
- ⚙️ Processos
  - Compras
  - Atendimento
  - Entregas
- 📈 Indicadores
  - Faturamento
  - Margem
  - Satisfação do cliente
- 🚀 Próximos 90 dias
  - [ ] Definir 3 prioridades
  - [ ] Reunião semanal de resultados` },
  { nome: "Farmácias", icone: "💊", cor: "#10B981", texto: `# Gestão da farmácia
- 🛒 Vendas
  - Ticket médio
  - Genéricos e similares
  - Vitaminas e suplementos
  - Venda adicional no balcão
- 🤝 Atendimento
  - Acolhimento do cliente
  - Clientes de uso contínuo
  - Serviços farmacêuticos
- 📦 Estoque
  - Ruptura dos itens que mais giram
  - Validade próxima
  - Transferência entre lojas
- 👥 Equipe
  - Escala e folgas
  - Meta por vendedor
  - Treinamento de produto
- 🏪 Loja
  - Exposição e pontas de gôndola
  - Preços e etiquetas
  - Limpeza e organização
- 📋 Rotina do gestor
  - [ ] Conferir a meta do dia
  - [ ] Conferir faltas na abertura
  - [ ] Alinhar o foco com a equipe` },
  { nome: "Marketing", icone: "📣", cor: "#BE185D", texto: `# Plano de marketing
- 🎯 Público
  - Quem é
  - O que procura
- 💡 Mensagem
  - Promessa principal
  - Provas
- 📱 Canais
  - Instagram
  - WhatsApp
  - Google
  - Loja física
- 🗓️ Calendário
  - Semana 1: aquecimento
  - Semana 2: lançamento
  - Semana 3: prova social
- 📊 Medir
  - Alcance
  - Contatos gerados
  - Vendas` },
  { nome: "Vendas", icone: "🛒", cor: "#C2410C", texto: `# Plano de vendas
- 🎯 Meta
  - Meta do mês
  - Meta por dia
  - Meta por vendedor
- 🧲 Atrair
  - Indicações
  - Campanhas
- 💬 Vender
  - Descobrir a necessidade
  - Apresentar a solução
  - Tratar objeções
  - Fechar
- 🔁 Fidelizar
  - Pós-venda
  - Recompra
- 📊 Acompanhar
  - Conversão
  - Ticket médio` },
  { nome: "Finanças", icone: "💰", cor: "#047857", texto: `# Minhas finanças
- 📥 Receitas
  - Salário
  - Renda extra
- 📤 Despesas fixas
  - Moradia
  - Energia e água
  - Internet
- 🧾 Despesas variáveis
  - Mercado
  - Transporte
  - Lazer
- 💳 Dívidas
  - Lista e juros
  - Plano de quitação
- 🐷 Reserva
  - Valor desejado
  - Depósito mensal` },
  { nome: "Planejamento pessoal", icone: "🌱", cor: "#0E7490", texto: `# Meu planejamento
- 🙏 Espiritual
  - Leitura
  - Oração
- 🏠 Família
  - Tempo de qualidade
  - Datas importantes
- 🩺 Saúde
  - Sono
  - Exercício
  - Consultas
- 💼 Carreira
  - Curso do semestre
  - Rede de contatos
- 📅 Esta semana
  - [ ] Prioridade 1
  - [ ] Prioridade 2
  - [ ] Prioridade 3` },
  { nome: "Projetos", icone: "🗂️", cor: "#4F46E5", texto: `# Projeto
- 📌 Escopo
  - Objetivo
  - O que não entra
- 👥 Pessoas
  - Responsável
  - Participantes
- 🧱 Etapas
  - [ ] Planejar
  - [ ] Executar
  - [ ] Testar
  - [ ] Entregar
- ⚠️ Riscos
  - Prazo
  - Orçamento
- 📦 Entregas
  - Primeira versão
  - Versão final` },
  { nome: "Metas", icone: "🎯", cor: "#A16207", texto: `# Minhas metas
- 🥇 Meta principal
  - Resultado esperado
  - Prazo
  - Como vou medir
- 🪜 Metas de apoio
  - Meta 1
  - Meta 2
- 🔄 Hábitos
  - Todo dia
  - Toda semana
- 🚧 Obstáculos
  - O que pode atrapalhar
  - Como vou responder
- 🏁 Revisões
  - 30 dias
  - 60 dias
  - 90 dias` },
  { nome: "Brainstorming", icone: "💡", cor: "#DC2626", texto: `# Qual é o desafio?
- 💭 Ideias soltas
  - Ideia 1
  - Ideia 2
  - Ideia 3
- 🤯 E se...
  - E se fosse de graça?
  - E se durasse 1 dia?
- 🔍 Referências
  - Quem já resolveu isso
- ⭐ Favoritas
  - Fácil de fazer
  - Maior impacto
- 👣 Próximo passo
  - [ ] Testar a melhor ideia` },
];
export const nosDoModelo = (m: Modelo): No[] => { const n = lerTexto(m.texto); n[0].icone = m.icone; n[0].cor = m.cor; return n; };

/** Estruturas prontas que recebem um tema e viram mapa. */
export const QUADROS: { id: string; nome: string; resumo: string; texto: (t: string) => string }[] = [
  { id: "5w2h", nome: "5W2H", resumo: "Plano de ação em 7 perguntas", texto: t => `# ${t}
- O quê?
  - Resultado esperado de ${t}
- Por quê?
  - Problema que resolve
- Quem?
  - Responsável
  - Quem apoia
- Onde?
  - Local ou área
- Quando?
  - Início
  - Término
- Como?
  - Primeira etapa
  - Segunda etapa
- Quanto custa?
  - Orçamento` },
  { id: "swot", nome: "SWOT (FOFA)", resumo: "Forças, fraquezas, oportunidades e ameaças", texto: t => `# ${t}
- 💪 Forças
  - O que já fazemos bem
  - Recursos que temos
- 🩹 Fraquezas
  - O que falta
  - Onde perdemos tempo
- 🌤️ Oportunidades
  - Mudanças a favor
  - Parcerias
- ⛈️ Ameaças
  - Concorrência
  - Riscos externos` },
  { id: "semana", nome: "Semana", resumo: "Um ramo para cada dia", texto: t => `# ${t}\n` + ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"].map(d => `- ${d}\n  - [ ] Prioridade do dia`).join("\n") },
  { id: "30-60-90", nome: "30 · 60 · 90 dias", resumo: "Plano em três fases", texto: t => `# ${t}
- 30 dias: entender
  - [ ] Levantar a situação atual
  - [ ] Ouvir as pessoas
- 60 dias: ajustar
  - [ ] Corrigir o que mais pesa
  - [ ] Criar rotina de acompanhamento
- 90 dias: crescer
  - [ ] Ampliar o que funcionou
  - [ ] Definir a próxima meta` },
  { id: "decisao", nome: "Decisão", resumo: "Prós, contras e critério", texto: t => `# ${t}
- 👍 A favor
  - Ganho principal
- 👎 Contra
  - Custo ou perda
- ⚖️ Critérios
  - O que não abro mão
- 🔀 Alternativas
  - Fazer depois
  - Fazer menor
- ✅ Decisão
  - Até quando decidir` },
  { id: "causa", nome: "Causa e efeito", resumo: "Ishikawa, para achar a origem de um problema", texto: t => `# ${t}
- Pessoas
  - Treinamento
  - Quantidade
- Método
  - Processo definido?
- Material
  - Qualidade
  - Falta
- Equipamento
  - Manutenção
- Ambiente
  - Espaço
- Medição
  - Indicador confiável?` },
];
