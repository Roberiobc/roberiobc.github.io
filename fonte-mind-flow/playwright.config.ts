import { defineConfig, devices } from "@playwright/test";
const chrome = process.env.CHROME; // caminho de um Chrome já instalado (opcional)
export default defineConfig({
  testDir: "testes", testMatch: "*.spec.ts", timeout: 60_000, workers: 1, reporter: "list",
  use: { baseURL: "http://localhost:4173/mind-flow-pro/", locale: "pt-BR", launchOptions: chrome ? { executablePath: chrome } : {} },
  projects: [
    { name: "computador", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 768 } } },
    { name: "celular", use: { ...devices["Pixel 7"] } },
  ],
  webServer: { command: "npx vite preview --port 4173 --strictPort", url: "http://localhost:4173/mind-flow-pro/", reuseExistingServer: true },
});
