// Traduções pedidas que NÃO estão no app. É só um registro informativo: nenhum texto delas é distribuído.
// Quando houver autorização por escrito, a versão sai daqui e entra em data/canonical/versions.json.
export interface Indisponivel { sigla: string; nome: string; titular: string; motivo: string }
export const INDISPONIVEIS: Indisponivel[] = [
  { sigla: "ACF", nome: "Almeida Corrigida Fiel", titular: "Sociedade Bíblica Trinitariana do Brasil", motivo: "Todos os direitos reservados. Depende de autorização por escrito." },
  { sigla: "NVI", nome: "Nova Versão Internacional", titular: "Biblica", motivo: "Protegida. Depende de licença." },
  { sigla: "KJA", nome: "King James Atualizada", titular: "Abba Press e Sociedade Bíblica Ibero-Americana", motivo: "Protegida. Depende de licença." }
];
// Versões protegidas com uso autorizado pela API.Bible (contrato aceito em 27/12/2026). Lidas pela internet, por src/online.ts.
// voz: só a NVT permite leitura em voz alta. Se uma autorização acabar, tire a versão daqui e de servidor/worker.js.
export interface Online { id: string; nome: string; sigla: string; ano: string; licenca: string; obs: string; titular: string; voz: boolean; online: true }
const sbb = { titular: "Sociedade Bíblica do Brasil", licenca: "© Sociedade Bíblica do Brasil, uso autorizado", voz: false, online: true } as const;
export const ONLINE: Online[] = [
  { id: "ARC", nome: "Almeida Revista e Corrigida", sigla: "ARC", ano: "2009", obs: "", ...sbb },
  { id: "ARA", nome: "Almeida Revista e Atualizada", sigla: "ARA", ano: "1993", obs: "", ...sbb },
  { id: "NAA", nome: "Nova Almeida Atualizada", sigla: "NAA", ano: "2017", obs: "", ...sbb },
  { id: "NTLH", nome: "Nova Tradução na Linguagem de Hoje", sigla: "NTLH", ano: "2000", obs: "", ...sbb },
  { id: "NVT", nome: "Nova Versão Transformadora", sigla: "NVT", ano: "2016", obs: "", titular: "Editora Mundo Cristão e Tyndale House Foundation", licenca: "© Editora Mundo Cristão e Tyndale House Foundation, uso autorizado", voz: true, online: true }
];
export const doOnline = (id: string) => ONLINE.find(v => v.id === id);
