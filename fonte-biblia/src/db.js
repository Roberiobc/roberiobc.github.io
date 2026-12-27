// Banco local IndexedDB. Guarda preferências, progresso e as letras de hinos acrescentadas pela pessoa.
const NOME = "rbc-biblia", VERSAO = 1;
let aberto = null;
function abrir() {
  if (aberto) return aberto;
  aberto = new Promise((ok, erro) => {
    const r = indexedDB.open(NOME, VERSAO);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains("kv")) d.createObjectStore("kv");
      if (!d.objectStoreNames.contains("hinos")) d.createObjectStore("hinos", { keyPath: "n" });
    };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); aberto = null; }; ok(r.result); };
    r.onerror = () => erro(r.error);
    r.onblocked = () => erro(new Error("bloqueado"));
  });
  aberto.catch(() => { aberto = null; });
  return aberto;
}
async function op(loja, modo, fn) {
  const d = await abrir();
  return new Promise((ok, erro) => {
    const t = d.transaction(loja, modo), r = fn(t.objectStore(loja));
    t.oncomplete = () => ok(r && r.result);
    t.onerror = t.onabort = () => erro(t.error);
  });
}
export const ler = k => op("kv", "readonly", s => s.get(k));
export const gravar = (k, v) => op("kv", "readwrite", s => s.put(v, k));
export const hinosDoUsuario = () => op("hinos", "readonly", s => s.getAll());
export const gravarHino = h => op("hinos", "readwrite", s => s.put(h));
export const apagarHino = n => op("hinos", "readwrite", s => s.delete(n));
