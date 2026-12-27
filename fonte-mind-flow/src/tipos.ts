export type VisaoMapa = "mental" | "radial" | "organograma" | "fluxograma";
export type Visao = VisaoMapa | "tempo" | "lista" | "kanban";
export type Layout = "radial" | "hierarquico" | "horizontal" | "vertical" | "arvore" | "organico" | "fluxograma";
export type Situacao = "fazer" | "fazendo" | "feito";
export type Prioridade = 1 | 2 | 3;
export type XY = [number, number];

export interface ItemCheck { id: string; texto: string; feito: boolean }
export interface LinkNo { url: string; titulo: string }

/** Um tópico. `pai: null` = tópico central (o primeiro) ou nó flutuante. A ordem no array é a ordem entre irmãos. */
export interface No {
  id: string;
  pai: string | null;
  titulo: string;
  cor?: string;
  icone?: string;
  etiquetas?: string[];
  prioridade?: Prioridade;
  situacao?: Situacao;
  data?: string; // AAAA-MM-DD
  nota?: string;
  checklist?: ItemCheck[];
  links?: LinkNo[];
  imagem?: string; // id na tabela de imagens
  recolhido?: boolean;
}
export interface Ligacao { id: string; de: string; para: string; rotulo?: string }
export interface Grupo { id: string; titulo: string; cor: string; nos: string[] }
export interface Vista { layout: Layout; pos: Record<string, XY> }

export interface Mapa {
  id: string;
  nome: string;
  pasta: string | null;
  favorito: boolean;
  criado: number;
  atualizado: number;
  aberto: number;
  visao: Visao;
  auto: boolean; // reorganiza sozinho quando a estrutura muda
  nos: No[];
  ligacoes: Ligacao[];
  grupos: Grupo[];
  vistas: Partial<Record<VisaoMapa, Vista>>;
}
export interface Pasta { id: string; nome: string }
export interface Versao { id: string; mapaId: string; quando: number; motivo: string; mapa: Mapa }
export interface Imagem { id: string; dados: string }

export const LAYOUT_PADRAO: Record<VisaoMapa, Layout> = {
  mental: "horizontal", radial: "radial", organograma: "arvore", fluxograma: "fluxograma",
};
export const ehVisaoMapa = (v: Visao): v is VisaoMapa => v in LAYOUT_PADRAO;
