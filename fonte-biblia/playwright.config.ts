import { defineConfig } from "@playwright/test";
export default defineConfig({ testDir: "testes/e2e", timeout: 90000, workers: 1, reporter: "list", use: { channel: "chrome", viewport: { width: 390, height: 844 }, locale: "pt-BR", timezoneId: "America/Sao_Paulo", launchOptions: { args: ["--no-sandbox"] }, permissions: ["clipboard-read", "clipboard-write"] } });
