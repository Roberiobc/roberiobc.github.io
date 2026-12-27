// ELK roda em um Web Worker, para a tela não travar. Só é carregado quando o primeiro layout é pedido.
import trabalhador from "elkjs/lib/elk-worker.min.js?url";
import type { Elk } from "./layout";

let pronto: Promise<Elk> | null = null;
export const elk: Elk = async g => {
  pronto ??= import("elkjs/lib/elk-api.js").then(m => { const e = new m.default({ workerUrl: trabalhador }); return (x: any) => e.layout(x); });
  return (await pronto)(g);
};
