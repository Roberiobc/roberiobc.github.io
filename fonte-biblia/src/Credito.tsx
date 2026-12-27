// Crédito das editoras, exigido nas versões online: aviso de direitos de cada uma e a ligação para a API.Bible.
import { ONLINE } from "./catalogo";
export function Credito({ ids, texto }: { ids: string[]; texto?: string }) {
  const l = ONLINE.filter(v => ids.includes(v.id)); if (!l.length) return null;
  return <p className="cred-on">{texto && l.length === 1 ? texto : l.map(v => `${v.nome} (${v.sigla}), ${v.licenca.replace(", uso autorizado", "")}`).join(". ") + "."} Usado com permissão. Texto fornecido por <a href="https://api.bible" target="_blank" rel="noopener">API.Bible</a>.</p>;
}
