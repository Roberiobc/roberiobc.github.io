// Tipos dos dados que ficam no aparelho. As chaves antigas (bc.prefs.v1, bc.estado.v1 e o banco rbc-biblia) não mudam.
export type Ref = [number, number, number] | [number, number, number, number];
export interface Marca { on?: boolean; cor?: string; t: number; ver?: string }
export interface PlanoPessoal { id: string; nome: string; livros: number[]; dias: number; t: number; on: boolean }
export interface Estado {
  esq?: number; t?: number;
  lidos: Record<string, string>; dias: Record<string, number>; medalhas: Record<string, string>;
  plano: { modo: string; inicio: Record<string, string> };
  notas: Record<string, string>; notasT: Record<string, number>; notasV: Record<string, string>;
  favs: Record<string, Marca>; cores: Record<string, Marca>; favHinos: Record<string, Marca>;
  pl: Record<string, Record<string, string>>; hist: { b: number; c: number; v?: string; t: number }[];
  aplic: Record<string, { x: string; t: number }>; plp: Record<string, PlanoPessoal>;
  meta: { caps?: number; t?: number }; concl: Record<string, { n: string; d: string; t: number }>; histH: { n: number; t: number }[];
}
export interface HinoMeu { n: number; e: string[][]; r?: string[]; a?: string }
export type FotoW = [string, string, string];   // caminho no Wikimedia Commons, autor, licença
export interface Verbete { n: string; r: Ref[]; t: string; d?: string; g?: [number, number]; f?: FotoW }
export interface Peca extends Verbete { a: string; o: string; deb?: 1 }
export interface Rota extends Verbete { z: string; p: string[] }
export interface Enciclopedia {
  versao: number; livros: { a: string; d: string; t: string; m: string }[];
  pessoas: Verbete[]; dicionario: Verbete[]; costumes: Verbete[]; cronologia: Verbete[]; lugares: Verbete[]; assuntos: { n: string; r: Ref[] }[];
  arqueologia: Peca[]; rotas: Rota[]; estante: { n: string; o: string[]; e: string; t: string }[];
}
declare global {
  interface Window {
    RBCConta?: { mesclar(a: unknown, b: unknown): Estado; agendar(forcar?: boolean): void; abrir(): void; conectada(): boolean };
    RBCInstalar?: { instalar(): void; jaInstalado(): boolean; instalado(): boolean; ios: boolean; rotulo: string };
  }
}
