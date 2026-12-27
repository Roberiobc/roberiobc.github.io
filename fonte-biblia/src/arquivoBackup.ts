// Arquivo de backup: versão 3, com conferência de integridade (SHA-256) e senha opcional (AES-GCM, chave PBKDF2).
// Continua lendo os backups das versões 1 e 2 (app antigo e 3.0).
import type { Estado, HinoMeu } from "./tipos";
import { ESQUEMA } from "./migrar";
export const APP = "biblia-concordancia", VERSAO_BACKUP = 3, VOLTAS = 310000;
export interface Conteudo { prefs?: Record<string, unknown>; est: Estado; hinos: HinoMeu[] }
interface Arquivo { app: string; versao: number; data?: string; esquema?: number; sha?: string; cifrado?: { sal: string; iv: string; voltas: number; dados: string }; prefs?: Record<string, unknown>; est?: Estado; hinos?: HinoMeu[] }
export class ErroBackup extends Error { constructor(public tipo: "arquivo" | "senha" | "faltaSenha" | "corrompido" | "novo") { super(tipo); } }
const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const de64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export async function sha256(b: BufferSource): Promise<string> { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function chave(senha: string, sal: Uint8Array<ArrayBuffer>, voltas: number) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(senha), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: voltas }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function criarBackup(c: Conteudo, senha = ""): Promise<string> {
  const corpo = JSON.stringify(c), base = { app: APP, versao: VERSAO_BACKUP, data: new Date().toISOString(), esquema: ESQUEMA };
  if (!senha) return JSON.stringify({ ...base, sha: await sha256(new TextEncoder().encode(corpo)), ...c });
  const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const dados = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await chave(senha, sal, VOLTAS), new TextEncoder().encode(corpo));
  return JSON.stringify({ ...base, cifrado: { sal: b64(sal), iv: b64(iv), voltas: VOLTAS, dados: b64(new Uint8Array(dados)) } });
}
const objeto = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
// Só aceita o que tem o formato esperado; o que estiver fora dele é ignorado, para não estragar os dados que já existem
function limpar(e: Record<string, unknown>): Estado {
  const o: Record<string, unknown> = {}, chaveV = /^\d{1,2}\.\d{1,3}\.\d{1,3}$/;
  const pega = (k: string, val: (v: unknown, c: string) => boolean) => { o[k] = objeto(e[k]) ? Object.fromEntries(Object.entries(e[k] as object).filter(([c, v]) => c !== "__proto__" && val(v, c))) : {}; };
  const texto = (v: unknown) => typeof v === "string", num = (v: unknown) => typeof v === "number" && isFinite(v), marca = (v: unknown) => objeto(v) && num(v.t);
  pega("lidos", texto); pega("dias", num); pega("medalhas", texto);
  pega("notas", (v, c) => texto(v) && chaveV.test(c)); pega("notasT", num); pega("notasV", texto);
  pega("favs", (v, c) => marca(v) && chaveV.test(c)); pega("cores", (v, c) => marca(v) && chaveV.test(c)); pega("favHinos", marca);
  pega("pl", v => objeto(v)); pega("aplic", v => marca(v) && texto((v as { x?: unknown }).x)); pega("concl", v => marca(v));
  pega("plp", v => marca(v) && texto((v as { nome?: unknown }).nome) && Array.isArray((v as { livros?: unknown }).livros) && num((v as { dias?: unknown }).dias));
  o.meta = objeto(e.meta) ? e.meta : {};
  const p = objeto(e.plano) ? e.plano : {}; o.plano = { modo: texto(p.modo) ? p.modo : "365", inicio: objeto(p.inicio) ? p.inicio : {} };
  o.hist = Array.isArray(e.hist) ? e.hist.filter(h => objeto(h) && num(h.b) && num(h.c) && num(h.t) && (h.b as number) >= 0 && (h.b as number) < 66 && (h.c as number) > 0) : [];
  o.histH = Array.isArray(e.histH) ? e.histH.filter(h => objeto(h) && num(h.n) && num(h.t)) : [];
  return o as unknown as Estado;
}
export async function abrirBackup(txt: string, senha = ""): Promise<Conteudo & { data?: string; versao: number }> {
  let a: Arquivo; try { a = JSON.parse(txt); } catch { throw new ErroBackup("arquivo"); }
  if (!objeto(a) || a.app !== APP) throw new ErroBackup("arquivo");
  if (a.versao > VERSAO_BACKUP) throw new ErroBackup("novo");
  let c: Conteudo;
  if (a.cifrado) {
    if (!senha) throw new ErroBackup("faltaSenha");
    try {
      const z = a.cifrado, claro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: de64(z.iv) }, await chave(senha, de64(z.sal), z.voltas), de64(z.dados));
      c = JSON.parse(new TextDecoder().decode(claro));
    } catch { throw new ErroBackup("senha"); }
  } else {
    if (!objeto(a.est)) throw new ErroBackup("arquivo");
    c = { prefs: a.prefs, est: a.est as Estado, hinos: a.hinos || [] };
    if (a.sha && a.sha !== await sha256(new TextEncoder().encode(JSON.stringify({ prefs: a.prefs, est: a.est, hinos: a.hinos })))) throw new ErroBackup("corrompido");
  }
  return { prefs: objeto(c.prefs) ? c.prefs : undefined, est: limpar(c.est as unknown as Record<string, unknown>), hinos: Array.isArray(c.hinos) ? c.hinos : [], data: a.data, versao: a.versao || 1 };
}
export function resumoBackup(c: Conteudo) {
  const n = (o: object) => Object.keys(o || {}).length, e = c.est;
  return { capitulos: n(e.lidos), anotacoes: n(e.notas), favoritos: Object.values(e.favs || {}).filter(x => x.on).length, marcacoes: Object.values(e.cores || {}).filter(x => x.cor).length, hinos: (c.hinos || []).length };
}
