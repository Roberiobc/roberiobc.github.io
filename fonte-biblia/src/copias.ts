// Cópias de segurança automáticas, num banco separado do principal: assim o banco antigo não precisa mudar de versão.
import type { Estado, HinoMeu } from "./tipos";
export interface Copia { t: number; motivo: string; est: Estado; prefs: Record<string, unknown>; hinos: HinoMeu[] }
const NOME = "rbc-biblia-copias", MAX = 6;
function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, erro) => {
    const r = indexedDB.open(NOME, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("copias", { keyPath: "t" }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); r.onblocked = () => erro(new Error("bloqueado"));
  });
}
export async function listarCopias(): Promise<Copia[]> {
  const d = await abrir();
  try { return await new Promise<Copia[]>((ok, erro) => { const r = d.transaction("copias").objectStore("copias").getAll(); r.onsuccess = () => ok((r.result as Copia[]).sort((a, b) => b.t - a.t)); r.onerror = () => erro(r.error); }); }
  finally { d.close(); }
}
export async function guardarCopia(motivo: string, est: Estado, prefs: object, hinos: HinoMeu[]): Promise<void> {
  const x: Copia = JSON.parse(JSON.stringify({ t: Date.now(), motivo, est, prefs, hinos })), velhas = (await listarCopias()).slice(MAX - 1), d = await abrir();
  try {
    await new Promise<void>((ok, erro) => {
      const t = d.transaction("copias", "readwrite"), s = t.objectStore("copias"); s.put(x); velhas.forEach(v => s.delete(v.t));
      t.oncomplete = () => ok(); t.onerror = t.onabort = () => erro(t.error);
    });
  } finally { d.close(); }
}
