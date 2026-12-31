import { expect, test, type CDPSession, type Locator, type Page } from "@playwright/test";

test.skip(({ hasTouch }) => !hasTouch, "só no celular");
let cdp: CDPSession;
const dedo = (tipo: "touchStart" | "touchMove" | "touchEnd", p: [number, number][] = []) => cdp.send("Input.dispatchTouchEvent", { type: tipo, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
const centro = async (l: Locator): Promise<[number, number]> => { const b = (await l.boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2]; };
async function deslizar(page: Page, de: [number, number], para: [number, number]) {
  await dedo("touchStart", [de]);
  for (let i = 1; i <= 10; i++) { await dedo("touchMove", [[de[0] + (para[0] - de[0]) * i / 10, de[1] + (para[1] - de[1]) * i / 10]]); await page.waitForTimeout(16); }
  await dedo("touchEnd");
}
const no = (page: Page, t: string) => page.locator(".topico", { hasText: t }).first();
async function farmacia(page: Page) {
  await page.goto("./");
  await page.getByRole("button", { name: /^💊 ?Farmácias$/ }).tap();
  await expect(page.locator(".topico")).toHaveCount(26);
  await page.waitForTimeout(700);
}
test.beforeEach(async ({ page, context }) => {
  page.on("pageerror", e => { throw e; });
  await page.addInitScript(() => localStorage.getItem("mfp-toque") ?? localStorage.setItem("mfp-toque", '{"dica":false}'));
  cdp = await context.newCDPSession(page);
});

test("toque ao lado do tópico seleciona o mais próximo e aproxima o texto pequeno", async ({ page }) => {
  await farmacia(page);
  const b = (await no(page, "Atendimento").boundingBox())!;
  expect(b.height).toBeLessThan(30);
  await page.touchscreen.tap(b.x + b.width / 2, b.y - 12);
  await expect(page.locator(".topico.sel")).toHaveText(/Atendimento/);
  await page.waitForTimeout(900);
  expect((await no(page, "Atendimento").boundingBox())!.height).toBeGreaterThan(b.height * 1.4);
  const mais = (await page.getByRole("button", { name: "Criar subtópico aqui" }).boundingBox())!;
  expect(mais.width).toBeGreaterThanOrEqual(44); expect(mais.height).toBeGreaterThanOrEqual(44);
});

test("segurar o dedo abre as ações; o clique que sobra não fecha nem edita", async ({ page }) => {
  await farmacia(page);
  const p = await centro(no(page, "Estoque"));
  await dedo("touchStart", [p]); await page.waitForTimeout(650); await dedo("touchEnd");
  await page.waitForTimeout(500);
  const folha = page.locator("dialog[open]");
  await expect(folha).toContainText("Estoque");
  await folha.getByRole("button", { name: "Marcar feito" }).tap();
  await expect(no(page, "Estoque")).toContainText("Feito");
  // puxar o cabeçalho fecha
  await page.getByRole("button", { name: "Mais ações" }).tap();
  const c = (await folha.locator("header").boundingBox())!;
  await page.waitForTimeout(300);
  await deslizar(page, [c.x + 100, c.y + 20], [c.x + 100, c.y + 220]);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("deslizar sobre um tópico anda pelo mapa; selecionado, ele se move", async ({ page }) => {
  await farmacia(page);
  const rel = async () => { const a = await centro(no(page, "Equipe")), r = await centro(no(page, "Gestão da farmácia")); return [Math.round(a[0] - r[0]), Math.round(a[1] - r[1])]; };
  const antes = await rel(), p = await centro(no(page, "Equipe"));
  await deslizar(page, p, [p[0] + 30, p[1] - 120]);
  await page.waitForTimeout(300);
  expect(await rel()).toEqual(antes); // nada saiu do lugar
  expect(Math.abs((await centro(no(page, "Equipe")))[1] - p[1])).toBeGreaterThan(60); // o mapa andou
  await no(page, "Equipe").tap();
  await page.waitForTimeout(900);
  const ini = await rel(), q = await centro(no(page, "Equipe"));
  await deslizar(page, q, [q[0] - 20, q[1] + 90]);
  await page.waitForTimeout(300);
  expect(Math.abs((await rel())[1] - ini[1])).toBeGreaterThan(40);
});

test("pinça aproxima mesmo começando sobre os tópicos", async ({ page }) => {
  await farmacia(page);
  const l = (await no(page, "Equipe").boundingBox())!.width, [x, y] = await centro(no(page, "Equipe"));
  await dedo("touchStart", [[x - 20, y], [x + 60, y]]);
  for (let i = 1; i <= 8; i++) { await dedo("touchMove", [[x - 20 - i * 8, y], [x + 60 + i * 8, y]]); await page.waitForTimeout(16); }
  await dedo("touchEnd");
  expect((await no(page, "Equipe").boundingBox())!.width).toBeGreaterThan(l * 1.5);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("escreve várias ideias seguidas sem perder o campo", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /^Novo mapa/ }).tap();
  await page.getByRole("button", { name: "Nova ideia" }).tap();
  const campo = page.getByLabel("Texto do tópico");
  await expect(campo).toBeFocused();
  await page.keyboard.type("Um"); await page.keyboard.press("Enter");
  await expect(campo).toHaveValue(""); await expect(campo).toBeFocused();
  await page.keyboard.type("Dois");
  await page.getByRole("button", { name: "Subtópico", exact: true }).tap();
  await expect(campo).toBeFocused();
  await page.keyboard.type("Dentro do dois"); await page.keyboard.press("Enter"); await page.keyboard.press("Enter"); // vazio encerra
  await expect(campo).toHaveCount(0);
  await expect(page.locator(".topico")).toHaveCount(4);
  await expect(page.getByTitle("Salvo neste aparelho")).toBeVisible();
  await page.reload();
  await expect(page.locator(".topico")).toHaveCount(4);
  await page.waitForTimeout(500);
  // editar e apagar tudo devolve o texto antigo
  await no(page, "Um").tap(); await page.getByRole("button", { name: "Editar texto" }).tap();
  await campo.fill(""); await page.getByRole("button", { name: "Concluir" }).tap();
  await expect(no(page, "Um")).toBeVisible();
});

test("ditado escreve no tópico e avisa quando o microfone está bloqueado", async ({ page }) => {
  await page.addInitScript(() => { (window as any).SpeechRecognition = (window as any).webkitSpeechRecognition = class { onresult: any; onerror: any; onend: any; start() { setTimeout(() => { if ((window as any).nega) this.onerror({ error: "not-allowed" }); else this.onresult({ results: [[{ transcript: "ligar para o fornecedor" }]] }); this.onend(); }, 50); } abort() { this.onend(); } }; });
  await page.goto("./");
  await page.getByRole("button", { name: /^Novo mapa/ }).tap();
  await page.getByRole("button", { name: "Nova ideia" }).tap();
  await page.getByRole("button", { name: "Ditar" }).tap();
  await expect(page.getByLabel("Texto do tópico")).toHaveValue("Ligar para o fornecedor");
  await page.evaluate(() => { (window as any).nega = true; });
  await page.getByRole("button", { name: "Ditar" }).tap();
  await expect(page.getByText("O microfone está bloqueado")).toBeVisible();
});

test("vários de uma vez, foco e apresentação", async ({ page }) => {
  await farmacia(page);
  await no(page, "Equipe").tap(); await page.waitForTimeout(900);
  await page.getByRole("button", { name: "Mais ações" }).tap();
  await page.getByRole("button", { name: "Vários de uma vez" }).tap();
  await page.getByLabel(/Uma ideia por linha/).fill("Feedback\nFérias\nBanco de talentos");
  await page.getByRole("button", { name: "Adicionar 3" }).tap();
  await expect(page.locator(".topico")).toHaveCount(29);
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "Mais ações" }).tap();
  await page.getByRole("button", { name: "Focar no ramo" }).tap();
  await expect(page.locator(".topico.fora")).toHaveCount(22);
  await page.getByRole("button", { name: "Sair do foco" }).tap();
  await expect(page.locator(".topico.fora")).toHaveCount(0);
  await page.getByRole("button", { name: "Mais opções" }).tap();
  await page.getByRole("menuitem", { name: "Apresentar ramo a ramo" }).tap();
  const barra = page.getByRole("toolbar", { name: "Apresentação" });
  await expect(barra).toContainText("1/7");
  await page.waitForTimeout(400);
  await page.touchscreen.tap(330, 400);
  await expect(barra).toContainText("Vendas 2/7");
  await deslizar(page, [100, 400], [300, 400]);
  await expect(barra).toContainText("1/7");
  await page.waitForTimeout(600); // o Chrome descarta o toque dado no mesmo instante em que um deslize termina
  await page.getByRole("button", { name: "Encerrar apresentação" }).tap();
  await expect(page.getByRole("button", { name: "Mais opções" })).toBeVisible();
});

test("lista: a barra muda nível e ordem", async ({ page }) => {
  await farmacia(page);
  await page.getByRole("button", { name: /^Visualização/ }).tap(); await page.getByRole("menuitemradio", { name: "Lista", exact: true }).tap();
  const campos = page.getByLabel("Tópico", { exact: true }), ver = async () => campos.evaluateAll(l => l.slice(1, 4).map(e => (e as HTMLInputElement).value));
  await campos.nth(3).tap();
  const [a, b, c] = await ver();
  await page.getByRole("button", { name: "Mover para cima" }).tap();
  expect(await ver()).toEqual([a, c, b]);
});

test("texto compartilhado por outro app abre pronto para virar mapa", async ({ page }) => {
  await page.goto("./?titulo=Reuni%C3%A3o&texto=-%20Meta%0A-%20Escala");
  await expect(page.getByLabel("Cole ou escreva o texto")).toHaveValue(/Meta/);
  expect(page.url()).not.toContain("texto=");
  await page.goto("./?novo");
  await expect(page.locator(".topico")).toHaveCount(1);
});

test("alvos de toque da tela do mapa têm pelo menos 40 px e nada passa da largura", async ({ page }) => {
  for (const w of [360, 390, 412]) {
    await page.setViewportSize({ width: w, height: 740 });
    await farmacia(page);
    await no(page, "Equipe").tap(); await page.waitForTimeout(900);
    const r = await page.locator("button:visible").evaluateAll(l => l.filter(e => !e.closest(".react-flow__attribution")).map(e => { const b = e.getBoundingClientRect(); return { n: e.getAttribute("aria-label") ?? e.textContent, w: b.width, h: b.height, r: b.right, l: b.left }; }));
    for (const b of r) { expect(b.w, b.n + " larg " + w).toBeGreaterThanOrEqual(40); expect(b.h, b.n + " alt").toBeGreaterThanOrEqual(40); expect(b.r, b.n + " direita " + w).toBeLessThanOrEqual(w + 1); expect(b.l, b.n + " esquerda " + w).toBeGreaterThanOrEqual(-1); }
  }
});
