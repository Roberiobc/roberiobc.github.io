import "fake-indexeddb/auto";
import fs from "node:fs"; import path from "node:path"; import { webcrypto } from "node:crypto";
import { afterEach } from "vitest"; import { cleanup } from "@testing-library/react";
const PUB = path.resolve(import.meta.dirname, "../../../biblia-concordancia");
Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
globalThis.fetch = (async (u: string) => { const f = path.join(PUB, String(u).split("?")[0]); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response("", { status: 404 }); }) as typeof fetch;
window.scrollTo = () => {}; Element.prototype.scrollIntoView = () => {};
const m = document.createElement("meta"); m.id = "metaTema"; document.head.appendChild(m);
(0, eval)(fs.readFileSync(PUB + "/conta.js", "utf8"));       // a mesclagem usada na sincronização e no backup
afterEach(cleanup);
