// Migrações dos dados da pessoa, uma por vez e só acrescentando campos. Nenhuma apaga ou renomeia o que já existe.
import type { Estado } from "./tipos";
export const ESQUEMA = 4;       // 3 = app 3.0 (não gravava número) · 4 = app 3.1
type Solto = Partial<Estado> & Record<string, unknown>;
const PASSOS: Record<number, (e: Solto) => void> = {
  4: e => { for (const k of ["notasV", "aplic", "plp", "concl", "meta"] as const) if (!e[k] || typeof e[k] !== "object") (e as Record<string, unknown>)[k] = {}; if (!Array.isArray(e.histH)) e.histH = []; }
};
export function migrar<T extends Solto>(e: T): T {
  const de = typeof e.esq === "number" ? e.esq : 3;
  for (let n = de + 1; n <= ESQUEMA; n++) PASSOS[n]?.(e);
  if (de < ESQUEMA) e.esq = ESQUEMA;     // dados de uma versão mais nova do app ficam como estão
  return e;
}
