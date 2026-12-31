import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const texto = "# Semana da loja\n## Vendas\n- Meta do dia #vendas\n- Ticket médio urgente\n## Equipe\n- [ ] Fechar a escala 05/01/2027\n- [x] Alinhar o foco";
async function criarDoTexto(page: Page) {
  await page.goto("./");
  await page.getByRole("button", { name: /Criar mapa inteligente/ }).click();
  await page.getByLabel("Cole ou escreva o texto").fill(texto);
  await page.getByRole("button", { name: "Criar mapa com 7 tópicos" }).click();
  await expect(page.locator(".topico")).toHaveCount(7);
  await page.waitForTimeout(700);
}
const no = (page: Page, t: string) => page.locator(".topico", { hasText: t });
async function semCobrir(page: Page) {
  const r = await page.locator(".topico").evaluateAll(l => l.map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }));
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) expect(r[i][0] < r[j][2] - 1 && r[j][0] < r[i][2] - 1 && r[i][1] < r[j][3] - 1 && r[j][1] < r[i][3] - 1, `${i} x ${j}`).toBe(false);
}
/** No computador a ação está na barra; no celular, na folha "Mais ações". */
async function acao(page: Page, pc: string, cel: string) {
  if (!test.info().project.use.hasTouch) return page.getByRole("button", { name: pc, exact: true }).click();
  await page.getByRole("button", { name: "Mais ações" }).click();
  await page.locator("dialog").getByRole("button", { name: cel, exact: true }).click();
}
test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem("mfp-toque", '{"dica":false}')); page.on("pageerror", e => { throw e; }); });

test("cria do texto, edita, desfaz e continua salvo depois de recarregar", async ({ page }) => {
  await criarDoTexto(page);
  await expect(page.locator(".react-flow__edge")).toHaveCount(6);
  await no(page, "Equipe").click();
  await page.getByRole("button", { name: /Novo subtópico/ }).click();
  await page.keyboard.type("Treinamento");
  await page.keyboard.press("Enter");
  if (test.info().project.use.hasTouch) await page.getByRole("button", { name: "Concluir" }).click(); // no celular, Enter já abre o próximo
  await expect(no(page, "Treinamento")).toBeVisible();
  await page.waitForTimeout(700);
  await semCobrir(page);
  await expect(page.getByTitle("Salvo neste aparelho")).toBeVisible();
  await page.reload();
  await expect(no(page, "Treinamento")).toBeVisible();
  await no(page, "Treinamento").click();
  await page.getByRole("button", { name: "Excluir", exact: true }).click();
  await expect(no(page, "Treinamento")).toHaveCount(0);
  await page.getByRole("button", { name: "Desfazer", exact: true }).first().click();
  await expect(no(page, "Treinamento")).toBeVisible();
});

test("todos os layouts e todas as visualizações preservam os dados", async ({ page }) => {
  await criarDoTexto(page);
  for (const l of ["Vertical", "Radial", "Hierárquico", "Árvore", "Orgânico", "Fluxograma", "Horizontal"]) {
    await page.getByRole("button", { name: "Escolher o layout" }).click();
    await page.getByRole("menuitemradio", { name: l }).click();
    await page.waitForTimeout(900);
    await expect(page.locator(".topico")).toHaveCount(7);
    await semCobrir(page);
  }
  for (const v of ["Radial", "Organograma", "Fluxograma", "Linha do tempo", "Lista", "Kanban", "Mapa mental"]) {
    await page.getByRole("button", { name: /^Visualização/ }).click();
    await page.getByRole("menuitemradio", { name: v, exact: true }).click();
    if (v === "Linha do tempo") await expect(page.getByText("janeiro de 2027")).toBeVisible();
    else if (v === "Lista") await expect(page.getByLabel("Tópico", { exact: true })).toHaveCount(7);
    else if (v === "Kanban") await expect(page.locator("article")).toHaveCount(4);
    else { await page.waitForTimeout(700); await expect(page.locator(".topico")).toHaveCount(7); }
  }
});

test("recolher, conectar, agrupar e detalhes", async ({ page }) => {
  await criarDoTexto(page);
  await no(page, "Vendas").first().click();
  await acao(page, "Recolher ramo", "Fechar ramo");
  await expect(page.locator(".topico")).toHaveCount(5);
  await acao(page, "Expandir ramo", "Abrir ramo");
  await expect(page.locator(".topico")).toHaveCount(7);
  await page.waitForTimeout(700);
  await no(page, "Meta do dia").click();
  await acao(page, "Conectar a outro tópico", "Conectar");
  await no(page, "Fechar a escala").click();
  await expect(page.locator(".react-flow__edge")).toHaveCount(7);
  await no(page, "Vendas").first().click();
  await acao(page, "Destacar ramo como grupo", "Destacar como grupo");
  await expect(page.locator(".grupo-titulo")).toHaveText("Vendas");
  await acao(page, "Detalhes", "Detalhes");
  await page.getByLabel("Anotação").fill("Uma nota");
  await page.getByLabel("Nova tarefa").fill("Conferir");
  await page.keyboard.press("Enter");
  await page.locator("input[type=file]").setInputFiles("public/icon-192.png");
  await expect(page.getByAltText("Imagem do tópico")).toBeVisible();
  await page.getByRole("button", { name: "Fechar detalhes" }).click();
  await expect(no(page, "✓ 0/1")).toBeVisible();
});

test("exporta nos cinco formatos e importa o JSON de volta", async ({ page }) => {
  await criarDoTexto(page);
  const baixar = async (n: string) => {
    if (await page.getByRole("button", { name: "Exportar", exact: true }).isVisible()) await page.getByRole("button", { name: "Exportar", exact: true }).click();
    else { await page.getByRole("button", { name: "Mais opções" }).click(); await page.getByRole("menuitem", { name: "Compartilhar e exportar" }).click(); }
    const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: new RegExp("^" + n) }).click()]);
    const p = test.info().outputPath(d.suggestedFilename());
    await d.saveAs(p);
    return p;
  };
  expect(readFileSync(await baixar("PNG")).subarray(1, 4).toString()).toBe("PNG");
  expect(readFileSync(await baixar("PDF")).subarray(0, 5).toString()).toBe("%PDF-");
  expect(readFileSync(await baixar("SVG"), "utf8")).toContain("Ticket médio");
  expect(readFileSync(await baixar("Markdown"), "utf8")).toContain("- [x] Alinhar o foco");
  const json = await baixar("JSON");
  await page.getByRole("button", { name: "Voltar aos meus mapas" }).click();
  await page.locator("input[type=file]").setInputFiles(json);
  await expect(page.locator(".topico")).toHaveCount(7);
  await page.getByRole("button", { name: "Voltar aos meus mapas" }).click();
  await expect(page.getByRole("button", { name: "Abrir Semana da loja" })).toHaveCount(2);
});

test("painel: modelo, pasta, favorito, renomear, duplicar, pesquisar e excluir", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Farmácias" }).click();
  await expect(page.locator(".topico").first()).toBeVisible();
  await page.getByRole("button", { name: "Voltar aos meus mapas" }).click();
  await page.getByRole("button", { name: "Favoritar" }).click();
  const opcao = async (mapa: string, o: string) => { await page.getByRole("button", { name: "Opções de " + mapa, exact: true }).click(); await page.getByRole("menuitem", { name: o }).click(); };
  await opcao("Farmácias", "Renomear"); await page.locator("dialog input").fill("Loja modelo"); await page.getByRole("button", { name: "Salvar" }).click();
  await opcao("Loja modelo", "Duplicar");
  await expect(page.getByRole("button", { name: /^Abrir/ })).toHaveCount(2);
  await page.getByRole("button", { name: "Nova pasta" }).click(); await page.locator("dialog input").fill("Trabalho"); await page.getByRole("button", { name: "Criar", exact: true }).click();
  await page.getByRole("button", { name: "Recentes" }).click();
  await opcao("Loja modelo (cópia)", "Mover para pasta"); await page.locator("dialog").getByRole("button", { name: /Trabalho/ }).click();
  await page.getByRole("button", { name: /📁 Trabalho/ }).click();
  await expect(page.getByRole("button", { name: /^Abrir/ })).toHaveCount(1);
  await page.getByRole("button", { name: "Favoritos" }).click();
  await expect(page.getByRole("button", { name: "Abrir Loja modelo", exact: true })).toBeVisible();
  await page.getByLabel("Pesquisar mapas").fill("ruptura");
  await expect(page.getByRole("button", { name: /^Abrir/ })).toHaveCount(2);
  await opcao("Loja modelo", "Excluir"); await page.getByRole("button", { name: "Excluir mapa" }).click();
  await expect(page.getByRole("button", { name: /^Abrir/ })).toHaveCount(1);
});

test("funciona sem internet e o botão Baixar app responde", async ({ page, context }) => {
  await page.goto("./");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise(r => setTimeout(r, 1500))));
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText("Sem internet")).toBeVisible();
  await page.getByRole("button", { name: "Projetos" }).click();
  await expect(page.locator(".topico").first()).toBeVisible();
  await page.waitForTimeout(800);
  await semCobrir(page);
  await page.getByRole("button", { name: "Voltar aos meus mapas" }).click();
  await context.setOffline(false);
  await page.evaluate(() => { Object.assign(window, { chamou: 0 }); const e = new Event("beforeinstallprompt"); Object.assign(e, { prompt: async () => { (window as any).chamou++; } }); dispatchEvent(e); });
  await page.getByRole("button", { name: /Baixar app/ }).click();
  expect(await page.evaluate(() => (window as any).chamou)).toBe(1);
  await page.getByRole("button", { name: /Baixar app/ }).click();
  await expect(page.locator("dialog")).toContainText("Instalar");
});

for (const n of [100, 500, 1000]) test(`mapa com ${n} tópicos: abre, organiza e move com fluidez`, async ({ page }) => {
  const nos = Array.from({ length: n }, (_, i) => ({ id: "n" + i, pai: i ? "n" + (i <= 8 ? 0 : Math.floor((i - 1) / 5)) : null, titulo: "Tópico " + i }));
  await page.goto("./");
  await page.locator("input[type=file]").setInputFiles({ name: "m.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ app: "rbc-mind-flow-pro", formato: 1, mapas: [{ nome: "Carga", nos }] })) });
  await expect(page.locator(".topico").first()).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(600);
  const t = Date.now();
  await page.getByRole("button", { name: "Organizar automaticamente" }).click();
  await expect(page.locator(".animate-spin")).toHaveCount(0, { timeout: 20000 });
  const organizar = Date.now() - t;
  await page.waitForTimeout(700);
  // mede os quadros enquanto o mapa é arrastado
  const b = (await page.locator(".react-flow").boundingBox())!;
  await page.evaluate(() => { const w = window as any; w.q = []; let a = performance.now(); const f = (x: number) => { w.q.push(x - a); a = x; if (w.q) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await page.mouse.move(b.x + 30, b.y + 250); await page.mouse.down();
  for (let i = 0; i < 40; i++) await page.mouse.move(b.x + 30 + i * 5, b.y + 250 + (i % 10) * 6);
  await page.mouse.up();
  const r = await page.evaluate(() => { const w = window as any, q = w.q.slice(2).sort((a: number, b: number) => a - b); return { mediana: Math.round(q[q.length >> 1]), pior95: Math.round(q[Math.floor(q.length * 0.95)]), memoriaMB: Math.round((performance as any).memory.usedJSHeapSize / 1048576), desenhados: document.querySelectorAll(".topico").length }; });
  console.log(n, "tópicos", { organizarMs: organizar, ...r });
  expect(organizar).toBeLessThan(8000);
  expect(r.mediana).toBeLessThan(60);
});
