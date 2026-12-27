import { describe, expect, it, vi } from "vitest";
import servidor, { versos } from "../../servidor/worker.js";
const t = (id: string, text: string) => ({ type: "text", text, attrs: { verseId: id } });
const pede = (u: string, env = {}, origin: string | null = "https://roberiobc.github.io") => servidor.fetch(new Request("https://x" + u, { headers: origin ? { origin } : {} }), env) as Promise<Response>;
describe("servidor das versões online", () => {
  it("junta parágrafos, linhas de poesia e trechos marcados", () => expect(versos([{ type: "tag", items: [t("PSA.1.1", "Bem-aventurado "), { type: "tag", items: [t("PSA.1.1", "Senhor")] }, t("PSA.1.1", ",")] }, { items: [t("PSA.1.1", "segunda linha")] }, { items: [t("PSA.1.3", "¶ três")] }])).toEqual(["Bem-aventurado Senhor, segunda linha", "", "três"]));
  it("recusa outra origem, método e endereço desconhecido", async () => { expect((await pede("/ARC/0/1", {}, null)).status).toBe(403); expect((await pede("/XYZ/0/1")).status).toBe(404); expect((await pede("/ARC/66/1")).status).toBe(404); expect((await pede("/bibles")).status).toBe(404); });
  it("nunca devolve a chave e guarda a cópia com prazo", async () => {
    const put = vi.fn(async () => {}), f = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ data: { content: [{ items: [t("JHN.3.1", "abc")] }], copyright: "©" }, meta: { fumsToken: "f" } })); const r = await pede("/ARC/42/3", { API_BIBLE_KEY: "SEGREDO", COPIA: { get: async () => null, put } }), x = await r.text();
    expect(JSON.parse(x)).toEqual({ v: ["abc"], c: "©", t: "f" }); expect(x + JSON.stringify([...r.headers])).not.toContain("SEGREDO"); expect(put).toHaveBeenCalledWith("ARC.JHN.3", expect.any(String), { expirationTtl: 20 * 86400 }); expect(String(f.mock.calls[0][0])).toContain("/chapters/JHN.3?"); f.mockRestore();
  });
});
