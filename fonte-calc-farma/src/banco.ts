import Dexie, { type EntityTable } from "dexie";
import type { Campos, Forma } from "./nucleo";

export interface Calculo { id: number; quando: number; campos: Campos; resumo: string; detalhe: string }
export interface Produto { id: number; nome: string; forma: Forma; emb: string; gotasMl: string; validade: string }

export const banco = new Dexie("rbc-calc-farma") as Dexie & { calculos: EntityTable<Calculo, "id">; produtos: EntityTable<Produto, "id"> };
banco.version(1).stores({ calculos: "++id, quando", produtos: "++id, nome" });
