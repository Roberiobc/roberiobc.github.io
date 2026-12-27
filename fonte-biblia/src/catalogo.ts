// Traduções pedidas que NÃO estão no app. É só um registro informativo: nenhum texto delas é distribuído.
// Quando houver autorização por escrito, a versão sai daqui e entra em data/canonical/versions.json.
export interface Indisponivel { sigla: string; nome: string; titular: string; motivo: string }
export const INDISPONIVEIS: Indisponivel[] = [
  { sigla: "ARC", nome: "Almeida Revista e Corrigida", titular: "Sociedade Bíblica do Brasil", motivo: "A edição moderna é protegida. A Almeida 1911, em domínio público, já está no app." },
  { sigla: "ARA", nome: "Almeida Revista e Atualizada", titular: "Sociedade Bíblica do Brasil", motivo: "Protegida. Depende de autorização por escrito." },
  { sigla: "NAA", nome: "Nova Almeida Atualizada", titular: "Sociedade Bíblica do Brasil", motivo: "Protegida. Depende de autorização por escrito." },
  { sigla: "ACF", nome: "Almeida Corrigida Fiel", titular: "Sociedade Bíblica Trinitariana do Brasil", motivo: "Todos os direitos reservados. Depende de autorização por escrito." },
  { sigla: "NVI", nome: "Nova Versão Internacional", titular: "Biblica", motivo: "Protegida. Depende de licença." },
  { sigla: "NVT", nome: "Nova Versão Transformadora", titular: "Editora Mundo Cristão", motivo: "Protegida. Depende de licença." },
  { sigla: "KJA", nome: "King James Atualizada", titular: "Abba Press e Sociedade Bíblica Ibero-Americana", motivo: "Protegida. Depende de licença." }
];
